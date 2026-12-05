import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { BINARY_SEARCH_PROBLEM } from '../src/constants/binarySearchProblem.js';
import { GeminiAIEvaluator } from '../src/services/geminiEvaluator.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, '../.env') });

const apiKey = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

if (!apiKey || !apiKey.trim()) {
  console.error('Error: GEMINI_API_KEY is not set in server/.env');
  process.exit(1);
}

async function runSmokeTest() {
  console.log(`Checking model availability for: ${model}`);
  const client = new GoogleGenAI({ apiKey: apiKey.trim() });

  const modelInfo = await client.models.get({ model });
  console.log(`Verified model: ${modelInfo.name || model}`);

  const evaluator = new GeminiAIEvaluator({
    apiKey: apiKey.trim(),
    model,
    client,
  });

  const syntheticSession = {
    sessionId: 'smoke-test-session',
    currentTurn: 1,
    hintCount: 0,
    clarificationUsed: false,
    conversationHistory: [
      {
        role: 'tutor',
        type: 'prompt',
        content: BINARY_SEARCH_PROBLEM.prompt,
        turn: 0,
      },
    ],
  };

  const syntheticAnswer =
    'low = 0, high = 8. Iteration 1: mid = 4, array[4] = 23, 31 > 23 so low = 5. ' +
    'Iteration 2: mid = 6, array[6] = 38, 31 < 38 so high = 5. ' +
    'Iteration 3: mid = 5, array[5] = 31, found at index 5. Three middle elements inspected.';

  console.log('Sending synthetic Binary Search learner response to Gemini...');
  const result = await evaluator.evaluate({
    learnerMessage: syntheticAnswer,
    problem: BINARY_SEARCH_PROBLEM,
    expectedTrace: BINARY_SEARCH_PROBLEM.expectedTrace,
    sessionState: syntheticSession,
  });

  console.log('Smoke test succeeded! Safe evaluation summary:');
  console.log(
    JSON.stringify(
      {
        classification: result.classification,
        gapSummary: result.gapSummary,
        misconception: result.misconception,
        assessmentReason: result.assessmentReason,
        nextStepRecommendation: result.nextStepRecommendation,
        tutorMessagePreview: result.tutorMessage?.slice(0, 120),
        fallbackUsed: result.fallbackUsed,
      },
      null,
      2
    )
  );
}

runSmokeTest().catch((err) => {
  console.error('Smoke test failed:', err?.message || 'Unknown error');
  process.exit(1);
});
