import axios from 'axios';
import { query } from '../db/client';
import type { AnalyzeRequest, AnalyzeResponse, LogType, Severity } from '../types';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://ai-service:8000';

/**
 * Send logs to the FastAPI AI service for analysis.
 * Stores the result in the analysis table.
 */
export async function analyzeFailure(
  deploymentId: string,
  logs: string,
  logType: LogType
): Promise<AnalyzeResponse | null> {
  try {
    console.log(`[AI] Requesting failure analysis for deployment ${deploymentId}...`);

    const payload: AnalyzeRequest = {
      deployment_id: deploymentId,
      logs,
      log_type: logType,
    };

    const response = await axios.post<AnalyzeResponse>(
      `${AI_SERVICE_URL}/analyze`,
      payload,
      { timeout: 30_000 }
    );

    const { root_cause, severity, suggested_fix } = response.data;

    // Persist analysis result
    await query(
      `INSERT INTO analysis (deployment_id, root_cause, severity, suggested_fix, raw_response)
       VALUES ($1, $2, $3, $4, $5)`,
      [deploymentId, root_cause, severity, suggested_fix, response.data]
    );

    console.log(`[AI] Analysis stored for deployment ${deploymentId} — severity: ${severity}`);

    return response.data;
  } catch (err: any) {
    const errorMsg = err?.response?.data?.detail || err.message || 'Unknown AI service error';
    console.error(`[AI] Analysis failed for deployment ${deploymentId}: ${errorMsg}`);

    // Store a fallback analysis so the deployment record isn't left without one
    try {
      await query(
        `INSERT INTO analysis (deployment_id, root_cause, severity, suggested_fix, raw_response)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          deploymentId,
          'AI analysis service unavailable or returned an error.',
          'medium' as Severity,
          `Please check the logs manually. Error: ${errorMsg}`,
          { error: errorMsg },
        ]
      );
    } catch (dbErr) {
      console.error('[AI] Failed to store fallback analysis:', dbErr);
    }

    return null;
  }
}
