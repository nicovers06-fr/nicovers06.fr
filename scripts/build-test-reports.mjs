import { mkdir, readFile, writeFile } from 'node:fs/promises';

const results = new URL('../.test-results/', import.meta.url);
const reports = new URL('../docs/tests/rapports/', import.meta.url);
const statusNames = {
  passed: 'Réussi',
  failed: 'Échoué',
  skipped: 'Ignoré',
  pending: 'En attente',
  todo: 'À faire',
  undefined: 'Étape manquante',
  ambiguous: 'Étape ambiguë',
  unknown: 'Résultat inconnu',
};

function cell(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/[|\\`*_\[\]]/g, '\\$&').replace(/\s+/g, ' ');
}

function unitCases(data) {
  return data.testResults.flatMap(suite => suite.assertionResults.map(test => ({
    group: suite.name.split(/[\\/]/).at(-1),
    name: test.fullName,
    status: test.status,
  })));
}

function scenarioStatus(scenario) {
  const steps = [...(scenario.before ?? []), ...scenario.steps, ...(scenario.after ?? [])];
  const statuses = steps.map(step => step.result?.status ?? 'unknown');
  return statuses.find(status => status !== 'passed' && status !== 'skipped')
    ?? (statuses.length && statuses.every(status => status === 'passed') ? 'passed' : 'skipped');
}

function e2eCases(data) {
  return data.flatMap(feature => (feature.elements ?? [])
    .filter(element => element.type === 'scenario')
    .map(scenario => ({ group: feature.name, name: scenario.name, status: scenarioStatus(scenario) })));
}

async function buildReport({ input, file, title, entries, passed }) {
  let tests = [];
  let data;
  let unavailable;
  try {
    data = JSON.parse(await readFile(new URL(input, results), 'utf8'));
    tests = entries(data);
  } catch {
    unavailable = 'Le résultat de cette suite est absent ou illisible.';
  }

  const succeeded = !unavailable && tests.length > 0 && passed(data, tests);
  const totalByStatus = Object.entries(Object.groupBy(tests, test => test.status))
    .map(([status, cases]) => `- ${statusNames[status] ?? 'Résultat inconnu'} · ${cases.length}`);
  const lines = [
    `# ${title}`,
    '',
    '[Tous les rapports](README.md) · [Plans de test E2E](../plans-e2e/README.md)',
    '',
    `**Résultat global** — ${succeeded ? 'Réussi' : 'Échec ou exécution incomplète'}.`,
    '',
    ...(unavailable ? [unavailable] : []),
    ...(tests.length
      ? [...totalByStatus, '', '| Groupe | Cas | Résultat |', '| --- | --- | --- |',
        ...tests.map(test => `| ${cell(test.group)} | ${cell(test.name)} | ${statusNames[test.status] ?? 'Résultat inconnu'} |`)]
      : ['Aucun cas de test trouvé dans le résultat.']),
    '',
  ];
  await writeFile(new URL(file, reports), lines.join('\n'));
  return { title, file, succeeded, count: tests.length };
}

await mkdir(reports, { recursive: true });
const summaries = await Promise.all([
  buildReport({
    input: 'unit.json', file: 'unitaires.md', title: 'Rapport des tests unitaires',
    entries: unitCases,
    passed: (data, tests) => data.success === true && tests.every(test => test.status === 'passed'),
  }),
  buildReport({
    input: 'e2e.json', file: 'e2e.md', title: 'Rapport des tests E2E',
    entries: e2eCases,
    passed: (_data, tests) => tests.every(test => test.status === 'passed'),
  }),
]);
await writeFile(new URL('README.md', reports), [
  '# Rapports de tests',
  '',
  '[Documentation](../../README.md) · [Cas de tests](../cas/README.md)',
  '',
  `Générés le ${new Date().toISOString()} à partir des résultats automatisés.`,
  '',
  ...summaries.map(({ title, file, succeeded, count }) =>
    `- [${title}](${file}) — ${succeeded ? 'réussi' : 'échec ou incomplet'}, ${count} cas relevés.`),
  '',
].join('\n'));
if (summaries.some(report => !report.succeeded)) {
  console.error('Les rapports ont été générés. Au moins une suite a échoué ou est incomplète.');
  process.exitCode = 1;
} else {
  console.log('Rapports de tests générés dans docs/tests/rapports/.');
}
