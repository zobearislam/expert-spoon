import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import puppeteer from 'puppeteer';

const W = 720, H = 1280, FPS = 24;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };

function serve(root, port) {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      const f = path.join(root, decodeURIComponent(req.url.split('?')[0]));
      if (!f.startsWith(root) || !fs.existsSync(f)) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(rsp);
    }).listen(port, () => res(srv));
  });
}

export async function renderVideo({ plan, durations, audioFile, outFile, workDir }) {
  const root = path.resolve('.');
  const srv = await serve(root, 8123);
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const frames = path.join(workDir, 'frames');
  fs.rmSync(frames, { recursive: true, force: true });
  fs.mkdirSync(frames, { recursive: true });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: W, height: H });
    page.on('pageerror', e => console.warn('page error:', e.message));
    await page.goto('http://localhost:8123/template/scene.html');
    await page.waitForFunction('window.ready === true');
    const scenes = plan.scenes.map((s, i) => ({ ...s, duration: durations[i] }));
    await page.evaluate((sc, w, h) => window.init(sc, w, h), scenes, W, H);
    const total = durations.reduce((a, b) => a + b, 0);
    const n = Math.ceil(total * FPS);
    for (let i = 0; i < n; i++) {
      await page.evaluate(t => window.renderAt(t), i / FPS);
      await page.screenshot({ path: path.join(frames, String(i).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 85 });
      if (i % 120 === 0) console.log(`frame ${i}/${n}`);
    }
  } finally {
    await browser.close();
    srv.close();
  }
  execFileSync('ffmpeg', [
    '-y', '-framerate', String(FPS), '-i', path.join(frames, '%05d.jpg'), '-i', audioFile,
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', '-movflags', '+faststart', outFile,
  ], { stdio: 'ignore' });
  return outFile;
        }
