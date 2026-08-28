from pathlib import Path

from PyPDF2 import PdfReader

from src.services.parser.base import BaseParser


class PdfParser(BaseParser):
    def parse(self, file_path: Path) -> str:
        if not file_path.exists():
            raise FileNotFoundError(f'File not found: {file_path}')
        reader = PdfReader(str(file_path))
        pages = []
        for page in reader.pages:
            text = page.extract_text()
            if text:
                pages.append(text)
        return '\n'.join(pages).strip()
