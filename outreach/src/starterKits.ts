import { z } from 'zod';

const card = z.object({ id: z.string().regex(/^(10|[2-9JQKA])[CDHS]$/), artwork: z.string().regex(/^[a-z0-9_]+\.png$/), label: z.string().min(1) }).strict();
export const starterKitsSchema = z.object({
  downloadUrl: z.literal('https://siliciumveritas.com/'),
  contactEmail: z.email(),
  sheets: z.array(z.object({
    id: z.string().regex(/^[a-z][a-z-]*$/), game: z.string().min(1), headline: z.string().min(1), introduction: z.string().min(1),
    lessons: z.array(z.string().min(1)).min(1).max(2), exampleTitle: z.string().min(1), exampleCaption: z.string().min(1),
    groups: z.array(z.object({ label: z.string().min(1), tone: z.enum(['neutral', 'good', 'caution']), cards: z.array(card).min(1).max(3) }).strict()).min(2).max(3),
    exampleNote: z.string().min(1), practice: z.array(z.string().min(1)).length(2), compatibility: z.string().min(1),
    completionMetric: z.string().min(1).max(60).optional()
  }).strict()).min(1)
}).strict().refine(value => new Set(value.sheets.map(sheet => sheet.id)).size === value.sheets.length, 'Duplicate sheet id');
export type StarterKits = z.infer<typeof starterKitsSchema>;
type Sheet = StarterKits['sheets'][number];
const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');

export function renderStarterSheet(config: StarterKits, sheet: Sheet, assets: { logo: string; qr: string; cards: Record<string, string>; css: string }, paper: 'a4' | 'letter') {
  const e = escape;
  const route = ['Open Barbu', sheet.game, 'Learn', sheet.lessons[0]];
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(sheet.game)} starter sheet | Barbu</title><style>${assets.css}</style></head>
<body data-paper="${paper}"><article class="sheet" aria-label="${e(sheet.game)} starter sheet">
  <header class="brand-band"><div class="brand"><img src="${e(assets.logo)}" alt="Barbu, King of Cards"><div><strong>Barbu</strong><span>Learn here. Play together.</span></div></div><div class="edition">CLUB STARTER SHEET<strong>${e(sheet.game)}</strong></div></header>
  <main class="sheet-content">
    <section class="introduction"><p class="eyebrow">ANDROID &amp; IPHONE &middot; ENGLISH-LANGUAGE LESSONS</p><h1>${e(sheet.headline)}</h1><p>${e(sheet.introduction)}</p></section>
    <section class="worked-example" aria-label="Worked card example"><h2>${e(sheet.exampleTitle)}</h2><div class="example-groups" style="--groups:${sheet.groups.length}">${sheet.groups.map(group => `<div class="example-group ${group.tone}"><h3>${e(group.label)}</h3><div class="example-cards">${group.cards.map(card => `<img class="example-card" src="${e(assets.cards[card.artwork])}" alt="${e(card.label)}">`).join('')}</div></div>`).join('')}</div><p class="example-caption">${e(sheet.exampleCaption)}</p><p class="small example-note">${e(sheet.exampleNote)}</p></section>
    <section class="download" aria-label="Install and find the lesson"><div class="qr-wrap"><a href="${e(config.downloadUrl)}"><img class="qr-image" src="${e(assets.qr)}" alt="Scan to open Barbu's download page"></a><span>Scan with your phone camera</span></div><div class="download-copy"><h2>Find your first lesson</h2><p>Choose your phone's store, if available, then follow:</p><ol class="lesson-route">${route.map(step => `<li>${e(step)}</li>`).join('')}</ol><p class="free-note">${e(sheet.game)} lessons are free and ad-free.<br>No Barbu account or subscription needed.</p><a class="store-url" href="${e(config.downloadUrl)}">${e(config.downloadUrl)}</a></div></section>
    <section class="practice" aria-label="Small practice task"><h2>Your small practice task</h2><ol>${sheet.practice.map(step => `<li>${e(step)}</li>`).join('')}</ol></section>
    <section class="organiser" aria-label="Organiser notes"><h2>For your organiser</h2><p class="compatibility">${e(sheet.compatibility)}</p><p class="pilot-size">Try it yourself first. Then, if suitable, invite two or three adult learners.</p><div class="counts"><span>Tried the lesson <b>_____</b></span><span>${e(sheet.completionMetric ?? 'Finished it')} <b>_____</b></span><span>Tried again next week <b>_____</b></span></div><p class="feedback-line">One confusing explanation or rule:<span></span></p><p class="reply">Optional feedback: <a href="mailto:${e(config.contactEmail)}">${e(config.contactEmail)}</a>. Counts or one sentence are enough; no learner names needed.</p></section>
  </main><footer class="sheet-footer"><span>Practise here, then play with people.</span><span>Draft for organiser review</span></footer>
</article></body></html>`;
}

export function renderStarterIndex(config: StarterKits, logo: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Barbu club starter sheets</title><style>
  *{box-sizing:border-box}body{margin:0;background:#edf1ef;color:#152b22;font:16px/1.5 system-ui,sans-serif}header{background:#183e30;color:white;padding:20px max(20px,calc((100% - 1100px)/2));display:flex;align-items:center;gap:14px}header img{width:54px;height:54px}header strong{display:block;font-size:25px}header span{color:#ebd58d}main{max-width:1140px;padding:28px 20px 48px;margin:auto}h1{font-size:28px;margin:0 0 8px}p{margin:0 0 24px}.sheets{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}.preview{min-width:0}h2{font-size:21px;margin:0 0 10px}img.page{display:block;width:100%;height:auto;border:1px solid #b9c7bf}nav{display:flex;flex-wrap:wrap;gap:16px;margin-top:12px}nav a{color:#205b77;font-weight:650;padding:6px 0}a:focus-visible{outline:3px solid #c04c40;outline-offset:3px}@media(max-width:700px){.sheets{grid-template-columns:1fr}}@media print{header{display:none}}
  </style></head><body><header><img src="${escape(logo)}" alt="Barbu"><div><strong>Barbu</strong><span>Club starter sheets</span></div></header><main><h1>A small start before the next session.</h1><p>Preview drafts for organiser review. Each PDF is one page; the QR code opens Barbu's download page.</p><div class="sheets">${config.sheets.map(sheet => `<section class="preview"><h2>${escape(sheet.game)}</h2><a href="${sheet.id}-a4.pdf"><img class="page" src="${sheet.id}-a4.png" alt="${escape(sheet.game)} one-page starter sheet preview"></a><nav><a href="${sheet.id}-a4.pdf">A4 PDF</a><a href="${sheet.id}-letter.pdf">US Letter PDF</a><a href="${sheet.id}-a4.html">Full-size HTML</a></nav></section>`).join('')}</div></main></body></html>`;
}
