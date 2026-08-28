# TalentForge — Evidence-Driven Candidate Review

TalentForge is a multi-reviewer hiring assistant that turns a resume or candidate profile into an auditable hiring report. Instead of asking one model for a final answer, it separates the assessment into independent specialist reviews, a disagreement pass, and a final evidence-weighted verdict.

## What is different about this implementation

- **Independent reviewers:** engineering, people/collaboration, hiring-lead, and evidence-challenge perspectives are evaluated separately.
- **Disagreement-first debate:** the debate stage chooses the strongest score disagreement rather than using a fixed discussion order.
- **Evidence-weighted verdicts:** the final recommendation is based on evidence quality and reviewer confidence, not a simple arithmetic mean.
- **Two audiences:** the result contains both recruiter-facing decision support and candidate-facing development feedback.
- **Job-description grounding:** every reviewer receives the target role requirements as part of its evaluation context.
- **Document ingestion:** PDF, DOCX, and plain-text inputs can be converted into a structured candidate profile.
- **Optional voice playback:** the browser can narrate the debate without requiring a separate voice API.

## Architecture

```text
Candidate file/text
      |
      v
Profile extraction
      |
      +-------------------------------+
      |       Independent reviews     |
      |  Engineering | People | Lead  |
      |              | Evidence       |
      +---------------+---------------+
                      |
                      v
             Disagreement pass
                      |
                      v
             Verdict composer
                /          \
               v            v
        Recruiter view   Candidate view
```

## Repository layout

- `src/api/` — FastAPI routes and request/response schemas
- `src/core/` — configuration, database setup, and exceptions
- `src/models/` — SQLAlchemy persistence models
- `src/services/agents/` — independent reviewer implementations
- `src/services/debate/` — disagreement handling and final composition
- `src/services/parser/` — document parsing and profile extraction
- `src/services/llm/` — model client and prompt definitions
- `src/services/batch/` — concurrent candidate processing
- `src/services/voice/` — optional audio utilities
- `frontend/` — Next.js interface

## Running locally

### Backend

Requirements: Python 3.11+.

```bash
cp .env.example .env
# Add your model-provider key to .env

python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -e .
uvicorn src.main:app --reload --port 8000
```

The API is available at `http://localhost:8000`; interactive API documentation is at `/docs`.

### Frontend

Requirements: Node.js 18+.

```bash
cd frontend
npm install
npm run dev
```

The web client runs on `http://localhost:3000`.

## Configuration

The backend reads settings from environment variables. Start with `.env.example` and keep real credentials outside version control.

## Testing

```bash
pytest -v
```

The suite covers API health and candidate creation, reviewer registration, parser behavior, schema validation, model-client JSON handling, debate orchestration, batch processing, and final-decision composition.

## Responsible use

This software is decision support, not an automated employment decision-maker. Human reviewers should verify evidence, avoid using protected or irrelevant personal characteristics, and treat model outputs as hypotheses to investigate rather than facts.

## License

MIT
