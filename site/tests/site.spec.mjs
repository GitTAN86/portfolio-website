// The published site in out/, served with the live security policy.
import { test, expect } from '@playwright/test';

const pages = { '': ['en', 'ltr', 'I lead operations'], 'de/': ['de', 'ltr', 'Ich leite Operations'], 'es/': ['es', 'ltr', 'Dirijo operaciones'], 'ms/': ['ms', 'ltr', 'Saya memimpin operasi'], 'fa/': ['fa', 'rtl', 'عملیات را رهبری می‌کنم'] };

// Fails a test on a script error or anything the security policy blocks. The published edits may not exist yet, so the database may answer 404.
function watch(page) {
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/status of 404/.test(m.text())) problems.push(m.text()); });
  return problems;
}
const ready = (page) => page.waitForFunction(() => document.documentElement.matches('.is-live, .is-still'), null, { timeout: 30_000 });

for (const [path, [lang, dir, heading]] of Object.entries(pages)) {
  test(`/${path} loads in its language, without errors or overflow`, async ({ page }) => {
    const problems = watch(page);
    await page.goto(`/${path}`);
    await ready(page);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    expect(await page.locator('html').getAttribute('dir')).toBe(dir === 'rtl' ? 'rtl' : null);
    await expect(page.locator('h1')).toContainText(heading);
    await expect(page.locator('.hero .btn').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(problems).toEqual([]);
  });
}

test('the language menu lists every language and keeps the place in the story', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await page.evaluate(() => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2));
  await page.waitForTimeout(500);
  await page.locator('.langs__open').click();
  await expect(page.locator('.langs a')).toHaveText(['English', 'Deutsch', 'Español', 'Bahasa Melayu', 'فارسی']);
  await page.locator('.langs a[lang="de"]').click();
  await expect(page).toHaveURL(/\/de\/$/);
  await ready(page);
  await expect.poll(() => page.evaluate(() => window.scrollY / (document.documentElement.scrollHeight - innerHeight))).toBeGreaterThan(0.4);
});

test('with reduced motion every scene is a plain, readable page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/is-still/);
  for (const h of await page.locator('main h2').all()) await expect(h).toBeVisible();
  await expect(page.locator('a[href$="AI-Transformation.pdf"]').last()).toBeVisible();
});

test('without JavaScript the whole page is still there', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('main h2')).toHaveCount(7);
  await expect(page.locator('a[href$="Operations.pdf"]')).toHaveCount(1);
  await page.close();
});

test('edits from the admin are laid over the page, safely', async ({ page }) => {
  await page.goto('/admin/');
  await page.evaluate(() => localStorage.setItem('line-preview', JSON.stringify({ languages: ['en', 'fa'], content: { en: { hero: { text: 'Edited <b>here</b>' }, links: { linkedin: 'javascript:alert(1)' } } } })));
  await page.goto('/?preview');
  await ready(page);
  await expect(page.locator('.hero .lead')).toHaveText('Edited <b>here</b>');
  await expect(page.locator('.contact a', { hasText: 'LinkedIn' })).toHaveAttribute('href', '#');
  await expect(page.locator('.langs a')).toHaveText(['English', 'فارسی']);
});

test('the admin asks for a sign-in and stays out of search', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/admin/');
  await expect(page.locator('#sign-in')).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  expect(problems).toEqual([]);
});
