import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class CandidateCreate(BaseModel):
    name: str = Field(..., min_length=1, description="Candidate full name")
    email: str | None = None
    raw_resume_text: str = Field(..., min_length=1, description="Raw extracted text or transcript")


class CandidateResponse(BaseModel):
    id: uuid.UUID
    name: str
    email: str | None
    parsed_profile: dict
    created_at: datetime
    model_config = {'from_attributes': True}


class CandidateUploadResponse(BaseModel):
    id: uuid.UUID
    name: str
    message: str
