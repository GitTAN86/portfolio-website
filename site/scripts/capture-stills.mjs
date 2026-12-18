// Renders the poster, the still film and the share image from the real scene.
// npm run dev, then: node scripts/capture-stills.mjs http://localhost:5173
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

const url = `${(process.argv[2] || 'http://localhost:5173').replace(/\/$/, '')}/?film`;
const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const frames = [['poster', 1, 0, { intro: 0 }], ['1', 1, 0.3], ['2', 2, 0.5], ['3', 3, 0.66], ['4', 4, 0.72], ['5', 5, 0.62], ['6', 6, 0.5], ['7', 7, 0.7, { line: false }], ['8', 8, 1]];
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--use-angle=metal', '--enable-gpu'] });
const errors = [];
for (const [suffix, width, height, deviceScaleFactor] of [['', 1440, 900, 1.3334], ['-phone', 390, 844, 2]]) {
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewport({ width, height, deviceScaleFactor, isMobile: !!suffix, hasTouch: !!suffix });
  await page.goto(url);
  await page.waitForFunction('document.documentElement.classList.contains("is-sharp")', { timeout: 60000 });
  const shot = async (s, f, opts) => Buffer.from((await page.evaluate((s, f, o) => { window.film.hold(window.film.P(s, f), o); return document.getElementById('film').toDataURL('image/png'); }, s, f, opts || {})).split(',')[1], 'base64');
  for (const [name, s, f, opts] of frames) await sharp(await shot(s, f, opts)).webp({ quality: 80 }).toFile(`public/stills/${name}${suffix}.webp`);
  if (!suffix) await sharp(await shot(8, 0.5)).resize(1200, 630, { fit: 'cover', position: 'bottom' }).jpeg({ quality: 86 }).toFile('public/share.jpg');
  await page.close();
}
await browser.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('stills written to public/stills');
