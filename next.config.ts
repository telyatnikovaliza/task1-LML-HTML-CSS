import type { NextConfig } from "next";

// В Codespaces прокси передаёт настоящий адрес в x-forwarded-host
// (<codespace>-3000.app.github.dev), а заголовок Origin подменяет на localhost:3000.
// Next.js видит расхождение и отклоняет отправку форм (серверные действия).
// Разрешение включается только внутри Codespaces; на Vercel список пуст.
const inCodespaces = Boolean(process.env.CODESPACE_NAME);

const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  experimental: {
    serverActions: {
      allowedOrigins: inCodespaces ? ["localhost:3000"] : [],
    },
  },
};

export default config;
