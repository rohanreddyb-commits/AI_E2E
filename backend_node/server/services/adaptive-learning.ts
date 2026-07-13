import db from '../db/postgres.js';

interface HealingPattern {
  id: string;
  projectId: string;
  originalSelector: string;
  healedSelector: string;
  urlPattern: string;
  actionType: string;
  stepDescription: string;
  confidenceScore: number;
  successCount: number;
  failCount: number;
  lastUsed: Date;
}

export class AdaptiveLearningService {
  private cache: Map<string, HealingPattern[]> = new Map();
  private readonly CACHE_TTL = 3600000; // 1 hour
  private readonly MIN_CONFIDENCE = 0.6;
  
  async learnFromSuccess(data: {
    projectId: string;
    originalSelector: string;
    healedSelector: string;
    actionType: string;
    stepDescription: string;
    url: string;
    confidenceScore: number;
    page: any;
  }) {
    try {
      const pattern: HealingPattern = {
        id: `heal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        projectId: data.projectId,
        originalSelector: data.originalSelector,
        healedSelector: data.healedSelector,
        urlPattern: this.extractUrlPattern(data.url),
        actionType: data.actionType,
        stepDescription: data.stepDescription,
        confidenceScore: data.confidenceScore || 0.8,
        successCount: 1,
        failCount: 0,
        lastUsed: new Date()
      };
      
      // Store in database
      await db.prepare(`
        INSERT INTO healed_selectors_history (
          id, project_id, original_selector, healed_selector, 
          url_pattern, action_type, step_description, confidence_score,
          success_count, fail_count, last_used
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        pattern.id,
        pattern.projectId,
        pattern.originalSelector,
        pattern.healedSelector,
        pattern.urlPattern,
        pattern.actionType,
        pattern.stepDescription,
        pattern.confidenceScore,
        pattern.successCount,
        pattern.failCount,
        pattern.lastUsed.toISOString()
      );
      
      // Update cache
      const key = this.generateKey(data);
      const existing = this.cache.get(key) || [];
      existing.push(pattern);
      this.cache.set(key, existing.slice(-20)); // Keep only last 20 patterns
      
    } catch (error) {
      console.error('[AdaptiveLearning] Failed to learn pattern:', error);
    }
  }
  
  async predictHealing(data: {
    projectId: string;
    originalSelector: string;
    actionType: string;
    stepDescription: string;
    url: string;
  }): Promise<string | null> {
    try {
      const key = this.generateKey(data);
      
      // Check cache first
      let patterns = this.cache.get(key);
      
      // If not in cache, query database
      if (!patterns) {
        const dbPatterns = await db.prepare(`
          SELECT * FROM healed_selectors_history 
          WHERE project_id = ? 
            AND original_selector = ? 
            AND action_type = ?
            AND success_count > fail_count
            AND confidence_score >= ?
          ORDER BY (success_count - fail_count) DESC, last_used DESC
          LIMIT 5
        `).all(data.projectId, data.originalSelector, data.actionType, this.MIN_CONFIDENCE);
        
        patterns = dbPatterns as any[];
        this.cache.set(key, patterns);
      }
      
      if (patterns.length === 0) return null;
      
      // Return the best match
      const bestPattern = patterns[0];
      return bestPattern.healed_selector || bestPattern.healedSelector;
      
    } catch (error) {
      console.error('[AdaptiveLearning] Failed to predict healing:', error);
      return null;
    }
  }
  
  private generateKey(data: { originalSelector: string; actionType: string; projectId?: string }): string {
    return `${data.projectId || 'global'}_${data.originalSelector}_${data.actionType}`;
  }
  
  private extractUrlPattern(url: string): string {
    try {
      const parsed = new URL(url);
      return parsed.hostname + parsed.pathname.split('/').slice(0, 3).join('/');
    } catch {
      return url;
    }
  }
}

export const adaptiveLearning = new AdaptiveLearningService();
