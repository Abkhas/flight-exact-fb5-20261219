// Dev-only: finds lines that end inside a string or template literal, the usual cause of a
// "Unexpected token" a few lines later. Comments are skipped, so an apostrophe in prose is not
// mistaken for a string. node tools/quote-scan.mjs <files...>
import { readFileSync } from 'node:fs';

const files = process.argv.slice(2);
let bad = 0;
for (const file of files) {
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  let mode = null; // '`', "'", '"' or 'block' for a /* */ comment
  lines.forEach((line, index) => {
    for (let i = 0; i < line.length; i += 1) {
      const c = line[i];
      if (mode === 'block') {
        if (c === '*' && line[i + 1] === '/') {
          mode = null;
          i += 1;
        }
      } else if (mode === null) {
        if (c === '/' && line[i + 1] === '/') break;
        if (c === '/' && line[i + 1] === '*') {
          mode = 'block';
          i += 1;
        } else if (c === '`') mode = '`';
        else if (c === "'") mode = "'";
        else if (c === '"') mode = '"';
      } else if (c === '\\') {
        i += 1;
      } else if (c === mode) {
        mode = null;
      } else if ((mode === "'" || mode === '"') && c === '$' && line[i + 1] === '{') {
        // A template inside a quoted string is not valid JS; flag it.
        console.log(`${file}:${index + 1}: '${'${'}' inside a quoted string`);
      }
    }
    if (mode === "'" || mode === '"' || mode === '`') {
      bad += 1;
      console.log(`${file}:${index + 1}: line ends inside a ${mode === '`' ? 'template' : 'string'} literal: ${line.slice(0, 110)}`);
    }
  });
}
process.exitCode = bad > 0 ? 1 : 0;
