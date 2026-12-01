#!/usr/bin/env python3
"""Render a textbook PDF figure as a transparent PNG for DSH Markdown."""

import argparse
import math
import os
from pathlib import Path
import tempfile
from urllib.parse import quote


def render_figure(pdf, page_number, bounds, dpi, output):
    import pymupdf

    with pymupdf.open(pdf) as document:
        if not document.is_pdf or document.needs_pass:
            raise ValueError("Use an unlocked PDF file.")
        if not 1 <= page_number <= len(document):
            raise ValueError(f"Choose a PDF page from 1 to {len(document)}.")

        page = document[page_number - 1]
        clip = page.rect
        if bounds is not None:
            if not all(math.isfinite(value) for value in bounds):
                raise ValueError("The crop coordinates must be finite.")
            clip = pymupdf.Rect(bounds)
            if clip.is_empty or not page.rect.contains(clip):
                raise ValueError(f"Choose a non-empty crop inside the displayed page {page.rect}.")

        scale = dpi / 72
        pixel_bounds = (clip * pymupdf.Matrix(scale, scale)).irect
        if pixel_bounds.is_empty or pixel_bounds.width * pixel_bounds.height > 24_000_000:
            raise ValueError("Choose a crop and resolution that produce up to 24 megapixels.")

        image = page.get_pixmap(dpi=dpi, clip=clip, alpha=True)
        png = image.tobytes("png")

    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=output.parent, delete=False) as temporary:
        path = Path(temporary.name)
        try:
            temporary.write(png)
            temporary.close()
            path.replace(output)
        finally:
            path.unlink(missing_ok=True)


def markdown_image(output, alt, fence):
    relative = Path(os.path.relpath(output, Path.cwd())).as_posix()
    # Encode URL punctuation so Markdown and DSH interpret it as part of the path.
    url = "./" + quote(relative, safe="/")
    label = alt.replace("\\", "\\\\").replace("[", "\\[").replace("]", "\\]")
    image = f"![{label}](<{url}>)"
    return f"```{fence}\n{image}\n```" if fence else image


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf", type=Path, help="local PDF file")
    parser.add_argument("--page", required=True, type=int, help="file page number, starting at 1")
    parser.add_argument("--clip", type=float, nargs=4, metavar=("LEFT", "TOP", "RIGHT", "BOTTOM"),
                        help="crop in PDF points from the displayed page's upper left; defaults to the whole page")
    parser.add_argument("--dpi", type=int, default=216, help="PNG resolution (default: 216)")
    parser.add_argument("--output", required=True, type=Path, help="workspace PNG output")
    parser.add_argument("--alt", help="single-line image description; prints a Markdown reference")
    styles = parser.add_mutually_exclusive_group()
    styles.add_argument("--lineart", action="store_const", const="stem-lineart", dest="fence",
                        help="show dark-on-white monochrome ink in the Chat theme")
    styles.add_argument("--contrast", action="store_const", const="stem-lineart contrast", dest="fence",
                        help="lift dark lines and labels on transparent color artwork in dark Chat")
    args = parser.parse_args()

    if not 36 <= args.dpi <= 600:
        parser.error("--dpi must be between 36 and 600.")
    if args.output.suffix.lower() != ".png" or args.pdf.resolve() == args.output.resolve():
        parser.error("--output must be a separate .png file.")
    if args.alt is not None and (not args.alt.strip() or args.alt.splitlines() != [args.alt]):
        parser.error("--alt must contain a single line of text.")
    if args.fence and args.alt is None:
        parser.error("--lineart and --contrast require --alt.")
    if args.alt and not args.output.resolve().is_relative_to(Path.cwd()):
        parser.error("Run from the session workspace and put --output inside it when using --alt.")

    try:
        render_figure(args.pdf, args.page, args.clip, args.dpi, args.output)
    except ModuleNotFoundError as error:
        if error.name != "pymupdf":
            raise
        parser.exit(1, "PyMuPDF is required. Install it in a virtual environment with pip install PyMuPDF.\n")
    except (OSError, RuntimeError, ValueError) as error:
        parser.exit(1, f"Figure export failed: {error}\n")

    if args.alt:
        print(markdown_image(args.output, args.alt, args.fence))


if __name__ == "__main__":
    main()
