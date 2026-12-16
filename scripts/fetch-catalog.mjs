#!/usr/bin/env node
/**
 * Builds src/data/catalog.json: the Comic Mania library.
 *
 * Sources (all public, free, no API key):
 *   - AniList GraphQL (https://anilist.co): manga, manhwa and manhua metadata, covers and
 *     official licensed reading links.
 *   - Open Library (https://openlibrary.org): western, European and indie graphic novels
 *     with covers (covers.openlibrary.org).
 *
 * Covers are hotlinked from the source CDNs and credited in the UI. No scans or pages are
 * downloaded. Re-run any time: `npm run catalog`.
 */
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'src/data/catalog.json');
const OVERRIDES_OUT = path.join(ROOT, 'src/data/coverOverrides.json');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- AniList

const ANILIST = 'https://graphql.anilist.co';
const MEDIA_FIELDS = `
  id idMal siteUrl countryOfOrigin format status chapters volumes averageScore popularity
  title { romaji english native }
  coverImage { extraLarge large color }
  startDate { year }
  genres
  description(asHtml: false)
  staff(perPage: 4, sort: [RELEVANCE]) { edges { role node { name { full } } } }
  externalLinks { site url type language }
`;

async function anilist(query, variables, attempt = 0) {
  const res = await fetch(ANILIST, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  if (res.status === 429 && attempt < 5) {
    const wait = Number(res.headers.get('retry-after') ?? 30) * 1000;
    console.log(`  AniList rate limit, waiting ${wait / 1000}s`);
    await sleep(wait);
    return anilist(query, variables, attempt + 1);
  }
  if (!res.ok) throw new Error(`AniList ${res.status}: ${await res.text()}`);
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data;
}

const OFFICIAL_SITES = new Set([
  'MANGA Plus', 'VIZ', 'Shonen Jump', 'K MANGA', 'Kodansha', 'Comikey', 'Azuki', 'INKR', 'WEBTOON', 'Webtoon',
  'LINE Webtoon', 'Tapas', 'Tappytoon', 'Lezhin', 'Manta', 'Pocket Comics', 'Yen Press', 'Seven Seas',
  'Dark Horse', 'Kodansha USA', 'Square Enix Manga', 'BookWalker', 'Bilibili Comics', 'Mangamo', 'J-Novel Club',
]);

function cleanDescription(text) {
  if (!text) return '';
  return text
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\(Source:[^)]*\)/gi, '')
    .replace(/\[Written by[^\]]*\]/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 520);
}

function mapAniList(m) {
  const staff = m.staff?.edges ?? [];
  const story = staff.find((e) => /story/i.test(e.role))?.node.name.full;
  const art = staff.find((e) => /art/i.test(e.role))?.node.name.full;
  const creators = [...new Set([story, art].filter(Boolean))];
  const seen = new Set();
  const links = (m.externalLinks ?? [])
    .filter((l) => l.type === 'STREAMING' || OFFICIAL_SITES.has(l.site))
    .filter((l) => !l.language || ['English', 'Japanese', 'Korean'].includes(l.language))
    .filter((l) => (seen.has(l.site) ? false : (seen.add(l.site), true)))
    .slice(0, 4)
    .map((l) => ({ label: l.site, url: l.url }));
  const country = { JP: 'Japan', KR: 'South Korea', CN: 'China', TW: 'Taiwan' }[m.countryOfOrigin] ?? m.countryOfOrigin;
  const kind = { JP: 'Manga', KR: 'Manhwa', CN: 'Manhua', TW: 'Manhua' }[m.countryOfOrigin] ?? 'Manga';
  return {
    id: `al-${m.id}`,
    source: 'anilist',
    universe: 'Manga',
    kind: m.format === 'ONE_SHOT' ? 'One-shot' : kind,
    title: m.title.english || m.title.romaji,
    altTitle: m.title.english && m.title.romaji !== m.title.english ? m.title.romaji : m.title.native ?? undefined,
    cover: m.coverImage.extraLarge || m.coverImage.large,
    color: m.coverImage.color ?? undefined,
    year: m.startDate?.year ?? undefined,
    creators,
    publisher: undefined,
    country,
    genres: m.genres ?? [],
    score: m.averageScore ?? undefined,
    popularity: m.popularity ?? 0,
    status: m.status ? m.status.charAt(0) + m.status.slice(1).toLowerCase().replace(/_/g, ' ') : undefined,
    chapters: m.chapters ?? undefined,
    volumes: m.volumes ?? undefined,
    synopsis: cleanDescription(m.description),
    links,
    sourceUrl: m.siteUrl,
  };
}

