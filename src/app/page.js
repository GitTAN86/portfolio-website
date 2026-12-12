"use client";

import { useState, useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ScrollThemeManager from "@/components/ScrollThemeManager";
import SiteHeader from "@/components/SiteHeader";
import ParticleBackground from "@/components/ParticleBackground";
import About from "@/components/About";
import Footer from "@/components/Footer";
import FeedbackModal from "@/components/FeedbackModal";
import AdminLink from "@/components/AdminLink";
import Journey from "@/components/journey/Journey";
import Projects, { hasProjectsSection } from "@/components/Projects";
import { useLiteMode } from "@/lib/journey/useLiteMode";
import { journeyLabels } from "@/lib/journey/labels";
import { DEFAULT_CMS_DATA } from "@/lib/defaultContent";
import { DEFAULT_JOURNEY } from "@/lib/journey/defaults";
import { normalizeJourney } from "@/lib/journey/normalize";
import { scrollToSection } from "@/lib/scrollToSection";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const HEADER_LABELS = {
  en: { journey: "Journey", about: "About", skills: "Skills", experience: "Experience", contact: "Contact", skip: "Skip to content", openMenu: "Open menu", closeMenu: "Close menu", nav: "Main" },
  fa: { journey: "مسیر من", about: "درباره من", skills: "مهارت‌ها", experience: "سوابق کاری", contact: "تماس", skip: "رفتن به محتوا", openMenu: "باز کردن منو", closeMenu: "بستن منو", nav: "اصلی" },
  de: { journey: "Werdegang", about: "Über mich", skills: "Kompetenzen", experience: "Erfahrung", contact: "Kontakt", skip: "Zum Inhalt springen", openMenu: "Menü öffnen", closeMenu: "Menü schließen", nav: "Hauptmenü" },
  ms: { journey: "Perjalanan", about: "Tentang", skills: "Kemahiran", experience: "Pengalaman", contact: "Hubungi", skip: "Langkau ke kandungan", openMenu: "Buka menu", closeMenu: "Tutup menu", nav: "Utama" },
  es: { journey: "Trayectoria", about: "Sobre mí", skills: "Habilidades", experience: "Experiencia", contact: "Contacto", skip: "Saltar al contenido", openMenu: "Abrir menú", closeMenu: "Cerrar menú", nav: "Principal" },
};

const parseLocalized = (field, defaultObj, customLangs = null) => {
  const defaultLangs = [
    { code: "en", name: "English", flag: "🇬🇧" },
    { code: "fa", name: "فارسی", flag: "🇮🇷", dir: "rtl" },
    { code: "de", name: "Deutsch", flag: "🇩🇪" },
    { code: "ms", name: "Melayu", flag: "🇲🇾" }
  ];
  const langs = customLangs || defaultLangs;
  
  const obj = {};
  langs.forEach(l => {
    obj[l.code] = (defaultObj && defaultObj[l.code]) || "";
  });

  if (!field) return obj;

  if (typeof field === "string") {
    langs.forEach(l => {
      if (l.code === "fa" && field === "Bahman Noushabadi") {
        obj[l.code] = "بهمن نوش آبادی";
      } else {
        obj[l.code] = field;
      }
    });
    return obj;
  }

  langs.forEach(l => {
    obj[l.code] = field[l.code] || field.en || (defaultObj && defaultObj[l.code]) || "";
  });
  return obj;
};

const parseSkills = (arr, defaultSkills = [], customLangs = null) => {
  if (!arr || !Array.isArray(arr)) return defaultSkills;
  return arr.map((item, idx) => {
    const defItem = defaultSkills[idx] || {};
    return {
      title: parseLocalized(item.title, defItem.title || { en: "" }, customLangs),
      description: parseLocalized(item.description, defItem.description || { en: "" }, customLangs),
      icon: item.icon || defItem.icon || "fa-solid fa-star"
    };
  });
};

const parseExperience = (arr, defaultExp = [], customLangs = null) => {
  if (!arr || !Array.isArray(arr)) return defaultExp;
  return arr.map((item, idx) => {
    const defItem = defaultExp[idx] || {};
    return {
      title: parseLocalized(item.title, defItem.title || { en: "" }, customLangs),
      company: parseLocalized(item.company, defItem.company || { en: "" }, customLangs),
      date: item.date || defItem.date || "",
      bullets: Array.isArray(item.bullets)
        ? item.bullets.map(b => parseLocalized(b, { en: "" }, customLangs))
        : (defItem.bullets || [])
    };
  });
};

const parseAboutSlides = (arr, customLangs = null) => {
  if (!arr || !Array.isArray(arr)) return [];
  return arr.map(slide => ({
    image: slide.image || "",
    title: parseLocalized(slide.title, { en: "" }, customLangs),
    text: parseLocalized(slide.text, { en: "" }, customLangs)
  }));
};

export default function Home() {
  const [data, setData] = useState(() => ({ ...DEFAULT_CMS_DATA, journey: normalizeJourney(undefined, DEFAULT_JOURNEY) }));
  const [isMobile, setIsMobile] = useState(false);
  const [locale, setLocale] = useState("en");
  const { lite, setLite } = useLiteMode();

  useEffect(() => {
    if (typeof document === "undefined") return;
    const supportedLanguages = data.supportedLanguages || [
      { code: "en", name: "English", flag: "🇬🇧" },
      { code: "fa", name: "فارسی", flag: "🇮🇷", dir: "rtl" },
      { code: "de", name: "Deutsch", flag: "🇩🇪" },
      { code: "ms", name: "Melayu", flag: "🇲🇾" }
    ];
    const activeLang = supportedLanguages.find(l => l.code === locale) || { code: "en" };
    const isRtl = activeLang.dir === "rtl";

    if (isRtl) {
      document.documentElement.dir = "rtl";
      document.documentElement.lang = locale;
      document.body.style.fontFamily = locale === "fa" ? "'Vazirmatn', 'Space Grotesk', sans-serif" : "";
    } else {
      document.documentElement.dir = "ltr";
      document.documentElement.lang = locale;
      document.body.style.fontFamily = "";
    }
  }, [locale, data.supportedLanguages]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const checkMobile = () => {
      const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || window.matchMedia("(pointer: coarse)").matches;
      const isSmallScreen = window.matchMedia("(max-width: 1024px)").matches;
      setIsMobile(isSmallScreen || isTouch);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // ── Skills refs ───────────────────────────────────────────────
  const skillsContainerRef = useRef(null);
  const skillsPinRef = useRef(null);
  const skillsTitleRef = useRef(null);

  // ── CMS Fetch ────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(
          "https://firestore.googleapis.com/v1/projects/portfolio-6c69f/databases/(default)/documents/content/main"
        );
        if (!res.ok) return;
        const json = await res.json();
        const f = json.fields || {};
        const ex = (v) => {
          if (!v) return null;
          if (v.stringValue !== undefined) return v.stringValue;
          if (v.booleanValue !== undefined) return v.booleanValue;
          if (v.integerValue !== undefined) return parseInt(v.integerValue, 10);
          if (v.doubleValue !== undefined) return parseFloat(v.doubleValue);
          if (v.arrayValue) return (v.arrayValue.values || []).map(ex);
          if (v.mapValue) {
            const m = {};
            for (const k in v.mapValue.fields) m[k] = ex(v.mapValue.fields[k]);
            return m;
          }
          return null;
        };
        const loadedLangs = ex(f.supportedLanguages) || [
          { code: "en", name: "English", flag: "🇬🇧" },
          { code: "fa", name: "فارسی", flag: "🇮🇷", dir: "rtl" },
          { code: "de", name: "Deutsch", flag: "🇩🇪" },
          { code: "ms", name: "Melayu", flag: "🇲🇾" }
        ];
        const loadedEnabled = ex(f.enabledLanguages) || ["en", "fa", "de", "ms"];

        const parsedHeroName = parseLocalized(ex(f.heroName), DEFAULT_CMS_DATA.heroName, loadedLangs);
        const parsedHeroTagline = parseLocalized(ex(f.heroTagline), DEFAULT_CMS_DATA.heroTagline, loadedLangs);
        const parsedHeroHeadline = parseLocalized(ex(f.heroHeadline), DEFAULT_CMS_DATA.heroHeadline, loadedLangs);
        const parsedAboutText = parseLocalized(ex(f.aboutText), DEFAULT_CMS_DATA.aboutText, loadedLangs);
        const parsedSkills = parseSkills(ex(f.skills), DEFAULT_CMS_DATA.skills, loadedLangs);
        const parsedExperience = parseExperience(ex(f.experience), DEFAULT_CMS_DATA.experience, loadedLangs);
        const parsedAboutSlides = parseAboutSlides(ex(f.aboutSlides), loadedLangs);

        setData({
          heroName: parsedHeroName,
          heroTagline: parsedHeroTagline,
          heroHeadline: parsedHeroHeadline,
          aboutText: parsedAboutText,
          skills: parsedSkills,
          experience: parsedExperience,
          profileImage: ex(f.profileImage) || DEFAULT_CMS_DATA.profileImage,
          gallery: ex(f.gallery) || DEFAULT_CMS_DATA.gallery,
          linkedin: ex(f.linkedin) || DEFAULT_CMS_DATA.linkedin,
          email: ex(f.email) || DEFAULT_CMS_DATA.email,
          whatsapp: ex(f.whatsapp) || DEFAULT_CMS_DATA.whatsapp,
          cvUrl: ex(f.cvUrl) || DEFAULT_CMS_DATA.cvUrl,
          aboutSlides: parsedAboutSlides,
          sectionVisibility: ex(f.sectionVisibility) || {},
          themes: ex(f.themes) || {},
          nationality: ex(f.nationality) || DEFAULT_CMS_DATA.nationality,
          overrideTheme: ex(f.overrideTheme) || DEFAULT_CMS_DATA.overrideTheme,
          aboutFontFamily: ex(f.aboutFontFamily) || DEFAULT_CMS_DATA.aboutFontFamily,
          aboutTextAlign: ex(f.aboutTextAlign) || DEFAULT_CMS_DATA.aboutTextAlign,
          heroFontFamily: ex(f.heroFontFamily) || DEFAULT_CMS_DATA.heroFontFamily,
          heroTextAlign: ex(f.heroTextAlign) || DEFAULT_CMS_DATA.heroTextAlign,
          skillsFontFamily: ex(f.skillsFontFamily) || DEFAULT_CMS_DATA.skillsFontFamily,
          skillsTextAlign: ex(f.skillsTextAlign) || DEFAULT_CMS_DATA.skillsTextAlign,
          experienceFontFamily: ex(f.experienceFontFamily) || DEFAULT_CMS_DATA.experienceFontFamily,
          experienceTextAlign: ex(f.experienceTextAlign) || DEFAULT_CMS_DATA.experienceTextAlign,
          supportedLanguages: loadedLangs,
          enabledLanguages: loadedEnabled,
          journey: normalizeJourney(ex(f.journey), DEFAULT_JOURNEY, loadedLangs)
        });
      } catch (e) {
        console.warn("CMS fetch failed, using defaults:", e);
      }
    };
    load();
  }, []);

  // ── Skills Timeline (step-by-step card reveal) ─────────────
  useEffect(() => {
    const container = skillsContainerRef.current;
    const pin = skillsPinRef.current;
    const titleEl = skillsTitleRef.current;

    if (!container || !pin || !data.skills?.length) return;

    const cards = Array.from(pin.querySelectorAll(".skill-card"));
    if (cards.length === 0) return;

    gsap.killTweensOf([titleEl, ...cards]);
    if (prefersReducedMotion()) {
      gsap.set([titleEl, ...cards].filter(Boolean), { clearProps: "opacity,transform" });
      return;
    }
    if (titleEl) gsap.set(titleEl, { opacity: 0, y: 30 });
    gsap.set(cards, { opacity: 0, x: -70, scale: 0.88 });

    if (isMobile) {
      // Mobile / Touch screens: Stagger-fade in on first scroll
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: container,
          start: "top 85%",
          toggleActions: "play none none reverse",
        },
      });

      if (titleEl) {
        tl.to(titleEl, { opacity: 1, y: 0, ease: "power2.out", duration: 0.6 });
      }
      tl.to(cards, {
        opacity: 1,
        x: 0,
        scale: 1,
        ease: "power3.out",
        stagger: 0.15,
        duration: 0.8,
      }, "-=0.4");

      ScrollTrigger.refresh();

      return () => {
        tl.scrollTrigger?.kill();
        if (titleEl) gsap.killTweensOf(titleEl);
        gsap.killTweensOf(cards);
      };
    } else {
      // Desktop: cards finish revealing as the section reaches the top of the
      // screen, so the menu link to #skills always lands on visible cards.
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: container,
          start: "top 85%",
          end: "top 15%",
          scrub: 1,
          invalidateOnRefresh: true,
        },
      });

      if (titleEl) {
        tl.to(titleEl, { opacity: 1, y: 0, ease: "power2.out", duration: 0.6 }, 0);
      }
      cards.forEach((card, i) => {
        tl.to(card, { opacity: 1, x: 0, scale: 1, ease: "power3.out", duration: 1.2 }, 0.3 + i * 0.35);
      });

      ScrollTrigger.refresh();

      return () => {
        tl.scrollTrigger?.kill();
        if (titleEl) gsap.killTweensOf(titleEl);
        gsap.killTweensOf(cards);
      };
    }
  }, [data.skills, isMobile]);

  const headerLabels = HEADER_LABELS[locale] || HEADER_LABELS.en;
  const navItems = [
    "journey",
    data.sectionVisibility?.about !== false && "about",
    data.sectionVisibility?.skills !== false && "skills",
    hasProjectsSection(data.journey) && "projects",
    "contact",
  ]
    .filter(Boolean)
    .map((id) => ({ id, label: id === "projects" ? journeyLabels(locale).projects : headerLabels[id] }));

  const themes = data.themes || {
    theme1: { bg: "#F9F9FB", text: "#202124", textMuted: "#5f6368", primary: "#4285F4", secondary: "#EA4335", tertiary: "#b100ff" },
    theme2: { bg: "#D4DFEB", text: "#202124", textMuted: "#5f6368", primary: "#4285F4", secondary: "#EA4335", tertiary: "#b100ff" },
    theme3: { bg: "#2C3E50", text: "#F9F9FB", textMuted: "#B0BEC5", primary: "#4285F4", secondary: "#EA4335", tertiary: "#b100ff" },
    theme4: { bg: "#05050A", text: "#ffffff", textMuted: "#a0a0a0", primary: "#4285F4", secondary: "#EA4335", tertiary: "#b100ff" }
  };

  return (
    <>
      <ScrollThemeManager overrideTheme={data.overrideTheme} />
      {<ParticleBackground />}

      <SiteHeader
        name={typeof data.heroName === "object" ? (data.heroName?.[locale] || data.heroName?.en || "") : data.heroName}
        items={navItems}
        labels={headerLabels}
      >
        <button
          type="button"
          className="journey-lite-toggle"
          aria-pressed={lite}
          onClick={() => setLite(!lite)}
        >
          <i className="fa-solid fa-feather" aria-hidden="true"></i>
          <span>{journeyLabels(locale).lite}</span>
        </button>
        {(!data.enabledLanguages || data.enabledLanguages.length > 1) && (
          <select
          value={locale}
          onChange={e => setLocale(e.target.value)}
          className="lang-switcher-select"
          aria-label="Language"
        >
          {(data.supportedLanguages || [
            { code: "en", name: "English", flag: "🇬🇧" },
            { code: "fa", name: "فارسی", flag: "🇮🇷", dir: "rtl" },
            { code: "de", name: "Deutsch", flag: "🇩🇪" },
            { code: "ms", name: "Melayu", flag: "🇲🇾" }
          ]).map(l => {
            if (l.code === "en" || !data.enabledLanguages || data.enabledLanguages.includes(l.code)) {
              return (
                <option key={l.code} value={l.code} style={{ background: '#1a1a2e', color: 'white' }}>
                  {l.flag}  {l.name}
                </option>
              );
            }
            return null;
          })}
        </select>
        )}
      </SiteHeader>

      {/* Dynamic Theme Colors Injection */}
      <style>{`
        body.theme-1 {
          --color-bg: ${themes.theme1?.bg || "#F9F9FB"};
          --color-text: ${themes.theme1?.text || "#202124"};
          --color-text-muted: ${themes.theme1?.textMuted || "#5f6368"};
          --color-primary: ${themes.theme1?.primary || "#4285F4"};
          --color-secondary: ${themes.theme1?.secondary || "#EA4335"};
          --color-tertiary: ${themes.theme1?.tertiary || "#b100ff"};
        }
        body.theme-2 {
          --color-bg: ${themes.theme2?.bg || "#D4DFEB"};
          --color-text: ${themes.theme2?.text || "#202124"};
          --color-text-muted: ${themes.theme2?.textMuted || "#5f6368"};
          --color-primary: ${themes.theme2?.primary || "#4285F4"};
          --color-secondary: ${themes.theme2?.secondary || "#EA4335"};
          --color-tertiary: ${themes.theme2?.tertiary || "#b100ff"};
        }
        body.theme-3 {
          --color-bg: ${themes.theme3?.bg || "#2C3E50"};
          --color-text: ${themes.theme3?.text || "#F9F9FB"};
          --color-text-muted: ${themes.theme3?.textMuted || "#B0BEC5"};
          --color-primary: ${themes.theme3?.primary || "#4285F4"};
          --color-secondary: ${themes.theme3?.secondary || "#EA4335"};
          --color-tertiary: ${themes.theme3?.tertiary || "#b100ff"};
        }
        body.theme-4 {
          --color-bg: ${themes.theme4?.bg || "#05050A"};
          --color-text: ${themes.theme4?.text || "#ffffff"};
          --color-text-muted: ${themes.theme4?.textMuted || "#a0a0a0"};
          --color-primary: ${themes.theme4?.primary || "#4285F4"};
          --color-secondary: ${themes.theme4?.secondary || "#EA4335"};
          --color-tertiary: ${themes.theme4?.tertiary || "#b100ff"};
        }
      `}</style>

      <span id="main-content" tabIndex={-1} />

      <Journey data={data} locale={locale} lite={lite} />

      {/* ── ABOUT ME ── */}
      {data.sectionVisibility?.about !== false && (
        <div className="content-wrapper">
          <About data={data} locale={locale} />
        </div>
      )}

      {/* ── SKILLS SECTION (card reveal on scroll) ── */}
      {data.sectionVisibility?.skills !== false && (
        <section
          ref={skillsContainerRef}
          id="skills"
          className="scroll-section"
          style={{
            position: "relative",
            width: "100%",
            minHeight: isMobile ? "auto" : "100vh",
            padding: isMobile ? "5rem 0" : "0",
            backgroundColor: "transparent",
            opacity: 1,
            transform: "none",
            transition: "none",
          }}
        >
          <div
            ref={skillsPinRef}
            className="skills-pin"
            style={{
              position: "relative",
              width: "100%",
              minHeight: isMobile ? "auto" : "100vh",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: isMobile ? "flex-start" : "center",
              padding: isMobile ? "0 1.5rem" : "6rem 2rem",
            }}
          >
            <h2
              ref={skillsTitleRef}
              className="section-title"
              style={{
                marginBottom: "2.5rem",
                willChange: "transform, opacity",
                fontFamily: data?.skillsFontFamily || "inherit"
              }}
            >
              {locale === "fa" ? "شایستگی‌های کلیدی" : locale === "de" ? "Kernkompetenzen" : locale === "ms" ? "Kecekapan Teras" : "Core Competencies"}
            </h2>
            {data.sectionVisibility?.skillsGrid !== false && (
              <div className="skills-grid" style={{ width: "100%", maxWidth: "1200px" }}>
                {data.skills.map((skill, index) => (
                  <div
                    key={index}
                    className="glass-card skill-card"
                    style={{
                      willChange: "transform, opacity",
                      fontFamily: data?.skillsFontFamily || "inherit",
                      textAlign: data?.skillsTextAlign || "left"
                    }}
                  >
                    <i className={`${skill.icon || "fa-solid fa-star"} skill-icon`} aria-hidden="true"></i>
                    <h3 style={{ fontFamily: data?.skillsFontFamily || "inherit" }}>{skill.title?.[locale] || skill.title?.["en"] || ""}</h3>
                    <p
                      style={{
                        fontFamily: data?.skillsFontFamily || "inherit",
                        textAlign: data?.skillsTextAlign || "left"
                      }}
                    >
                      {skill.description?.[locale] || skill.description?.["en"] || ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <Projects journey={data.journey} locale={locale} />

      {/* ── DOWNSTREAM CONTENT ── */}
      <main className="content-wrapper">
        <div style={{ height: "2rem" }} />
        <Footer data={data} locale={locale} />
      </main>

      <FeedbackModal />
      <AdminLink />
    </>
  );
}
