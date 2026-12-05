import { defineConfig } from 'astro/config';
export default defineConfig({
  output: 'static', trailingSlash: 'always',
  // 两个按需入口共用 Three.js，避免重复打包；主页面不静态引入此块。
  vite: { build: { rollupOptions: { output: {
    manualChunks(id) {
      if (id.includes('/node_modules/three/') || id.endsWith('/src/engine/gpu-timing.ts') || id.endsWith('/src/engine/render-policy.ts')) return 'cosmos-webgl';
    },
  } } } },
});