async function fetchAniList({ country, pages, perPage = 50 }) {
  const out = [];
  const query = `query ($page: Int, $perPage: Int, $country: CountryCode) {
    Page(page: $page, perPage: $perPage) {
      media(type: MANGA, sort: [POPULARITY_DESC], isAdult: false, countryOfOrigin: $country, format_in: [MANGA, ONE_SHOT]) { ${MEDIA_FIELDS} }
    }
  }`;
  for (let page = 1; page <= pages; page++) {
    const data = await anilist(query, { page, perPage, country });
    out.push(...data.Page.media.map(mapAniList));
    console.log(`  AniList ${country} page ${page}: ${out.length}`);
    await sleep(900);
  }
  return out;
}

async function anilistSearchCover(search) {
  const data = await anilist(
    `query ($search: String) { Media(type: MANGA, search: $search, sort: [POPULARITY_DESC]) { coverImage { extraLarge } } }`,
    { search },
  );
  await sleep(800);
  return data.Media?.coverImage?.extraLarge;
}

// ---------------------------------------------------------------- Open Library

/** [query title, author, universe, publisher label] */
const WESTERN = [
  // Marvel
  ['Marvels', 'Kurt Busiek', 'Marvel', 'Marvel Comics'],
  ['Daredevil Born Again', 'Frank Miller', 'Marvel', 'Marvel Comics'],
  ['X-Men Days of Future Past', 'Chris Claremont', 'Marvel', 'Marvel Comics'],
  ['X-Men God Loves Man Kills', 'Chris Claremont', 'Marvel', 'Marvel Comics'],
  ['Civil War', 'Mark Millar', 'Marvel', 'Marvel Comics'],
  ['Old Man Logan', 'Mark Millar', 'Marvel', 'Marvel Comics'],
  ['House of M', 'Brian Michael Bendis', 'Marvel', 'Marvel Comics'],
  ['Ultimate Spider-Man Power and Responsibility', 'Brian Michael Bendis', 'Marvel', 'Marvel Comics'],
  ["Kraven's Last Hunt", 'J. M. DeMatteis', 'Marvel', 'Marvel Comics'],
  ['Hawkeye My Life as a Weapon', 'Matt Fraction', 'Marvel', 'Marvel Comics'],
  ['Ms. Marvel No Normal', 'G. Willow Wilson', 'Marvel', 'Marvel Comics'],
  ['Captain America Winter Soldier', 'Ed Brubaker', 'Marvel', 'Marvel Comics'],
  ['Thor God of Thunder The God Butcher', 'Jason Aaron', 'Marvel', 'Marvel Comics'],
  ['Planet Hulk', 'Greg Pak', 'Marvel', 'Marvel Comics'],
  ['Immortal Hulk', 'Al Ewing', 'Marvel', 'Marvel Comics'],
  ['Black Panther A Nation Under Our Feet', 'Ta-Nehisi Coates', 'Marvel', 'Marvel Comics'],
  ['The Vision', 'Tom King', 'Marvel', 'Marvel Comics'],
  ['Annihilation', 'Keith Giffen', 'Marvel', 'Marvel Comics'],
  ['Spider-Man Blue', 'Jeph Loeb', 'Marvel', 'Marvel Comics'],
  ['Daredevil Yellow', 'Jeph Loeb', 'Marvel', 'Marvel Comics'],
  ['Silver Surfer Requiem', 'J. Michael Straczynski', 'Marvel', 'Marvel Comics'],
  ['Moon Knight', 'Warren Ellis', 'Marvel', 'Marvel Comics'],
  // DC
  ['Batman Year One', 'Frank Miller', 'DC', 'DC Comics'],
  ['Batman The Killing Joke', 'Alan Moore', 'DC', 'DC Comics'],
  ['Batman The Long Halloween', 'Jeph Loeb', 'DC', 'DC Comics'],
  ['Batman Hush', 'Jeph Loeb', 'DC', 'DC Comics'],
  ['Batman The Court of Owls', 'Scott Snyder', 'DC', 'DC Comics'],
  ['Arkham Asylum A Serious House on Serious Earth', 'Grant Morrison', 'DC', 'DC Comics'],
  ['Kingdom Come', 'Mark Waid', 'DC', 'DC Comics'],
  ['Crisis on Infinite Earths', 'Marv Wolfman', 'DC', 'DC Comics'],
  ['Superman Red Son', 'Mark Millar', 'DC', 'DC Comics'],
  ['Superman for All Seasons', 'Jeph Loeb', 'DC', 'DC Comics'],
  ['V for Vendetta', 'Alan Moore', 'DC', 'DC Comics / Vertigo'],
  ['Saga of the Swamp Thing', 'Alan Moore', 'DC', 'DC Comics'],
  ['DC The New Frontier', 'Darwyn Cooke', 'DC', 'DC Comics'],
  ['Green Lantern Rebirth', 'Geoff Johns', 'DC', 'DC Comics'],
  ['Flashpoint', 'Geoff Johns', 'DC', 'DC Comics'],
  ['Identity Crisis', 'Brad Meltzer', 'DC', 'DC Comics'],
  ['Mister Miracle', 'Tom King', 'DC', 'DC Comics'],
  ['Wonder Woman Gods and Mortals', 'George Pérez', 'DC', 'DC Comics'],
  ['Preacher Gone to Texas', 'Garth Ennis', 'DC', 'DC Comics / Vertigo'],
  ['Y The Last Man Unmanned', 'Brian K. Vaughan', 'DC', 'DC Comics / Vertigo'],
  ['Fables Legends in Exile', 'Bill Willingham', 'DC', 'DC Comics / Vertigo'],
  ['Transmetropolitan', 'Warren Ellis', 'DC', 'DC Comics / Vertigo'],
  ['100 Bullets', 'Brian Azzarello', 'DC', 'DC Comics / Vertigo'],
  ['Batman White Knight', 'Sean Murphy', 'DC', 'DC Comics'],
  // European
  ['Persepolis', 'Marjane Satrapi', 'European', "L'Association"],
  ['Asterix and Cleopatra', 'René Goscinny', 'European', 'Dargaud'],
  ['Asterix the Legionary', 'René Goscinny', 'European', 'Dargaud'],
  ['Tintin The Secret of the Unicorn', 'Hergé', 'European', 'Casterman'],
  ['Tintin in Tibet', 'Hergé', 'European', 'Casterman'],
  ['Destination Moon Tintin', 'Hergé', 'European', 'Casterman'],
  ['Corto Maltese The Ballad of the Salt Sea', 'Hugo Pratt', 'European', 'Casterman'],
  ['Blueberry', 'Jean-Michel Charlier', 'European', 'Dargaud'],
  ['Valerian and Laureline', 'Pierre Christin', 'European', 'Dargaud'],
  ['Thorgal', 'Jean Van Hamme', 'European', 'Le Lombard'],
  ['XIII', 'Jean Van Hamme', 'European', 'Dargaud'],
  ['Largo Winch', 'Jean Van Hamme', 'European', 'Dupuis'],
  ['Lucky Luke', 'Morris', 'European', 'Dupuis'],
  ['The Smurfs', 'Peyo', 'European', 'Dupuis'],
  ['Blake and Mortimer The Yellow M', 'Edgar P. Jacobs', 'European', 'Le Lombard'],
  ['The Arab of the Future', 'Riad Sattouf', 'European', 'Allary'],
  ['The Airtight Garage', 'Moebius', 'European', 'Les Humanoïdes Associés'],
  ['The Metabarons', 'Alejandro Jodorowsky', 'European', 'Les Humanoïdes Associés'],
  ['Aldebaran', 'Leo', 'European', 'Dargaud'],
  ['Spirou and Fantasio', 'Franquin', 'European', 'Dupuis'],
  ['Gaston Lagaffe', 'Franquin', 'European', 'Dupuis'],
  ['The Obscure Cities', 'François Schuiten', 'European', 'Casterman'],
  ['Blacksad Arctic Nation', 'Juan Díaz Canales', 'European', 'Dargaud'],
  ['Les Indes Fourbes', 'Alain Ayroles', 'European', 'Delcourt'],
  // Indie / global
  ['Fun Home', 'Alison Bechdel', 'Indie', 'Houghton Mifflin'],
  ['Blankets', 'Craig Thompson', 'Indie', 'Top Shelf'],
  ['Habibi', 'Craig Thompson', 'Indie', 'Pantheon'],
  ['Jimmy Corrigan', 'Chris Ware', 'Indie', 'Pantheon'],
  ['Building Stories', 'Chris Ware', 'Indie', 'Pantheon'],
  ['Ghost World', 'Daniel Clowes', 'Indie', 'Fantagraphics'],
  ['Black Hole', 'Charles Burns', 'Indie', 'Pantheon'],
  ['From Hell', 'Alan Moore', 'Indie', 'Top Shelf'],
  ['Scott Pilgrim', "Bryan Lee O'Malley", 'Indie', 'Oni Press'],
  ['Invincible', 'Robert Kirkman', 'Indie', 'Image Comics'],
  ['Locke & Key', 'Joe Hill', 'Indie', 'IDW Publishing'],
  ['Paper Girls', 'Brian K. Vaughan', 'Indie', 'Image Comics'],
  ['Monstress Awakening', 'Marjorie Liu', 'Indie', 'Image Comics'],
  ['East of West', 'Jonathan Hickman', 'Indie', 'Image Comics'],
  ['Criminal Coward', 'Ed Brubaker', 'Indie', 'Image Comics'],
  ['Usagi Yojimbo', 'Stan Sakai', 'Indie', 'Fantagraphics'],
  ['Love and Rockets', 'Jaime Hernandez', 'Indie', 'Fantagraphics'],
  ['Berlin City of Stones', 'Jason Lutes', 'Indie', 'Drawn & Quarterly'],
  ['March Book One', 'John Lewis', 'Indie', 'Top Shelf'],
  ['Hilda and the Troll', 'Luke Pearson', 'Indie', 'Flying Eye Books'],
  ['Nimona', 'ND Stevenson', 'Indie', 'HarperCollins'],
  ['American Born Chinese', 'Gene Luen Yang', 'Indie', 'First Second'],
  ['This One Summer', 'Mariko Tamaki', 'Indie', 'First Second'],
  ['The Wicked + The Divine', 'Kieron Gillen', 'Indie', 'Image Comics'],
  ['Deadly Class', 'Rick Remender', 'Indie', 'Image Comics'],
  ['The Umbrella Academy Apocalypse Suite', 'Gerard Way', 'Indie', 'Dark Horse Comics'],
  ['Daytripper', 'Fábio Moon', 'Indie', 'Vertigo'],
  ['Something Is Killing the Children', 'James Tynion IV', 'Indie', 'BOOM! Studios'],
  ['Lumberjanes', 'Noelle Stevenson', 'Indie', 'BOOM! Studios'],
  ['Smile', 'Raina Telgemeier', 'Indie', 'Scholastic'],
  ['The Walking Dead Compendium', 'Robert Kirkman', 'Indie', 'Image Comics'],
  ['Hellboy Wake the Devil', 'Mike Mignola', 'Indie', 'Dark Horse Comics'],
  ['Sin City A Dame to Kill For', 'Frank Miller', 'Indie', 'Dark Horse Comics'],
  ['Bone Out from Boneville', 'Jeff Smith', 'Indie', 'Cartoon Books'],
  ['Maus II', 'Art Spiegelman', 'Indie', 'Pantheon'],
  ['Saga Volume Two', 'Brian K. Vaughan', 'Indie', 'Image Comics'],
  ['Watchmen', 'Alan Moore', 'DC', 'DC Comics'],
];

