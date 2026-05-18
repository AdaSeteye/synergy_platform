import OpenAI from "openai";
import { readFileSync } from "fs";
import { join } from "path";

const FALLBACK_SCRIPT = `from build123d import *
import os
from pathlib import Path

# Fallback: simple cylindrical vessel (mm)
with BuildPart() as part:
    Cylinder(radius=120, height=800)
    fillet(part.edges(), radius=8)

OUT = Path(os.environ["CAD_OUTPUT_DIR"])
export_step(part.part, str(OUT / "model.step"))
export_stl(part.part, str(OUT / "model.stl"), tolerance=0.1, angular_tolerance=0.1)
`;

function loadSystemPrompt() {
  try {
    return readFileSync(
      join(process.cwd(), "cad-runner", "prompt-system.txt"),
      "utf-8"
    );
  } catch {
    return "Generate build123d Python with export_step and export_stl to CAD_OUTPUT_DIR.";
  }
}

function stripMarkdown(code: string) {
  return code
    .replace(/^```python\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
}

export async function generateCadScript(description: string): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return FALLBACK_SCRIPT;
  }

  try {
    const openai = new OpenAI({ apiKey });
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: loadSystemPrompt() },
        {
          role: "user",
          content: `Design this stainless steel product in build123d:\n\n${description}`,
        },
      ],
      temperature: 0.3,
      max_tokens: 4000,
    });

    const text = completion.choices[0]?.message?.content;
    if (!text) return FALLBACK_SCRIPT;
    return stripMarkdown(text);
  } catch {
    return FALLBACK_SCRIPT;
  }
}
