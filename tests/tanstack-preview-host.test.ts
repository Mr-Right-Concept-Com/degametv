import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const workflow = readFileSync(
  new URL('../.github/workflows/tanstack-dependency-preflight.yml', import.meta.url),
  'utf8',
);

test('TanStack production build pins Nitro preview host to localhost', () => {
  const buildStep = workflow.match(
    /- name: Verify TanStack production build[\s\S]*?(?=\n      - name:|\n  [a-zA-Z_-]+:|$)/,
  )?.[0];

  assert.ok(buildStep, 'production build step must exist');
  assert.match(buildStep, /run:\s*npm run build/);
  assert.match(buildStep, /HOST:\s*localhost/);
});

test('CI runs the preview-host regression test before the production build', () => {
  const testStep = workflow.indexOf('node --import tsx --test tests/tanstack-preview-host.test.ts');
  const buildStep = workflow.indexOf('- name: Verify TanStack production build');

  assert.notEqual(testStep, -1, 'preview-host regression test must be part of CI');
  assert.ok(buildStep > testStep, 'regression test must run before the production build');
});
