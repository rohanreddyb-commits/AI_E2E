import { extractFeatures } from './featureExtractor.js';
import { loadModel, predictRisk } from './predictor.js';

async function test() {
  console.log("Loading model...");
  await loadModel();
  console.log("Model loaded successfully.");

  const mockElements = [
    { role: 'button', tagName: 'button', name: 'Submit Button', depth: 3, children: [], bounds: [100, 200, 80, 30], clickable: true },
    { role: 'text', tagName: 'span', name: 'Some random label', depth: 4, children: [], bounds: [100, 250, 200, 20] }
  ];

  console.log("Extracting features...");
  const features = extractFeatures(mockElements);
  console.log("Features:", JSON.stringify(features, null, 2));

  console.log("Predicting risk...");
  const predictions = await predictRisk(features);
  console.log("Predictions:", JSON.stringify(predictions, null, 2));
}

test().catch(console.error);
