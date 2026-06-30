# DeployMind 🚀

> AI-Powered Deployment Automation Platform — automates Docker-based deployments, collects build/runtime logs, and uses an LLM to analyze failures, identify root causes, and suggest fixes.

## Architecture

```
orchestrator/    Express + TypeScript — deployment orchestration API
ai-service/      FastAPI + Groq — AI failure analysis service
dashboard/       Next.js App Router — deployment monitoring dashboard
target-app/      Sample app that gets deployed by the platform
nginx/           Reverse proxy config
```

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Orchestrator API | Node.js + Express + TypeScript |
| AI Analysis | Python + FastAPI + Groq (llama-3.3-70b-versatile) |
| Database | PostgreSQL 16 |
| Dashboard | Next.js 14 (App Router) |
| Containerization | Docker + Docker Compose |
| Reverse Proxy | Nginx |
| Hosting | Oracle Cloud Free Tier (Ampere A1 VM) |

## Quick Start

### Prerequisites
- Docker & Docker Compose
- A Groq API key (free at [console.groq.com](https://console.groq.com))

### Setup

```bash
# 1. Clone the repo
git clone https://github.com/youruser/DeployMind
cd DeployMind

# 2. Copy and fill in env vars
cp .env.example .env
# Edit .env — add your GROQ_API_KEY and DB credentials

# 3. Start all services
docker-compose up --build

# 4. Access:
#   Dashboard:    http://localhost:3000
#   Orchestrator: http://localhost:4000
#   AI Service:   http://localhost:8000
```

## API Endpoints

### Orchestrator (port 4000)
| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/deploy` | Trigger a deployment |
| `GET`  | `/deployments` | List all deployments |
| `GET`  | `/deployments/:id` | Get deployment details (logs + analysis) |
| `POST` | `/webhook/github` | GitHub push webhook |

### AI Service (port 8000)
| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/analyze` | Analyze deployment logs with LLM |
| `GET`  | `/health` | Health check |

## Build Phases

- **Phase 1** — PostgreSQL schema
- **Phase 2** — Express orchestrator
- **Phase 3** — FastAPI AI service
- **Phase 4** — Next.js dashboard *(design in progress)*
- **Phase 5** — Target app
- **Phase 6** — Docker Compose
- **Phase 7** — Nginx + Oracle VM deployment
- **Phase 8** — GitHub webhook integration *(stretch)*

## Database Schema

```sql
deployments  (id, commit_hash, status, started_at, finished_at, duration_ms)
logs         (id, deployment_id, type, content)
analysis     (id, deployment_id, root_cause, severity, suggested_fix, raw_response)
```
