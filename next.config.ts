import type { NextConfig } from "next";

const config: NextConfig = {
  agentRules: false,
  output: "standalone",
  poweredByHeader: false,
  // Next dapat mencetak argumen server action saat dev, termasuk isi dan identitas laporan.
  logging: { serverFunctions: false },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value:
              "frame-src 'self' https://www.youtube-nocookie.com https://www.google.com https://www.recaptcha.net; media-src 'self' https:; object-src 'none'; frame-ancestors 'none';",
          },
        ],
      },
    ];
  },
};

export default config;
