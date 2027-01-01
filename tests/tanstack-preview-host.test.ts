import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const workflow = readFileSync(
  new URL('../.github/workflows/tanstack-dependency-preflight.yml', import.meta.url),
  'utf8',
);

test('TanStack production build pins Nitro preview host to localhost', () => {
  const buildStepStart = workflow.indexOf('- name: Verify TanStack production build');
  const nextStepStart = workflow.indexOf('\n      - name:', buildStepStart + 1);
  const buildStep = workflow.slice(
    buildStepStart,
    nextStepStart === -1 ? undefined : nextStepStart,
  );

  assert.ok(buildStep, 'production build step must exist');
  assert.ok(buildStep.includes('run: npm run build'));
  assert.ok(buildStep.includes('HOST: localhost'));
});

test('CI installs the pinned Wrangler runtime before prerendering', () => {
  const installStep = workflow.indexOf('npm install --no-save --package-lock=false wrangler@4.177.0');
  const buildStep = workflow.indexOf('- name: Verify TanStack production build');

  assert.notEqual(installStep, -1, 'CI must install the pinned Wrangler runtime');
  assert.ok(buildStep > installStep, 'Wrangler must be installed before production prerender');
});

test('CI runs the preview-host regression test before the production build', () => {
  const testStep = workflow.indexOf('node --import tsx --test tests/tanstack-preview-host.test.ts');
  const buildStep = workflow.indexOf('- name: Verify TanStack production build');

  assert.notEqual(testStep, -1, 'preview-host regression test must be part of CI');
  assert.ok(buildStep > testStep, 'regression test must run before the production build');
});
