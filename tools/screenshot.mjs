// Takes the game's screenshots with headless Chrome: starts the dev server, opens each staged
// scene (?shot=NAME) at exactly 1024x640, waits for window.__shotReady, and writes the PNG into
// screenshots/. Dev tooling only: nothing in game/ imports it.
//   node tools/screenshot.mjs [shot names...]
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 8093;
const WIDTH = 1024;
const HEIGHT = 640;
const CHROME_CANDIDATES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  `${process.env.LOCALAPPDATA ?? ''}/Google/Chrome/Application/chrome.exe`,
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

const chrome = CHROME_CANDIDATES.find((path) => path && existsSync(path));
if (!chrome) {
  console.error('Chrome not found');
  process.exit(1);
}

const shots = process.argv.slice(2).length > 0
  ? process.argv.slice(2)
  : ['1-last-light-on-rails', '2-medevac-final-approach', '3-turnaround-pick-one', '4-everyone-home'];

// A server left over from an earlier run may still hold the port: reuse it only if it serves
// THIS project's game/, otherwise start our own server on another port.
let server = null;
let port = PORT;
const marker = 'export const GAME = {';
const servesOurs = async (p) => {
  try {
    const response = await fetch(`http://127.0.0.1:${p}/src/config.js`);
    return response.ok && (await response.text()).includes(marker);
  } catch {
    return false;
  }
};
const probe = () => servesOurs(port);
for (let candidate = PORT; candidate < PORT + 20; candidate += 1) {
  if (await servesOurs(candidate)) {
    port = candidate;
    break;
  }
}
if (!(await probe())) {
  port = PORT + 20 + Math.floor(Math.random() * 200);
  server = spawn(process.execPath, ['tools/shot-server.mjs', String(port)], { stdio: 'ignore' });
  for (let attempt = 0; attempt < 50 && !(await probe()); attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}
if (!(await probe())) {
  console.error(`no server on port ${PORT}`);
  server?.kill();
  process.exit(1);
}
mkdirSync('screenshots', { recursive: true });

try {
  for (const [index, shot] of shots.entries()) {
    const dir = mkdtempSync(join(tmpdir(), 'squall-shot-'));
    const url = `http://127.0.0.1:${port}/?shot=${shot}&seed=${index + 1}`;
    execFileSync(
      chrome,
      [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--no-first-run',
        '--no-default-browser-check',
        '--run-all-compositor-stages-before-draw',
        '--virtual-time-budget=8000',
        `--window-size=${WIDTH},${HEIGHT}`,
        `--screenshot=${join(dir, 'shot.png')}`,
        `--user-data-dir=${join(dir, 'profile')}`,
        url,
      ],
      { stdio: 'ignore' },
    );
    const png = readFileSync(join(dir, 'shot.png'));
    const out = join('screenshots', `${shot}.png`);
    const { writeFileSync } = await import('node:fs');
    writeFileSync(out, png);
    console.log(`wrote ${out} (${png.length} bytes)`);
    rmSync(dir, { recursive: true, force: true });
  }
} finally {
  server?.kill();
}
