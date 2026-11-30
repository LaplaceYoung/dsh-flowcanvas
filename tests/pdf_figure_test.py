"""Run with Python and PyMuPDF installed: python tests/pdf_figure_test.py."""

from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

import pymupdf


TOOL = Path(__file__).resolve().parents[1] / "tools" / "pdf-figure.py"


class PdfFigureTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.workspace = directory.name
        with pymupdf.open() as document:
            page = document.new_page(width=140, height=200)
            page.draw_rect((10, 20, 40, 50), color=None, fill=(1, 0, 0))
            page.set_rotation(90)
            document.save(Path(self.workspace) / "source.pdf")

    def export(self, *args):
        return subprocess.run([sys.executable, str(TOOL), *args], cwd=self.workspace,
                              capture_output=True, text=True, check=False)

    def test_rotated_crop_preserves_color_and_transparent_paper(self):
        output = "figures/测量 #1 [a].png"
        result = self.export("source.pdf", "--page", "1", "--clip", "140", "0", "190", "60",
                             "--dpi", "144", "--output", output, "--alt", "Chart [a]", "--lineart")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout.strip(),
                         "```stem-lineart\n![Chart \\[a\\]](<./figures/%E6%B5%8B%E9%87%8F%20%231%20%5Ba%5D.png>)\n```")
        image = pymupdf.Pixmap(str(Path(self.workspace) / output))
        self.assertEqual((image.width, image.height, image.alpha), (100, 120, 1))
        self.assertEqual(image.pixel(40, 50), (255, 0, 0, 255))
        self.assertEqual(image.pixel(0, 0), (0, 0, 0, 0))

    def test_invalid_requests_leave_existing_output_intact(self):
        output = Path(self.workspace) / "figure.png"
        output.write_bytes(b"prior output")
        for page, bounds in [("2", (0, 0, 10, 10)), ("1", (0, 0, 201, 10)), ("1", (0, 0, "nan", 10))]:
            with self.subTest(page=page, bounds=bounds):
                result = self.export("source.pdf", "--page", page,
                                     "--clip", *map(str, bounds), "--output", "figure.png")
                self.assertEqual(result.returncode, 1)
                self.assertEqual(result.stdout, "")
                self.assertEqual(output.read_bytes(), b"prior output")


if __name__ == "__main__":
    unittest.main()
