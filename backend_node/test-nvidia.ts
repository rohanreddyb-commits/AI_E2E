import dotenv from 'dotenv';
import OpenAI from 'openai';

dotenv.config();

const apiKey = process.env.NVIDIA_API_KEY;

async function testNvidia() {
  console.log('=== NVIDIA API Key Verification ===');
  if (!apiKey) {
    console.error('❌ Error: NVIDIA_API_KEY is not defined in your .env file.');
    return;
  }
  
  const keySnippet = apiKey.substring(0, 10) + '...' + apiKey.substring(apiKey.length - 5);
  console.log(`🔑 Key found: ${keySnippet}`);

  const baseURL = 'https://integrate.api.nvidia.com/v1';
  console.log(`🌐 Base URL: ${baseURL}`);

  // Test 1: Test with the model z-ai/glm-5.2 configured in server/utils/ai.ts
  const model1 = 'z-ai/glm-5.2';
  console.log(`\n🤖 Test 1: Attempting chat completion with model '${model1}'...`);
  try {
    const response = await fetch(`${baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: model1,
        messages: [
          { role: 'user', content: 'Say hello!' }
        ],
        temperature: 0.1,
        max_tokens: 50,
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.warn(`⚠️ Model '${model1}' failed with status ${response.status}: ${errText}`);
    } else {
      const data = await response.json() as any;
      console.log(`✅ Success with '${model1}'!`);
      console.log(`💬 Response: "${data.choices?.[0]?.message?.content?.trim()}"`);
    }
  } catch (err: any) {
    console.error(`❌ Connection error testing '${model1}':`, err.message);
  }

  // Test 2: Test with a standard NVIDIA NIM model (e.g. nvidia/llama-3.1-nemotron-70b-instruct or meta/llama-3.1-8b-instruct)
  const model2 = 'meta/llama-3.1-8b-instruct';
  console.log(`\n🤖 Test 2: Attempting chat completion with model '${model2}'...`);
  try {
    const response = await fetch(`${baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: model2,
        messages: [
          { role: 'user', content: 'Say hello!' }
        ],
        temperature: 0.1,
        max_tokens: 50,
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.warn(`⚠️ Model '${model2}' failed with status ${response.status}: ${errText}`);
    } else {
      const data = await response.json() as any;
      console.log(`✅ Success with '${model2}'!`);
      console.log(`💬 Response: "${data.choices?.[0]?.message?.content?.trim()}"`);
    }
  } catch (err: any) {
    console.error(`❌ Connection error testing '${model2}':`, err.message);
  }
}

testNvidia();
