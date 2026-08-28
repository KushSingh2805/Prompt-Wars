from src.services.parser.base import BaseParser
from src.services.parser.docx_parser import DocxParser
from src.services.parser.pdf_parser import PdfParser
from src.services.parser.text_parser import TextParser

_EXTENSION_MAP: dict[str, type[BaseParser]] = {
    'pdf': PdfParser,
    'docx': DocxParser,
    'doc': DocxParser,
}


class ParserFactory:
    """Maps file extensions to parser implementations.

    Adding a new format requires only adding to _EXTENSION_MAP.
    """

    @classmethod
    def get_parser(cls, extension: str) -> BaseParser:
        parser_cls = _EXTENSION_MAP.get(extension.lower(), TextParser)
        return parser_cls()

    @classmethod
    def supported_extensions(cls) -> set[str]:
        return set(_EXTENSION_MAP.keys()) | {'txt'}
