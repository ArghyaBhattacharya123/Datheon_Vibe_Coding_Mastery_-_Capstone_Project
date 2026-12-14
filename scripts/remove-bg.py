"""Remove backgrounds from raw coffee images using rembg and Pillow.

Usage:
    python scripts/remove-bg.py          # Process new images in raw-coffee-images/
    python scripts/remove-bg.py --force  # Re-process and overwrite existing PNGs
"""

from __future__ import annotations

import argparse
from pathlib import Path
import sys

SUPPORTED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Remove backgrounds from images in raw-coffee-images/ -> public/images/coffees/"
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Re-process files even if output PNG already exists.",
    )
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent
    raw_dir = repo_root / "raw-coffee-images"
    out_dir = repo_root / "public" / "images" / "coffees"

    raw_dir.mkdir(parents=True, exist_ok=True)
    out_dir.mkdir(parents=True, exist_ok=True)

    sources = sorted(
        p
        for p in raw_dir.iterdir()
        if p.is_file() and p.suffix.lower() in SUPPORTED_EXTENSIONS
    )

    if not sources:
        print(f"No images found in {raw_dir}")
        return 0

    try:
        from PIL import Image
        from rembg import remove
    except ImportError as exc:
        print(
            f"Missing dependency ({exc}). Install with:\n"
            "  pip install rembg pillow onnxruntime",
            file=sys.stderr,
        )
        return 1

    processed = 0
    skipped = 0
    failed = 0

    for src in sources:
        dest = out_dir / f"{src.stem}.png"
        if dest.exists() and not args.force:
            print(f"SKIP  {src.name} -> {dest.name} (already exists)")
            skipped += 1
            continue

        try:
            with Image.open(src) as img:
                rgba = img.convert("RGBA")
                result = remove(rgba)
                result.save(dest, format="PNG")
            print(f"OK    {src.name} -> {dest.relative_to(repo_root)}")
            processed += 1
        except Exception as exc:  # noqa: BLE001
            print(f"FAIL  {src.name}: {exc}", file=sys.stderr)
            failed += 1

    print(
        f"\nDone: {processed} processed, {skipped} skipped, {failed} failed."
    )
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
