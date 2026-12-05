import 'dotenv/config';
import app from './app.js';
import { initializePrimaryAIEvaluator } from './services/aiEvaluator.js';

const PORT = Number(process.env.PORT) || 5001;
const aiStatus = initializePrimaryAIEvaluator();

if (aiStatus.configured) {
  console.log(`Primary AI evaluator initialized (mode: ${aiStatus.mode}, model: ${aiStatus.model})`);
} else {
  console.warn('GEMINI_API_KEY is not set; using rule-based fallback evaluator.');
}

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
