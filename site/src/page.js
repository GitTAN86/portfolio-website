// The whole page as HTML, written into index.html at build time so it is complete without JavaScript.
import { SCENES } from './timeline.js';
import { LANGS } from './lang/index.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// Links and pictures can be edited in /admin/, so only web, mail and local addresses are let through.
const href = (s) => (/^(https?:\/\/|mailto:|\.\/)/i.test(s) ? esc(s) : '#');
const year = (n, lang) => new Intl.NumberFormat(lang, { useGrouping: false }).format(n);
const root = (lang) => (lang === 'en' ? './' : '../');
// Every path in the markup is written from the top of the site; the other languages live one folder down.
const fromHere = (html, lang) => html.replace(/(["'])\.\//g, `$1${root(lang)}`);
const rows = (lines) => lines.map(esc).join('<br>');

export function head(c) {
  const url = (l) => `${c.url}${l === 'en' ? '' : `${l}/`}`, absolute = (src) => new URL(src, c.url).href;
  const person = {
    '@context': 'https://schema.org', '@type': 'Person', name: c.name, url: c.url, image: absolute(c.close.photo.src), jobTitle: c.jobTitle,
    worksFor: { '@type': 'Organization', name: 'Concentrix' }, address: { '@type': 'PostalAddress', addressLocality: 'Kuala Lumpur', addressCountry: 'MY' },
    email: `mailto:${c.links.email}`, sameAs: [c.links.linkedin, c.links.chapterverve],
    alumniOf: ['Tabarestan University', 'Asia Pacific University', 'Staffordshire University'].map((name) => ({ '@type': 'CollegeOrUniversity', name })),
  };
  return `<title>${esc(c.title)}</title>
  <meta name="description" content="${esc(c.description)}">
  <link rel="canonical" href="${url(c.lang)}">
  ${Object.keys(LANGS).map((l) => `<link rel="alternate" hreflang="${l}" href="${url(l)}">`).join('')}<link rel="alternate" hreflang="x-default" href="${c.url}">
  <meta property="og:type" content="profile"><meta property="og:title" content="${esc(c.title)}"><meta property="og:description" content="${esc(c.description)}">
  <meta property="og:url" content="${url(c.lang)}"><meta property="og:image" content="${c.url}share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(person).replace(/</g, '\\u003c')}</script>`;
}

export function body(c) {
  const { building: b, close: z } = c, l = Object.fromEntries(Object.entries(c.links).map(([k, v]) => [k, k === 'email' ? esc(v) : href(v)]));
  const scene = (i, label, inner) => `
  <section class="scene scene--${SCENES[i].id}" id="${SCENES[i].id}" style="--len:${SCENES[i].len}" aria-labelledby="t${i + 1}" data-scene="${i + 1}">
    <div class="stage"><div class="frame">${inner}</div></div>
  </section>`;
  const figure = (r) => `<span class="visually-hidden">${esc(r.before + year(r.to, c.lang) + r.after)}</span><span class="figure__live" aria-hidden="true">${esc(r.before)}<span data-count="${+r.from},${+r.to}">${year(r.to, c.lang)}</span>${esc(r.after)}</span>`;
  const photo = (x, name, delay) => `<figure class="${name}" data-fade="${delay}"><img src="${href(x.src)}" width="${+x.width}" height="${+x.height}" loading="lazy" alt="${esc(x.alt)}"><figcaption>${esc(x.caption)}</figcaption></figure>`;
  const languages = `<button type="button" class="langs__open" popovertarget="langs"><span class="visually-hidden">${esc(c.nav.language)}: </span><span class="langs__name">${LANGS[c.lang].name}</span><span class="langs__code" aria-hidden="true">${c.lang.toUpperCase()}</span></button>
  <ul class="langs" id="langs" popover aria-label="${esc(c.nav.language)}">${c.languages.map((x) => `<li><a href="./${x === 'en' ? '' : `${x}/`}" lang="${x}" hreflang="${x}"${x === c.lang ? ' aria-current="page"' : ''}>${LANGS[x].name}</a></li>`).join('')}</ul>`;
  return fromHere(`
<a class="skip" href="#sunrise" data-end>${esc(c.nav.skip)}</a>
<div class="film" aria-hidden="true">
  <picture><source media="(max-aspect-ratio: 1/1)" srcset="./stills/poster-phone.webp"><img class="film__still is-on" src="./stills/poster.webp" alt="" width="1920" height="1200" fetchpriority="high"></picture>
  <canvas id="film" aria-hidden="true"></canvas>
</div>
<header class="nav">
  <a class="nav__name" href="#dusk" data-start>${esc(c.name)}</a>
  <nav aria-label="${esc(c.nav.label)}"><a href="${l.cv}" download>${esc(c.nav.cv)}</a><a href="#sunrise" data-end class="nav__wide">${esc(c.nav.contact)}</a>${languages}</nav>
</header>
<main>${scene(0, '', `
    <div class="hero" data-beat="0,0.5">
      <h1 id="t1">${rows(c.hero.title)}</h1>
      <p class="lead">${esc(c.hero.text)}</p>
      <p class="actions"><a class="btn" href="${l.cv}" download>${esc(c.hero.cv)}</a><a class="btn btn--quiet" href="#sunrise" data-end>${esc(c.hero.contact)}</a></p>
    </div>`)}${scene(1, '', `
    <div class="chalus" data-beat="0.2,0.7">
      <h2 id="t2" class="giant" data-line>${esc(c.chalus.title)}</h2>
      <p class="lead" data-fade>${esc(c.chalus.text)}</p>
      <p class="fact" data-fade="1">${esc(c.chalus.fact)}</p>
    </div>`)}${scene(2, '', `
    <div class="move" data-beat="0.2,0.88">
      <p class="figure" data-fade><span class="visually-hidden">${(+c.move.km).toLocaleString(c.lang)} ${esc(c.move.unit)}</span><span aria-hidden="true"><span data-km>${(+c.move.km).toLocaleString(c.lang)}</span> ${esc(c.move.unit)}</span></p>
      <h2 id="t3" class="title" data-line="1">${esc(c.move.title)}</h2>
      <p class="lead" data-fade="3">${esc(c.move.text)}</p>
    </div>`)}${scene(3, '', `
    <div class="study" data-beat="0.16,0.86">
      <h2 id="t4" class="section" data-line>${esc(c.study.title)}</h2>
      ${c.study.strands.map((s, i) => `<div class="strand" data-fade="${2 + i * 3}"><h3>${esc(s.title)}</h3><p>${esc(s.years)}. ${esc(s.text)}</p></div>`).join('')}
    </div>`)}${scene(4, '', `
    <div class="account">
      <h2 id="t5" class="title" data-beat="0.1,0.76" data-line>${esc(c.account.title)}</h2>
      <ol class="names">${c.account.names.map((n, i) => `<li data-beat="${[[0.13, 0.31], [0.34, 0.52], [0.56, 0.76]][i]}"><span class="giant" data-line>${esc(n.name)}</span> <span class="names__year" data-fade>${year(n.year, c.lang)}</span></li>`).join('')}</ol>
      <ol class="roles">${c.account.roles.map((r, i) => `<li style="--step:${i}" data-beat="${[0.15, 0.36, 0.46, 0.58][i]},0.76"><span data-fade>${esc(r.role)}<br><time datetime="${+r.year}">${year(r.year, c.lang)}</time></span></li>`).join('')}</ol>
      <div class="badges" data-beat="0.57,0.76">${c.account.photos.map((x, i) => photo(x, "badge", i + 1)).join("")}</div>
    </div>`)}${scene(5, '', `
    <div class="cities">
      <div class="cities__head" data-beat="0.2,0.75"><h2 id="t6" class="title" data-line>${esc(c.cities.title)}</h2><p data-fade="1">${esc(c.cities.list)}</p></div>
      <ul class="results">${c.cities.results.map((r, i) => `<li data-beat="${[[0.27, 0.41], [0.45, 0.58], [0.62, 0.75], [0.79, 0.95]][i]}"><strong class="figure" data-fade>${figure(r)}</strong><span class="lead" data-fade="1">${esc(r.text)}</span>${r.photo ? photo(r.photo, "team", 2) : ""}</li>`).join('')}</ul>
    </div>`)}${scene(6, '', `
    <div class="agent" data-beat="0.1,0.49">
      <h2 id="t7" class="section" data-line>${esc(b.title)}</h2>
      <p class="lead" data-fade="1">${esc(b.text)}</p>
      <ol class="wiring">${b.steps.map((s) => (s ? `<li data-node data-fade="8"><span>${esc(s)}</span></li>` : `<li data-node class="wiring__ask" data-fade="8"><button type="button" class="approve" data-approve data-done="${esc(b.approved)}">${esc(b.approve)}</button><span>${esc(b.approveLabel)}</span></li>`)).join('')}</ol>
    </div>
    <div class="products" data-beat="0.58,0.82">
      <div class="product"><h3 class="section" data-line>${esc(b.chapterverve.title)}</h3><p data-fade="1">${esc(b.chapterverve.text)}</p><p data-fade="1"><a class="link" href="${l.chapterverve}">${esc(b.chapterverve.link)}</a></p></div>
      <figure class="shot" data-slot="chapterverve" data-kind="product" data-fade><img src="${href(b.chapterverve.photo.src)}" width="2000" height="1250" loading="lazy" alt="${esc(b.chapterverve.photo.alt)}"></figure>
      <div class="also" data-fade="2"><h3>${esc(b.docforge.title)}</h3><p>${esc(b.docforge.text)}</p></div>
      <div class="also" data-fade="3"><h3>${esc(b.certificates.title)}</h3><ul>${b.certificates.list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
    </div>`)}${scene(7, '', `
    <div class="close" data-beat="0.77,2">
      <h2 id="t8" class="display" tabindex="-1" data-line>${rows(z.title)}</h2>
      <picture class="portrait" data-fade="1"><source media="(max-aspect-ratio: 1/1)" srcset="${href(z.photo.phone || z.photo.src)}" width="${z.photo.phone ? 480 : 960}" height="${z.photo.phone ? 480 : 1200}"><img src="${href(z.photo.src)}" width="960" height="1200" loading="lazy" alt="${esc(z.photo.alt)}"></picture>
      <div class="close__body" data-fade="1">
        <p class="lead">${esc(z.text)}</p>
        <p class="actions"><a class="btn" href="${l.cv}" download aria-label="${esc(z.cv)}, ${esc(z.cvNote)}">${esc(z.cv)}</a><a class="btn btn--quiet" href="${l.cvOperations}" download>${esc(z.cvOperations)}</a></p>
        <ul class="contact"><li><a href="mailto:${l.email}">${esc(z.email)}</a></li><li><a href="${l.linkedin}">${esc(z.linkedin)}</a></li><li><a href="${l.whatsapp}">${esc(z.whatsapp)}</a></li></ul>
      </div>
    </div>`)}
</main>
<footer class="foot"><p>${esc(z.footer)}</p><p data-credits>${esc(z.credits)}</p></footer>`, c.lang);
}

// One whole page in one language, from index.html. Also used on the built file, whose asset paths are already relative.
export const page = (template, c) => fromHere(template, c.lang).replace(/<html[^>]*>/, `<html lang="${c.lang}"${LANGS[c.lang].dir ? ` dir="${LANGS[c.lang].dir}"` : ''}>`)
  .replace(/<!--head-->[^]*<!--\/head-->/, () => `<!--head-->${head(c)}<!--/head-->`).replace(/<!--body-->[^]*<!--\/body-->/, () => `<!--body-->${body(c)}<!--/body-->`);
