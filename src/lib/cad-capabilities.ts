/** CAD (build123d/Python) cannot run on Vercel serverless — local or a worker only. */

export function isCadRuntimeAvailable(): boolean {
  if (process.env.CAD_DISABLED === "true") return false;
  if (process.env.CAD_WORKER_URL) return true;
  if (process.env.VERCEL === "1") return false;
  if (process.env.AWS_LAMBDA_FUNCTION_NAME) return false;
  return true;
}

export function getCadUnavailableMessage(): string {
  if (process.env.VERCEL === "1") {
    return (
      "STEP/STL generation needs Python + build123d, which does not run on Vercel. " +
      "Use the Concept 3D tab here, or run CAD locally with npm run dev."
    );
  }
  return (
    "CAD runner is not available in this environment. " +
    "Install Python 3.10–3.13 and run: pip install -r cad-runner/requirements.txt"
  );
}
