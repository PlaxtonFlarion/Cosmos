import { defineConfig } from 'astro/config';
import {chunkEvidence} from './scripts/chunk-evidence.mjs';
import {horizonShaderDelivery} from './scripts/horizon-shader-delivery.mjs';
export default defineConfig({
  output: 'static', trailingSlash: 'always',
  // 类作用域与属性作用域的选择器特异性相同；减少生成的作用域属性开销。
  scopedStyleStrategy: 'class',
  // 两个按需入口共用 Three.js，避免重复打包；主页面不静态引入此块。
  vite: { plugins:[horizonShaderDelivery(),chunkEvidence()], build: { rollupOptions: { output: {
    manualChunks(id) {
      // 帧调度与页面生命周期属于同一小型基础设施；合并压缩字典及导入开销。
      // 不纳入场景、事实数据或渲染器。逐页传输成本继续由 routes.json 记录。
      if (/\/src\/engine\/(?:frame-queue(?:-core)?|page-lifetime|narrative-playback|narrative-player)\.ts$/.test(id)) return 'cosmos-lifecycle';
      if (id.includes('/node_modules/three/') || id.endsWith('/src/engine/gpu-timing.ts') || id.endsWith('/src/engine/render-policy.ts')) return 'cosmos-webgl';
    },
  } } } },
});
