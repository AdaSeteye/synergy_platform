from build123d import *
import os
from pathlib import Path

with BuildPart() as part:
    Cylinder(radius=120, height=800)
    fillet(part.edges(), radius=8)

OUT = Path(os.environ["CAD_OUTPUT_DIR"])
export_step(part.part, str(OUT / "model.step"))
export_stl(part.part, str(OUT / "model.stl"), tolerance=0.1, angular_tolerance=0.1)