const OL_FIELDS = 'key,title,cover_i,first_publish_year,author_name,subject,number_of_pages_median';

async function ol(url, attempt = 0) {
  const res = await fetch(url, { headers: { 'User-Agent': 'ComicManiaCatalog/1.0 (portfolio project)' } });
  if ((res.status === 429 || res.status >= 500) && attempt < 3) {
    await sleep(3000 * (attempt + 1));
    return ol(url, attempt + 1);
  }
  if (!res.ok) throw new Error(`Open Library ${res.status} for ${url}`);
  return res.json();
}

async function olSearch(title, author) {
  const q = new URLSearchParams({ title, author, limit: '5', fields: OL_FIELDS });
  let data = await ol(`https://openlibrary.org/search.json?${q}`);
  let doc = data.docs?.find((d) => d.cover_i);
  if (!doc) {
    const q2 = new URLSearchParams({ q: `${title} ${author}`, limit: '5', fields: OL_FIELDS });
    data = await ol(`https://openlibrary.org/search.json?${q2}`);
    doc = data.docs?.find((d) => d.cover_i);
  }
  return doc;
}

const SUBJECT_TO_GENRE = [
  [/superhero/i, 'Superhero'], [/science fiction|sci-fi/i, 'Sci-Fi'], [/fantasy/i, 'Fantasy'], [/horror/i, 'Horror'],
  [/crime|detective|mystery|noir/i, 'Mystery'], [/humor|humour|comic.*humor/i, 'Comedy'], [/history|historical/i, 'Historical'],
  [/biography|memoir|autobiograph/i, 'Memoir'], [/adventure/i, 'Adventure'], [/war/i, 'War'], [/romance|love/i, 'Romance'],
  [/coming of age|young adult|juvenile/i, 'Coming of Age'], [/drama/i, 'Drama'],
];

