import fs from 'fs';
import path from 'path';

export interface HealedLocatorEntry {
  originalSelector: string;
  healedSelector: string;
  healedXPath?: string;
  confidence: number;
  verificationMethod?: string;
  updatedAt: string;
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

  public get(originalSelector: string): HealedLocatorEntry | null {
    if (!originalSelector) return null;
    const entry = this.cache[originalSelector] || null;
    if (entry && entry.healedSelector && (entry.healedSelector.includes('headlineContainer') || entry.healedSelector.includes('Shop the'))) {
      delete this.cache[originalSelector];
      this.saveCache();
      return null;
    }
    return entry;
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
