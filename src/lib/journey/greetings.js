// "Hello" in 70 world languages. They burst from Iran on the globe intro
// (Task 3). x/y/size/floatAmt are left over from the old flat word cloud.
export const GREETINGS = [
  // ── Centre — black, upright ────────────────────────────────────────────────────
  { text: "درود", x: 50, y: 50, size: 5.6, font: "'Noto Nastaliq Urdu', sans-serif", color: "#FF3366", opacity: 1.00, floatAmt: 11, rotate: 0 }, // 25 Farsi
  // ── Inner ring (top 10 spoken) ────────────────────────────────────────────────
  { text: "Hello", x: 28, y: 34, size: 3.0, font: "'Arial', sans-serif", color: "#3B82F6", opacity: 0.92, floatAmt: 7, rotate: 0 }, // 2  English
  { text: "नमस्ते", x: 68, y: 30, size: 2.8, font: "'Arial', sans-serif", color: "#EC4899", opacity: 0.90, floatAmt: 8, rotate: 0 }, // 3  Hindi
  { text: "سلام", x: 16, y: 75, size: 3.8, font: "'Georgia', serif", color: "#F43F5E", opacity: 1.00, floatAmt: 6, rotate: 0 }, // 1  center
  { text: "Hola", x: 63, y: 63, size: 2.7, font: "'Trebuchet MS', sans-serif", color: "#10B981", opacity: 0.88, floatAmt: 9, rotate: 0 }, // 4  Spanish
  { text: "Bonjour", x: 24, y: 65, size: 2.6, font: "'Palatino', serif", color: "#A855F7", opacity: 0.87, floatAmt: 8, rotate: 0 }, // 5  French
  { text: "مرحبا", x: 47, y: 78, size: 2.4, font: "'Arial', sans-serif", color: "#06B6D4", opacity: 0.85, floatAmt: 10, rotate: 0 }, // 6  Arabic
  { text: "হ্যালো", x: 79, y: 58, size: 2.3, font: "'Arial', sans-serif", color: "#FF9100", opacity: 0.83, floatAmt: 9, rotate: 0 }, // 7  Bengali
  { text: "Olá", x: 83, y: 20, size: 2.3, font: "'Times New Roman', serif", color: "#00E5FF", opacity: 0.82, floatAmt: 10, rotate: 0 }, // 8  Portuguese
  { text: "Halo", x: 35, y: 20, size: 2.1, font: "'Arial', sans-serif", color: "#00E676", opacity: 0.82, floatAmt: 11, rotate: 0 }, // 9  Indonesian
  { text: "你好", x: 12, y: 50, size: 2.3, font: "'Arial', sans-serif", color: "#651FFF", opacity: 0.82, floatAmt: 9, rotate: 0 }, // 10 Mandarin/Urdu
  // ── Mid ring ──────────────────────────────────────────────────────────────────
  { text: "Привет", x: 10, y: 65, size: 2.0, font: "'Georgia', serif", color: "#60A5FA", opacity: 0.78, floatAmt: 11, rotate: 0 }, // 11 Russian
  { text: "Hallo", x: 74, y: 75, size: 2.0, font: "'Verdana', sans-serif", color: "#D946EF", opacity: 0.78, floatAmt: 10, rotate: 0 }, // 12 German
  { text: "こんにちは", x: 50, y: 22, size: 1.9, font: "'Arial', sans-serif", color: "#3B82F6", opacity: 0.78, floatAmt: 11, rotate: 0 }, // 13 Japanese
  { text: "नमस्कार", x: 88, y: 40, size: 1.8, font: "'Arial', sans-serif", color: "#FACC15", opacity: 0.76, floatAmt: 10, rotate: 0 }, // 14 Marathi
  { text: "Xin chào", x: 32, y: 83, size: 1.8, font: "'Arial', sans-serif", color: "#00E5FF", opacity: 0.76, floatAmt: 12, rotate: 0 }, // 15 Vietnamese
  { text: "నమస్కారం", x: 65, y: 12, size: 1.7, font: "'Arial', sans-serif", color: "#FF5252", opacity: 0.74, floatAmt: 12, rotate: 0 }, // 16 Telugu
  { text: "Habari", x: 6, y: 22, size: 1.7, font: "'Verdana', sans-serif", color: "#6366F1", opacity: 0.72, floatAmt: 13, rotate: 0 }, // 17 Swahili
  { text: "Sannu", x: 92, y: 65, size: 1.7, font: "'Arial', sans-serif", color: "#14B8A6", opacity: 0.72, floatAmt: 12, rotate: 0 }, // 18 Hausa
  { text: "Merhaba", x: 58, y: 88, size: 1.7, font: "'Verdana', sans-serif", color: "#EC4899", opacity: 0.72, floatAmt: 10, rotate: 0 }, // 19 Turkish
  // ── Outer ring ────────────────────────────────────────────────────────────────
  { text: "Kamusta", x: 78, y: 88, size: 1.6, font: "'Arial', sans-serif", color: "#A855F7", opacity: 0.70, floatAmt: 13, rotate: 0 }, // 21 Tagalog
  { text: "வணக்கம்", x: 38, y: 42, size: 1.6, font: "'Arial', sans-serif", color: "#10B981", opacity: 0.68, floatAmt: 11, rotate: 0 }, // 22 Tamil
  { text: "你好", x: 70, y: 40, size: 1.6, font: "'Arial', sans-serif", color: "#06B6D4", opacity: 0.68, floatAmt: 10, rotate: 0 }, // 23 Cantonese
  { text: "侬好", x: 33, y: 60, size: 1.6, font: "'Arial', sans-serif", color: "#6366F1", opacity: 0.68, floatAmt: 12, rotate: 0 }, // 24 Wu
  { text: "안녕하세요", x: 55, y: 15, size: 1.6, font: "'Arial', sans-serif", color: "#FF5252", opacity: 0.68, floatAmt: 13, rotate: 0 }, // 26 Korean
  { text: "ሰላም", x: 90, y: 78, size: 1.4, font: "'Arial', sans-serif", color: "#3B82F6", opacity: 0.65, floatAmt: 13, rotate: 0 }, // 27 Amharic
  { text: "สวัสดี", x: 46, y: 93, size: 1.4, font: "'Arial', sans-serif", color: "#A855F7", opacity: 0.65, floatAmt: 14, rotate: 0 }, // 28 Thai
  { text: "Sugeng", x: 73, y: 48, size: 1.4, font: "'Arial', sans-serif", color: "#14B8A6", opacity: 0.65, floatAmt: 11, rotate: 0 }, // 29 Javanese
  { text: "Ciao", x: 22, y: 56, size: 1.6, font: "'Courier New', monospace", color: "#EC4899", opacity: 0.68, floatAmt: 9, rotate: 0 }, // 30 Italian
  { text: "નમસ્તે", x: 90, y: 10, size: 1.4, font: "'Arial', sans-serif", color: "#00E676", opacity: 0.62, floatAmt: 12, rotate: 0 }, // 31 Gujarati
  { text: "ನಮસ્ಕಾರ", x: 5, y: 33, size: 1.4, font: "'Arial', sans-serif", color: "#FF9100", opacity: 0.62, floatAmt: 12, rotate: 0 }, // 32 Kannada
  { text: "Ẹ káàárọ̀", x: 18, y: 85, size: 1.25, font: "'Arial', sans-serif", color: "#6366F1", opacity: 0.60, floatAmt: 13, rotate: 0 }, // 33 Yoruba
  { text: "प्रणाम", x: 55, y: 38, size: 1.25, font: "'Arial', sans-serif", color: "#D946EF", opacity: 0.60, floatAmt: 10, rotate: 0 }, // 34 Bhojpuri
  { text: "Привіт", x: 8, y: 78, size: 1.4, font: "'Georgia', serif", color: "#60A5FA", opacity: 0.62, floatAmt: 12, rotate: 0 }, // 35 Ukrainian
  { text: "Cześć", x: 90, y: 30, size: 1.4, font: "'Verdana', sans-serif", color: "#00E5FF", opacity: 0.62, floatAmt: 11, rotate: 0 }, // 36 Polish
  { text: "Helo", x: 43, y: 70, size: 1.25, font: "'Arial', sans-serif", color: "#10B981", opacity: 0.60, floatAmt: 13, rotate: 0 }, // 37 Malay
  { text: "Akkam", x: 80, y: 6, size: 1.25, font: "'Arial', sans-serif", color: "#651FFF", opacity: 0.58, floatAmt: 14, rotate: 0 }, // 38 Oromo
  { text: "Salut", x: 20, y: 22, size: 1.25, font: "'Trebuchet MS', sans-serif", color: "#FF5252", opacity: 0.58, floatAmt: 11, rotate: 0 }, // 39 Romanian
  { text: "Salam", x: 68, y: 82, size: 1.25, font: "'Arial', sans-serif", color: "#FACC15", opacity: 0.58, floatAmt: 12, rotate: 0 }, // 40 Azerbaijani
  // ── Wide periphery ────────────────────────────────────────────────────────────
  { text: "नमस्ते", x: 40, y: 25, size: 1.25, font: "'Arial', sans-serif", color: "#3B82F6", opacity: 0.56, floatAmt: 12, rotate: 0 }, // 41 Maithili
  { text: "നമസ്കാരം", x: 90, y: 88, size: 1.0, font: "'Arial', sans-serif", color: "#14B8A6", opacity: 0.48, floatAmt: 14, rotate: 0 }, // 53 Malayalam
  { text: "ନମସ୍କାର", x: 42, y: 88, size: 1.0, font: "'Arial', sans-serif", color: "#3B82F6", opacity: 0.48, floatAmt: 15, rotate: 0 }, // 54 Odia
  { text: "Hallo", x: 8, y: 15, size: 1.1, font: "'Arial', sans-serif", color: "#60A5FA", opacity: 0.52, floatAmt: 14, rotate: 0 }, // 58 Dutch
  { text: "ආයුබෝවන්", x: 70, y: 20, size: 1.0, font: "'Arial', sans-serif", color: "#14B8A6", opacity: 0.50, floatAmt: 12, rotate: 0 }, // 62 Sinhala
  { text: "Silav", x: 26, y: 77, size: 1.0, font: "'Arial', sans-serif", color: "#3B82F6", opacity: 0.48, floatAmt: 14, rotate: 0 }, // 64 Kurdish
  { text: "Сәлем", x: 87, y: 72, size: 1.0, font: "'Georgia', serif", color: "#10B981", opacity: 0.48, floatAmt: 13, rotate: 0 }, // 65 Kazakh
  { text: "Szia", x: 62, y: 25, size: 1.0, font: "'Arial', sans-serif", color: "#60A5FA", opacity: 0.50, floatAmt: 12, rotate: 0 }, // 68 Hungarian
  { text: "Hej", x: 5, y: 6, size: 1.0, font: "'Arial', sans-serif", color: "#FACC15", opacity: 0.44, floatAmt: 14, rotate: 0 }, // 69 Swedish
  { text: "Բարև", x: 95, y: 6, size: 1.0, font: "'Arial', sans-serif", color: "#6366F1", opacity: 0.44, floatAmt: 13, rotate: 0 }, // 70 Armenian
];
