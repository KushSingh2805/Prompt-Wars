from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.api.routes import batch, candidates, evaluations
from src.core.config import Settings
from src.core.database import Base, create_engine
from src.services.agents.registry import ReviewerRegistry


@asynccontextmanager
async def lifespan(app: FastAPI):
    ReviewerRegistry.register_defaults()
    # Auto-initialize database tables if needed
    try:
        settings = Settings()
        engine = create_engine(settings)
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        await engine.dispose()
    except Exception as e:
        print(f"Database table initialization warning: {e}")
    yield


app = FastAPI(
    title="Talent Review Engine",
    version="0.1.0",
    description="AI-powered hiring panel with multi-agent debate and evaluation",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(candidates.router)
app.include_router(evaluations.router)
app.include_router(batch.router)


@app.get("/health")
async def health_check():
    return {"status": "ok"}
