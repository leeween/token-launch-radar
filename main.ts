// Token Radar entrypoint, rewritten from the task description.
// It turns the sealed DefiLlama snapshot into a ranked board, the
// dashboard data file, a copied dashboard, and a dossier the judge reads.
// No network, no extra packages: Node's standard library only.

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { boardIssue, buildRadar, dataScript, parseSnapshot } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

// Where the grader puts the sealed input, and where it wants output.
// Locally both are overridden: --input <path> and MAKEFUN_OUTPUT_DIR.
const FALLBACK_INPUT = '/input/snapshot.json';
const FALLBACK_OUTPUT = '/output';
const DOSSIER_TEXT_CAP = 65536;
const SHOT_LIMIT = 4;
const SHOT_BYTES = 524288;
const DASH_LIMIT = 400;
const DASH_BYTES = 4194304;

function flagValue(argv: string[], flag: string): string | null {
  const at = argv.indexOf(flag);
  if (at < 0 || at + 1 >= argv.length) return null;
  const value = argv[at + 1];
  return value === undefined || value === '' ? null : value;
}

function fail(message: string): never {
  throw new Error(`token-radar: ${message}`);
}

function copyTree(fromDir: string, toDir: string, label: string): void {
  if (!existsSync(fromDir)) fail(`missing ${label} directory: ${fromDir}`);
  mkdirSync(toDir, { recursive: true });
  cpSync(fromDir, toDir, { recursive: true });
}

function writeText(path: string, text: string): void {
  writeFileSync(path, text, 'utf8');
}

function run(): void {
  const argv = process.argv.slice(2);
  const inputPath = resolve(flagValue(argv, '--input') ?? FALLBACK_INPUT);
  const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? FALLBACK_OUTPUT);
  const here = resolve(import.meta.dirname ?? '.');

  const raw = readFileSync(inputPath, 'utf8');
  const snapshot = parseSnapshot(raw);
  const { board, radar } = buildRadar(snapshot);

  const problem = boardIssue(board, snapshot);
  if (problem !== null) fail(`board rejected: ${problem}`);

  mkdirSync(outputDir, { recursive: true });
  mkdirSync(join(outputDir, 'dashboard'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });

  writeText(join(outputDir, 'board.json'), `${JSON.stringify({ rows: board })}\n`);
  writeText(join(outputDir, 'data.js'), dataScript(radar));

  copyTree(join(here, 'dashboard'), join(outputDir, 'dashboard'), 'dashboard');
  copyTree(join(here, 'screenshots'), join(outputDir, 'screenshots'), 'screenshots');

  const dossier = buildDossier(outputDir, {
    text_max_bytes: DOSSIER_TEXT_CAP,
    screenshots: { max: SHOT_LIMIT, max_bytes: SHOT_BYTES },
    dashboard: { max_files: DASH_LIMIT, max_bytes: DASH_BYTES },
  });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);

  const top = board[0];
  const summary = [
    `${snapshot.protocols.length} protocols`,
    `${snapshot.watchlist.length} on the watchlist`,
    `${board.length} rows scored`,
    top ? `top ${top.slug} at $${top.implied_value_usd}` : 'no rows',
  ].join(', ');
  console.log(`token-radar: ${summary}`);
}

run();
