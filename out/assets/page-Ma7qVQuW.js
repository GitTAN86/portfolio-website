import{r as e}from"./timeline-BTz4AUxo.js";import{t}from"./lang-BhdoeOxR.js";var n=e=>String(e).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/"/g,`&quot;`),r=e=>/^(https?:\/\/|mailto:|\.\/)/i.test(e)?n(e):`#`,i=(e,t)=>new Intl.NumberFormat(t,{useGrouping:!1}).format(e),a=e=>e===`en`?`./`:`../`,o=(e,t)=>e.replace(/(["'])\.\//g,`$1${a(t)}`),s=e=>e.map(n).join(`<br>`);function c(e){let r=t=>`${e.url}${t===`en`?``:`${t}/`}`,i={"@context":`https://schema.org`,"@type":`Person`,name:e.name,url:e.url,image:(t=>new URL(t,e.url).href)(e.close.photo.src),jobTitle:e.jobTitle,worksFor:{"@type":`Organization`,name:`Concentrix`},address:{"@type":`PostalAddress`,addressLocality:`Kuala Lumpur`,addressCountry:`MY`},email:`mailto:${e.links.email}`,sameAs:[e.links.linkedin,e.links.chapterverve],alumniOf:[`Tabarestan University`,`Asia Pacific University`,`Staffordshire University`].map(e=>({"@type":`CollegeOrUniversity`,name:e}))};return`<title>${n(e.title)}</title>
  <meta name="description" content="${n(e.description)}">
  <link rel="canonical" href="${r(e.lang)}">
  ${Object.keys(t).map(e=>`<link rel="alternate" hreflang="${e}" href="${r(e)}">`).join(``)}<link rel="alternate" hreflang="x-default" href="${e.url}">
  <meta property="og:type" content="profile"><meta property="og:title" content="${n(e.title)}"><meta property="og:description" content="${n(e.description)}">
  <meta property="og:url" content="${r(e.lang)}"><meta property="og:image" content="${e.url}share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(i).replace(/</g,`\\u003c`)}<\/script>`}function l(a){let{building:c,close:l}=a,u=Object.fromEntries(Object.entries(a.links).map(([e,t])=>[e,e===`email`?n(t):r(t)])),d=(t,n,r)=>`
  <section class="scene scene--${e[t].id}" id="${e[t].id}" style="--len:${e[t].len}" aria-labelledby="t${t+1}" data-scene="${t+1}">
    <div class="stage"><div class="frame">${r}</div></div>
  </section>`,f=e=>`<span class="visually-hidden">${n(e.before+i(e.to,a.lang)+e.after)}</span><span class="figure__live" aria-hidden="true">${n(e.before)}<span data-count="${+e.from},${+e.to}">${i(e.to,a.lang)}</span>${n(e.after)}</span>`,p=(e,t,i)=>`<figure class="${t}" data-fade="${i}"><img src="${r(e.src)}" width="${+e.width}" height="${+e.height}" loading="lazy" alt="${n(e.alt)}"><figcaption>${n(e.caption)}</figcaption></figure>`,m=`<button type="button" class="langs__open" popovertarget="langs"><span class="visually-hidden">${n(a.nav.language)}: </span><span class="langs__name">${t[a.lang].name}</span><span class="langs__code" aria-hidden="true">${a.lang.toUpperCase()}</span></button>
  <ul class="langs" id="langs" popover aria-label="${n(a.nav.language)}">${a.languages.map(e=>`<li><a href="./${e===`en`?``:`${e}/`}" lang="${e}" hreflang="${e}"${e===a.lang?` aria-current="page"`:``}>${t[e].name}</a></li>`).join(``)}</ul>`;return o(`
<a class="skip" href="#sunrise" data-end>${n(a.nav.skip)}</a>
<div class="film" aria-hidden="true">
  <picture><source media="(max-aspect-ratio: 1/1)" srcset="./stills/poster-phone.webp"><img class="film__still is-on" src="./stills/poster.webp" alt="" width="1920" height="1200" fetchpriority="high"></picture>
  <canvas id="film" aria-hidden="true"></canvas>
</div>
<header class="nav">
  <a class="nav__name" href="#dusk" data-start>${n(a.name)}</a>
  <nav aria-label="${n(a.nav.label)}"><a href="${u.cv}" download>${n(a.nav.cv)}</a><a href="#sunrise" data-end class="nav__wide">${n(a.nav.contact)}</a>${m}</nav>
