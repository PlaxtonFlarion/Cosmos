import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('../src/', import.meta.url));
const nameOf = file => relative(root, file).split(sep).join('/');

function filesIn(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = resolve(dir, entry.name);
    return entry.isDirectory() ? filesIn(file) : /\.(?:ts|js)$/.test(entry.name) ? [file] : [];
  });
}

// 仅约束当前真实存在的内容与渲染模块，不提前创造通用场景层。
function layer(name) {
  if (name.startsWith('content/')) return 'content';
  if (name.startsWith('engine/shaders/') || ['engine/aether-constellation.ts','engine/aether-connection.ts','engine/aether-signal.ts','engine/aether-control.ts','engine/aether-scheduling.ts','engine/aether-execution.ts','engine/aether-evidence.ts','engine/aether-governance.ts','engine/aether-visual.ts','engine/aether-semantics.ts','engine/aether-continuum.ts','engine/aether-experiments.ts','engine/fabric-gateway.ts','engine/fabric-geometry.ts','engine/fabric-cognition.ts','engine/fabric-intelligence.ts','engine/fabric-vision.ts','engine/fabric-isolation.ts','engine/fabric-compute.ts','engine/fabric-experiments.ts','engine/fabric-continuum.ts','engine/render-policy.ts', 'engine/gravity-field.ts', 'engine/light-field.ts', 'engine/narrative-playback.ts', 'engine/frame-queue-core.ts', 'engine/time-field.ts', 'engine/space-field.ts', 'engine/narrative-progress.ts', 'engine/narrative-keyframes.ts', 'engine/mind-field.ts', 'engine/connection-field.ts', 'engine/micro-labs.ts', 'engine/brand-geometry.ts', 'engine/vertex-packing.ts', 'engine/brand-art.ts', 'engine/brand-morph.ts', 'engine/brand-fusion-model.ts', 'engine/brand-trails.ts', 'engine/brand-kinetics.ts', 'engine/brand-life.ts', 'engine/brand-deform.ts', 'engine/brand-generative.ts', 'engine/brand-choreography.ts', 'engine/brand-world.ts', 'engine/genesis-world.ts', 'engine/genesis-structure.ts', 'engine/eternity-surface.ts', 'engine/genesis-composition.ts', 'engine/dimension-field.ts', 'engine/dimension-energy.ts', 'engine/dimension-lens.ts', 'engine/traversal-camera.ts', 'engine/radiance.ts', 'engine/brand-timeline.ts', 'engine/voyage-continuum.ts', 'engine/voyage-continuum-model.ts', 'engine/voyage-miniatures.ts', 'engine/voyage-director.ts', 'engine/brand-cache.ts', 'engine/render-resources.ts', 'engine/brand-inspection.ts', 'engine/gesture-motion.ts', 'engine/atlas-space.ts', 'engine/knowledge-continuum.ts', 'engine/knowledge-spatial.ts', 'engine/knowledge-cinematic.ts', 'engine/knowledge-director.ts', 'engine/knowledge-director-clock.ts', 'engine/genesis-order.ts', 'engine/authority-trials.ts', 'engine/authority-dynamics.ts', 'engine/authority-field.ts', 'engine/persistence-causality.ts', 'engine/effect-ledger.ts', 'engine/reconstruction.ts', 'engine/continuum-eternity.ts', 'engine/engineering-model.ts', 'engine/engineering-topology.ts', 'engine/engineering-observation.ts', 'engine/chapter-motion-model.ts'].includes(name)) return 'pure';
  if (name.startsWith('engine/')) return 'engine';
  return 'other';
}

function allowed(from, to) {
  const source = layer(from);
  if (to === 'three') return source === 'engine';
  const target = layer(to);
  if (source === 'content') return target === 'content';
  if (source === 'pure') return target === 'pure';
  return source === 'engine' && (target === 'engine' || target === 'pure');
}

// 使用现有 TypeScript 解析器检查静态导入、重导出和动态导入，避免注释或 GLSL 字符串误判。
function importsOf(file) {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const imports = [];
  function visit(node) {
    let specifier;
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      specifier = node.moduleSpecifier;
    } else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) {
      specifier = node.moduleReference.expression;
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      specifier = node.arguments[0];
      assert.ok(specifier && ts.isStringLiteralLike(specifier), nameOf(file) + '：动态导入必须可静态审查');
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
      specifier = node.argument.literal;
    }
    if (specifier) {
      assert.ok(ts.isStringLiteralLike(specifier), nameOf(file) + '：模块路径必须为字符串');
      imports.push(specifier.text);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return imports;
}

function assertAcyclic(graph) {
  const visiting = new Set();
  const visited = new Set();
  function visit(file, chain) {
    assert.ok(!visiting.has(file), '循环依赖：' + [...chain, file].join(' → '));
    if (visited.has(file)) return;
    visiting.add(file);
    for (const dependency of graph.get(file) ?? []) visit(dependency, [...chain, file]);
    visiting.delete(file);
    visited.add(file);
  }
  for (const file of graph.keys()) visit(file, []);
}

