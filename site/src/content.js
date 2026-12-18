// Every word, link, date and place on the page, in English. Translations are in lang/; edits made in /admin/ are laid over both.
export default {
  lang: 'en',
  url: 'https://bahmannoushabadi.me/',
  title: 'Bahman Noushabadi, AI transformation and operations leader',
  description: 'Bahman Noushabadi leads 40+ people on the SAP Store account at Concentrix in Kuala Lumpur and builds AI products. Open to relocating to Europe.',
  name: 'Bahman Noushabadi',
  jobTitle: 'Associate Manager, B2B Sales Support',
  links: {
    cv: './assets/cv/Bahman-Noushabadi-AI-Transformation.pdf',
    cvOperations: './assets/cv/Bahman-Noushabadi-Operations.pdf',
    email: 'bahman.noushabadii@gmail.com',
    linkedin: 'https://www.linkedin.com/in/bahman-noushabadi/',
    whatsapp: 'https://wa.me/60194909004',
    chapterverve: 'https://chapterverve.com',
  },
  nav: { skip: 'Skip to contact', label: 'Main', language: 'Language', cv: 'Download CV', contact: 'Contact' },
  hero: { title: ['I lead operations', 'and build the AI'], text: 'Leading 40+ people on the SAP Store account from Kuala Lumpur.', cv: 'Download CV', contact: 'Get in touch' },
  chalus: { title: 'Chalus', text: 'Four years on the Caspian coast.', fact: 'BSc Computer Science, Tabarestan University, 2007 to 2011. Awarded 2012.' },
  move: { km: 6337, unit: 'km', title: 'Chalus to Kuala Lumpur, November 2011', text: 'A one-way ticket to study, work and build a career in English.' },
  study: {
    title: 'Work and study, at once',
    strands: [
      { title: 'MSc Software Engineering', years: '2012 to 2016', text: 'A dual award from Asia Pacific University and Staffordshire University UK.' },
      { title: 'Singtel mobile support', years: '2013 to 2017', text: 'At Sodung, in customer care and the mobile helpdesk.' },
    ],
  },
  account: {
    title: 'One account, three company names',
    names: [{ name: 'SellbyTel', year: 2017 }, { name: 'Webhelp', year: 2018 }, { name: 'Concentrix', year: 2024 }],
    roles: [{ year: 2017, role: 'Specialist' }, { year: 2018, role: 'Senior Specialist' }, { year: 2022, role: 'Team Leader' }, { year: 2024, role: 'Associate Manager' }],
    photos: [
      { src: './assets/concentrix.webp', width: 640, height: 800, alt: 'Bahman with a headset and a Concentrix leadership lanyard', caption: 'At Concentrix, Kuala Lumpur, 2025.' },
      { src: './assets/award.webp', width: 512, height: 640, alt: 'A framed Concentrix award: Elite Champions, Q3 2025, Bahman Noushabadi', caption: 'Elite Champions award, Q3 2025.' },
    ],
  },
  cities: {
    title: 'Eight cities, one line from Kuala Lumpur',
    list: 'Singapore, Sydney, Tokyo, Bengaluru, Seoul, Frankfurt, London and Paris.',
    results: [
      { from: 80, to: 95, before: '80% to ', after: '%', text: 'client CSAT' },
      { from: 0, to: 45, before: '', after: '% faster', text: 'onboarding for new agents' },
      { from: 0, to: 35, before: '', after: '% less', text: 'chat workload, with the first SAP Store chatbot, which I co-designed' },
      { from: 8, to: 40, before: '8 to ', after: '+', text: 'people, from one 8-person team to teams across APJ and EMEA', photo: { src: './assets/team.webp', width: 1120, height: 700, alt: 'Bahman taking a group photo with colleagues around an SAP sign', caption: 'Kuala Lumpur, 2026.' } },
    ],
  },
  building: {
    title: 'Job Agent asks before it applies',
    text: 'A personal project, 2026. Four steps, with a person deciding in the middle.',
    steps: ['Email triage', 'Job scouting', null, 'CV tailoring', 'Application'],
    approve: 'Approve', approved: 'Approved', approveLabel: 'Human approval',
    chapterverve: { title: 'ChapterVerve', text: 'The AI CV-tailoring platform I founded and built on LangGraph workflows.', link: 'Visit chapterverve.com', photo: { src: './assets/chapterverve.webp', width: 2000, height: 1250, alt: 'The ChapterVerve home page: Turn any job description into an interview-winning, ATS-proof resume' } },
    docforge: { title: 'DocForge', text: 'A personal project. It extracts data from contracts with OCR and vision-language models.' },
    certificates: { title: 'Certifications', list: ['SAP Generative AI', 'SAP Back-End Developer, ABAP Cloud'] },
  },
  close: {
    title: ['Next destination:', 'your team?'], text: 'Open to relocating to Europe.',
    cv: 'Download CV', cvNote: 'AI transformation', cvOperations: 'Operations CV', email: 'Email', linkedin: 'LinkedIn', whatsapp: 'WhatsApp', photo: { src: './assets/portrait.webp', phone: './assets/portrait-close.webp', width: 960, height: 1200, alt: 'Portrait of Bahman Noushabadi' },
    footer: '© 2026 Bahman Noushabadi', credits: 'Earth imagery: NASA Blue Marble and Black Marble, NASA Earth Observatory.',
  },
};