function genresFrom(subjects = []) {
  const out = new Set();
  for (const s of subjects) for (const [re, g] of SUBJECT_TO_GENRE) if (re.test(s)) out.add(g);
  return [...out].slice(0, 4);
}

async function fetchWestern() {
  const out = [];
  for (const [title, author, universe, publisher] of WESTERN) {
    try {
      const doc = await olSearch(title, author);
      if (!doc) {
        console.log(`  - no cover: ${title}`);
        continue;
      }
      let synopsis = '';
      try {
        const work = await ol(`https://openlibrary.org${doc.key}.json`);
        const d = typeof work.description === 'string' ? work.description : work.description?.value;
        synopsis = (d ?? '').replace(/\r?\n+/g, ' ').replace(/\[.*?\]\(.*?\)/g, '').replace(/-{3,}.*$/s, '').trim().slice(0, 520);
      } catch {
        /* description optional */
      }
      const authors = (doc.author_name ?? [author]).filter((a) => !/comics|marvel|dc /i.test(a)).slice(0, 2);
      out.push({
        id: `ol-${doc.key.split('/').pop()}`,
        source: 'openlibrary',
        universe,
        kind: 'Graphic novel',
        title: doc.title,
        cover: `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`,
        year: doc.first_publish_year ?? undefined,
        creators: authors.length ? authors : [author],
        publisher,
        country: undefined,
        genres: genresFrom(doc.subject),
        pages: doc.number_of_pages_median ?? undefined,
        synopsis,
        links: [],
        sourceUrl: `https://openlibrary.org${doc.key}`,
        popularity: 0,
      });
      console.log(`  + ${universe}: ${doc.title}`);
    } catch (e) {
      console.log(`  ! ${title}: ${e.message}`);
    }
    await sleep(350);
  }
  return out;
}

