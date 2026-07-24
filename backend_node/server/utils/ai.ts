import OpenAI from 'openai';
import dotenv from 'dotenv';
import path from 'path';

// Load .env explicitly from root/backend_node path to ensure environment variables are present
dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function getNvidiaClient() {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new OpenAI({
    apiKey,
    baseURL: 'https://integrate.api.nvidia.com/v1',
    maxRetries: 1,
  });
}

function getGroqClient() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new OpenAI({
    apiKey,
    baseURL: 'https://api.groq.com/openai/v1',
    maxRetries: 1,
  });
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn('[AI] GEMINI_API_KEY is not defined in process.env');
    return null;
  }
  return new OpenAI({
    apiKey,
    baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
    maxRetries: 1,
  });
}

const ollamaOpenAI = new OpenAI({
  apiKey: 'ollama',
  baseURL: process.env.OLLAMA_HOST ? `${process.env.OLLAMA_HOST}/v1` : 'http://localhost:11434/v1',
  maxRetries: 0,
});

export async function generateCompletion(systemPrompt: string, userMessage: string, requireJson = true) {
  if (process.env.MOCK_AI_RESPONSE) {
    if (process.env.MOCK_AI_DELAY_MS) {
       await new Promise(r => setTimeout(r, Number(process.env.MOCK_AI_DELAY_MS)));
    }
    return process.env.MOCK_AI_RESPONSE;
  }

  // Ensure 'json' word is present in system prompt if response_format json_object is required
  let adjustedSystemPrompt = systemPrompt;
  if (requireJson && !adjustedSystemPrompt.toLowerCase().includes('json')) {
    adjustedSystemPrompt += '\nRespond strictly with a valid JSON object.';
  }

  const messages: any[] = [
    { role: 'system', content: adjustedSystemPrompt },
    { role: 'user', content: userMessage }
  ];

  const startedAt = Date.now();

  // 1. Try Groq if GROQ_API_KEY is provided
  const groqClient = getGroqClient();
  if (groqClient) {
    const configuredGroqModel = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
    const groqCandidateModels = Array.from(new Set([
      configuredGroqModel,
      'llama-3.3-70b-versatile',
      'llama-3.1-8b-instant'
    ]));

    for (const groqModel of groqCandidateModels) {
      console.log(`[AI] Calling Groq (${groqModel})...`);
      try {
        const completion = await groqClient.chat.completions.create({
          model: groqModel,
          messages,
          temperature: 0.1,
          response_format: requireJson ? { type: 'json_object' } : undefined
        }, {
          timeout: 15000
        });

        console.log(`[AI] Groq (${groqModel}) responded in ${Date.now() - startedAt}ms`);
        let content = completion.choices[0]?.message?.content || '';
        if (requireJson) {
          content = content.replace(/```json\n?/gi, '').replace(/```\n?/gi, '').trim();
        }
        if (content) {
          return content;
        }
      } catch (groqErr: any) {
        const elapsed = Date.now() - startedAt;
        console.warn(`[AI] Groq model ${groqModel} call failed after ${elapsed}ms (${groqErr.message})...`);
      }
    }
    console.warn(`[AI] Groq attempts failed, falling back to NVIDIA...`);
  }

  // 2. Try NVIDIA NIM LLM if NVIDIA_API_KEY is provided
  const nvidiaClient = getNvidiaClient();
  if (nvidiaClient) {
    const configuredNvidiaModel = process.env.NVIDIA_MODEL || 'meta/llama-3.3-70b-instruct';
    const nvidiaCandidateModels = Array.from(new Set([
      configuredNvidiaModel,
      'meta/llama-3.3-70b-instruct',
      'meta/llama-3.1-70b-instruct',
      'mistralai/mixtral-8x7b-instruct-v0.1'
    ]));

    for (const nvModel of nvidiaCandidateModels) {
      console.log(`[AI] Calling NVIDIA NIM (${nvModel})...`);
      try {
        const completion = await nvidiaClient.chat.completions.create({
          model: nvModel,
          messages,
          temperature: 0.1
        }, {
          timeout: 15000
        });

        console.log(`[AI] NVIDIA NIM (${nvModel}) responded in ${Date.now() - startedAt}ms`);
        let content = completion.choices[0]?.message?.content || '';
        if (requireJson) {
          content = content.replace(/```json\n?/gi, '').replace(/```\n?/gi, '').trim();
        }
        if (content) {
          return content;
        }
      } catch (nvErr: any) {
        const elapsed = Date.now() - startedAt;
        console.warn(`[AI] NVIDIA NIM model ${nvModel} call failed after ${elapsed}ms (${nvErr.message})...`);
      }
    }
    console.warn(`[AI] NVIDIA NIM attempts failed, falling back to Gemini...`);
  }

  // 2. Try Gemini if GEMINI_API_KEY is provided
  const geminiClient = getGeminiClient();
  if (geminiClient) {
    const configuredModel = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const candidateModels = Array.from(new Set([configuredModel, 'gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash']));

    for (const geminiModel of candidateModels) {
      console.log(`[AI] Calling Gemini (${geminiModel})...`);
      try {
        const completion = await geminiClient.chat.completions.create({
          model: geminiModel,
          messages,
          temperature: 0.1,
          response_format: requireJson ? { type: 'json_object' } : undefined
        }, {
          timeout: 8000
        });

        console.log(`[AI] Gemini (${geminiModel}) responded in ${Date.now() - startedAt}ms`);
        let content = completion.choices[0]?.message?.content || '';
        if (requireJson) {
          content = content.replace(/```json\n?/gi, '').replace(/```\n?/gi, '').trim();
        }
        return content;
      } catch (geminiErr: any) {
        const elapsed = Date.now() - startedAt;
        console.warn(`[AI] Gemini model ${geminiModel} call failed after ${elapsed}ms (${geminiErr.message})...`);
        if (geminiErr.status === 429 || (geminiErr.message && geminiErr.message.includes('429'))) {
          await new Promise(r => setTimeout(r, 300));
        }
      }
    }
    console.warn(`[AI] All Gemini model attempts failed, falling back to Ollama...`);
  }

  // 3. Fallback to Local Ollama
  const ollamaModel = process.env.OLLAMA_MODEL || 'qwen2.5:latest';
  const timeoutMs = Number(process.env.OLLAMA_TIMEOUT_MS || '30000');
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
      content = content.replace(/```json\n?/gi, '').replace(/```\n?/gi, '').trim();
    }
    return content;
  } catch (err: any) {
    console.error(`[AI] Ollama call failed after ${Date.now() - startedAt}ms:`, err.message);
    throw err;
  }
}
