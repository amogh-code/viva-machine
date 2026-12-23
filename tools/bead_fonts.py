"""One tiny font file holding only the first letter of each script, for the language beads."""
import pathlib
from fontTools import subset
D = pathlib.Path(__file__).resolve().parent.parent / "fonts"
LETTERS = {"devanagari": "अम", "bengali": "অ", "gurmukhi": "ਅ", "gujarati": "અ", "oriya": "ଅ", "tamil": "அ", "telugu": "అ", "kannada": "ಅ", "malayalam": "അ"}
for name, text in LETTERS.items():
    o = subset.Options(flavor="woff2", layout_features=[])
    f = subset.load_font(str(D / f"{name}.woff2"), o)
    s = subset.Subsetter(o); s.populate(text=text); s.subset(f)
    subset.save_font(f, str(D / f"bead-{name}.woff2"), o)
