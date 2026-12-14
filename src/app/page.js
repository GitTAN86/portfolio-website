"use client";

import { useState, useEffect } from "react";
import SiteHeader from "@/components/SiteHeader";
import VisitTracker from "@/components/VisitTracker";
import PinnedPassport from "@/components/travel/PinnedPassport";
import DeparturesBoard, { hasBoard } from "@/components/travel/DeparturesBoard";
import Gate from "@/components/travel/Gate";
import FeedbackModal from "@/components/FeedbackModal";
import AdminLink from "@/components/AdminLink";
import Journey from "@/components/journey/Journey";
import { useLiteMode } from "@/lib/journey/useLiteMode";
import { journeyLabels } from "@/lib/journey/labels";
import { DEFAULT_CMS_DATA } from "@/lib/defaultContent";
import { DEFAULT_JOURNEY } from "@/lib/journey/defaults";
import { normalizeJourney } from "@/lib/journey/normalize";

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

// Each language's own name, spelled correctly whatever the CMS list says.
const NATIVE_NAMES = { en: "English", fa: "فارسی", de: "Deutsch", ms: "Melayu", es: "Español" };

export default function Home() {
  const [data, setData] = useState(() => ({ ...DEFAULT_CMS_DATA, journey: normalizeJourney(undefined, DEFAULT_JOURNEY) }));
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

  const headerLabels = HEADER_LABELS[locale] || HEADER_LABELS.en;
  const siteName = typeof data.heroName === "object" ? (data.heroName?.[locale] || data.heroName?.en || "") : data.heroName;
  const navItems = [
    "journey",
    data.sectionVisibility?.about !== false && "about",
    data.sectionVisibility?.skills !== false && "skills",
    hasBoard(data, locale) && "projects",
    "contact",
  ]
    .filter(Boolean)
    .map((id) => ({ id, label: id === "projects" ? journeyLabels(locale).projects : headerLabels[id] }));

  return (
    <>
      <VisitTracker />

      <SiteHeader
        name={siteName}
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
                  {l.flag}  {NATIVE_NAMES[l.code] || l.name}
                </option>
              );
            }
            return null;
          })}
        </select>
        )}
      </SiteHeader>

      <main>
        <span id="main-content" tabIndex={-1} />
        <Journey data={data} locale={locale} lite={lite} />
        <PinnedPassport data={data} locale={locale} />
        <DeparturesBoard data={data} locale={locale} />
        <Gate data={data} locale={locale} />
      </main>

      <footer className="gate-footer">
        <p>
          &copy; {new Date().getFullYear()} {siteName}. {journeyLabels(locale).rights}
        </p>
        <AdminLink label={journeyLabels(locale).admin} />
      </footer>

      <FeedbackModal locale={locale} />
    </>
  );
}
