from pydantic import BaseModel
from typing import Literal, Optional, Any


class AnalyzeRequest(BaseModel):
    deployment_id: str
    logs: str
    log_type: Literal["build", "runtime", "error"] = "build"


class AnalysisResult(BaseModel):
    root_cause: str
    severity: Literal["low", "medium", "high", "critical"]
    suggested_fix: str


class AnalyzeResponse(BaseModel):
    deployment_id: str
    root_cause: str
    severity: Literal["low", "medium", "high", "critical"]
    suggested_fix: str
