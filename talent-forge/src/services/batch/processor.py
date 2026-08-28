import asyncio
import logging

from src.core.config import Settings
from src.services.llm.client import LLMProtocol
from src.services.pipeline import ReviewPipeline

logger = logging.getLogger(__name__)


class BatchProcessor:
    def __init__(
        self,
        settings: Settings | None = None,
        llm_client: LLMProtocol | None = None,
    ):
        if settings is None:
            settings = Settings()
        self.settings = settings
        self.semaphore = asyncio.Semaphore(settings.batch_concurrency)
        self.pipeline = ReviewPipeline(settings=settings, llm_client=llm_client)

    async def process_batch(self, candidates: list[dict]) -> list[dict]:
        tasks = [self._safe_evaluate(c) for c in candidates]
        results = await asyncio.gather(*tasks)
        return [r for r in results if r is not None]

    async def _safe_evaluate(self, candidate: dict) -> dict | None:
        try:
            async with self.semaphore:
                return await self._evaluate_single(candidate)
        except Exception as e:
            logger.error("Failed to evaluate candidate %s: %s", candidate.get("id"), e)
            return None

    async def _evaluate_single(self, candidate: dict) -> dict:
        result = await self.pipeline.run(candidate['parsed_profile'])
        result['candidate_id'] = candidate['id']
        return result
