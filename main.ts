import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const name = readdirSync('/input')[0];
const s = readFileSync('/input/' + name, 'utf8');
const L = s.length;
let i = 0;

const colIndex = new Map();
const cols = [];
const outRows = [];
const NEED_QUOTE = /[",\n\r]/;

function ws() {
  while (i < L) {
    const c = s.charCodeAt(i);
    if (c === 32 || c === 10 || c === 13 || c === 9) i++;
    else break;
  }
}

function str() {
  const start = i;
  i++;
  const j = s.indexOf('"', i);
  const seg = s.slice(i, j);
  if (seg.indexOf('\\') === -1) {
    i = j + 1;
    return seg;
  }
  i = start + 1;
  while (true) {
    const c = s[i];
    if (c === '\\') i += 2;
    else if (c === '"') break;
    else i++;
  }
  const raw = s.slice(start, i + 1);
  i++;
  return JSON.parse(raw);
}

function arrText() {
  const start = i;
  let depth = 0;
  let inStr = false;
  let esc = false;
  let hasWs = false;
  while (i < L) {
    const c = s[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') {
      depth--;
      if (depth === 0) {
        i++;
        break;
      }
    } else if (c === ' ' || c === '\n' || c === '\r' || c === '\t') hasWs = true;
    i++;
  }
  let raw = s.slice(start, i);
  if (hasWs) {
    let out = '';
    let inS = false;
    let e = false;
    for (let k = 0; k < raw.length; k++) {
      const c = raw[k];
      if (inS) {
        out += c;
        if (e) e = false;
        else if (c === '\\') e = true;
        else if (c === '"') inS = false;
      } else if (c === '"') {
        inS = true;
        out += c;
      } else if (c !== ' ' && c !== '\n' && c !== '\r' && c !== '\t') out += c;
    }
    raw = out;
  }
  if (raw.includes('\\u') || raw.includes('\\/')) raw = JSON.stringify(JSON.parse(raw));
  return raw;
}

function obj(prefix, pairs) {
  i++;
  if (s.charCodeAt(i) <= 32) ws();
  if (s[i] === '}') {
    i++;
    return;
  }
  while (true) {
    if (s.charCodeAt(i) <= 32) ws();
    const k = str();
    if (s.charCodeAt(i) <= 32) ws();
    i++;
    if (s.charCodeAt(i) <= 32) ws();
    const key = prefix ? prefix + '.' + k : k;
    const c = s[i];
    if (c === '{') {
      obj(key, pairs);
    } else {
      let val;
      if (c === '"') {
        val = str();
        if (NEED_QUOTE.test(val)) val = '"' + val.replaceAll('"', '""') + '"';
      } else if (c === '[') {
        val = arrText();
        if (NEED_QUOTE.test(val)) val = '"' + val.replaceAll('"', '""') + '"';
      } else {
        const st = i;
        while (i < L) {
          const ch = s[i];
          if (ch === ',' || ch === '}' || ch === ' ' || ch === '\n' || ch === '\r' || ch === '\t') break;
          i++;
        }
        val = s.slice(st, i);
        if (val === 'null') val = '';
      }
      let idx = colIndex.get(key);
      if (idx === undefined) {
        idx = cols.length;
        colIndex.set(key, idx);
        cols.push(key);
      }
      pairs.push(idx, val);
    }
    if (s.charCodeAt(i) <= 32) ws();
    if (s[i] === ',') {
      i++;
      continue;
    }
    i++;
    break;
  }
}

if (s.charCodeAt(i) <= 32) ws();
i++;
if (s.charCodeAt(i) <= 32) ws();
if (s[i] !== ']') {
  while (true) {
    if (s.charCodeAt(i) <= 32) ws();
    const pairs = [];
    obj('', pairs);
    outRows.push(pairs);
    if (s.charCodeAt(i) <= 32) ws();
    if (s[i] === ',') {
      i++;
      continue;
    }
    break;
  }
}

const sorted = cols.slice().sort();
const remap = new Int32Array(cols.length);
const header = new Array(cols.length);
for (let a = 0; a < sorted.length; a++) {
  remap[colIndex.get(sorted[a])] = a;
  const c = sorted[a];
  header[a] = NEED_QUOTE.test(c) ? '"' + c.replaceAll('"', '""') + '"' : c;
}

const n = cols.length;
const lines = new Array(outRows.length + 1);
lines[0] = header.join(',');
for (let r = 0; r < outRows.length; r++) {
  const pairs = outRows[r];
  for (let a = 0; a < pairs.length; a += 2) pairs[a] = remap[pairs[a]];
  for (let a = 2; a < pairs.length; a += 2) {
    const idx = pairs[a];
    const val = pairs[a + 1];
    let b = a - 2;
    while (b >= 0 && pairs[b] > idx) {
      pairs[b + 2] = pairs[b];
      pairs[b + 3] = pairs[b + 1];
      b -= 2;
    }
    pairs[b + 2] = idx;
    pairs[b + 3] = val;
  }
  let line = '';
  let prev = 0;
  for (let j = 0; j < pairs.length; j += 2) {
    line += ','.repeat(pairs[j] - prev) + pairs[j + 1];
    prev = pairs[j];
  }
  if (n > 0) line += ','.repeat(n - 1 - prev);
  lines[r + 1] = line;
}

writeFileSync('/output/' + name.replace(/\.in$/, '.out'), lines.join('\n') + '\n');
process.exit(0);
