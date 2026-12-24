#!/usr/bin/env node
// butam: Parses SRT subtitle files and reports cues that overlap, end before they start, are out of sequence or malformed.
// Usage: node index.ts [--json] [--quiet] [--max N] FILE [FILE ...]
// Exit status: 0 nothing found, 1 findings, 2 a file could not be read.
// Needs Node.js 22.18 or newer (runs TypeScript directly). MIT License. See LICENSE.
import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";

export type Finding = { line: number; message: string };

const TIME = /^(\d{2}):(\d{2}):(\d{2}),(\d{3}) --> (\d{2}):(\d{2}):(\d{2}),(\d{3})/;
const ms = (h: string, m: string, s: string, f: string) => ((Number(h) * 60 + Number(m)) * 60 + Number(s)) * 1000 + Number(f);

export function check(text: string, base = "."): Finding[] {
  const out: Finding[] = [];
  const lines = text.split(/\r?\n/);
  let prevEnd = -1;
  let prevNum = 0;
  for (let i = 0; i < lines.length; i++) {
    if (!/^\d+$/.test(lines[i].trim())) continue;
    const num = Number(lines[i].trim());
    const timing = lines[i + 1] ?? "";
    const line = i + 2;
    if (prevNum && num !== prevNum + 1) out.push({ line: i + 1, message: `cue ${num} follows cue ${prevNum}` });
    prevNum = num;
    const m = timing.match(TIME);
    if (!m) {
      out.push({ line, message: `cue ${num} timing line is malformed` });
      continue;
    }
    const start = ms(m[1], m[2], m[3], m[4]);
    const end = ms(m[5], m[6], m[7], m[8]);
    if (end < start) out.push({ line, message: `cue ${num} ends before it starts` });
    else if (start < prevEnd) out.push({ line, message: `cue ${num} starts ${prevEnd - start} ms before the previous cue ends` });
    prevEnd = Math.max(prevEnd, end);
    i++;
  }
  return out;
}

export function main(argv: string[]): number {
  const files: string[] = [];
  let json = false;
  let quiet = false;
  let max = 0;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") json = true;
    else if (a === "--quiet") quiet = true;
    else if (a === "--max") max = Number(argv[++i] ?? "0");
    else files.push(a);
  }
  if (files.length === 0 || Number.isNaN(max)) {
    console.error("usage: node index.ts [--json] [--quiet] [--max N] FILE [FILE ...]");
    return 2;
  }
  let total = 0;
  for (const f of files) {
    let text: string;
    try {
      text = readFileSync(f === "-" ? 0 : f, "utf8");
    } catch (e) {
      console.error(`butam: ${f}: ${(e as Error).message}`);
      return 2;
    }
    const found = check(text, f === "-" ? "." : dirname(f));
    found.sort((x, y) => x.line - y.line || (x.message < y.message ? -1 : x.message > y.message ? 1 : 0));
    for (const x of found) {
      total++;
      if (!quiet) console.log(json ? JSON.stringify({ file: f, line: x.line, message: x.message }) : `${f}:${x.line}: ${x.message}`);
      if (max && total >= max) return 1;
    }
  }
  return total ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
