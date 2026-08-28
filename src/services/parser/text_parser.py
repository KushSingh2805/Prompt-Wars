from pathlib import Path

from src.services.parser.base import BaseParser


class TextParser(BaseParser):
    def parse(self, file_path: Path) -> str:
        if not file_path.exists():
            raise FileNotFoundError(f'File not found: {file_path}')
        return file_path.read_text(encoding='utf-8').strip()
    def parse_string(self, text: str) -> str:
        return text.strip()
