import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const label = process.argv[2];
if (!label || !/^[A-Za-z0-9_-]+$/.test(label)) {
    throw new Error('Provide a valid coverage suite label.');
}

const directory = path.resolve('coverage', label);
const lcov = path.join(directory, 'lcov.info');
if (statSync(lcov).size === 0) {
    throw new Error(`Coverage report is empty: ${lcov}`);
}

const summary = JSON.parse(readFileSync(path.join(directory, 'coverage-summary.json'), 'utf8'));
const total = summary.total;
if (!total || !total.lines || total.lines.total <= 0 || total.lines.covered <= 0) {
    throw new Error(`No executed source lines found in ${label} coverage.`);
}

const pct = (value) => `${value.pct.toFixed(2)}%`;
console.log('## Coverage');
console.log('');
console.log('| Suite | Lines | Statements | Functions | Branches |');
console.log('|---|---:|---:|---:|---:|');
console.log(
    `| ${label} | ${pct(total.lines)} | ${pct(total.statements)} | ${pct(total.functions)} | ${pct(total.branches)} |`,
);
