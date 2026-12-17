// Вызов GigaChat API (Сбер) только с сервера. Ключ авторизации — переменная GIGACHAT_AUTH_KEY
// без префикса NEXT_PUBLIC_, поэтому в браузер он не попадает. Без новых пакетов: node:https.
import { randomUUID } from "node:crypto";
import { request } from "node:https";
import { rootCertificates } from "node:tls";
import { RUSSIAN_TRUSTED_CA } from "@/lib/certs/russian-trusted-ca";
import type { ChatMessage } from "@/lib/assistant";

const OAUTH_URL = "https://ngw.devices.sberbank.ru:9443/api/v2/oauth";
const API_URL = "https://api.giga.chat/v1";
const SCOPE = "GIGACHAT_API_PERS";
export const LLM_TIMEOUT_MS = 20_000;

// Серверы Сбера подписаны сертификатами НУЦ Минцифры — добавляем их к обычным корневым.
const CA = [...rootCertificates, ...RUSSIAN_TRUSTED_CA];

export type LlmErrorKind = "config" | "timeout" | "upstream";

export class LlmError extends Error {
  constructor(
    public readonly kind: LlmErrorKind,
    message: string,
  ) {
    super(message);
    this.name = "LlmError";
  }
}

interface HttpResult {
  status: number;
  body: string;
}

function post(url: string, headers: Record<string, string>, body: string, deadline: number): Promise<HttpResult> {
  return new Promise((resolve, reject) => {
    const left = deadline - Date.now();
    if (left <= 0) {
      reject(new LlmError("timeout", "deadline passed"));
      return;
    }
    const req = request(
      url,
      { method: "POST", headers: { ...headers, "Content-Length": Buffer.byteLength(body).toString() }, ca: CA },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => resolve({ status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString("utf8") }));
        res.on("error", (error) => reject(new LlmError("upstream", error.message)));
      },
    );
    const timer = setTimeout(() => {
      req.destroy(new LlmError("timeout", `no answer in ${LLM_TIMEOUT_MS} ms`));
    }, left);
    req.on("error", (error) => {
      clearTimeout(timer);
      reject(error instanceof LlmError ? error : new LlmError("upstream", error.message));
    });
    req.on("close", () => clearTimeout(timer));
    req.end(body);
  });
}

// Токен доступа живёт 30 минут — держим его в памяти функции и берём новый заранее.
let cached: { token: string; expiresAt: number } | null = null;

async function accessToken(deadline: number): Promise<string> {
  if (cached && cached.expiresAt - 60_000 > Date.now()) return cached.token;
  const key = process.env.GIGACHAT_AUTH_KEY;
  if (!key) throw new LlmError("config", "GIGACHAT_AUTH_KEY is not set");
  const res = await post(
    OAUTH_URL,
    {
      Authorization: `Basic ${key}`,
      RqUID: randomUUID(),
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    `scope=${SCOPE}`,
    deadline,
  );
  if (res.status !== 200) throw new LlmError("upstream", `oauth ${res.status}`);
  const data = JSON.parse(res.body) as { access_token?: string; expires_at?: number };
  if (!data.access_token) throw new LlmError("upstream", "oauth without token");
  const expiresAt = data.expires_at ?? Date.now() + 25 * 60_000;
  // expires_at приходит в миллисекундах; на случай секунд — переводим.
  cached = { token: data.access_token, expiresAt: expiresAt < 1e12 ? expiresAt * 1000 : expiresAt };
  return cached.token;
}

// Один запрос к модели. Возвращает текст ответа или бросает LlmError (config | timeout | upstream).
export async function chat(messages: ChatMessage[], timeoutMs: number = LLM_TIMEOUT_MS): Promise<string> {
  const deadline = Date.now() + timeoutMs;
  const token = await accessToken(deadline);
  const res = await post(
    `${API_URL}/chat/completions`,
    {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    JSON.stringify({
      model: process.env.GIGACHAT_MODEL || "GigaChat-2-Pro",
      messages,
      temperature: 0.1,
      max_tokens: 300,
    }),
    deadline,
  );
  if (res.status === 401) cached = null;
  if (res.status !== 200) throw new LlmError("upstream", `chat ${res.status}: ${res.body.slice(0, 200)}`);
  const data = JSON.parse(res.body) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new LlmError("upstream", "empty completion");
  return content;
}
