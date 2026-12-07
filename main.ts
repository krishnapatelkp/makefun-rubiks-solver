// Rubik's Cube solver for the make.fun bounty rubiks-cube-solver-01-run-20261206.
// Reads /input/<id>/cube.txt and writes /output/<id>/solution.txt (a half-turn-metric move string).
// Two-phase search, run on the cube and on its inverse; the shorter of the two is written.
// Search is bounded by node counts (never the clock), so two executions write identical bytes.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const BUDGET = 25000000;
const FULL = 14;

function inverse(c) {
  const d = new Cube();
  for (let i = 0; i < 8; i++) {
    d.cp[c.cp[i]] = i;
    d.co[c.cp[i]] = (3 - c.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    d.ep[c.ep[i]] = i;
    d.eo[c.ep[i]] = c.eo[i];
  }
  return d;
}

function invertMoves(moves) {
  const out = new Array(moves.length);
  for (let i = 0; i < moves.length; i++) {
    const m = moves[moves.length - 1 - i];
    const p = m % 3;
    out[i] = m - p + (2 - p) % 3;
  }
  return out;
}

function better(a, b) {
  if (a === null) return b;
  if (b === null) return a;
  return b.length < a.length ? b : a;
}

initTables();

for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(id + '/cube.txt names no cube');
  const fwd = solve(cube, { maxLength: 22, nodes: BUDGET, first: false, stopLength: FULL });
  const back = solve(inverse(cube), { maxLength: 22, nodes: BUDGET, first: false, stopLength: FULL });
  const solution = better(fwd.moves, back.moves === null ? null : invertMoves(back.moves));
  if (solution === null) throw new Error(id + ': no solution found');
  if (!cube.clone().apply(solution).isSolved()) throw new Error(id + ': solution does not solve');
  const dir = join(O, id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'solution.txt'), solution.map(moveName).join(' ') + '\n');
}
