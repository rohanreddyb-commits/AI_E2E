import { BusinessIntent } from '../core/types';
import { PageFingerprint } from '../core/fingerprint-engine';
import { healWarn } from '../core/logger';
import db from '../../../db/sqlite';

export interface HistoricalMatch {
  healedSelector: string;
  score: number;
  method: 'exact' | 'similar';
}

const MIN_SIMILAR_SCORE = 0.4;
const CANDIDATE_LOOKBACK_LIMIT = 50;
const RECENCY_HALF_LIFE_DAYS = 7;

/**
 * Historical cache lookup, upgraded from exact-selector-only matching to
 * also recognize "we healed something like this before" via page fingerprint
 * and intent similarity - so a selector that only *slightly* differs (or a
 * near-identical page under a different URL) can still short-circuit the LLM.
 */
export class HistoricalHealingStore {
  public async findBestMatch(
    projectId: string,
    failedSelector: string,
    intent: BusinessIntent,
    fingerprint: PageFingerprint
  ): Promise<HistoricalMatch | null> {
    try {
      const exact = await db.prepare(`
        SELECT healed_selector FROM healed_selectors_history
        WHERE project_id = ? AND original_selector = ? AND success_count > fail_count
        ORDER BY (success_count - fail_count) DESC, updated_at DESC
      `).get(projectId, failedSelector) as any;

      if (exact && exact.healed_selector) {
        if (!exact.healed_selector.includes('headlineContainer') && !exact.healed_selector.includes('Shop the')) {
          if (this.isSemanticMismatch(failedSelector, exact.healed_selector, intent)) {
            healWarn('Cache', {}, `🚫 Rejecting historical exact match "${exact.healed_selector}" for "${failedSelector}": Semantic type mismatch (button/action mapped to link 'A').`);
            await this.recordHistoricalFailure(projectId, failedSelector, exact.healed_selector);
          } else {
            return { healedSelector: exact.healed_selector, score: 1, method: 'exact' };
          }
        }
      }

      const similarPool = await db.prepare(`
        SELECT healed_selector, intent_target_type, success_count, fail_count, updated_at
        FROM healed_selectors_history
        WHERE project_id = ? AND success_count > fail_count
          AND (fingerprint_hash = ? OR intent_target_type = ?)
        ORDER BY updated_at DESC
        LIMIT ?
      `).all(projectId, fingerprint.hash, intent.targetType, CANDIDATE_LOOKBACK_LIMIT) as any[];

      if (!similarPool || similarPool.length === 0) return null;

      let best: HistoricalMatch | null = null;
      for (const row of similarPool) {
        if (this.isSemanticMismatch(failedSelector, row.healed_selector, intent)) {
          continue;
        }

        const successRate = row.success_count / Math.max(1, row.success_count + row.fail_count);
        const ageDays = Math.max(0, (Date.now() - new Date(row.updated_at).getTime()) / (1000 * 60 * 60 * 24));
        const recencyScore = 1 / (1 + ageDays / RECENCY_HALF_LIFE_DAYS);
        const intentScore = this.intentSimilarity(row.intent_target_type, intent.targetType);

        // Rank by success count, recency, and intent similarity, in that priority order.
        const combined = successRate * 0.5 + recencyScore * 0.2 + intentScore * 0.3;
        if (combined >= MIN_SIMILAR_SCORE && (!best || combined > best.score)) {
          best = { healedSelector: row.healed_selector, score: combined, method: 'similar' };
        }
      }
      return best;
    } catch (err: any) {
      healWarn('Cache', {}, `Historical similarity lookup failed: ${err.message}`);
      return null;
    }
  }

  public async recordHistoricalFailure(projectId: string, originalSelector: string, healedSelector: string): Promise<void> {
    try {
      await db.prepare(`
        UPDATE healed_selectors_history
        SET fail_count = fail_count + 1, confidence_score = MAX(0, confidence_score - 0.2), updated_at = CURRENT_TIMESTAMP
        WHERE project_id = ? AND original_selector = ? AND healed_selector = ?
      `).run(projectId, originalSelector, healedSelector);
    } catch (err: any) {
      healWarn('Cache', {}, `Failed to record historical failure: ${err.message}`);
    }
  }

  private isSemanticMismatch(originalSelector: string, healedSelector: string, intent: BusinessIntent): boolean {
    const isOriginalActionable = /button|btn|submit|input|add-to-cart|add_to_cart/i.test(originalSelector) ||
      (intent.action && ['CLICK', 'INPUT', 'SELECT'].includes(intent.action) && intent.action !== 'NAVIGATE');
    const isHealedLink = /^a[#.\[]/i.test(healedSelector.trim()) ||
      /\b(nav-cart|nav-logo|header-link|nav-link)\b/i.test(healedSelector) ||
      healedSelector.includes('/a[');

    return isOriginalActionable && isHealedLink && intent.action !== 'NAVIGATE';
  }

  private intentSimilarity(a: string | null | undefined, b: string | null | undefined): number {
    if (!a || !b) return 0;
    if (a === b) return 1;
    const wordsA = new Set(a.toLowerCase().split('_'));
    const wordsB = new Set(b.toLowerCase().split('_'));
    let overlap = 0;
    for (const w of wordsA) if (wordsB.has(w)) overlap++;
    const union = new Set([...wordsA, ...wordsB]).size;
    return union === 0 ? 0 : overlap / union;
  }
}

