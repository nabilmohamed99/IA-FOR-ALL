import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import { resolve } from "node:path";

const config: NextConfig = {
  pageExtensions: ["local.tsx", "local.ts", "tsx", "ts", "jsx", "js"],
  outputFileTracingExcludes: { "/**":["./.private/**/*","./.next-private/**/*"] },
  experimental: { cpus: 2 },
  poweredByHeader: false,
  devIndicators: false,
  webpack(config, { dev, webpack }) {
    if (!dev) {
      config.plugins.push(new webpack.NormalModuleReplacementPlugin(
        /^@\/lib\/private$/,
        resolve(process.cwd(),"src/lib/private-public.ts"),
      ));
    }
    return config;
  },
  async redirects() {
    return [{ source:"/", destination:"/fr", permanent:false }];
  },
};

export default function configure(phase:string):NextConfig {
  if (process.env.ACADEMY_GITHUB_PAGES==="1") {
    const basePath=process.env.ACADEMY_PAGES_BASE_PATH??"/IA-FOR-ALL";
    return {
      ...config,
      pageExtensions:["tsx","ts","jsx","js"],
      output:"export",
      trailingSlash:true,
      basePath,
      env:{NEXT_PUBLIC_BASE_PATH:basePath},
      redirects:undefined,
    };
  }
  if (phase===PHASE_DEVELOPMENT_SERVER&&process.env.ACADEMY_PRIVATE==="1"&&!process.env.VERCEL&&!process.env.CI) {
    return {...config,distDir:".next-private",env:{NEXT_PUBLIC_COURSE_MEDIA_PATH:"/api/private-media"}};
  }
  return config;
}
