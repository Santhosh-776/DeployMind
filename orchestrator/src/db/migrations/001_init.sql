-- DeployMind Database Schema
-- Run automatically by PostgreSQL docker-entrypoint-initdb.d on first start

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── Deployments ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS deployments (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  commit_hash   VARCHAR(40),
  status        VARCHAR(20) NOT NULL DEFAULT 'pending',  -- pending|running|success|failed
  started_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at   TIMESTAMPTZ,
  duration_ms   INTEGER,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_deployments_status     ON deployments(status);
CREATE INDEX IF NOT EXISTS idx_deployments_started_at ON deployments(started_at DESC);

-- ─── Logs ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS logs (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  deployment_id   UUID        NOT NULL REFERENCES deployments(id) ON DELETE CASCADE,
  type            VARCHAR(20) NOT NULL,  -- build|runtime|error
  content         TEXT        NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_logs_deployment_id ON logs(deployment_id);

-- ─── Analysis ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS analysis (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  deployment_id   UUID        NOT NULL REFERENCES deployments(id) ON DELETE CASCADE,
  root_cause      TEXT,
  severity        VARCHAR(20),  -- low|medium|high|critical
  suggested_fix   TEXT,
  raw_response    JSONB,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analysis_deployment_id ON analysis(deployment_id);
