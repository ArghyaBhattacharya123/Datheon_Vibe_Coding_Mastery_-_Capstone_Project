"""Remove backgrounds from raw coffee images using rembg and Pillow.

Usage:
    python scripts/remove-bg.py                     # Process individual images
    python scripts/remove-bg.py --force             # Overwrite existing PNGs
    python scripts/remove-bg.py --grid 4x3          # Slice 4x3 grid sheets into tiles
    python scripts/remove-bg.py --grid 4x3 --names slug1,slug2,...
"""

from __future__ import annotations

import argparse
from pathlib import Path
import sys

SUPPORTED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def parse_grid(spec: str) -> tuple[int, int]:
    parts = spec.lower().split("x")
    if len(parts) != 2 or not all(p.isdigit() and int(p) > 0 for p in parts):
        raise ValueError(f"Invalid --grid value '{spec}'. Expected COLSxROWS (e.g. 4x3).")
    return int(parts[0]), int(parts[1])


def slice_grid_cells(img: "Image.Image", cols: int, rows: int) -> list["Image.Image"]:
    width, height = img.size
    cell_w = width / cols
    cell_h = height / rows
    cells: list["Image.Image"] = []
    for row in range(rows):
        for col in range(cols):
            box = (
                round(col * cell_w),
                round(row * cell_h),
                round((col + 1) * cell_w),
                round((row + 1) * cell_h),
            )
            cells.append(img.crop(box))
    return cells


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Remove backgrounds from images in raw-coffee-images/ -> public/images/coffees/"
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Re-process files even if output PNG already exists.",
    )
    parser.add_argument(
        "--grid",
        type=str,
        default=None,
        help="Optional COLSxROWS grid sheet layout (e.g. 4x3) to crop into separate PNGs.",
    )
    parser.add_argument(
        "--names",
        type=str,
        default="",
        help="Optional comma-separated output slugs for --grid mode.",
    )
    parser.add_argument(
        "--input",
        type=str,
        default=None,
        help="Optional single image filename or path to process instead of all files in raw-coffee-images/.",
    )
    args = parser.parse_args()

    grid_dims: tuple[int, int] | None = None
    if args.grid:
        try:
            grid_dims = parse_grid(args.grid)
        except ValueError as exc:
            print(str(exc), file=sys.stderr)
            return 1

    custom_names = [n.strip() for n in args.names.split(",") if n.strip()]

    repo_root = Path(__file__).resolve().parent.parent
    raw_dir = repo_root / "raw-coffee-images"
    out_dir = repo_root / "public" / "images" / "coffees"

    raw_dir.mkdir(parents=True, exist_ok=True)
    out_dir.mkdir(parents=True, exist_ok=True)

    if args.input:
        candidate = Path(args.input)
        src_path = candidate if candidate.is_absolute() else (repo_root / candidate)
        if not src_path.exists():
            src_path = raw_dir / args.input
        if not src_path.is_file():
            print(f"Input file not found: {args.input}", file=sys.stderr)
            return 1
        sources = [src_path]
    else:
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
    name_cursor = 0

    for src in sources:
        try:
            with Image.open(src) as img:
                rgba = img.convert("RGBA")
                if grid_dims is None:
                    dest = out_dir / f"{src.stem}.png"
                    if dest.exists() and not args.force:
                        print(f"SKIP  {src.name} -> {dest.name} (already exists)")
                        skipped += 1
                        continue
                    remove(rgba).save(dest, format="PNG")
                    print(f"OK    {src.name} -> {dest.relative_to(repo_root)}")
                    processed += 1
                else:
                    cols, rows = grid_dims
                    for idx, cell in enumerate(slice_grid_cells(rgba, cols, rows), start=1):
                        if name_cursor < len(custom_names):
                            stem = custom_names[name_cursor]
                        else:
                            stem = f"{src.stem}-{idx:02d}"
                        name_cursor += 1
                        dest = out_dir / f"{stem}.png"
                        if dest.exists() and not args.force:
                            print(f"SKIP  {src.name} [{idx}] -> {dest.name} (already exists)")
                            skipped += 1
                            continue
                        cleaned = remove(cell)
                        bbox = cleaned.getbbox()
                        if bbox:
                            cleaned = cleaned.crop(bbox)
                        cleaned.save(dest, format="PNG")
                        print(f"OK    {src.name} [{idx}] -> {dest.relative_to(repo_root)}")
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
