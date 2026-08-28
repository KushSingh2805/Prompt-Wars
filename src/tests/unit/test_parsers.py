from pathlib import Path

import pytest

from src.services.parser.docx_parser import DocxParser
from src.services.parser.pdf_parser import PdfParser
from src.services.parser.text_parser import TextParser


class TestTextParser:
    def test_parse_string_strips_whitespace(self):
        parser = TextParser()
        assert parser.parse_string("  hello  ") == "hello"

    def test_parse_file(self, tmp_path: Path):
        test_file = tmp_path / "test.txt"
        test_file.write_text("resume content here")
        parser = TextParser()
        assert parser.parse(test_file) == "resume content here"

    def test_parse_file_not_found(self, tmp_path: Path):
        parser = TextParser()
        with pytest.raises(FileNotFoundError):
            parser.parse(tmp_path / "nonexistent.txt")


class TestPdfParser:
    def test_parse_file_not_found(self, tmp_path: Path):
        parser = PdfParser()
        with pytest.raises(FileNotFoundError):
            parser.parse(tmp_path / "nonexistent.pdf")


class TestDocxParser:
    def test_parse_file_not_found(self, tmp_path: Path):
        parser = DocxParser()
        with pytest.raises(FileNotFoundError):
            parser.parse(tmp_path / "nonexistent.docx")
