"use client";

import { useEffect, useState } from "react";
import { scrollToSection } from "@/lib/scrollToSection";

const useActiveSection = (ids) => {
  const [activeId, setActiveId] = useState(null);
  const idsKey = ids.join(",");

  useEffect(() => {
    const sections = idsKey
      .split(",")
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    if (sections.length === 0) return;

    // A section counts as current while it crosses the middle band of the screen.
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length > 0) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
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
          {children && <div className="site-header__lang">{children}</div>}
        </div>
      </div>
    </header>
  );
}
