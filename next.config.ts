/** @type {import('next').NextConfig} */
const nextConfig = {
  // The AI model runs inside /api/verify, so its files must be added to that function.
  serverExternalPackages: ['onnxruntime-node'],
  outputFileTracingIncludes: {
    '/api/verify': ['./ai-model/model-int8.onnx', './node_modules/onnxruntime-node/bin/napi-v6/linux/x64/*'],
  },
  outputFileTracingExcludes: {
    '/api/verify': [
      './node_modules/onnxruntime-node/bin/napi-v6/{darwin,win32}/**',
      './node_modules/onnxruntime-node/bin/napi-v6/linux/arm64/**',
      './ai-model/*.ipynb',
      './node_modules/@img/*musl*/**',
      './node_modules/@prisma/client/runtime/*.{cockroachdb,mysql,sqlite,sqlserver}.*',
    ],
  },
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" }, // ALLOWS THE EXTENSION
          { key: "Access-Control-Allow-Methods", value: "GET,POST,OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "Content-Type" },
        ],
      },
    ];
  },
};

export default nextConfig;