import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const ollamaOpenAI = new OpenAI({
  apiKey: 'ollama',
  baseURL: process.env.OLLAMA_HOST ? `${process.env.OLLAMA_HOST}/v1` : 'http://localhost:11434/v1',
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

  const ollamaModel = process.env.OLLAMA_MODEL || 'qwen3:4b';
  const timeoutMs = Number(process.env.OLLAMA_TIMEOUT_MS || '90000');
  console.log(`[AI] Calling Ollama (${ollamaModel})...`);

  try {
    const completion = await ollamaOpenAI.chat.completions.create({
      model: ollamaModel,
      messages,
      temperature: 0.1,
      response_format: requireJson ? { type: 'json_object' } : undefined
    }, {
      timeout: timeoutMs
    });

    let content = completion.choices[0]?.message?.content || '';
    if (requireJson) {
      content = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    }
    return content;
  } catch (err: any) {
    console.error('[AI] Ollama call failed:', err.message);
    throw err;
  }
}
