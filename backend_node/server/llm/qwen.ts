import { z } from 'zod';
import { cleanJsonResponse } from '../utils/jsonParse.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load dotenv relative to this file's position (server/llm/qwen.ts -> ../../.env)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const OLLAMA_HOST = process.env.OLLAMA_HOST ?? 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? 'qwen2.5-coder:7b';

/**
 * Sends a generate request to the local Ollama model.
 */
export async function qwenGenerate(systemPrompt: string, userMessage: string): Promise<string> {
  const res = await fetch(`${OLLAMA_HOST}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      system: systemPrompt,
      prompt: userMessage,
      stream: false,
    }),
  });

  if (!res.ok) {
    throw new Error(`Ollama error: ${res.status} ${res.statusText}`);
  }

  const data = (await res.json()) as { response: string };
  return data.response;
}

/**
 * Sends a request to Ollama and parses/validates the response according to a Zod schema.
 */
export async function qwenJson<T>(systemPrompt: string, userMessage: string, schema: z.ZodType<T>): Promise<T> {
  const raw = await qwenGenerate(systemPrompt, userMessage);
  const cleaned = cleanJsonResponse(raw);
  const parsed = JSON.parse(cleaned);
  return schema.parse(parsed);
}
