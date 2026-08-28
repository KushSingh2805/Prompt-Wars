import tempfile
from pathlib import Path

from src.core.config import Settings
from src.services.parser.factory import ParserFactory
from src.services.parser.profile_builder import ProfileBuilder


class ResumeIngestion:
    """Handles the full flow: raw file bytes -> parsed text -> structured profile.

    Extracts file handling logic from route handlers into a testable module.
    """

    def __init__(self, settings: Settings | None = None):
        if settings is None:
            settings = Settings()
        self.settings = settings
        self.profile_builder = ProfileBuilder(settings=settings)

    async def ingest_bytes(
        self, content: bytes, filename: str | None
    ) -> dict:
        """Parse file content and build a candidate profile."""
        _, profile = await self.extract_and_ingest_bytes(content, filename)
        return profile

    async def extract_and_ingest_bytes(
        self, content: bytes, filename: str | None
    ) -> tuple[str, dict]:
        """Parse file content, return tuple of (raw_text, profile)."""
        suffix = filename.split('.')[-1].lower() if filename and '.' in filename else 'txt'
        raw_text = self._extract_text(content, suffix)

        if len(raw_text) > self.settings.max_resume_chars:
            raise ValueError(
                f"Extracted text exceeds {self.settings.max_resume_chars} characters"
            )

        profile = await self.profile_builder.build(raw_text)
        return raw_text, profile

    async def ingest_text(self, raw_text: str) -> dict:
        """Build a profile from raw resume text."""
        if len(raw_text) > self.settings.max_resume_chars:
            raise ValueError(
                f"Resume text exceeds {self.settings.max_resume_chars} characters"
            )
        return await self.profile_builder.build(raw_text)

    def _extract_text(self, content: bytes, suffix: str) -> str:
        """Extract text from file bytes based on extension."""
        if suffix not in ParserFactory.supported_extensions():
            raise ValueError(
                f"Unsupported file type '.{suffix}'. "
                f"Supported: {', '.join(sorted(ParserFactory.supported_extensions()))}"
            )

        parser = ParserFactory.get_parser(suffix)
        tmp_path: Path | None = None

        try:
            ext = f'.{suffix}' if suffix else '.txt'
            with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as tmp:
                tmp.write(content)
                tmp_path = Path(tmp.name)
            return parser.parse(tmp_path)
        finally:
            if tmp_path and tmp_path.exists():
                tmp_path.unlink()
