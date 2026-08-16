import os
import json
import logging
from groq import Groq
from app.models.schemas import AnalysisResult

logger = logging.getLogger(__name__)

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

# Enforce JSON-only output via Groq's response_format
SYSTEM_PROMPT = """You are a senior DevOps engineer and expert at diagnosing Docker deployment failures.

Analyze the provided deployment logs and respond with ONLY a valid JSON object using exactly these keys:
- "root_cause": A clear, concise explanation of what caused the failure (1-3 sentences)
- "severity": One of exactly: "low", "medium", "high", or "critical"
  - low: minor issue, easily fixed, no service impact
  - medium: notable issue, requires attention but workaround exists  
  - high: significant failure, service impacted
  - critical: total failure, security risk, or data loss possible
- "suggested_fix": Step-by-step actionable instructions to resolve the issue. Use integer step numbers ONLY (e.g. "1. Do this\n2. Do that"). Do NOT use decimal numbers like "1.0" or "2.0".

Do NOT include any markdown, code blocks, or text outside the JSON object."""

USER_PROMPT_TEMPLATE = """Deployment log type: {log_type}

=== LOGS START ===
{logs}
=== LOGS END ===

Analyze these logs and return your structured JSON diagnosis."""


def analyze_logs(logs: str, log_type: str) -> AnalysisResult:
    """
    Send deployment logs to Groq's llama-3.3-70b-versatile and return structured analysis.
    Raises ValueError if the API key is missing or response cannot be parsed.
    """
    if not GROQ_API_KEY:
        raise ValueError("GROQ_API_KEY environment variable is not set")

    client = Groq(api_key=GROQ_API_KEY)

    # Truncate logs to stay within context limits (~8k chars)
    truncated_logs = logs[-8000:] if len(logs) > 8000 else logs
    if len(logs) > 8000:
        truncated_logs = "[...logs truncated to last 8000 chars...]\n" + truncated_logs

    user_message = USER_PROMPT_TEMPLATE.format(
        log_type=log_type,
        logs=truncated_logs,
    )

    logger.info(f"Sending {len(truncated_logs)} chars of logs to Groq model: {GROQ_MODEL}")

    response = client.chat.completions.create(
        model=GROQ_MODEL,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_message},
        ],
        response_format={"type": "json_object"},
        temperature=0.2,      # Low temperature for consistent structured output
        max_tokens=1024,
    )

    raw_content = response.choices[0].message.content or ""
    logger.info(f"Groq response received ({len(raw_content)} chars)")

    try:
        parsed = json.loads(raw_content)
    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse Groq response as JSON: {raw_content}")
        raise ValueError(f"Groq returned invalid JSON: {e}")

    # Validate required fields and normalize
    root_cause = parsed.get("root_cause", "Unable to determine root cause from logs.")
    severity = parsed.get("severity", "medium")
    suggested_fix = parsed.get("suggested_fix", "Please review the logs manually.")

    if isinstance(suggested_fix, list):
        suggested_fix = "\n".join(str(step) for step in suggested_fix)
    elif not isinstance(suggested_fix, str):
        suggested_fix = str(suggested_fix)

    # Ensure severity is a valid enum value
    valid_severities = {"low", "medium", "high", "critical"}
    if severity not in valid_severities:
        logger.warning(f"Invalid severity '{severity}' from Groq — defaulting to 'medium'")
        severity = "medium"

    return AnalysisResult(
        root_cause=root_cause,
        severity=severity,
        suggested_fix=suggested_fix,
    )
