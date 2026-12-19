import { defineConfig, globalIgnores } from "eslint/config";
import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

export default defineConfig([
  ...next, ...typescript,
  globalIgnores([".private/**", ".next/**", ".next-private/**", "out/**", "test-results/**", "playwright-report/**", "next-env.d.ts"]),
]);
