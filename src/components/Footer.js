export default function Footer({ data, locale = "en" }) {
    const FOOTER_TRANSLATIONS = {
        en: {
            connect: "Let’s Connect",
            subtext: "I am always looking for the next opportunity to build, optimize, and grow.",
            cv: "CV",
            linkedinLabel: "LinkedIn (opens in a new tab)",
            emailLabel: "Email",
            whatsappLabel: "WhatsApp (opens in a new tab)",
            cvLabel: "Download CV (PDF, opens in a new tab)"
        },
        fa: {
            connect: "بیایید با هم ارتباط برقرار کنیم",
            subtext: "من همیشه به دنبال فرصت بعدی برای ساختن، بهینه‌سازی و رشد هستم.",
            cv: "رزومه",
            linkedinLabel: "لینکدین (در زبانه جدید باز می‌شود)",
            emailLabel: "ایمیل",
            whatsappLabel: "واتس‌اپ (در زبانه جدید باز می‌شود)",
            cvLabel: "دانلود رزومه (PDF، در زبانه جدید باز می‌شود)"
        },
        de: {
            connect: "Lass uns in Kontakt treten",
            subtext: "Ich bin immer auf der Suche nach der nächsten Gelegenheit zum Aufbauen, Optimieren und Wachsen.",
            cv: "CV",
            linkedinLabel: "LinkedIn (öffnet in neuem Tab)",
            emailLabel: "E-Mail",
            whatsappLabel: "WhatsApp (öffnet in neuem Tab)",
            cvLabel: "Lebenslauf herunterladen (PDF, öffnet in neuem Tab)"
        },
        ms: {
            connect: "Mari Berhubung",
            subtext: "Saya sentiasa mencari peluang seterusnya untuk membina, mengoptimumkan, dan berkembang.",
            cv: "CV",
            linkedinLabel: "LinkedIn (dibuka dalam tab baharu)",
            emailLabel: "E-mel",
            whatsappLabel: "WhatsApp (dibuka dalam tab baharu)",
            cvLabel: "Muat turun CV (PDF, dibuka dalam tab baharu)"
        }
    };

    const t = FOOTER_TRANSLATIONS[locale] || FOOTER_TRANSLATIONS.en;
    const name = typeof data?.heroName === 'object' ? (data.heroName[locale] || data.heroName.en || "") : (data?.heroName || "");

    return (
        <footer id="contact" className="footer section-padding scroll-section">
            <div className="glass-card footer-card">
                <h2>{t.connect}</h2>
                <p>{t.subtext}</p>
                <div className="social-links">
                    <a href={data?.linkedin || "#"} target="_blank" rel="noopener noreferrer" className="social-icon" aria-label={t.linkedinLabel}>
                        <i className="fa-brands fa-linkedin-in" aria-hidden="true"></i>
                    </a>
                    <a href={data?.email ? `mailto:${data.email}` : "#"} className="social-icon" aria-label={data?.email ? `${t.emailLabel} ${data.email}` : t.emailLabel}>
                        <i className="fa-solid fa-envelope" aria-hidden="true"></i>
                    </a>
                    <a href={data?.whatsapp ? `https://wa.me/${data.whatsapp}` : "#"} target="_blank" rel="noopener noreferrer" className="social-icon" aria-label={t.whatsappLabel}>
                        <i className="fa-brands fa-whatsapp" aria-hidden="true"></i>
                    </a>
                    {data?.cvUrl && (
                        <a href={data.cvUrl} target="_blank" rel="noopener noreferrer" className="social-icon" aria-label={t.cvLabel} style={{ width: 'auto', padding: '0 20px', borderRadius: '30px', gap: '10px' }}>
                            <i className="fa-solid fa-file-pdf" aria-hidden="true"></i> <span style={{ fontSize: '1rem', fontWeight: 'bold' }}>{t.cv}</span>
                        </a>
                    )}
                </div>
                <p className="copyright">&copy; {new Date().getFullYear()} {name}.</p>
            </div>
        </footer>
    );
}
