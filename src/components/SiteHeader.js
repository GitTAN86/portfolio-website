"use client";

import { useEffect, useState } from "react";
import { scrollToSection } from "@/lib/scrollToSection";

const useActiveSection = (ids) => {
  const [activeId, setActiveId] = useState(null);
  const idsKey = ids.join(",");

  useEffect(() => {
    const ids = idsKey.split(",").filter(Boolean);
    if (ids.length === 0) return;

    // Exactly one section is current: the last one whose top has reached the
    // middle of the screen (About and Skills are markers inside the passport,
    // so they have a top but no height). Re-checked every scroll frame so a
    // fast trip can't skip it. Looked up each time: sections can be
    // replaced when late content arrives.
    const pick = () => {
      frame = 0;
      const middle = window.innerHeight / 2;
      let current = null;
      ids.forEach((id) => {
        const section = document.getElementById(id);
        if (section && section.getBoundingClientRect().top <= middle) current = section;
      });
      if (current) setActiveId(current.id);
    };
    let frame = requestAnimationFrame(pick);
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(pick);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [idsKey]);

  return activeId;
};

/**
 * Fixed top bar: name, section links and the language switcher (children).
 * On small screens the links and the switcher fold into a menu panel.
 */
export default function SiteHeader({ name, items, labels, children }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const activeId = useActiveSection(items.map((item) => item.id));

  useEffect(() => {
    if (!isMenuOpen) return;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setIsMenuOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [isMenuOpen]);

  const goTo = (id) => (event) => {
    setIsMenuOpen(false);
    scrollToSection(event, id);
  };

  return (
    <header className="site-header">
      <a href="#main-content" className="skip-link">
        {labels.skip}
      </a>
      <div className="site-header__inner">
        <a href="#journey" className="site-header__brand" onClick={goTo("journey")}>
          {name}
        </a>

        <button
          type="button"
          className="site-header__toggle"
          aria-expanded={isMenuOpen}
          aria-controls="site-nav"
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          <i className={`fa-solid ${isMenuOpen ? "fa-xmark" : "fa-bars"}`} aria-hidden="true"></i>
          <span className="visually-hidden">{isMenuOpen ? labels.closeMenu : labels.openMenu}</span>
        </button>

        <div id="site-nav" className={`site-nav${isMenuOpen ? " is-open" : ""}`}>
          <nav aria-label={labels.nav}>
            <ul>
              {items.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    aria-current={activeId === item.id ? "true" : undefined}
                    onClick={goTo(item.id)}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          {/* Choosing a language or Lite view closes the phone menu. */}
          {children && (
            <div className="site-header__lang" onClick={(event) => event.target.closest("button") && setIsMenuOpen(false)} onChange={() => setIsMenuOpen(false)}>
              {children}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
