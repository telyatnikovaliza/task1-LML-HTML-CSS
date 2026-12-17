import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Тест-набор LLM-функции на настоящей модели (npm run evals). Не входит в npm test и CI:
// нужен ключ модели и тестовый аккаунт, а ответы модели не детерминированы.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: { include: ["tests/evals/**/*.eval.ts"], environment: "node", testTimeout: 600_000 },
});