// ---------------------------------------------------------------- curated cover overrides

/** Real covers for the 22 hand-written issues in comics.ts. */
const CURATED = {
  'manga-akira-1': ['anilist', 'Akira'],
  'manga-one-piece-1': ['anilist', 'One Piece'],
  'manga-berserk-1': ['anilist', 'Berserk'],
  'manga-monster-1': ['url', 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30001-Knby7l1jevE7.jpg'],
  'marvel-asm-33': ['url', 'https://covers.openlibrary.org/b/id/661370-L.jpg'], // Amazing Spider-Man Masterworks
  'marvel-uxm-137': ['ol', 'X-Men The Dark Phoenix Saga', 'Chris Claremont'],
  'marvel-ig-1': ['ol', 'The Infinity Gauntlet', 'Jim Starlin'],
  'marvel-sw-1': ['ol', 'Secret Wars', 'Jonathan Hickman'],
  'dc-tdkr-1': ['ol', 'The Dark Knight Returns', 'Frank Miller'],
  'dc-watchmen-1': ['ol', 'Watchmen', 'Alan Moore'],
  'dc-allstar-superman-1': ['ol', 'All Star Superman', 'Grant Morrison'],
  'dc-sandman-8': ['url', 'https://covers.openlibrary.org/b/id/7508162-L.jpg'], // Preludes & Nocturnes (collects #8)
  'euro-tintin-blue-lotus': ['ol', 'The Blue Lotus', 'Hergé'],
  'euro-asterix-1': ['ol', 'Asterix the Gaul', 'René Goscinny'],
  'euro-incal-1': ['ol', 'The Incal', 'Alejandro Jodorowsky'],
  'euro-blacksad-1': ['ol', 'Blacksad', 'Juan Díaz Canales'],
  'indie-saga-1': ['ol', 'Saga Volume One', 'Brian K. Vaughan'],
  'indie-twd-1': ['ol', 'The Walking Dead Days Gone Bye', 'Robert Kirkman'],
  'indie-hellboy-1': ['ol', 'Hellboy Seed of Destruction', 'Mike Mignola'],
  'indie-sin-city': ['ol', 'Sin City The Hard Goodbye', 'Frank Miller'],
  'indie-bone-1': ['ol', 'Bone', 'Jeff Smith'],
  'indie-maus-1': ['ol', 'Maus A Survivor\'s Tale', 'Art Spiegelman'],
};

async function fetchOverrides() {
  const out = {};
  for (const [id, [src, title, author]] of Object.entries(CURATED)) {
    try {
      if (src === 'url') out[id] = title;
      else if (src === 'anilist') out[id] = await anilistSearchCover(title);
      else {
        const doc = await olSearch(title, author);
        if (doc?.cover_i) out[id] = `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`;
        await sleep(350);
      }
      console.log(`  cover ${id}: ${out[id] ? 'ok' : 'none'}`);
    } catch (e) {
      console.log(`  ! cover ${id}: ${e.message}`);
    }
  }
  return out;
}

// ---------------------------------------------------------------- main

console.log('AniList: manga, manhwa, manhua…');
const manga = [
  ...(await fetchAniList({ country: 'JP', pages: 6 })),
  ...(await fetchAniList({ country: 'KR', pages: 2 })),
  ...(await fetchAniList({ country: 'CN', pages: 1 })),
];
console.log('Open Library: graphic novels…');
const western = await fetchWestern();
console.log('Curated cover overrides…');
const overrides = await fetchOverrides();

const byId = new Map();
for (const e of [...western, ...manga]) if (e.cover && !byId.has(e.id)) byId.set(e.id, e);
const entries = [...byId.values()];

await writeFile(
  OUT,
  JSON.stringify({ generatedAt: new Date().toISOString(), count: entries.length, entries }, null, 0) + '\n',
);
await writeFile(OVERRIDES_OUT, JSON.stringify(overrides, null, 2) + '\n');
console.log(`Wrote ${entries.length} entries to ${path.relative(ROOT, OUT)}`);
