-- ==========================================
-- 1. ADD INDEXES FOR PERFORMANCE
-- ==========================================

-- Runs table indexes
CREATE INDEX IF NOT EXISTS idx_runs_project_id ON runs(project_id);
CREATE INDEX IF NOT EXISTS idx_runs_status ON runs(status);
CREATE INDEX IF NOT EXISTS idx_runs_started_at ON runs(started_at DESC);
CREATE INDEX IF NOT EXISTS idx_runs_status_started ON runs(status, started_at DESC);

-- Workflows indexes
CREATE INDEX IF NOT EXISTS idx_workflows_status ON workflows(status);
CREATE INDEX IF NOT EXISTS idx_workflows_test_case_id ON workflows(test_case_id);

-- Test case reports indexes
CREATE INDEX IF NOT EXISTS idx_test_case_reports_run_test_case_id ON test_case_reports(run_test_case_id);

-- Healed selectors history indexes
CREATE INDEX IF NOT EXISTS idx_healed_selectors_lookup 
ON healed_selectors_history(project_id, original_selector, action_type, success_count, fail_count);
CREATE INDEX IF NOT EXISTS idx_healed_selectors_confidence 
ON healed_selectors_history(confidence_score DESC) WHERE success_count > fail_count;

-- Run test cases indexes
CREATE INDEX IF NOT EXISTS idx_run_test_cases_run_id ON run_test_cases(run_id);
CREATE INDEX IF NOT EXISTS idx_run_test_cases_status ON run_test_cases(status);

-- ==========================================
-- 2. MATERIALIZED VIEW FOR DASHBOARD
-- ==========================================

DROP MATERIALIZED VIEW IF EXISTS dashboard_metrics;

CREATE MATERIALIZED VIEW dashboard_metrics AS
SELECT 
  DATE(started_at) as run_date,
  COUNT(*) as total_runs,
  COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_runs,
  COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_runs,
  COUNT(CASE WHEN status = 'running' THEN 1 END) as running_runs,
  AVG(CASE WHEN status = 'completed' AND completed_at IS NOT NULL THEN EXTRACT(EPOCH FROM (completed_at - started_at)) END) as avg_duration_seconds,
  MAX(CASE WHEN status = 'completed' AND completed_at IS NOT NULL THEN EXTRACT(EPOCH FROM (completed_at - started_at)) END) as max_duration_seconds,
  MIN(CASE WHEN status = 'completed' AND completed_at IS NOT NULL THEN EXTRACT(EPOCH FROM (completed_at - started_at)) END) as min_duration_seconds,
  (COUNT(CASE WHEN status = 'completed' THEN 1 END)::float / NULLIF(COUNT(*), 0) * 100) as success_rate
FROM runs
WHERE started_at >= NOW() - INTERVAL '30 days'
GROUP BY DATE(started_at)
ORDER BY run_date DESC;

-- Create index on materialized view
CREATE UNIQUE INDEX idx_dashboard_metrics_date ON dashboard_metrics(run_date);

-- ==========================================
-- 3. AUTO-REFRESH FUNCTION AND TRIGGER
-- ==========================================

CREATE OR REPLACE FUNCTION refresh_dashboard_metrics()
RETURNS TRIGGER AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY dashboard_metrics;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS refresh_dashboard_metrics_trigger ON runs;
CREATE TRIGGER refresh_dashboard_metrics_trigger
AFTER INSERT OR UPDATE ON runs
EXECUTE FUNCTION refresh_dashboard_metrics();

-- ==========================================
-- 4. PARTITIONING FOR HISTORICAL DATA
-- ==========================================

-- Create partitioned table for run history
CREATE TABLE runs_partitioned (
  id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  status TEXT NOT NULL,
  started_at TIMESTAMP NOT NULL,
  completed_at TIMESTAMP,
  duration_seconds INTEGER,
  error_message TEXT
) PARTITION BY RANGE (started_at);

-- Create partitions by month
CREATE TABLE runs_partitioned_2025_01 PARTITION OF runs_partitioned
FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');

CREATE TABLE runs_partitioned_2025_02 PARTITION OF runs_partitioned
FOR VALUES FROM ('2025-02-01') TO ('2025-03-01');

-- ==========================================
-- 5. ANALYZE TABLES FOR QUERY OPTIMIZATION
-- ==========================================

ANALYZE runs;
ANALYZE workflows;
ANALYZE healed_selectors_history;
ANALYZE run_test_cases;
