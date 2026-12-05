import { defineConfig } from 'vitest/config';

// Synthesizing bundles the Lambda functions with esbuild, which takes a few seconds.
export default defineConfig({ test: { testTimeout: 120_000 } });
