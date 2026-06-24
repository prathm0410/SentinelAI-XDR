# SentinelAI XDR

**Autonomous Multi-Agent Security Operations Platform**

SentinelAI XDR is an enterprise-grade AI platform that assists Security Operations Center (SOC) analysts by automatically investigating cybersecurity incidents using a multi-agent framework powered by Google ADK.

## Architecture Summary
- **Frontend:** Streamlit (Enterprise Dark Mode UI)
- **Backend:** FastAPI (Python 3.12+)
- **Orchestration:** Google ADK
- **Memory/Vector DB:** ChromaDB (Future)

Please see the `docs/` folder for comprehensive documentation:
- [Software Requirements Specification (SRS)](docs/SRS.md)
- [System Architecture](docs/SystemArchitecture.md)
- [UI/UX Design System](docs/UI_UX_Design_System.md)

## Installation

### Prerequisites
- Python 3.12+
- Docker & Docker Compose (optional for containerized deployment)

### Local Setup
1. Clone the repository.
2. Create a virtual environment: `python -m venv .venv`
3. Activate it: `source .venv/bin/activate` (or `.venv\Scripts\activate` on Windows)
4. Install dependencies: `pip install -r requirements.txt`
5. Copy `.env.example` to `.env` and fill in your keys.

## Running Locally

**Start Backend (FastAPI):**
```bash
uvicorn backend.app.main:app --reload --port 8000
```

**Start Frontend (Streamlit):**
```bash
streamlit run frontend/app.py
```

## Docker Deployment
```bash
docker-compose up --build
```

## Testing
```bash
pytest tests/
```

## Project Roadmap
1. Core Architecture Setup (Completed)
2. FastAPI & Streamlit Foundation (Completed)
3. Google ADK Integration
4. Specialized Agents Implementation
5. MCP Integrations (VirusTotal, MITRE)
6. Report Generation Pipeline

## Folder Structure
- `backend/` - FastAPI application, Agents, Config, Services.
- `frontend/` - Streamlit application and UI components.
- `docs/` - Architecture and design documentation.
- `tests/` - Pytest suites.
- `scripts/` - Utilities and dev tools.
- `logs/` - Application runtime logs.
