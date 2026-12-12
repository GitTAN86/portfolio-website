// Interface words around the journey (buttons, landmarks). Career facts are
// not here: those come from the CMS journey object.

export const JOURNEY_LABELS = {
  en: { cv: "Download CV", contact: "Get in touch", greeting: "Hello, I am", chapters: "Chapters", more: "More", close: "Close", lite: "Lite view", start: "Start the journey", story: "Career journey" },
  fa: { cv: "دانلود رزومه", contact: "تماس با من", greeting: "سلام، من", chapters: "فصل‌ها", more: "بیشتر", close: "بستن", lite: "نمای ساده", start: "شروع سفر", story: "مسیر شغلی" },
  de: { cv: "Lebenslauf herunterladen", contact: "Kontakt aufnehmen", greeting: "Hallo, ich bin", chapters: "Kapitel", more: "Mehr", close: "Schließen", lite: "Einfache Ansicht (Lite)", start: "Reise starten", story: "Werdegang" },
  ms: { cv: "Muat turun CV", contact: "Hubungi saya", greeting: "Helo, saya", chapters: "Bab", more: "Lagi", close: "Tutup", lite: "Paparan ringkas (Lite)", start: "Mulakan perjalanan", story: "Perjalanan kerjaya" },
  es: { cv: "Descargar CV", contact: "Contáctame", greeting: "Hola, soy", chapters: "Capítulos", more: "Más", close: "Cerrar", lite: "Vista ligera (Lite)", start: "Empezar el viaje", story: "Trayectoria" },
};

export const journeyLabels = (locale) => JOURNEY_LABELS[locale] || JOURNEY_LABELS.en;
