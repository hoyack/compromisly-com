import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import YAML from 'yaml';

test('CI provisions the Python image validator before full acceptance', async () => {
  const workflow = YAML.parse(await readFile('.github/workflows/validate.yml', 'utf8'));
  const steps = workflow.jobs.validate.steps;
  const acceptance = steps.findIndex(step => step.run === 'npm run test:all');
  assert.ok(acceptance >= 0, 'full acceptance remains enabled');
  const setup = steps.findIndex(step => step.uses?.startsWith('actions/setup-python@'));
  const install = steps.findIndex(step => step.run === 'python -m pip install -r requirements-test.txt');
  assert.ok(setup >= 0 && setup < install && install < acceptance,
    'Python and Pillow must be explicitly installed before test:all');
  assert.equal(steps[setup].with['cache-dependency-path'], 'requirements-test.txt',
    'pip cache must use the non-default dependency manifest');
  assert.match(await readFile('requirements-test.txt', 'utf8'), /^Pillow==\d+\.\d+\.\d+$/m);
});
