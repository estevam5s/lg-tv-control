import type { NextConfig } from "next";

// O painel conversa só com o próprio endereço. img-src aceita http porque os ícones dos aplicativos vêm da TV, na rede de casa.
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://sistemas.estevamsouza.com.br${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob: http: https:",
  "media-src 'self' data: blob: http: https:",
  "connect-src 'self' https://sistemas.estevamsouza.com.br", // medidor de visitas e números do SLA
  "frame-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: CSP },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), geolocation=(), payment=(), usb=()" },
      ],
    }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  // permite abrir o painel pelo celular na rede de casa durante o desenvolvimento
  allowedDevOrigins: ["192.168.*.*", "*.local"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
