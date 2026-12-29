import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

test('standalone component and backend carry exactly the same taxonomy', async () => {
  const source = await readFile(new URL('../components/reviewer-waitlist.js', import.meta.url), 'utf8');
  const declaration = source.slice(source.indexOf('export const RESEARCH_GROUPS'), source.indexOf('\nconst escapeHTML')).replace('export const', 'const');
  const component = JSON.parse(vm.runInNewContext(declaration + '; JSON.stringify(RESEARCH_GROUPS)'));
  const backend = JSON.parse(await readFile(new URL('../supabase/functions/reviewer-waitlist/taxonomy.json', import.meta.url)));
  assert.deepEqual(component, backend);
});
