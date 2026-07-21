import { createHash } from 'crypto';
import { SemanticSnapshot } from './types';

export interface PageFingerprint {
  hash: string;
  urlPattern: string;
  title: string;
  headings: string[];
  formFields: string[];
  buttonLabels: string[];
  navLabels: string[];
}

const MAX_SIGNATURE_ITEMS = 12;

/**
 * Builds a stable, content-based fingerprint of a page directly from the
 * SemanticSnapshot already captured by DOMEngine - no extra DOM traversal.
 * Two pages with the same fingerprint hash (or a high similarity score) are
 * treated as "the same kind of page", which lets a prior healing on one be
 * reused on the other without asking the LLM again.
 */
export class PageFingerprintEngine {
  public generate(snapshot: SemanticSnapshot): PageFingerprint {
    const urlPattern = this.extractUrlPattern(snapshot.url);
    const title = (snapshot.title || '').trim().toLowerCase();

    const headings = this.uniqueNormalized(
      snapshot.elements.filter(el => /^h[1-3]$/.test(el.tag)).map(el => el.text)
    );

    const formFields = this.uniqueNormalized(
      snapshot.elements
        .filter(el => el.tag === 'input' || el.tag === 'select' || el.tag === 'textarea')
        .map(el => `${el.tag}:${el.type || ''}:${el.name || el.placeholder || ''}`)
    );

    const buttonLabels = this.uniqueNormalized(
      snapshot.elements.filter(el => el.tag === 'button' || el.role === 'button').map(el => el.text)
    );

    // dom-engine doesn't tag <nav> landmarks explicitly yet, so anchors stand in
    // as a practical approximation of navigation items.
    const navLabels = this.uniqueNormalized(
      snapshot.elements.filter(el => el.tag === 'a').map(el => el.text)
    );

    const signature = JSON.stringify({ urlPattern, headings, formFields, buttonLabels, navLabels });
    const hash = createHash('sha256').update(signature).digest('hex').slice(0, 24);

    return { hash, urlPattern, title, headings, formFields, buttonLabels, navLabels };
  }

  /** 0..1 similarity between two fingerprints - weighted Jaccard across each signature dimension. */
  public similarity(a: PageFingerprint, b: PageFingerprint): number {
    if (a.hash === b.hash) return 1;
    const urlScore = a.urlPattern === b.urlPattern ? 1 : 0;
    const headingScore = this.jaccard(a.headings, b.headings);
    const formScore = this.jaccard(a.formFields, b.formFields);
    const buttonScore = this.jaccard(a.buttonLabels, b.buttonLabels);
    const navScore = this.jaccard(a.navLabels, b.navLabels);
    return urlScore * 0.3 + headingScore * 0.25 + formScore * 0.2 + buttonScore * 0.15 + navScore * 0.1;
  }

  private extractUrlPattern(url: string): string {
    try {
      const parsed = new URL(url);
      const segments = parsed.pathname
        .split('/')
        .filter(Boolean)
        .map(seg => (/^[0-9a-f-]{6,}$/i.test(seg) || /^\d+$/.test(seg)) ? ':id' : seg);
      return `${parsed.hostname}/${segments.join('/')}`;
    } catch {
      return url;
    }
  }

  private uniqueNormalized(items: Array<string | null | undefined>): string[] {
    const seen = new Set<string>();
    for (const raw of items) {
      const norm = (raw || '').trim().toLowerCase().replace(/\s+/g, ' ');
      if (norm && norm.length <= 60) seen.add(norm);
      if (seen.size >= MAX_SIGNATURE_ITEMS) break;
    }
    return Array.from(seen).sort();
  }

  private jaccard(a: string[], b: string[]): number {
    if (a.length === 0 && b.length === 0) return 1;
    const setA = new Set(a);
    const setB = new Set(b);
    let intersection = 0;
    for (const item of setA) if (setB.has(item)) intersection++;
    const union = new Set([...setA, ...setB]).size;
    return union === 0 ? 0 : intersection / union;
  }
}
