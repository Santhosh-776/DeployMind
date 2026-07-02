import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.analyze import router as analyze_router

# ─── Logging ──────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("DeployMind AI Analysis Service starting up...")
    yield
    logger.info("DeployMind AI Analysis Service shutting down.")


# ─── App ──────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="DeployMind AI Analysis Service",
    description="Analyzes Docker deployment failures using Groq LLM (llama-3.3-70b-versatile)",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow orchestrator and dashboard to call this service
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# ─── Routes ───────────────────────────────────────────────────────────────────
app.include_router(analyze_router, tags=["Analysis"])


@app.get("/health", tags=["Health"])
async def health_check():
    return {"status": "ok", "service": "ai-analysis", "model": "llama-3.3-70b-versatile"}
