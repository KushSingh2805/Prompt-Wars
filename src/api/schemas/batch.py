import uuid

from pydantic import BaseModel


class BatchRequest(BaseModel):
    candidate_ids: list[uuid.UUID]

class BatchStatusResponse(BaseModel):
    total: int
    completed: int
    failed: int
    results: list[dict]
