"use client";

import { pickText } from "@/lib/journey/normalize";

// The CVs, as boarding passes. A pass without a file is left out; the first
// one falls back to the site's main CV link. Clicking tears the stub off
// (CSS, skipped with reduced motion) while the PDF opens in a new tab.
export default function BoardingPasses({ passes, cvUrl, locale, labels, name, from, to }) {
  const shown = passes
    .map((pass, index) => ({ ...pass, url: pass.fileUrl || (index === 0 && cvUrl && cvUrl !== "#" ? cvUrl : "") }))
    .filter((pass) => pass.visible !== false && pass.url);
  if (shown.length === 0) return null;

  // The stub tears off, then comes back, so the pass can be used again.
  const tear = (event) => {
    const ticket = event.currentTarget;
    clearTimeout(Number(ticket.dataset.mendTimer));
    ticket.classList.remove("is-torn");
    // Restart the animation on repeated clicks.
    void ticket.offsetWidth;
    ticket.classList.add("is-torn");
    const mend = () => ticket.classList.remove("is-torn");
    ticket.addEventListener("animationend", mend, { once: true });
    ticket.dataset.mendTimer = String(setTimeout(mend, 1400));
  };

  return (
    <ul className="boarding-passes">
      {shown.map((pass, index) => {
        const label = pickText(pass.label, locale);
        return (
          <li key={index}>
            <a
              className="boarding-pass"
              href={pass.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={tear}
            >
              <span className="boarding-pass__main">
                <span className="boarding-pass__kind">{labels.pass}</span>
                <span className="boarding-pass__title">{label}</span>
                <span className="boarding-pass__route">
                  <span>
                    <small>{labels.from}</small>
                    {from}
                  </span>
                  <i className="fa-solid fa-plane" aria-hidden="true"></i>
                  <span>
                    <small>{labels.to}</small>
                    {to}
                  </span>
                </span>
                <span className="boarding-pass__passenger">
                  <small>{labels.passenger}</small>
                  {name}
                </span>
              </span>
              <span className="boarding-pass__stub">
                <i className="fa-solid fa-download" aria-hidden="true"></i>
                <span className="boarding-pass__barcode" aria-hidden="true"></span>
                PDF
              </span>
              <span className="visually-hidden"> ({labels.passFile})</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
