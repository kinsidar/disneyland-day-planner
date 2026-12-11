#!/usr/bin/env python3
"""Smart-crop any raw image into a 400x400 RGB JPEG (~20-40 KB) for img/<id>.jpg.

Examples:
    python3 scripts/crop_photo.py raw.jpg img/f-newdish.jpg
    python3 scripts/crop_photo.py raw.jpg img/r-newride.jpg --center 0.5,0.35
    python3 scripts/crop_photo.py --sheet img/r-newride.jpg img/f-newdish.jpg -o qa_sheet.jpg
"""
import argparse
import io
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps


def crop_400(src: Path, dst: Path, center=(0.5, 0.5)) -> int:
    im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
    sq = ImageOps.fit(im, (400, 400), Image.Resampling.LANCZOS, centering=center)
    best = None
    for q in (84, 80, 76, 72, 68, 64, 60, 56, 88, 92):
        buf = io.BytesIO()
        sq.save(buf, format="JPEG", quality=q, optimize=True, progressive=True)
        best = buf.getvalue()
        if 20_000 <= len(best) <= 39_500:
            break
    else:
        best_diff = 1e9
        for q in range(45, 96, 3):
            buf = io.BytesIO()
            sq.save(buf, format="JPEG", quality=q, optimize=True, progressive=True)
            diff = abs(buf.tell() - 32_000)
            if diff < best_diff:
                best_diff = diff
                best = buf.getvalue()
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_bytes(best)
    return len(best)


def make_sheet(paths, out_path: Path):
    cols, tile, pad = 4, 300, 12
    rows = (len(paths) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * (tile + pad) + pad, rows * (tile + 38 + pad) + pad), (18, 22, 32))
    draw = ImageDraw.Draw(sheet)
    for i, p in enumerate(paths):
        im = ImageOps.fit(Image.open(p).convert("RGB"), (tile, tile), Image.Resampling.LANCZOS)
        r, c = divmod(i, cols)
        x, y = pad + c * (tile + pad), pad + r * (tile + 38 + pad)
        sheet.paste(im, (x, y))
        kb = Path(p).stat().st_size / 1024
        draw.text((x + 4, y + tile + 10), f"{Path(p).stem} ({kb:.0f}KB)", fill=(140, 240, 180))
    sheet.save(out_path, quality=90)
    print(f"Wrote QA contact sheet: {out_path} ({len(paths)} tiles)")


def main():
    ap = argparse.ArgumentParser(description="Crop images to 400x400 RGB JPEG (~20-40 KB) or build a QA sheet.")
    ap.add_argument("inputs", nargs="+", help="Source and destination paths (or image list with --sheet)")
    ap.add_argument("--center", default="0.5,0.5", help="Crop focal point x,y in [0..1], e.g. 0.5,0.3")
    ap.add_argument("--sheet", action="store_true", help="Build a QA contact sheet from input images")
    ap.add_argument("-o", "--output", default="qa_sheet.jpg", help="Output path when using --sheet")
    args = ap.parse_args()

    if args.sheet:
        make_sheet([Path(p) for p in args.inputs], Path(args.output))
        return

    if len(args.inputs) != 2:
        ap.error("Provide <src> <dst> (or pass --sheet with image files)")
    cx, cy = [float(v) for v in args.center.split(",")]
    sz = crop_400(Path(args.inputs[0]), Path(args.inputs[1]), center=(cx, cy))
    print(f"Wrote {args.inputs[1]} (400x400 RGB JPEG, {sz / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
