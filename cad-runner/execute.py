"""
Execute a build123d Python script and export STEP + STL.
Usage: python execute.py <script.py> <output_dir>

Environment:
  CAD_OUTPUT_DIR - set automatically to output_dir
"""
from __future__ import annotations

import importlib
import os
import sys
import traceback
from pathlib import Path

ALLOWED_IMPORTS = frozenset({"build123d", "math", "os", "pathlib"})


def _restricted_import(
    name: str,
    globals=None,
    locals=None,
    fromlist=(),
    level: int = 0,
):
    root = name.split(".", 1)[0]
    if root not in ALLOWED_IMPORTS:
        raise ImportError(f"Import of '{name}' is not allowed in CAD scripts")
    return importlib.import_module(name)

try:
    import build123d
    import math
    from build123d import export_step, export_stl  # noqa: F401

    _B123D_SYMBOLS: dict = {}
    exec(  # noqa: S102
        compile("from build123d import *", "<build123d_star>", "exec"),
        {"__builtins__": __builtins__},
        _B123D_SYMBOLS,
    )
except ImportError:
    build123d = None  # type: ignore[assignment]
    math = None  # type: ignore[assignment]
    export_step = None  # type: ignore[assignment,misc]
    export_stl = None  # type: ignore[assignment,misc]
    _B123D_SYMBOLS = {}


def main() -> int:
    if len(sys.argv) < 3:
        print("Usage: python execute.py <script.py> <output_dir>", file=sys.stderr)
        return 1

    script_path = Path(sys.argv[1]).resolve()
    output_dir = Path(sys.argv[2]).resolve()
    output_dir.mkdir(parents=True, exist_ok=True)

    if not script_path.is_file():
        print(f"Script not found: {script_path}", file=sys.stderr)
        return 1

    os.environ["CAD_OUTPUT_DIR"] = str(output_dir)

    # Restricted globals — build123d only (+ minimal builtins)
    safe_builtins = {
        "abs": abs,
        "min": min,
        "max": max,
        "round": round,
        "range": range,
        "len": len,
        "int": int,
        "float": float,
        "str": str,
        "bool": bool,
        "list": list,
        "tuple": tuple,
        "dict": dict,
        "enumerate": enumerate,
        "zip": zip,
        "print": print,
        "__import__": _restricted_import,
    }

    if build123d is None or math is None:
        print(
            "build123d not installed. Run: pip install -r cad-runner/requirements.txt",
            file=sys.stderr,
        )
        return 1

    globals_dict = {
        "__name__": "__main__",
        "__builtins__": safe_builtins,
        "__file__": str(script_path),
        "os": os,
        "math": math,
        "Path": Path,
        "CAD_OUTPUT_DIR": str(output_dir),
        "build123d": build123d,
    }
    globals_dict.update(_B123D_SYMBOLS)

    try:
        code = script_path.read_text(encoding="utf-8")
        compiled = compile(code, str(script_path), "exec")
        exec(compiled, globals_dict)  # noqa: S102
    except Exception:
        traceback.print_exc()
        return 1

    step = output_dir / "model.step"
    stl = output_dir / "model.stl"

    if not step.exists() and not stl.exists():
        # Try to export last BuildPart if script didn't export
        part = globals_dict.get("part") or globals_dict.get("result")
        if part is None:
            for v in globals_dict.values():
                if hasattr(v, "part"):
                    part = v.part if hasattr(v, "part") else v
                    break
        if part is not None and export_step and export_stl:
            try:
                export_step(part, str(step))
                export_stl(part, str(stl), tolerance=0.1, angular_tolerance=0.1)
            except Exception:
                traceback.print_exc()
                return 1
        else:
            print(
                "No model.step/model.stl produced. Script must call export_step/export_stl "
                "or assign BuildPart to variable 'part'.",
                file=sys.stderr,
            )
            return 1

    if step.exists():
        print(f"STEP:{step}")
    if stl.exists():
        print(f"STL:{stl}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
