import logging
from fastapi import APIRouter, HTTPException
from app.models.schemas import AnalyzeRequest, AnalyzeResponse
from app.services.groq_client import analyze_logs

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_deployment_logs(request: AnalyzeRequest) -> AnalyzeResponse:
    """
    Analyze deployment failure logs using Groq LLM.
    
    - **deployment_id**: UUID of the deployment that failed
    - **logs**: Raw build or runtime log output
    - **log_type**: Type of logs — "build", "runtime", or "error"
    
    Returns structured analysis with root_cause, severity, and suggested_fix.
    """
    logger.info(
        f"Analysis request for deployment {request.deployment_id} "
        f"({request.log_type} logs, {len(request.logs)} chars)"
    )

    if not request.logs.strip():
        raise HTTPException(
            status_code=422,
            detail="Logs cannot be empty — no content to analyze"
        )

    try:
        result = analyze_logs(logs=request.logs, log_type=request.log_type)
    except ValueError as e:
        logger.error(f"Analysis failed for {request.deployment_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        logger.exception(f"Unexpected error during analysis for {request.deployment_id}: {e}")
        raise HTTPException(status_code=500, detail="Internal analysis error")

    logger.info(
        f"Analysis complete for {request.deployment_id}: "
        f"severity={result.severity}"
    )

    return AnalyzeResponse(
        deployment_id=request.deployment_id,
        root_cause=result.root_cause,
        severity=result.severity,
        suggested_fix=result.suggested_fix,
    )
