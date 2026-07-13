import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const nvidiaOpenAI = new OpenAI({
  apiKey: process.env.NVIDIA_API_KEY || '',
  baseURL: 'https://integrate.api.nvidia.com/v1',
});
const ollamaOpenAI = new OpenAI({
  apiKey: 'ollama',
  baseURL: process.env.OLLAMA_HOST ? `${process.env.OLLAMA_HOST}/v1` : 'http://localhost:11434/v1',
});

let useNvidia = true;
let lastNvidiaFailureTime = 0;
const NVIDIA_BLACKLIST_DURATION = 5 * 60 * 1000; // 5 minutes

async function callOllamaFallback(messages: any[], requireJson: boolean): Promise<string> {
  try {
    const ollamaModel = process.env.OLLAMA_MODEL || 'qwen2.5:latest';
    console.log(`[AI] Calling Ollama (${ollamaModel})...`);
    const completion = await ollamaOpenAI.chat.completions.create({
      model: ollamaModel,
      messages,
      temperature: 0.1,
      response_format: requireJson ? { type: 'json_object' } : undefined
    }, {
      timeout: 90000
    });
    
    let content = completion.choices[0]?.message?.content || '';
    if (requireJson) {
      content = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    }
    return content;
  } catch (ollamaErr: any) {
    console.error('[AI] Ollama fallback also failed:', ollamaErr.message);
    throw ollamaErr;
  }
}

/**
 * Executes a chat completion with a fallback to Ollama.
 * Uses NVIDIA GLM-5.2 as the primary model.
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

  const now = Date.now();
  const isNvidiaEnabled = useNvidia && (now - lastNvidiaFailureTime > NVIDIA_BLACKLIST_DURATION);
  const envDisabled = process.env.NVIDIA_DISABLED === 'true';
  const hasKey = Boolean(process.env.NVIDIA_API_KEY && process.env.NVIDIA_API_KEY.trim() !== '');

  if (isNvidiaEnabled && hasKey && !envDisabled) {
    try {
      const targetModel = process.env.NVIDIA_MODEL || 'meta/llama-3.1-8b-instruct';
      console.log(`[AI] Attempting completion with NVIDIA model (${targetModel})...`);
      const controller = new AbortController();
      const timeoutMs = Number(process.env.NVIDIA_TIMEOUT_MS || '10000');
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
      console.log(`[AI] Dispatching NVIDIA API request (model: ${targetModel}, timeout: ${timeoutMs}ms)`);

      const response = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.NVIDIA_API_KEY || ''}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: targetModel,
          messages,
          temperature: 0.1,
          top_p: 1,
          max_tokens: 4096,
          seed: 42,
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`NVIDIA API error: ${response.status} ${errText}`);
      }

      const completion = await response.json() as any;
      let content = completion.choices?.[0]?.message?.content || '';
      
      // Clean markdown if JSON is required but not strictly enforced by the API
      if (requireJson) {
          content = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
          // Just test parsing it to make sure it's valid, if not, let it throw so it falls back
          JSON.parse(content); 
      }

      return content;
    } catch (err: any) {
      console.warn('[AI] NVIDIA API failed, blacklisting for 5 mins. Falling back to Ollama...', err.message);
      useNvidia = false;
      lastNvidiaFailureTime = Date.now();
      
      return await callOllamaFallback(messages, requireJson);
    }
  } else {
    console.log('[AI] NVIDIA API is disabled or blacklisted. Calling Ollama directly...');
    return await callOllamaFallback(messages, requireJson);
  }
}
