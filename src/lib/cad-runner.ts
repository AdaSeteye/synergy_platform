import { spawn } from "child_process";
import { mkdir, writeFile } from "fs/promises";
import { join } from "path";
import { randomUUID } from "crypto";
import {
  getCadUnavailableMessage,
  isCadRuntimeAvailable,
} from "@/lib/cad-capabilities";

export type CadRunResult = {
  jobId: string;
  scriptPath: string;
  outputDir: string;
  stepPath?: string;
  stlPath?: string;
  stepPublicUrl?: string;
  stlPublicUrl?: string;
  stdout: string;
  stderr: string;
};

function resolvePython(): { cmd: string; prefixArgs: string[] } {
  const env = process.env.CAD_PYTHON?.trim();
  if (env) {
    const parts = env.split(/\s+/);
    return { cmd: parts[0]!, prefixArgs: parts.slice(1) };
  }
  if (process.platform === "win32") {
    return { cmd: "py", prefixArgs: ["-3.12"] };
  }
  return { cmd: "python", prefixArgs: [] };
}

export async function runCadScript(script: string): Promise<CadRunResult> {
  if (!isCadRuntimeAvailable()) {
    throw new Error(getCadUnavailableMessage());
  }

  const jobId = randomUUID().replace(/-/g, "").slice(0, 16);
  const baseDir = join(process.cwd(), "public", "cad-output", jobId);
  const outputDir = join(baseDir, "out");
  const scriptsDir = join(baseDir, "scripts");
  await mkdir(scriptsDir, { recursive: true });
  await mkdir(outputDir, { recursive: true });

  const scriptPath = join(scriptsDir, "model.py");
  await writeFile(scriptPath, script, "utf-8");

  const executePath = join(process.cwd(), "cad-runner", "execute.py");
  const { cmd, prefixArgs } = resolvePython();

  const { code, stdout, stderr } = await new Promise<{
    code: number;
    stdout: string;
    stderr: string;
  }>((resolve) => {
    const proc = spawn(cmd, [...prefixArgs, executePath, scriptPath, outputDir], {
      cwd: process.cwd(),
      env: { ...process.env, CAD_OUTPUT_DIR: outputDir },
    });
    let out = "";
    let err = "";
    proc.stdout.on("data", (d) => (out += d.toString()));
    proc.stderr.on("data", (d) => (err += d.toString()));
    const timer = setTimeout(() => {
      proc.kill("SIGTERM");
      err += "\nCAD execution timed out (120s).";
    }, 120_000);
    proc.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? 1, stdout: out, stderr: err });
    });
    proc.on("error", (e) => {
      clearTimeout(timer);
      err += `\n${e.message}`;
      resolve({ code: 1, stdout: out, stderr: err });
    });
  });

  const stepFile = join(outputDir, "model.step");
  const stlFile = join(outputDir, "model.stl");

  let stepPath: string | undefined;
  let stlPath: string | undefined;
  let stepPublicUrl: string | undefined;
  let stlPublicUrl: string | undefined;

  try {
    const { access } = await import("fs/promises");
    await access(stepFile);
    stepPath = stepFile;
    stepPublicUrl = `/cad-output/${jobId}/out/model.step`;
  } catch {
    /* missing */
  }

  try {
    const { access } = await import("fs/promises");
    await access(stlFile);
    stlPath = stlFile;
    stlPublicUrl = `/cad-output/${jobId}/out/model.stl`;
  } catch {
    /* missing */
  }

  if (code !== 0 && !stepPath && !stlPath) {
    throw new Error(
      stderr.trim() ||
        stdout.trim() ||
        "CAD execution failed. Install Python build123d: pip install -r cad-runner/requirements.txt"
    );
  }

  return {
    jobId,
    scriptPath,
    outputDir,
    stepPath,
    stlPath,
    stepPublicUrl,
    stlPublicUrl,
    stdout,
    stderr,
  };
}

export async function generateAndRunCad(description: string) {
  const { generateCadScript } = await import("@/lib/cad-llm");
  const script = await generateCadScript(description);
  const result = await runCadScript(script);
  return { script, result };
}
