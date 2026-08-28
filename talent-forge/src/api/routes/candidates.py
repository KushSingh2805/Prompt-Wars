import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.api.dependencies import get_db, get_settings, rate_limit_api, verify_api_key
from src.api.schemas.candidate import CandidateCreate, CandidateResponse, CandidateUploadResponse
from src.models.candidate import Candidate
from src.services.ingestion import ResumeIngestion

router = APIRouter(prefix='/api/candidates', tags=['candidates'])


@router.post(
    '',
    response_model=CandidateUploadResponse,
    status_code=201,
    dependencies=[Depends(verify_api_key), Depends(rate_limit_api)],
)
async def create_candidate(
    payload: CandidateCreate,
    db: AsyncSession = Depends(get_db),
):
    if not payload.name or not payload.name.strip():
        raise HTTPException(status_code=400, detail="Name is required")

    settings = get_settings()
    ingestion = ResumeIngestion(settings)

    try:
        profile = await ingestion.ingest_text(payload.raw_resume_text)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    candidate = Candidate(
        id=uuid.uuid4(),
        name=payload.name.strip(),
        email=payload.email,
        raw_resume_text=payload.raw_resume_text,
        parsed_profile=profile,
    )
    db.add(candidate)
    await db.commit()
    await db.refresh(candidate)
    return CandidateUploadResponse(id=candidate.id, name=candidate.name, message='Candidate created')


@router.post(
    '/upload',
    response_model=CandidateUploadResponse,
    status_code=201,
    dependencies=[Depends(verify_api_key), Depends(rate_limit_api)],
)
async def upload_candidate(
    files: list[UploadFile] = File(None),
    file: UploadFile = File(None),
    name: str = Form(...),
    email: str = Form(None),
    db: AsyncSession = Depends(get_db),
):
    if not name or not name.strip():
        raise HTTPException(status_code=400, detail="Name is required")

    upload_files = []
    if files:
        upload_files.extend(files)
    if file and file not in upload_files:
        upload_files.append(file)

    if not upload_files:
        raise HTTPException(status_code=400, detail="At least one candidate document file is required")

    settings = get_settings()
    ingestion = ResumeIngestion(settings)

    all_raw_texts = []
    merged_profile = {}

    for uf in upload_files:
        content = await uf.read()
        if len(content) > settings.max_upload_bytes:
            raise HTTPException(
                status_code=400,
                detail=f"File {uf.filename} too large. Maximum size is {settings.max_upload_bytes // (1024 * 1024)}MB",
            )
        try:
            raw_text, profile = await ingestion.extract_and_ingest_bytes(content, uf.filename)
            all_raw_texts.append(f"--- DOCUMENT: {uf.filename} ---\n{raw_text}")
            # Merge profile attributes
            if not merged_profile:
                merged_profile = profile
            else:
                for k, v in profile.items():
                    if isinstance(v, list) and k in merged_profile and isinstance(merged_profile[k], list):
                        merged_profile[k] = list(set(merged_profile[k] + v))
                    elif k not in merged_profile or not merged_profile[k]:
                        merged_profile[k] = v
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

    combined_text = "\n\n".join(all_raw_texts)

    candidate = Candidate(
        id=uuid.uuid4(),
        name=name.strip(),
        email=email,
        raw_resume_text=combined_text,
        parsed_profile=merged_profile,
    )
    db.add(candidate)
    await db.commit()
    await db.refresh(candidate)
    return CandidateUploadResponse(
        id=candidate.id,
        name=candidate.name,
        message=f'Candidate created with {len(upload_files)} document(s)'
    )


@router.get(
    '',
    response_model=list[CandidateResponse],
    dependencies=[Depends(verify_api_key), Depends(rate_limit_api)],
)
async def list_candidates(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Candidate).order_by(Candidate.created_at.desc()))
    return result.scalars().all()


@router.get(
    '/{candidate_id}',
    response_model=CandidateResponse,
    dependencies=[Depends(verify_api_key), Depends(rate_limit_api)],
)
async def get_candidate(
    candidate_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Candidate).where(Candidate.id == candidate_id))
    candidate = result.scalar_one_or_none()
    if not candidate:
        raise HTTPException(status_code=404, detail='Candidate not found')
    return candidate
