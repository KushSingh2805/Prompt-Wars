from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "sqlite+aiosqlite:///./hiring_panel.db"
    openai_api_key: str = ""
    anthropic_api_key: str = ""
    openrouter_api_key: str = ""
    default_llm_provider: str = "openrouter"
    default_llm_model: str = "z-ai/glm-5.2:free"
    reasoning_enabled: bool = True
    tts_model: str = "tts_models/en/ljspeech/tacotron2-DDC"
    batch_concurrency: int = 5
    api_key: str = "change-me-to-a-secret"
    max_upload_bytes: int = 10 * 1024 * 1024  # 10MB
    max_resume_chars: int = 50_000

    model_config = {"env_file": ".env", "extra": "ignore"}
