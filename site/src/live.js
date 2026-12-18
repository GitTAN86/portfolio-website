// Runs before the film starts: lays what was published in /admin/ over the page that was built.
// If the database is slow or away, the built page stands as it is.
const query = new URLSearchParams(location.search), lang = document.documentElement.lang;
async function edits() {
  if (query.has('preview')) return JSON.parse(localStorage.getItem('line-preview'));
  if (query.has('film')) return null; // captures and checks use the built content
  return (await import('./cms.js')).read('line', { signal: AbortSignal.timeout(2000) });
}
try {
  const saved = await edits();
  if (saved) {
    const [{ contentFor }, { body }] = await Promise.all([import('./lang/index.js'), import('./page.js')]);
    const c = contentFor(lang, saved), html = body(c);
    if (html !== body(contentFor(lang))) {
      const next = document.createElement('template'); next.innerHTML = html;
      for (const part of ['.skip', '.nav', 'main', '.foot']) document.querySelector(part).replaceWith(next.content.querySelector(part));
      document.title = c.title;
    }
  }
} catch (e) { console.warn('Showing the built content:', e.message); }