</header>
<main>${d(0,``,`
    <div class="hero" data-beat="0,0.5">
      <h1 id="t1">${s(a.hero.title)}</h1>
      <p class="lead">${n(a.hero.text)}</p>
      <p class="actions"><a class="btn" href="${u.cv}" download>${n(a.hero.cv)}</a><a class="btn btn--quiet" href="#sunrise" data-end>${n(a.hero.contact)}</a></p>
    </div>`)}${d(1,``,`
    <div class="chalus" data-beat="0.2,0.7">
      <h2 id="t2" class="giant" data-line>${n(a.chalus.title)}</h2>
      <p class="lead" data-fade>${n(a.chalus.text)}</p>
      <p class="fact" data-fade="1">${n(a.chalus.fact)}</p>
    </div>`)}${d(2,``,`
    <div class="move" data-beat="0.2,0.88">
      <p class="figure" data-fade><span class="visually-hidden">${(+a.move.km).toLocaleString(a.lang)} ${n(a.move.unit)}</span><span aria-hidden="true"><span data-km>${(+a.move.km).toLocaleString(a.lang)}</span> ${n(a.move.unit)}</span></p>
      <h2 id="t3" class="title" data-line="1">${n(a.move.title)}</h2>
      <p class="lead" data-fade="3">${n(a.move.text)}</p>
    </div>`)}${d(3,``,`
    <div class="study" data-beat="0.16,0.86">
      <h2 id="t4" class="section" data-line>${n(a.study.title)}</h2>
      ${a.study.strands.map((e,t)=>`<div class="strand" data-fade="${2+t*3}"><h3>${n(e.title)}</h3><p>${n(e.years)}. ${n(e.text)}</p></div>`).join(``)}
    </div>`)}${d(4,``,`
    <div class="account">
      <h2 id="t5" class="title" data-beat="0.1,0.76" data-line>${n(a.account.title)}</h2>
      <ol class="names">${a.account.names.map((e,t)=>`<li data-beat="${[[.13,.31],[.34,.52],[.56,.76]][t]}"><span class="giant" data-line>${n(e.name)}</span> <span class="names__year" data-fade>${i(e.year,a.lang)}</span></li>`).join(``)}</ol>
      <ol class="roles">${a.account.roles.map((e,t)=>`<li style="--step:${t}" data-beat="${[.15,.36,.46,.58][t]},0.76"><span data-fade>${n(e.role)}<br><time datetime="${+e.year}">${i(e.year,a.lang)}</time></span></li>`).join(``)}</ol>
      <div class="badges" data-beat="0.57,0.76">${a.account.photos.map((e,t)=>p(e,`badge`,t+1)).join(``)}</div>
    </div>`)}${d(5,``,`
    <div class="cities">
      <div class="cities__head" data-beat="0.2,0.75"><h2 id="t6" class="title" data-line>${n(a.cities.title)}</h2><p data-fade="1">${n(a.cities.list)}</p></div>
      <ul class="results">${a.cities.results.map((e,t)=>`<li data-beat="${[[.27,.41],[.45,.58],[.62,.75],[.79,.95]][t]}"><strong class="figure" data-fade>${f(e)}</strong><span class="lead" data-fade="1">${n(e.text)}</span>${e.photo?p(e.photo,`team`,2):``}</li>`).join(``)}</ul>
    </div>`)}${d(6,``,`
    <div class="agent" data-beat="0.1,0.49">
      <h2 id="t7" class="section" data-line>${n(c.title)}</h2>
      <p class="lead" data-fade="1">${n(c.text)}</p>
      <ol class="wiring">${c.steps.map(e=>e?`<li data-node data-fade="8"><span>${n(e)}</span></li>`:`<li data-node class="wiring__ask" data-fade="8"><button type="button" class="approve" data-approve data-done="${n(c.approved)}">${n(c.approve)}</button><span>${n(c.approveLabel)}</span></li>`).join(``)}</ol>
    </div>
    <div class="products" data-beat="0.58,0.82">
      <div class="product"><h3 class="section" data-line>${n(c.chapterverve.title)}</h3><p data-fade="1">${n(c.chapterverve.text)}</p><p data-fade="1"><a class="link" href="${u.chapterverve}">${n(c.chapterverve.link)}</a></p></div>
      <figure class="shot" data-slot="chapterverve" data-kind="product" data-fade><img src="${r(c.chapterverve.photo.src)}" width="2000" height="1250" loading="lazy" alt="${n(c.chapterverve.photo.alt)}"></figure>
      <div class="also" data-fade="2"><h3>${n(c.docforge.title)}</h3><p>${n(c.docforge.text)}</p></div>
      <div class="also" data-fade="3"><h3>${n(c.certificates.title)}</h3><ul>${c.certificates.list.map(e=>`<li>${n(e)}</li>`).join(``)}</ul></div>
    </div>`)}${d(7,``,`
    <div class="close" data-beat="0.77,2">
      <h2 id="t8" class="display" tabindex="-1" data-line>${s(l.title)}</h2>
      <picture class="portrait" data-fade="1"><source media="(max-aspect-ratio: 1/1)" srcset="${r(l.photo.phone||l.photo.src)}" width="${l.photo.phone?480:960}" height="${l.photo.phone?480:1200}"><img src="${r(l.photo.src)}" width="960" height="1200" loading="lazy" alt="${n(l.photo.alt)}"></picture>
      <div class="close__body" data-fade="1">
        <p class="lead">${n(l.text)}</p>
        <p class="actions"><a class="btn" href="${u.cv}" download aria-label="${n(l.cv)}, ${n(l.cvNote)}">${n(l.cv)}</a><a class="btn btn--quiet" href="${u.cvOperations}" download>${n(l.cvOperations)}</a></p>
        <ul class="contact"><li><a href="mailto:${u.email}">${n(l.email)}</a></li><li><a href="${u.linkedin}">${n(l.linkedin)}</a></li><li><a href="${u.whatsapp}">${n(l.whatsapp)}</a></li></ul>
      </div>
    </div>`)}
</main>
<footer class="foot"><p>${n(l.footer)}</p><p data-credits>${n(l.credits)}</p></footer>`,a.lang)}var u=(e,n)=>o(e,n.lang).replace(/<html[^>]*>/,`<html lang="${n.lang}"${t[n.lang].dir?` dir="${t[n.lang].dir}"`:``}>`).replace(/<!--head-->[^]*<!--\/head-->/,()=>`<!--head-->${c(n)}<!--/head-->`).replace(/<!--body-->[^]*<!--\/body-->/,()=>`<!--body-->${l(n)}<!--/body-->`);export{l as body,c as head,u as page};