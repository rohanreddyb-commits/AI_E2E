import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const ollamaOpenAI = new OpenAI({
  apiKey: 'ollama',
  baseURL: process.env.OLLAMA_HOST ? `${process.env.OLLAMA_HOST}/v1` : 'http://localhost:11434/v1',
  // Retrying a stalled local-model call just multiplies the wait (each retry re-waits the
  // full timeout) without making CPU-bound inference any faster - the SDK's default of 2
  // retries turned a single 90s timeout into an effectively ~270s hang before ever erroring.
  maxRetries: 0,
});

/**
 * Executes a chat completion against the local Ollama model.
 */
export async function generateCompletion(systemPrompt: string, userMessage: string, requireJson = true) {
  if (process.env.MOCK_AI_RESPONSE) {
    if (process.env.MOCK_AI_DELAY_MS) {
       await new Promise(r => setTimeout(r, Number(process.env.MOCK_AI_DELAY_MS)));
    }
    return process.env.MOCK_AI_RESPONSE;
  }

  const messages: any[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userMessage }
  ];

  const ollamaModel = process.env.OLLAMA_MODEL || 'llama3.2:3b';
  const timeoutMs = Number(process.env.OLLAMA_TIMEOUT_MS || '90000');
  const startedAt = Date.now();
  console.log(`[AI] Calling Ollama (${ollamaModel})... (timeout=${timeoutMs}ms)`);

  try {
    const completion = await ollamaOpenAI.chat.completions.create({
      model: ollamaModel,
      messages,
      temperature: 0.1,
      response_format: requireJson ? { type: 'json_object' } : undefined
    }, {
      timeout: timeoutMs
    });

    console.log(`[AI] Ollama responded in ${Date.now() - startedAt}ms`);
    let content = completion.choices[0]?.message?.content || '';
    if (requireJson) {
      content = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    }
    return content;
  } catch (err: any) {
    console.error(`[AI] Ollama call failed after ${Date.now() - startedAt}ms:`, err.message);
    throw err;
  }
}