test('内容与渲染模块遵守依赖方向且不存在循环依赖', () => {
  const files = [...filesIn(resolve(root, 'content')), ...filesIn(resolve(root, 'engine'))];
  const graph = new Map(files.map(file => [nameOf(file), []]));
  for (const file of files) {
    const from = nameOf(file);
    for (const specifier of importsOf(file)) {
      if (!specifier.startsWith('.')) {
        assert.ok(allowed(from, specifier === 'three' ? 'three' : 'external:' + specifier),
          from + ' → ' + specifier + '：未经允许的外部依赖');
        continue;
      }
      const result = ts.resolveModuleName(specifier, file, {
        moduleResolution: ts.ModuleResolutionKind.Bundler,
        module: ts.ModuleKind.ESNext,
      }, ts.sys).resolvedModule;
      assert.ok(result, from + ' → ' + specifier + '：无法解析模块');
      const to = nameOf(result.resolvedFileName);
      assert.ok(graph.has(to) && allowed(from, to), from + ' → ' + to + '：越过模块边界');
      graph.get(from).push(to);
    }
  }
  assertAcyclic(graph);
});

test('依赖规则拒绝反向依赖、内容层 Three.js 和纯逻辑层渲染器', () => {
  assert.equal(allowed('engine/horizon.ts', 'engine/shaders/horizon.ts'), true);
  assert.equal(allowed('engine/horizon.ts', 'three'), true);
  assert.equal(allowed('engine/micro-labs.ts', 'content/microcosm-guides.ts'), false);
  assert.equal(allowed('engine/micro-labs.ts', 'three'), false);
  assert.equal(allowed('engine/fabric-experiments.ts', 'engine/fabric-geometry.ts'), true);
  assert.equal(allowed('engine/fabric-experiments.ts', 'engine/horizon.ts'), false);
  assert.equal(allowed('engine/fabric-geometry.ts', 'three'), false);
  assert.equal(allowed('engine/fabric-compute.ts', 'content/knowledge-publications.ts'), false);
  assert.equal(allowed('engine/horizon.ts', 'content/universes.ts'), false);
  assert.equal(allowed('content/universes.ts', 'three'), false);
  assert.equal(allowed('content/universes.ts', 'engine/horizon.ts'), false);
  assert.equal(allowed('engine/render-policy.ts', 'engine/horizon.ts'), false);
  assert.equal(allowed('engine/shaders/horizon.ts', 'three'), false);
  assert.equal(allowed('engine/gravity-field.ts', 'three'), false);
  assert.equal(allowed('engine/light-field.ts', 'three'), false);
  assert.equal(allowed('engine/time-field.ts', 'three'), false);
  assert.equal(allowed('engine/space-field.ts', 'engine/narrative-progress.ts'), true);
  assert.equal(allowed('engine/space-field.ts', 'content/fabric-stages.ts'), false);
  assert.equal(allowed('engine/narrative-progress.ts', 'three'), false);
  assert.equal(allowed('engine/mind-field.ts', 'three'), false);
  assert.equal(allowed('engine/connection-field.ts', 'three'), false);
  assert.equal(allowed('engine/connection-field.ts', 'engine/narrative-progress.ts'), true);
  assert.equal(allowed('engine/connection-field.ts', 'content/aether-stages.ts'), false);
  assert.equal(allowed('engine/mind-field.ts', 'engine/narrative-progress.ts'), true);
  assert.equal(allowed('engine/mind-field.ts', 'content/mind-stages.ts'), false);
  assert.equal(allowed('engine/time-field.ts', 'content/time-stages.ts'), false);
  assert.equal(allowed('engine/narrative-playback.ts', 'three'), false);
  assert.equal(allowed('engine/narrative-playback.ts', 'engine/frame-queue-core.ts'), true);
  assert.equal(allowed('engine/frame-queue-core.ts', 'engine/frame-queue.ts'), false);
  assert.equal(allowed('engine/narrative-playback.ts', 'engine/page-lifetime.ts'), false);
  assert.equal(allowed('engine/narrative-player.ts', 'engine/narrative-playback.ts'), true);
  assert.equal(allowed('engine/narrative-player.ts', 'engine/page-lifetime.ts'), true);
  assert.equal(allowed('engine/knowledge-runtime.js', 'engine/narrative-player.ts'), true);
  assert.equal(allowed('engine/knowledge-director-clock.ts', 'engine/narrative-player.ts'), false);
  assert.equal(allowed('engine/narrative-timeline.ts', 'engine/narrative-playback.ts'), true);
  assert.equal(allowed('engine/light-field.ts', 'content/light-stages.ts'), false);
  assert.equal(allowed('engine/gravity-field.ts', 'content/gravity-stages.ts'), false);
  // 过场模型为纯数学层，构建端几何注册表和运行时可以调用，反向依赖仍禁止。
  assert.equal(allowed('engine/voyage-continuum.ts', 'engine/voyage-continuum-model.ts'), true);
  assert.equal(allowed('engine/voyage.ts', 'engine/voyage-continuum-model.ts'), true);
  assert.equal(allowed('engine/voyage-continuum-model.ts', 'engine/voyage.ts'), false);
  assert.equal(allowed('engine/voyage-continuum-model.ts', 'content/voyage-cuts.ts'), false);
  assert.equal(allowed('engine/voyage-continuum-model.ts', 'three'), false);
  assert.throws(() => assertAcyclic(new Map([['a', ['b']], ['b', ['a']]])), /循环依赖/);
});
