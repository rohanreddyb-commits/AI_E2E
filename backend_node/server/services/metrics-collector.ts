import db from '../db/postgres.js';

interface MetricData {
  attempts: number;
  successes: number;
  totalDuration: number;
  avgConfidence: number;
  lastUpdate: number;
}

export class MetricsCollector {
  private static instance: MetricsCollector;
  private metrics: Map<string, MetricData> = new Map();
  private readonly FLUSH_INTERVAL = 60000; // 1 minute
  private flushTimer: NodeJS.Timeout | null = null;
  
  static getInstance(): MetricsCollector {
    if (!MetricsCollector.instance) {
      MetricsCollector.instance = new MetricsCollector();
    }
    return MetricsCollector.instance;
  }
  
  constructor() {
    this.startAutoFlush();
  }
  
  private startAutoFlush() {
    this.flushTimer = setInterval(() => {
      this.flushMetrics();
    }, this.FLUSH_INTERVAL);
  }
  
  recordHealingAttempt(data: {
    selector: string;
    success: boolean;
    method: string;
    projectId: string;
    runId: string;
    duration: number;
    confidenceScore?: number;
  }) {
    const key = `healing_${data.method}`;
    const metric = this.metrics.get(key) || {
      attempts: 0,
      successes: 0,
      totalDuration: 0,
      avgConfidence: 0,
      lastUpdate: Date.now()
    };
    
    metric.attempts++;
    if (data.success) metric.successes++;
    metric.totalDuration += data.duration;
    metric.avgConfidence = metric.avgConfidence + 
      ((data.confidenceScore || 0) - metric.avgConfidence) / metric.attempts;
    metric.lastUpdate = Date.now();
    
    this.metrics.set(key, metric);
    
    // Store individual attempt in database
    this.persistHealingAttempt(data);
  }
  
  private async persistHealingAttempt(data: any) {
    try {
      await db.prepare(`
        INSERT INTO healing_metrics (
          id, project_id, run_id, selector, success, 
          method, duration, confidence_score, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `heal_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        data.projectId || 'global',
        data.runId,
        data.selector,
        data.success ? 1 : 0,
        data.method,
        data.duration,
        data.confidenceScore || null,
        new Date().toISOString()
      );
    } catch (error) {
      console.error('[Metrics] Failed to persist healing attempt:', error);
    }
  }
  
  async flushMetrics() {
    if (this.metrics.size === 0) return;
    
    const snapshot = new Map(this.metrics);
    this.metrics.clear();
    
    // Store aggregated metrics
    for (const [key, data] of snapshot) {
      try {
        await db.prepare(`
          INSERT INTO aggregated_metrics (
            metric_key, attempts, successes, success_rate,
            avg_duration, avg_confidence, timestamp
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(
          key,
          data.attempts,
          data.successes,
          data.successes / data.attempts,
          data.totalDuration / data.attempts,
          data.avgConfidence,
          new Date().toISOString()
        );
      } catch (error) {
        console.error('[Metrics] Failed to flush metric:', error);
      }
    }
  }
  
  getStats() {
    const stats: any = {
      healing: {},
      timestamp: new Date().toISOString()
    };
    
    for (const [key, data] of this.metrics) {
      stats.healing[key] = {
        attempts: data.attempts,
        successes: data.successes,
        successRate: data.attempts > 0 ? data.successes / data.attempts : 0,
        avgDuration: data.attempts > 0 ? data.totalDuration / data.attempts : 0,
        avgConfidence: data.avgConfidence
      };
    }
    
    return stats;
  }
  
  shutdown() {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
    this.flushMetrics();
  }
}

export const metrics = MetricsCollector.getInstance();
