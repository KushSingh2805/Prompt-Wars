from pathlib import Path

from docx import Document

from src.services.parser.base import BaseParser


class DocxParser(BaseParser):
    def parse(self, file_path: Path) -> str:
        if not file_path.exists():
            raise FileNotFoundError(f'File not found: {file_path}')
        doc = Document(str(file_path))
        paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
        return '\n'.join(paragraphs).strip()
