import fs from 'fs';
import path from 'path';

export interface HealedLocatorEntry {
  originalSelector: string;
  healedSelector: string;
  healedXPath?: string;
  confidence: number;
  verificationMethod?: string;
  updatedAt: string;
  originalTag?: string;
  healedTag?: string;
  actionType?: string;
}

export class HeallocatorCache {
  private cachePath: string;
  private cache: Record<string, HealedLocatorEntry> = {};

  constructor(customPath?: string) {
    this.cachePath = customPath || process.env.HEALLOCATOR_CACHE_PATH || path.resolve(process.cwd(), 'heallocator.json');
    this.loadCache();
  }

  private loadCache(): void {
    try {
      if (fs.existsSync(this.cachePath)) {
        const raw = fs.readFileSync(this.cachePath, 'utf8');
        const parsed = JSON.parse(raw);
        this.cache = parsed.selectors || {};
      } else {
        this.cache = {};
      }
    } catch (err) {
      console.warn(`[HeallocatorCache] Failed to load cache from ${this.cachePath}:`, err);
      this.cache = {};
    }
  }

  public get(originalSelector: string, intentContext?: { action?: string; targetType?: string }): HealedLocatorEntry | null {
    if (!originalSelector) return null;
    const entry = this.cache[originalSelector] || null;
    if (!entry || !entry.healedSelector) return null;

    // Reject known problematic or junk selectors
    if (entry.healedSelector.includes('headlineContainer') || entry.healedSelector.includes('Shop the')) {
      this.evict(originalSelector);
      return null;
    }

    // STRICT HEALING CACHE VALIDATION (Semantic Type Alignment Check)
    if (intentContext) {
      const isOriginalActionable = /button|btn|submit|input|add-to-cart|add_to_cart/i.test(originalSelector) ||
        (intentContext.action && ['CLICK', 'INPUT', 'SELECT'].includes(intentContext.action) && intentContext.action !== 'NAVIGATE');
      const isCachedLink = /^a[#.\[]/i.test(entry.healedSelector.trim()) ||
        /\b(nav-cart|nav-logo|header-link|nav-link)\b/i.test(entry.healedSelector);

      if (isOriginalActionable && isCachedLink && intentContext.action !== 'NAVIGATE') {
        console.warn(`[HeallocatorCache] 🚫 Evicting cached selector "${entry.healedSelector}" for "${originalSelector}": Semantic type mismatch (action trigger mapped to navigation link 'A').`);
        this.evict(originalSelector);
        return null;
      }
    }

    return entry;
  }

  public evict(originalSelector: string): void {
    if (!originalSelector) return;
    if (this.cache[originalSelector]) {
      delete this.cache[originalSelector];
      this.saveCache();
      console.log(`[HeallocatorCache] Evicted entry for selector: "${originalSelector}"`);
    }
  }

  public set(originalSelector: string, entry: Omit<HealedLocatorEntry, 'originalSelector' | 'updatedAt'>): void {
    if (!originalSelector) return;
    const fullEntry: HealedLocatorEntry = {
      originalSelector,
      ...entry,
      updatedAt: new Date().toISOString()
    };

    this.cache[originalSelector] = fullEntry;
    this.saveCache();
  }

  private saveCache(): void {
    try {
      const data = {
        version: '1.0',
        updatedAt: new Date().toISOString(),
        totalCachedSelectors: Object.keys(this.cache).length,
        selectors: this.cache
      };
      fs.writeFileSync(this.cachePath, JSON.stringify(data, null, 2), 'utf8');
    } catch (err) {
      console.error(`[HeallocatorCache] Failed to save cache to ${this.cachePath}:`, err);
    }
  }
}

export const heallocatorCache = new HeallocatorCache();

