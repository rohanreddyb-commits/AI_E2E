import { qwenGenerate } from './qwen.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

console.log("OLLAMA_HOST:", process.env.OLLAMA_HOST || 'default: http://localhost:11434');
console.log("OLLAMA_MODEL:", process.env.OLLAMA_MODEL || 'default: qwen2.5-coder:7b');

qwenGenerate('You are a helpful assistant', 'Say Hello!')
  .then(res => console.log("Success Response:", res))
  .catch(err => console.error("Caught Error:", err));
