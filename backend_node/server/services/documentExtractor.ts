import fs from 'fs/promises';

export interface ExtractionResult {
  text: string;
  charCount: number;
}

const EXTRACTORS: Record<string, (buffer: Buffer) => Promise<string>> = {
  'application/pdf': async (buffer) => {
    const { PDFParse } = await import('pdf-parse');
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      return result.text;
    } finally {
      await parser.destroy();
    }
  },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': async (buffer) => {
    const mammoth = await import('mammoth');
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  },
  'text/plain': async (buffer) => buffer.toString('utf-8'),
  'text/markdown': async (buffer) => buffer.toString('utf-8')
};

const EXTENSION_MIME_FALLBACK: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.txt': 'text/plain',
  '.md': 'text/markdown'
};

export function resolveMimeType(originalFilename: string, mimeType: string | undefined): string {
  if (mimeType && EXTRACTORS[mimeType]) return mimeType;
  const ext = originalFilename.slice(originalFilename.lastIndexOf('.')).toLowerCase();
  return EXTENSION_MIME_FALLBACK[ext] ?? mimeType ?? 'application/octet-stream';
}

export function isSupportedDocument(mimeType: string): boolean {
  return mimeType in EXTRACTORS;
}

/**
 * Extracts plain text from an uploaded requirement document. Supported formats:
 * PDF, DOCX, plain text, Markdown. Throws if the format is unsupported or the
 * file is unreadable/corrupt — callers must record the failure, not swallow it,
 * so the ingestion audit trail (document_uploads.extraction_status) stays honest.
 */
export async function extractDocumentText(filePath: string, mimeType: string): Promise<ExtractionResult> {
  const extractor = EXTRACTORS[mimeType];
  if (!extractor) {
    throw new Error(`Unsupported document type for extraction: ${mimeType}`);
  }
  const buffer = await fs.readFile(filePath);
  const text = (await extractor(buffer)).trim();
  return { text, charCount: text.length };
}
