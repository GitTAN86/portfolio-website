// Fallback content shown when the CMS can't be reached (or until it loads).
// A copy of the live CMS content in every language: visitors see this
// whenever Firestore is slow or down, so it must be real, never placeholder.
// Images point at local copies in public/images; the CV stays on Firebase.

import { DEFAULT_JOURNEY } from "./journey/defaults.js";

export const DEFAULT_CMS_DATA = {
  "heroName": {
    "ms": "Bahman Noushabadi",
    "es": "Bahman Noushabadi",
    "de": "Bahman Noushabadi",
    "fa": "بهمن نوش آبادی",
    "en": "Bahman Noushabadi"
  },
  "heroTagline": {
    "en": "Tech Leader & Transforming Manager",
    "fa": "رهبر فناوری و مدیر تحول‌آفرین",
    "de": "Technologieführer und Transformationsmanager",
    "es": "Tech Leader & Transforming Manager",
    "ms": "Pemimpin Teknologi dan Pengurus Transformasi"
  },
  "heroHeadline": {
    "de": "Die Kluft zwischen operativer Exzellenz und technischer Innovation überbrücken.",
    "es": "Bridging the Gap Between Operational Excellence and Technical Innovation.",
    "ms": "Merapatkan jurang antara Kecemerlangan Operasi dan Inovasi Teknikal.",
    "en": "Bridging the Gap Between Operational Excellence and Technical Innovation.",
    "fa": "پر کردن شکاف میان تعالی عملیاتی و نوآوری فنی."
  },
  "supportedLanguages": [
    {
      "name": "English",
      "flag": "🇬🇧",
      "code": "en"
    },
    {
      "name": "فارسی",
      "dir": "rtl",
      "flag": "🇮🇷",
      "code": "fa"
    },
    {
      "name": "Deutsch",
      "code": "de",
      "flag": "🇩🇪"
    },
    {
      "code": "ms",
      "flag": "🇲🇾",
      "name": "Melayu"
    },
    {
      "flag": "🌐",
      "code": "es",
      "name": "Espanol",
      "dir": "ltr"
    }
  ],
  "enabledLanguages": [
    "en",
    "fa",
    "de",
    "es"
  ],
  "aboutText": {
    "en": "",
    "fa": "",
    "de": "",
    "ms": "",
    "es": ""
  },
  "aboutSlides": [
    {
      "title": {
        "de": "Über mich",
        "ms": "Mengenai Saya",
        "es": "This is ME!!",
        "en": "This is ME!!",
        "fa": "درباره من"
      },
      "image": "/images/pic1.jpg",
      "text": {
        "fa": "<p>اصالتاً اهل ایران و در حال حاضر مقیم کوالالامپور، من یک رهبر و توسعه‌دهنده فناوری هستم با اشتیاقی عمیق برای حل چالش‌های پیچیده سازمانی. با مدرک کارشناسی در علوم کامپیوتر و کارشناسی ارشد در مهندسی نرم‌افزار، حرفه من در تلاقی توسعه نرم‌افزار عملی و عملیات استراتژیک B2B SaaS شکل گرفته است.</p>",
        "en": "<p>Originally from Iran and currently based in Kuala Lumpur, I am a tech leader and developer with a deep passion for solving complex enterprise challenges. With a Bachelor's in Computer Science and a Master's in Software Engineering, my career has been built at the intersection of hands-on software development and strategic B2B SaaS operations.</p>",
        "ms": "<p>Berasal dari Iran dan kini menetap di Kuala Lumpur, saya seorang pemimpin teknologi dan pembangun dengan minat mendalam untuk menyelesaikan cabaran perusahaan yang kompleks. Dengan Ijazah Sarjana Muda dalam Sains Komputer dan Ijazah Sarjana dalam Kejuruteraan Perisian, kerjaya saya telah dibina di persimpangan pembangunan perisian secara langsung dan operasi SaaS B2B strategik.</p>",
        "es": "<p>Originally from Iran and currently based in Kuala Lumpur, I am a tech leader and developer with a deep passion for solving complex enterprise challenges. With a Bachelor's in Computer Science and a Master's in Software Engineering, my career has been built at the intersection of hands-on software development and strategic B2B SaaS operations.</p>",
        "de": "<p>Ursprünglich aus dem Iran und derzeit in Kuala Lumpur ansässig, bin ich ein Tech-Leader und Entwickler mit einer tiefen Leidenschaft für die Lösung komplexer Unternehmensherausforderungen. Mit einem Bachelor in Informatik und einem Master in Software Engineering hat sich meine Karriere an der Schnittstelle von praktischer Softwareentwicklung und strategischen B2B-SaaS-Operationen ;l aufgebaut.</p>"
      }
    },
    {
      "title": {
        "ms": "Jadilah produktif!!!",
        "es": "Be Productive!!!",
        "de": "Seien Sie produktiv!!!",
        "fa": "پربازده باشید!!!",
        "en": "Be Productive!!!"
      },
      "text": {
        "fa": "<p><strong>ایجاد مقیاس‌پذیری برای راهکارهای سازمانی</strong> در طول دهه گذشته، من رهبری تیم‌های چندوظیفه‌ای را بر عهده داشته و تحول دیجیتال را در اکوسیستم جهانی SAP هدایت کرده‌ام. با بهره‌گیری از ابزارهای اتوماسیون فرآیند مانند SAP iRPA و Power Automate، سابقه اثبات‌شده‌ای در حذف جریان‌های کاری دستی، تسریع در حل و فصل SLA و افزایش رضایت مشتری دارم.</p>",
        "en": "<p><strong>Scaling Enterprise Solutions</strong> Over the last decade, I have led cross-functional teams and driven digital transformation within the global SAP ecosystem. By leveraging process automation tools like SAP iRPA and Power Automate, I have a proven track record of eliminating manual workflows, accelerating SLA resolutions, and boosting customer satisfaction.</p>",
        "ms": "<p><strong>Menskalakan Penyelesaian Perusahaan</strong> Sepanjang dekad yang lalu, saya telah memimpin pasukan rentas fungsi dan memacu transformasi digital dalam ekosistem SAP global. Dengan memanfaatkan alat automasi proses seperti SAP iRPA dan Power Automate, saya mempunyai rekod prestasi yang terbukti dalam menghapuskan aliran kerja manual, mempercepatkan penyelesaian SLA, dan meningkatkan kepuasan pelanggan.</p>",
        "es": "<p><strong>Scaling Enterprise Solutions</strong> Over the last decade, I have led cross-functional teams and driven digital transformation within the global SAP ecosystem. By leveraging process automation tools like SAP iRPA and Power Automate, I have a proven track record of eliminating manual workflows, accelerating SLA resolutions, and boosting customer satisfaction.</p>",
        "de": "<p><strong>Skalierung von Unternehmenslösungen</strong> Im letzten Jahrzehnt habe ich funktionsübergreifende Teams geführt und die digitale Transformation innerhalb des globalen SAP-Ökosystems vorangetrieben. Durch den Einsatz von Prozessautomatisierungstools wie SAP iRPA und Power Automate habe ich eine nachweisliche Erfolgsbilanz bei der Eliminierung manueller Arbeitsabläufe, der Beschleunigung von SLA-Lösungen und der Steigerung der Kundenzufriedenheit.</p>"
      },
      "image": "/images/pic2.jpg"
    },
    {
      "text": {
        "en": "<p> <strong>Building for the Web</strong> Beyond managing global customer success teams, I am a builder at heart. I specialize in web development and content management, utilizing a robust technical stack that includes HTML, CSS, JavaScript, Node.js, and Java. </p>",
        "fa": "<p> <strong>ساخت برای وب</strong> فراتر از مدیریت تیم‌های موفقیت مشتری جهانی، من ذاتاً یک سازنده‌ام. من در توسعه وب و مدیریت محتوا تخصص دارم و از یک پشته فنی قوی استفاده می‌کنم که شامل HTML، CSS، JavaScript، Node.js و Java می‌شود. </p>",
        "de": "<p> <strong>Erstellen fürs Web</strong> Neben der Leitung globaler Kundenerfolgsteams bin ich im Grunde meines Herzens ein Macher. Ich spezialisiere mich auf Webentwicklung und Content-Management und nutze dabei einen robusten technischen Stack, der HTML, CSS, JavaScript, Node.js und Java umfasst. </p>",
        "ms": "<p> <strong>Membangun untuk Web</strong> Selain menguruskan pasukan kejayaan pelanggan global, saya seorang pembina sejati. Saya pakar dalam pembangunan web dan pengurusan kandungan, menggunakan tumpukan teknologi yang mantap termasuk HTML, CSS, JavaScript, Node.js, dan Java. </p>",
        "es": "<p> <strong>Building for the Web</strong> Beyond managing global customer success teams, I am a builder at heart. I specialize in web development and content management, utilizing a robust technical stack that includes HTML, CSS, JavaScript, Node.js, and Java. </p>"
      },
      "image": "/images/pic3.jpg",
      "title": {
        "fa": "من ظرافت را می‌بینم!",
        "en": "I see Beauty!!",
        "es": "I see Beauty!!",
        "ms": "Saya melihat keanggunan!",
        "de": "Ich sehe Eleganz!"
      }
    }
  ],
  "skills": [
    {
      "title": {
        "en": "Operations Management",
        "fa": "مدیریت عملیات",
        "de": "Operationsmanagement",
        "ms": "Pengurusan Operasi",
        "es": "Operations Management"
      },
      "description": {
        "en": "Cross-functional Leadership, KPI/SLA Attainment, MBR/QBR Reporting.",
        "fa": "رهبری فرابخشی، دستیابی به KPI/SLA، گزارش‌دهی MBR/QBR.",
        "de": "Funktionsübergreifende Führung, KPI/SLA-Erreichung, MBR/QBR-Berichterstattung.",
        "es": "Cross-functional Leadership, KPI/SLA Attainment, MBR/QBR Reporting.",
        "ms": "Kepimpinan Merentas Fungsi, Pencapaian KPI/SLA, Pelaporan MBR/QBR."
      },
      "icon": "fa-solid fa-chart-line"
    },
    {
      "description": {
        "en": "Process Automation, Workflow Optimization, Quality Auditing.",
        "fa": "اتوماسیون فرآیند، بهینه‌سازی گردش کار، حسابرسی کیفیت",
        "de": "Prozessautomatisierung, Workflow-Optimierung, Qualitätsprüfung",
        "es": "Process Automation, Workflow Optimization, Quality Auditing.",
        "ms": "Automasi Proses, Pengoptimuman Aliran Kerja, Audit Kualiti"
      },
      "title": {
        "fa": "تحول دیجیتال",
        "en": "Digital Transformation",
        "es": "Digital Transformation",
        "ms": "Transformasi Digital",
        "de": "Digitale Transformation"
      },
      "icon": "fa-solid fa-robot"
    },
    {
      "description": {
        "de": "Globales Stakeholder-Management, B2B-Kundenbetreuung, Exzellenz in der Servicebereitstellung.",
        "ms": "Pengurusan Pihak Berkepentingan Global, Sokongan Akaun B2B, Kecemerlangan Penyampaian Perkhidmatan.",
        "es": "Global Stakeholder Management, B2B Account Support, Service Delivery Excellence.",
        "en": "Global Stakeholder Management, B2B Account Support, Service Delivery Excellence.",
        "fa": "مدیریت ذینفعان جهانی، پشتیبانی حساب‌های B2B، تعالی در ارائه خدمات."
      },
      "title": {
        "fa": "روابط مشتری",
        "en": "Client Relations",
        "ms": "Hubungan Pelanggan",
        "es": "Client Relations",
        "de": "Kundenbeziehungen"
      },
      "icon": "fa-solid fa-handshake"
    },
    {
      "description": {
        "es": "SAP S/4HANA, SAP ERP, SAP Build, SAP BTP, Power BI, SAP SAC, Adobe AEM, HTML, CSS, JS, Node.js, Java.",
        "ms": "SAP S/4HANA, SAP ERP, SAP Build, SAP BTP, Power BI, SAP SAC, Adobe AEM, HTML, CSS, JS, Node.js, Java.",
        "de": "SAP S/4HANA, SAP ERP, SAP Build, SAP BTP, Power BI, SAP SAC, Adobe AEM, HTML, CSS, JS, Node.js, Java.",
        "fa": "SAP S/4HANA, SAP ERP, SAP Build, SAP BTP, Power BI, SAP SAC, Adobe AEM, HTML, CSS, JS, Node.js, Java.",
        "en": "SAP S/4HANA, SAP ERP, SAP Build, SAP BTP, Power BI, SAP SAC, Adobe AEM, HTML, CSS, JS, Node.js, Java."
      },
      "icon": "fa-solid fa-microchip",
      "title": {
        "en": "Technical Proficiency",
        "fa": "کفایت فنی",
        "de": "Technische Kompetenz",
        "es": "Technical Proficiency",
        "ms": "Kemahiran Teknikal"
      }
    }
  ],
  "experience": [
    {
      "title": {
        "fa": "معاون مدیر (پروژه SAP)",
        "en": "Associate Manager (SAP Project)",
        "es": "Associate Manager (SAP Project)",
        "ms": "Pengurus Bersekutu (Projek SAP)",
        "de": "Stellvertretender Manager (SAP-Projekt)"
      },
      "company": {
        "en": "Concentrix Malaysia",
        "fa": "کانسنتريکس مالزی",
        "de": "Concentrix Malaysia",
        "ms": "Concentrix Malaysia",
        "es": "Concentrix Malaysia"
      },
      "bullets": [
        {
          "es": "Cross-Functional Leadership: Direct and mentor 4 specialized teams comprising 40+ agents across APJ and EMEA regions.",
          "ms": "Kepimpinan Merentas Fungsi: Mengarahkan dan membimbing 4 pasukan khusus yang terdiri daripada 40+ ejen di seluruh wilayah APJ dan EMEA.",
          "de": "Funktionsübergreifende Führung: Direktion und Mentoring von 4 spezialisierten Teams mit über 40 Mitarbeitern in den Regionen APJ und EMEA.",
          "fa": "رهبری بین‌واحدی: هدایت و راهنمایی ۴ تیم تخصصی متشکل از بیش از ۴۰ نماینده در مناطق APJ و EMEA.",
          "en": "Cross-Functional Leadership: Direct and mentor 4 specialized teams comprising 40+ agents across APJ and EMEA regions."
        },
        {
          "ms": "Automasi Proses: Menerajui pembangunan 20 aliran kerja automasi tersuai menggunakan SAP iRPA dan Power Automate; mengurangkan usaha tugas berulang sebanyak 50%.",
          "es": "Process Automation: Spearheaded the development of 20 custom automation workflows using SAP iRPA and Power Automate; reduced repetitive task efforts by 50%.",
          "de": "Prozessautomatisierung: Federführung bei der Entwicklung von 20 kundenspezifischen Automatisierungs-Workflows mit SAP iRPA und Power Automate; Reduzierung des Aufwands für repetitive Aufgaben um 50%.",
          "fa": "اتوماسیون فرآیند: پیشگام در توسعه ۲۰ گردش کار اتوماسیون سفارشی با استفاده از SAP iRPA و Power Automate؛ کاهش ۵۰ درصدی تلاش‌های مربوط به وظایف تکراری.",
          "en": "Process Automation: Spearheaded the development of 20 custom automation workflows using SAP iRPA and Power Automate; reduced repetitive task efforts by 50%."
        },
        {
          "en": "Service Quality: Enhanced process accuracy by eliminating human error through automation, leading to an average 20% increase in CSAT scores.",
          "fa": "کیفیت خدمات: افزایش دقت فرآیند با حذف خطای انسانی از طریق اتوماسیون، که منجر به افزایش متوسط ۲۰ درصدی در نمرات CSAT شد.",
          "de": "Servicequalität: Verbesserung der Prozessgenauigkeit durch Eliminierung menschlicher Fehler mittels Automatisierung, was zu einer durchschnittlichen Steigerung der CSAT-Werte um 20% führte.",
          "es": "Service Quality: Enhanced process accuracy by eliminating human error through automation, leading to an average 20% increase in CSAT scores.",
          "ms": "Kualiti Perkhidmatan: Meningkatkan ketepatan proses dengan menghapuskan kesilapan manusia melalui automasi, membawa kepada peningkatan purata 20% dalam skor CSAT."
        },
        {
          "de": "Teamaufbau: Aufbau der Teams für digitale Automatisierung und digitales Design von Grund auf.",
          "es": "Team Incubation: Launched the Digital Automation and Digital Design teams from inception.",
          "ms": "Pembentukan Pasukan: Melancarkan pasukan Automasi Digital dan Reka Bentuk Digital dari awal.",
          "en": "Team Incubation: Launched the Digital Automation and Digital Design teams from inception.",
          "fa": "راه‌اندازی تیم: راه‌اندازی تیم‌های اتوماسیون دیجیتال و طراحی دیجیتال از ابتدا."
        },
        {
          "de": "Operative Exzellenz: Beibehaltung einer makellosen 100%igen KPI-Erreichungsrate in allen 4 Teams über 4+ aufeinanderfolgende Jahre.",
          "es": "Operational Excellence: Maintained an unblemished 100% KPI achievement rate across all 4 teams for 4+ consecutive years.",
          "ms": "Kecemerlangan Operasi: Mengekalkan kadar pencapaian KPI 100% tanpa cela di kesemua 4 pasukan selama 4+ tahun berturut-turut.",
          "en": "Operational Excellence: Maintained an unblemished 100% KPI achievement rate across all 4 teams for 4+ consecutive years.",
          "fa": "تعالی عملیاتی: حفظ نرخ دستیابی ۱۰۰ درصدی بدون نقص به KPI در هر ۴ تیم برای بیش از ۴ سال متوالی."
        },
        {
          "de": "Stakeholder-Engagement: Vorbereitung und Präsentation ausgefeilter MBR/QBR an das Concentrix-Management und globale SAP-Kunden.",
          "ms": "Penglibatan Pemegang Taruh: Menyediakan dan membentangkan MBR/QBR yang canggih kepada pengurusan eksekutif Concentrix dan pelanggan SAP global.",
          "es": "Stakeholder Engagement: Prepare and present sophisticated MBR/QBR to Concentrix executive management and global SAP clients.",
          "en": "Stakeholder Engagement: Prepare and present sophisticated MBR/QBR to Concentrix executive management and global SAP clients.",
          "fa": "تعامل با ذی‌نفعان: تهیه و ارائه گزارش‌های پیچیده MBR/QBR به مدیریت اجرایی Concentrix و مشتریان جهانی SAP."
        },
        {
          "de": "Strategische Migration: Erfolgreiche Integration des Web Operations Teams in die zentrale SAP-Geschäftseinheit.",
          "es": "Strategic Migration: Successfully integrated the Web Operations team into the core SAP business unit.",
          "ms": "Migrasi Strategik: Berjaya mengintegrasikan pasukan Operasi Web ke dalam unit perniagaan teras SAP.",
          "en": "Strategic Migration: Successfully integrated the Web Operations team into the core SAP business unit.",
          "fa": "مهاجرت استراتژیک: ادغام موفقیت‌آمیز تیم عملیات وب در واحد تجاری اصلی SAP."
        }
      ],
      "date": "2022 – Present"
    },
    {
      "title": {
        "fa": "Team Lead (SAP Store, APJ)",
        "en": "Team Lead (SAP Store, APJ)",
        "es": "Team Lead (SAP Store, APJ)",
        "ms": "Team Lead (SAP Store, APJ)",
        "de": "Team Lead (SAP Store, APJ)"
      },
      "company": {
        "en": "Concentrix Malaysia",
        "fa": "Concentrix Malaysia",
        "de": "Concentrix Malaysia",
        "es": "Concentrix Malaysia",
        "ms": "Concentrix Malaysia"
      },
      "bullets": [
        {
          "en": "Performance Management: Directed daily operations for the APJ Store Support team.",
          "fa": "مدیریت عملکرد: هدایت عملیات روزانه برای تیم پشتیبانی فروشگاه APJ.",
          "de": "Leistungsmanagement: Leitung der täglichen Betriebsabläufe für das APJ Store Support Team.",
          "es": "Performance Management: Directed daily operations for the APJ Store Support team.",
          "ms": "Pengurusan Prestasi: Menguruskan operasi harian Pasukan Sokongan Kedai APJ."
        },
        {
          "en": "KPI Attainment: Led the team to achieve 100% of all quarterly KPIs for 8 consecutive quarters (2 years) without a single missed target.",
          "fa": "تحقق شاخص‌های کلیدی عملکرد (KPI): رهبری تیم برای دستیابی به ۱۰۰٪ تمامی KPIهای فصلی به مدت ۸ فصل متوالی (۲ سال) بدون از دست دادن حتی یک هدف.",
          "de": "KPI-Erreichung: Führte das Team zur 100%igen Erreichung aller vierteljährlichen KPIs über 8 aufeinanderfolgende Quartale (2 Jahre) ohne ein einziges verfehltes Ziel.",
          "es": "KPI Attainment: Led the team to achieve 100% of all quarterly KPIs for 8 consecutive quarters (2 years) without a single missed target.",
          "ms": "Pencapaian KPI: Memimpin pasukan mencapai 100% semua KPI suku tahunan selama 8 suku tahun berturut-turut (2 tahun) tanpa sebarang sasaran yang terlepas."
        }
      ],
      "date": "2020 – 2022"
    },
    {
      "company": {
        "en": "Concentrix Malaysia",
        "fa": "Concentrix Malaysia",
        "de": "Concentrix Malaysia",
        "es": "Concentrix Malaysia",
        "ms": "Concentrix Malaysia"
      },
      "date": "2016 – 2020",
      "title": {
        "en": "Senior E-commerce Specialist (SAP Store)",
        "fa": "Senior E-commerce Specialist (SAP Store)",
        "de": "Senior E-commerce Specialist (SAP Store)",
        "ms": "Senior E-commerce Specialist (SAP Store)",
        "es": "Senior E-commerce Specialist (SAP Store)"
      },
      "bullets": [
        {
          "en": "B2B Client Support: Managed complex pre- and post-order inquiries for SAP Store customers, resolving up to 30 cases daily with high accuracy.",
          "fa": "پشتیبانی مشتریان B2B: مدیریت درخواست‌های پیچیده پیش و پس از سفارش برای مشتریان SAP Store، حل روزانه تا 30 مورد با دقت بالا.",
          "de": "B2B-Kundenbetreuung: Verwaltung komplexer Anfragen vor und nach der Bestellung für SAP Store-Kunden, wobei täglich bis zu 30 Fälle mit hoher Genauigkeit gelöst wurden.",
          "es": "B2B Client Support: Managed complex pre- and post-order inquiries for SAP Store customers, resolving up to 30 cases daily with high accuracy.",
          "ms": "Sokongan Pelanggan B2B: Menguruskan pertanyaan pra-pesanan dan pasca-pesanan yang kompleks untuk pelanggan SAP Store, menyelesaikan sehingga 30 kes setiap hari dengan ketepatan tinggi."
        },
        {
          "de": "KI- & Chatbot-Innovation: Spielte eine entscheidende Rolle bei der Entwicklung und Implementierung des ersten Chatbots für den SAP Store im Jahr 2018.",
          "es": "AI & Chatbot Innovation: Played a critical role in developing and implementing the first-ever Chatbot for the SAP Store in 2018.",
          "ms": "Inovasi AI & Chatbot: Memainkan peranan kritikal dalam membangunkan dan melaksanakan Chatbot pertama untuk SAP Store pada tahun 2018.",
          "en": "AI & Chatbot Innovation: Played a critical role in developing and implementing the first-ever Chatbot for the SAP Store in 2018.",
          "fa": "نوآوری هوش مصنوعی و چت‌بات: ایفای نقشی حیاتی در توسعه و پیاده‌سازی اولین چت‌بات برای SAP Store در سال 2018."
        },
        {
          "de": "Auszeichnung & Anerkennung: Weltweit als „Wertvollster Mitarbeiter des Jahres“ 2018 für außergewöhnliche Leistung und Innovation ausgezeichnet.",
          "es": "Award & Recognition: Recognized as 'Most Valuable Agent of the Year' globally in 2018 for exceptional performance and innovation.",
          "ms": "Anugerah & Pengiktirafan: Diiktiraf sebagai 'Ejen Paling Bernilai Tahun Ini' secara global pada tahun 2018 untuk prestasi dan inovasi yang cemerlang.",
          "en": "Award & Recognition: Recognized as 'Most Valuable Agent of the Year' globally in 2018 for exceptional performance and innovation.",
          "fa": "جایزه و تقدیر: شناخته شدن به عنوان 'ارزشمندترین عامل سال' در سطح جهانی در سال 2018 برای عملکرد استثنایی و نوآوری."
        }
      ]
    }
  ],
  "profileImage": "/images/profile.jpg",
  "gallery": [
    "/images/pic2.jpg",
    "/images/pic3.jpg",
    "/images/pic1.jpg"
  ],
  "linkedin": "https://www.linkedin.com/in/bahman-noushabadi/",
  "email": "bahman.noushabadii@gmail.com",
  "whatsapp": "60194909004",
  "cvUrl": "https://firebasestorage.googleapis.com/v0/b/portfolio-6c69f.firebasestorage.app/o/media%2F1778701433807_Bahman%20Noushabadi%20-%20Transformation%20Manager.pdf?alt=media&token=2bd860be-bc0c-4846-918f-ec9ef06b757a",
  "nationality": "ir",
  "overrideTheme": "theme3",
  "sectionVisibility": {
    "skills": true,
    "aboutCarousel": true,
    "heroWordCloud": true,
    "experienceTimeline": true,
    "skillsGrid": true,
    "aboutTextPanel": true,
    "heroMap": true,
    "experience": true,
    "hero": true,
    "about": true
  },
  "themes": {
    "theme2": {
      "primary": "#4285F4",
      "text": "#202124",
      "bg": "#606060",
      "secondary": "#EA4335",
      "tertiary": "#b100ff",
      "textMuted": "#5f6368"
    },
    "theme1": {
      "text": "#202124",
      "bg": "#F9F9FB",
      "textMuted": "#5f6368",
      "tertiary": "#b100ff",
      "primary": "#4285F4",
      "secondary": "#EA4335"
    },
    "theme3": {
      "bg": "#2C3E50",
      "tertiary": "#b100ff",
      "textMuted": "#B0BEC5",
      "primary": "#4285F4",
      "text": "#F9F9FB",
      "secondary": "#EA4335"
    },
    "theme4": {
      "secondary": "#EA4335",
      "text": "#ffffff",
      "bg": "#05050A",
      "primary": "#4285F4",
      "textMuted": "#a0a0a0",
      "tertiary": "#b100ff"
    }
  },
  "heroFontFamily": "'Outfit', sans-serif",
  "heroTextAlign": "center",
  "aboutFontFamily": "'Space Grotesk', sans-serif",
  "aboutTextAlign": "justify",
  "skillsFontFamily": "'Outfit', sans-serif",
  "skillsTextAlign": "center",
  "experienceFontFamily": "'Outfit', sans-serif",
  "experienceTextAlign": "justify",
  "journey": DEFAULT_JOURNEY
};
