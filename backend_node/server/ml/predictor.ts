import * as ort from 'onnxruntime-node';
import path from 'path';
import { fileURLToPath } from 'url';
import { ElementFeatures, RiskPrediction } from '../models/types.js';

let session: ort.InferenceSession | null = null;
let modelLoadAttempted = false;
let modelAvailable = false;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Loads the ONNX model session. If no trained model is present (e.g. a fresh checkout
 * without server/ml/model/risk_model.onnx committed/generated), risk scoring falls back
 * to a deterministic heuristic instead of hard-failing discovery.
 */
export async function loadModel(): Promise<void> {
  if (modelLoadAttempted) return;
  modelLoadAttempted = true;
  const onnxPath = path.resolve(__dirname, './model/risk_model.onnx');
  try {
    session = await ort.InferenceSession.create(onnxPath);
    modelAvailable = true;
  } catch (err: any) {
    console.warn(
      `[Predictor] No ONNX risk model found at ${onnxPath} (${err.message}). ` +
      `Falling back to heuristic risk scoring until a trained model is provided.`
    );
    modelAvailable = false;
  }
}

/**
 * Converts a list of ElementFeatures into a flat Float32Array.
 */
function flattenFeatures(elements: ElementFeatures[]): Float32Array {
  const flat = new Float32Array(elements.length * 10);
  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    for (let j = 0; j < 10; j++) {
      flat[i * 10 + j] = el.features[j] ?? 0;
    }
  }
  return flat;
}

/**
 * Computes softmax over a 2-element array.
 */
function softmax(arr: number[]): number[] {
  const max = Math.max(...arr);
  const exps = arr.map(x => Math.exp(x - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map(x => x / sum);
}

/**
 * Heuristic fallback used when no trained ONNX model is available: interactive elements
 * (buttons, links, inputs, etc. - features[9] from featureExtractor.ts) are scored as
 * higher risk of breaking a test than static/decorative elements.
 */
function heuristicPredict(elements: ElementFeatures[]): RiskPrediction[] {
  return elements.map((el) => {
    const isInteractive = el.features[9] === 1;
    const riskScore = isInteractive ? 0.5 : 0.2;
    const priority: 'high' | 'medium' | 'low' = isInteractive ? 'medium' : 'low';
    return {
      id: el.id,
      tagName: el.tagName,
      role: el.role,
      text: el.text,
      riskScore,
      priority,
    };
  });
}

/**
 * Performs risk inference on elements and returns predictions.
 */
export async function predictRisk(elements: ElementFeatures[]): Promise<RiskPrediction[]> {
  if (elements.length === 0) {
    return [];
  }

  if (!modelLoadAttempted) {
    await loadModel();
  }

  if (!modelAvailable || !session) {
    return heuristicPredict(elements);
  }

  const inputTensor = new ort.Tensor('float32', flattenFeatures(elements), [elements.length, 10]);
  const results = await session.run({ input: inputTensor });

  const probsTensor = results.probabilities;
  const predictions: RiskPrediction[] = [];

  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    const idx0 = i * 2;
    const idx1 = i * 2 + 1;
    const val0 = probsTensor.data[idx0] as number;
    const val1 = probsTensor.data[idx1] as number;

    // Check if the values are pre-normalized probabilities
    let riskScore = 0;
    if (val0 >= 0 && val0 <= 1 && val1 >= 0 && val1 <= 1 && Math.abs(val0 + val1 - 1.0) < 0.05) {
      riskScore = val1;
    } else {
      const probs = softmax([val0, val1]);
      riskScore = probs[1];
    }

    let priority: 'high' | 'medium' | 'low' = 'low';
    if (riskScore > 0.7) {
      priority = 'high';
    } else if (riskScore > 0.3) {
      priority = 'medium';
    }

    predictions.push({
      id: el.id,
      tagName: el.tagName,
      role: el.role,
      text: el.text,
      riskScore,
      priority,
    });
  }

  return predictions;
}
