import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { guides, glossary } from './guide-content.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = join(root, 'public', 'learn');
const cards = join(root, '..', 'public', 'cards', 'cards');
const origin = 'https://siliciumveritas.com';
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const guideHref = id => id === 'gin-rummy' ? '../gin-rummy.html' : `${id}.html`;
const link = (href, label) => `<a href="${escape(href)}">${escape(label)}</a>`;
const nav = '<nav aria-label="Main"><a href="index.html">Learn</a><a href="glossary.html">Card terms</a><a href="../club-starter-kits.html">For clubs</a></nav>';
const footer = `<footer class="site-footer wrap"><div class="footer-heading"><a class="brand" href="../"><img src="../assets/barbu.png" width="40" height="40" alt=""><span>Barbu</span></a><p>Learn here. Play together.</p></div><nav aria-label="Footer"><a href="../">Home</a><a href="index.html">All guides</a><a href="https://martingull.github.io/barbu/privacy-policy.html">Privacy</a><a href="https://martingull.github.io/barbu/terms-of-service.html">Terms</a><a href="mailto:martin@insilicoveritas.org">Contact</a></nav><p class="small">Barbu by Martin Gullaksen · Silicium Veritas</p></footer>`;

function page({ id, title, description, heading, eyebrow, body, article = false }) {
  const url = `${origin}/learn/${id}.html`;
  const schema = {
    '@context': 'https://schema.org',
    '@type': article ? 'Article' : 'CollectionPage',
    headline: title,
    description,
    url,
    author: { '@type': 'Person', name: 'Martin Gullaksen' },
    publisher: { '@type': 'Organization', name: 'Barbu', url: origin }
  };
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(title)} | Barbu</title>
  <meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${url}">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:type" content="${article ? 'article' : 'website'}">
  <meta property="og:image" content="${origin}/assets/hearts-feedback.png">
  <meta name="theme-color" content="#112f26">
  <link rel="icon" href="../assets/barbu.png" type="image/png">
  <link rel="stylesheet" href="../style.css">
  <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="site-header wrap"><a class="brand" href="../" aria-label="Barbu home"><img src="../assets/barbu.png" width="48" height="48" alt=""><span>Barbu<small>The king of cards</small></span></a>${nav}</header>
  <main id="main">
    <section class="guide-heading"><div class="wrap"><p class="eyebrow">${escape(eyebrow)}</p><h1>${escape(heading)}</h1><p>${escape(description)}</p></div></section>
    ${body}
  </main>
  ${footer}
</body>
</html>
`;
}

function card(name) {
  const label = name.replaceAll('_', ' ');
  return `<img src="cards/${escape(name)}.png" alt="${escape(label)}" width="80" height="116">`;
}

function exercise({ prompt, table, choices }) {
  return `<section aria-labelledby="decision"><h2 id="decision">Try a card decision</h2><p>${escape(prompt)}</p>
    <div class="web-card-table"><p class="table-caption">Cards played</p><div class="web-card-row">${table.map(card).join('')}</div></div>
    <p class="choice-caption">Choose a card to see what happens.</p>
    <div class="web-card-choices">${choices.map(([name, feedback], i) => `<details class="web-card-choice" name="decision"><summary>${card(name)}<span>Choose ${escape(name.replaceAll('_', ' '))}</span></summary><p id="feedback-${i}">${escape(feedback)}</p></details>`).join('')}</div>
  </section>`;
}

const catalog = [
  ...guides.map(g => ({ id: g.id, name: g.name, description: g.intro, family: g.family })),
  { id: 'gin-rummy', name: 'Gin Rummy', description: 'Find sets and runs, count deadwood, and decide whether to knock or go gin.', family: 'Rummy' }
];
const list = entries => `<ul class="learning-list">${entries.map(g => `<li><p class="small">${escape(g.family)}</p><h2>${link(guideHref(g.id), g.name)}</h2><p>${escape(g.description)}</p></li>`).join('')}</ul>`;
const download = '<div class="actions"><a class="button" href="https://play.google.com/store/apps/details?id=com.martin.barbu">Google Play</a><a class="button" href="https://apps.apple.com/app/id6814799214">App Store</a></div><p class="small">These games are free and ad-free in Barbu on iPhone and Android. Lessons are in English. Store availability varies.</p>';
const defaultRankOrder = 'Within each suit, ace is highest, followed by king, queen, jack, ten and down to two.';

await mkdir(join(output, 'cards'), { recursive: true });
const cardNames = new Set(guides.flatMap(g => [...g.decision.table, ...g.decision.choices.map(([name]) => name)]));
for (const name of cardNames) await copyFile(join(cards, `${name}.png`), join(output, 'cards', `${name}.png`));
for (const guide of guides) {
  const body = `<article class="guide section wrap">
    <section><h2>At a glance</h2><dl class="card-values">${guide.facts.map(([label, value]) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl><p>The four suits are clubs (♣), diamonds (♦), hearts (♥) and spades (♠). ${escape(guide.rankOrder ?? defaultRankOrder)}</p><p>${link('#decision', 'Try a card decision')} or ${link('glossary.html', 'look up card terms')} as you learn.</p></section>
    ${guide.sections.map(([heading, text]) => `<section><h2>${escape(heading)}</h2><p>${escape(text)}</p></section>`).join('')}
    ${exercise(guide.decision)}
    <section><h2>Before joining a club table</h2><p>${escape(guide.variant)}</p></section>
    <section><h2>Practise a full hand</h2><p>${escape(guide.practice)} Then play against computer opponents in Barbu.</p>${download}</section>
    <section><h2>Rules and further reading</h2><p>Written for Barbu by Martin Gullaksen. For more on the rules, see ${link(guide.source[1], guide.source[0])} and David Parlett's <cite>The Penguin Book of Card Games</cite>. See ${link('index.html', 'all learning guides')}.</p></section>
  </article>`;
  await writeFile(join(output, `${guide.id}.html`), page({ id: guide.id, title: `How to play ${guide.name}: rules for beginners`, heading: `Learn ${guide.name}`, eyebrow: guide.family, description: guide.intro, body, article: true }));
}
await writeFile(join(output, 'index.html'), page({
  id: 'index', title: 'Learn card games: free beginner guides', heading: 'Learn card games', eyebrow: 'Free guides and card decisions',
  description: 'Learn the rules, try a card decision and find a game for your next card-club session or game night.',
  body: `<section class="wrap section guide"><div><h2>Choose a game</h2>${list(catalog)}</div><section><h2>New to the table?</h2><p>Look up the difference between a trick, trump, meld and bid in our ${link('glossary.html', 'card-game glossary')}.</p><p>Teach a group? Print a ${link('../club-starter-kits.html', 'club starter kit')}.</p></section><section><h2>Keep practising</h2><p>Barbu has interactive lessons and full hands to help you prepare for in-person play.</p>${download}</section></section>`
}));
await writeFile(join(output, 'glossary.html'), page({
  id: 'glossary', title: 'Card game terminology and glossary', heading: 'Card-game glossary', eyebrow: 'The words you hear at the table',
  description: 'Understand common card-game terms, from trump and tricks to deadwood and nil.',
  body: `<section class="wrap section guide"><dl class="glossary">${glossary.map(([term, definition, id]) => `<div><dt>${escape(term)}</dt><dd>${escape(definition)} <span class="small">${link(guideHref(id), `Learn ${catalog.find(g => g.id === id).name}`)}</span></dd></div>`).join('')}</dl><p>${link('index.html', 'Explore all beginner guides')}</p></section>`
}));
console.log(`Generated ${guides.length + 2} teaching pages and ${cardNames.size} card images.`);
