from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.api.dependencies import get_db, get_settings, rate_limit_batch, verify_api_key
from src.api.schemas.batch import BatchRequest, BatchStatusResponse
from src.models.candidate import Candidate
from src.services.batch.processor import BatchProcessor

router = APIRouter(
    prefix="/api/batch",
    tags=["batch"],
    dependencies=[Depends(verify_api_key)],
)

MAX_BATCH_SIZE = 20


@router.post("/evaluate", response_model=BatchStatusResponse)
async def batch_evaluate(
    payload: BatchRequest,
    db: AsyncSession = Depends(get_db),
    _rate_limit: None = Depends(rate_limit_batch),
):
    if not payload.candidate_ids:
        raise HTTPException(status_code=400, detail="No candidate IDs provided")

    if len(payload.candidate_ids) > MAX_BATCH_SIZE:
        raise HTTPException(
            status_code=400,
            detail=f"Batch size exceeds maximum of {MAX_BATCH_SIZE}",
        )

    result = await db.execute(
        select(Candidate).where(Candidate.id.in_(payload.candidate_ids))
    )
    candidates = result.scalars().all()

    found_ids = {c.id for c in candidates}
    missing_ids = [cid for cid in payload.candidate_ids if cid not in found_ids]
    if missing_ids:
        raise HTTPException(
            status_code=404, detail=f"Candidates not found: {missing_ids}"
        )

    candidate_data = [
        {"id": str(c.id), "parsed_profile": c.parsed_profile} for c in candidates
    ]

    settings = get_settings()
    processor = BatchProcessor(settings)
    results = await processor.process_batch(candidate_data)

    return BatchStatusResponse(
        total=len(payload.candidate_ids),
        completed=len(results),
        failed=len(payload.candidate_ids) - len(results),
        results=results,
    )
