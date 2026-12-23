import { HOUR_OPTIONS, OFFICIAL_LINKS } from '../data/defaults';
import type {
  BlockKind,
  HourId,
  LiturgicalBlock,
  LiturgicalHourData,
  LiturgicalSection,
  MassData,
} from '../types/liturgy';

const USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

export function isoToCompactDate(isoDate: string): string {
  return isoDate.replace(/-/g, '');
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&rsquo;|&#8217;|&#x2019;/gi, '’')
    .replace(/&lsquo;|&#8216;|&#x2018;/gi, '‘')
    .replace(/&ldquo;|&#8220;|&#x201c;/gi, '“')
    .replace(/&rdquo;|&#8221;|&#x201d;/gi, '”')
    .replace(/&mdash;|&#8212;|&#x2014;/gi, '—')
    .replace(/&ndash;|&#8211;|&#x2013;/gi, '–')
    .replace(/&hellip;|&#8230;/gi, '…')
    .replace(/&bull;|&#8226;/gi, '•')
    .replace(/&quot;|&#34;/gi, '"')
    .replace(/&#039;|&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

function htmlParagraphToLines(innerHtml: string, preserveIndent = false): string {
  // In HTML, raw source newlines (\r\n or \n) inside <p> are whitespace, NOT line breaks.
  // Only explicit <br> tags produce visual line breaks.
  let prepared = innerHtml.replace(/\r?\n/g, ' ');

  // When preserving poetic hanging indentation (iBreviary), mark &nbsp; runs before stripping spaces
  if (preserveIndent) {
    prepared = prepared.replace(/&nbsp;/gi, '\u00A0');
  }

  const withBreaks = prepared
    .replace(/[ \t]*<br\s*\/?>[ \t]*/gi, '\n')
    .replace(/<\/?(span|strong|em|b|i|a|small|sup|sub|font)[^>]*>/gi, '')
    .replace(/<[^>]+>/g, '');

  const decoded = decodeHtmlEntities(withBreaks);
  const rawLines = decoded.split('\n');
  const cleanedLines = rawLines.map((line) => {
    const trimmedRight = line.replace(/[ \t\u00A0]+$/g, '');
    if (!preserveIndent) {
      return trimmedRight.replace(/^[ \t\u00A0]+/g, '').replace(/[ \t\u00A0]{2,}/g, ' ');
    }
    const indentMatch = trimmedRight.match(/^([\u00A0 \t]+)/);
    const leadingRaw = indentMatch ? indentMatch[1] : '';
    const hasIndent =
      (leadingRaw.match(/\u00A0/g)?.length ?? 0) >= 2 || leadingRaw.length >= 2;
    const body = trimmedRight.replace(/^[\u00A0 \t]+/g, '').replace(/[ \t\u00A0]{2,}/g, ' ');
    if (!body) return '';
    return hasIndent ? `   ${body}` : body;
  });

  // Remove empty leading/trailing lines and collapse 3+ consecutive breaks to at most 1 blank line
  while (cleanedLines.length > 0 && cleanedLines[0] === '') cleanedLines.shift();
  while (cleanedLines.length > 0 && cleanedLines[cleanedLines.length - 1] === '') {
    cleanedLines.pop();
  }

  const normalized: string[] = [];
  for (const line of cleanedLines) {
    if (line === '' && normalized[normalized.length - 1] === '') continue;
    normalized.push(line);
  }
  return normalized.join('\n');
}

export function parseDivineOfficeDayIndex(
  html: string,
  isoDate: string
): Partial<Record<HourId, string>> {
  const compact = isoToCompactDate(isoDate);
  const urls = new Set<string>();
  const regex = new RegExp(
    `https?://divineoffice\\.org/([a-z0-9-]+)/\\?date=${compact}`,
    'gi'
  );
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    urls.add(`https://divineoffice.org/${match[1]}/?date=${compact}`);
  }

  const allUrls = Array.from(urls);
  const pick = (predicates: Array<(slug: string) => boolean>): string | undefined => {
    for (const pred of predicates) {
      const found = allUrls.find((u) => {
        const slug = u.replace(/^https?:\/\/divineoffice\.org\//i, '').split('/')[0].toLowerCase();
        return pred(slug);
      });
      if (found) return found;
    }
    return undefined;
  };

  const hasToken = (slug: string, token: string) =>
    slug === token ||
    slug.endsWith(`-${token}`) ||
    slug.includes(`-${token}-`) ||
    slug.startsWith(`${token}-`);

  return {
    about: pick([
      (s) => s.startsWith('about-'),
      (s) => hasToken(s, 'about'),
    ]),
    invitatory: pick([
      (s) => hasToken(s, 'ip'),
      (s) => s.includes('-ip-'),
      (s) => s.startsWith('ip-'),
    ]),
    lauds: pick([
      (s) => hasToken(s, 'mp'),
      (s) => s.includes('-mp-'),
    ]),
    daytime: pick([
      (s) => hasToken(s, 'dp2'),
      (s) => hasToken(s, 'dp1'),
      (s) => hasToken(s, 'dp3'),
      (s) => hasToken(s, 'dp'),
    ]),
    vespers: pick([
      (s) => hasToken(s, 'ep2'),
      (s) => hasToken(s, 'ep'),
      (s) => hasToken(s, 'ep1'),
      (s) => s.includes('-ep-'),
    ]),
    compline: pick([
      (s) => hasToken(s, 'np2'),
      (s) => hasToken(s, 'np'),
      (s) => hasToken(s, 'np1'),
      (s) => s.includes('night-prayer'),
      (s) => s.includes('-np-'),
    ]),
  };
}

const KNOWN_SECTION_HEADERS = [
  'INVITATORY',
  'HYMN',
  'PSALMODY',
  'FIRST READING',
  'SECOND READING',
  'READING',
  'RESPONSORY',
  'TE DEUM',
  'CANTICLE OF ZECHARIAH',
  'CANTICLE OF MARY',
  'CANTICLE OF SIMEON',
  'GOSPEL CANTICLE',
  'INTERCESSIONS',
  'OUR FATHER',
  'CONCLUDING PRAYER',
  'DISMISSAL',
  'EXAMINATION OF CONSCIENCE',
  'FINAL ANTIPHON',
  'ANTIPHON TO THE BLESSED VIRGIN MARY',
];

function matchSectionHeader(
  rawInnerHtml: string,
  plainText: string
): { title: string; subtitle?: string } | null {
  const firstRedMatch = rawInnerHtml.match(
    /^\s*(?:<(?:strong|b|em)>\s*)?<span[^>]*color:\s*#(?:ff0000|f00|8b1e24|cc0000|b00)[^>]*>([\s\S]*?)<\/span>/i
  );
  if (!firstRedMatch) return null;

  const redText = decodeHtmlEntities(
    firstRedMatch[1].replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')
  )
    .replace(/\s+/g, ' ')
    .trim();
  const upperRed = redText.toUpperCase();

  for (const header of KNOWN_SECTION_HEADERS) {
    if (upperRed === header || upperRed.startsWith(`${header} `) || upperRed.startsWith(`${header}:`)) {
      const rest = plainText.slice(redText.length).replace(/^[:\s—–-]+/, '').trim();
      const titleUpper =
        header === 'CONCLUDING PRAYER' ? 'CONCLUDING PRAYER' : redText.toUpperCase();
      return {
        title: titleUpper,
        subtitle: rest || undefined,
      };
    }
  }
  return null;
}

function isRedOnlyParagraph(rawInnerHtml: string): boolean {
  const stripped = rawInnerHtml
    .replace(/<span[^>]*color:\s*#(?:ff0000|f00|cc0000|8b1e24)[^>]*>[\s\S]*?<\/span>/gi, '')
    .replace(/<\/?(em|i|strong|b|br\s*\/?)[^>]*>/gi, '')
    .replace(/&nbsp;/gi, ' ')
    .trim();
  return stripped.length === 0;
}

export function parseDivineOfficeHourHtml(
  html: string,
  isoDate: string,
  hour: HourId,
  sourcePageUrl: string,
  fallbackDayTitle?: string
): LiturgicalHourData {
  const meta = HOUR_OPTIONS.find((h) => h.id === hour) ?? HOUR_OPTIONS[3];

  // Extract official MP3 audio URL
  const audioMatch =
    html.match(/<source[^>]+type="audio\/mpeg"[^>]+src="([^"]+)"/i) ||
    html.match(/src="(https?:\/\/[^"]+\.mp3(?:\?[^"]*)?)"/i);
  const audioUrl = audioMatch ? decodeHtmlEntities(audioMatch[1]).replace(/\?_=\d+$/, '') : undefined;

  // Extract <div class="entry mb-40"> content up to end-of-content marker
  const entryStart = html.indexOf('<div class="entry');
  const contentStart = entryStart !== -1 ? html.indexOf('>', entryStart) + 1 : 0;
  const stopMarkers = [
    '<!--[googlesitekit-end-of-content]-->',
    '<div id="stc-content-filter',
    '<div class="stc-content-filter',
    '<div style="text-align:right;">',
    '<aside class="secondary',
  ];
  let contentEnd = html.length;
  for (const marker of stopMarkers) {
    const idx = html.indexOf(marker, contentStart);
    if (idx !== -1 && idx < contentEnd) {
      contentEnd = idx;
    }
  }

  let entryHtml = html.slice(contentStart, contentEnd);
  // Strip audio shortcode wrapper, scripts, and donation/music credit tables
  entryHtml = entryHtml
    .replace(/<div class="powerpress_player"[\s\S]*?<\/div>/gi, '')
    .replace(/<div class="table-container"[\s\S]*?<\/div>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '');

  // Extract <p ...>...</p> and <h2/h3 ...>...</h2/h3> blocks sequentially (About pages use <h2> titles)
  const blockRegex = /<(p|h2|h3)([^>]*)>([\s\S]*?)<\/\1>/gi;
  const paragraphs: Array<{ tag: string; attrs: string; inner: string; text: string }> = [];
  let pMatch: RegExpExecArray | null;
  while ((pMatch = blockRegex.exec(entryHtml)) !== null) {
    const tag = (pMatch[1] || 'p').toLowerCase();
    const attrs = pMatch[2] || '';
    const inner = pMatch[3] || '';
    const text = htmlParagraphToLines(inner, false);
    if (!text) continue;
    if (/^↑?\s*to top$/i.test(text)) continue;
    paragraphs.push({ tag, attrs, inner, text });
  }

  const ribbonPlacement: string[] = [];
  let liturgicalHeading: string | undefined;
  let inRibbon = false;
  let blockCounter = 0;

  const sections: LiturgicalSection[] = [];
  let currentSection: LiturgicalSection = {
    id: 'opening',
    title: '',
    blocks: [],
  };
  sections.push(currentSection);

  const pushBlock = (block: Omit<LiturgicalBlock, 'id'>) => {
    blockCounter += 1;
    currentSection.blocks.push({
      id: `${currentSection.id}-${blockCounter}`,
      ...block,
    });
  };

  for (const p of paragraphs) {
    const isCentered = /text-align:\s*center/i.test(p.attrs);

    // 1. Ribbon Placement lines (Liturgy of the Hours Vol. I + Christian Prayer)
    if (p.text.startsWith('Ribbon Placement:')) {
      inRibbon = true;
      const lines = p.text
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l && l !== 'Ribbon Placement:');
      ribbonPlacement.push(...lines);
      continue;
    }
    if (inRibbon && /^(Christian Prayer|Shorter Christian Prayer|Liturgy of the Hours)/i.test(p.text)) {
      ribbonPlacement.push(''); // blank separator line between editions
      ribbonPlacement.push(...p.text.split('\n').map((l) => l.trim()).filter(Boolean));
      continue;
    }
    inRibbon = false;

    // 1b. Heading tags (<h2> / <h3>) used on About Today pages
    if (p.tag === 'h2' || p.tag === 'h3') {
      if (!liturgicalHeading && currentSection.blocks.length <= 2) {
        liturgicalHeading = p.text.replace(/\n+/g, ' ').trim();
      } else {
        pushBlock({
          kind: 'rubric',
          text: p.text,
          centered: isCentered,
          preserveLines: true,
        });
      }
      continue;
    }

    // 2. Red liturgical day heading right before opening dialogue
    if (
      !liturgicalHeading &&
      currentSection.id === 'opening' &&
      currentSection.blocks.length === 0 &&
      isRedOnlyParagraph(p.inner)
    ) {
      liturgicalHeading = p.text.replace(/\n+/g, ' ').trim();
      continue;
    }

    // 3. Red section heading (HYMN, PSALMODY, READING, RESPONSORY, CANTICLE..., etc.)
    const headerMatch = matchSectionHeader(p.inner, p.text);
    if (headerMatch) {
      const slug = headerMatch.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      currentSection = {
        id: `${slug || 'sec'}-${sections.length}`,
        title: headerMatch.title,
        subtitle: headerMatch.subtitle,
        blocks: [],
      };
      sections.push(currentSection);
      continue;
    }

    // 4. Antiphon line (<span style="color: #ff0000;">Ant. 1 </span> ...)
    const antMatch = p.text.match(/^(Ant\.(?:\s*\d+)?)\s+([\s\S]+)$/);
    if (antMatch) {
      pushBlock({
        kind: 'antiphon',
        label: antMatch[1].trim(),
        text: antMatch[2].trim(),
        preserveLines: antMatch[2].includes('\n'),
      });
      continue;
    }

    // 5. Centered Psalm / Canticle title & epigraph (e.g., Psalm 137:1-6 / By the rivers of Babylon / (Saint Hilary))
    if (
      isCentered ||
      (isRedOnlyParagraph(p.inner) &&
        /^(Psalm|Canticle|Luke|Isaiah|Daniel|Revelation|Philippians|Ephesians|Colossians|1\s+Peter|1\s+Timothy)/i.test(
          p.text
        ))
    ) {
      const lines = p.text.split('\n').filter(Boolean);
      const firstLine = lines[0] || '';
      const restLines = lines.slice(1).join('\n');
      pushBlock({
        kind: 'rubric',
        label: restLines ? firstLine : undefined,
        text: restLines || firstLine,
        centered: isCentered,
        preserveLines: true,
      });
      continue;
    }

    // 6. Psalm-prayer or Sacred Silence rubric
    if (/^Psalm-prayer$/i.test(p.text)) {
      pushBlock({
        kind: 'rubric',
        text: 'Psalm-prayer',
      });
      continue;
    }
    if (/^Sacred Silence/i.test(p.text)) {
      pushBlock({
        kind: 'note',
        text: p.text,
        preserveLines: true,
      });
      continue;
    }

    // 7. Determine natural semantic kind based on current section and hour
    let kind: BlockKind = 'prayer';
    const secTitle = currentSection.title.toUpperCase();
    if (hour === 'about') {
      kind = 'reading';
    } else if (hour === 'invitatory') {
      if (p.text.includes('—')) kind = 'versicle';
      else if (/^Glory to the Father/i.test(p.text)) kind = 'prayer';
      else kind = 'psalm';
    } else if (currentSection.id === 'opening') {
      kind = p.text.includes('—') ? 'versicle' : 'prayer';
    } else if (secTitle.includes('HYMN')) {
      kind = 'hymn';
    } else if (secTitle.includes('PSALMODY') || secTitle.includes('INVITATORY')) {
      kind = 'psalm';
    } else if (secTitle.includes('READING')) {
      kind = 'reading';
    } else if (secTitle.includes('RESPONSORY')) {
      kind = 'responsory';
    } else if (secTitle.includes('CANTICLE') || secTitle.includes('TE DEUM')) {
      kind = 'canticle';
    } else if (secTitle.includes('INTERCESSIONS')) {
      kind = 'intercession';
    } else if (secTitle.includes('DISMISSAL')) {
      kind = 'versicle';
    }

    pushBlock({
      kind,
      text: p.text,
      preserveLines: hour !== 'about' || p.text.includes('\n'),
    });
  }

  // Remove opening section only if empty
  const nonEmptySections = sections.filter((s) => s.blocks.length > 0);

  return {
    date: isoDate,
    hour,
    hourTitle: meta.title,
    latinTitle: meta.latinTitle,
    liturgicalDayTitle: liturgicalHeading || fallbackDayTitle || meta.title,
    liturgicalHeading,
    ribbonPlacement: ribbonPlacement.length > 0 ? ribbonPlacement : undefined,
    audioUrl,
    sourcePageUrl,
    copyrightNote: `Original liturgical text & audio sourced from DivineOffice.org (${sourcePageUrl}).`,
    sections: nonEmptySections,
    sources: [{ url: sourcePageUrl, title: 'DivineOffice.org (Original Hour)' }],
    fetchedAt: new Date().toISOString(),
  };
}

export function parseIBreviaryMassHtml(
  html: string,
  isoDate: string,
  liturgicalDayTitle: string
): MassData {
  const startIdx = html.indexOf('<div id="contenuto">');
  const innerStart = startIdx !== -1 ? startIdx + '<div id="contenuto">'.length : 0;
  const endIdx = html.indexOf('</div>', innerStart);
  let bodyHtml = html.slice(innerStart, endIdx !== -1 ? endIdx : html.length);

  // Strip top <h1>Readings</h1>, generic section label, and bottom - Menu - link
  bodyHtml = bodyHtml
    .replace(/<h1[^>]*>[\s\S]*?<\/h1>/gi, '')
    .replace(/<p>\s*<span class="sezione">[\s\S]*?<\/span>\s*<\/p>/gi, '')
    .replace(/<p>\s*<a[^>]*#menu[^>]*>[\s\S]*?<\/a>\s*<\/p>/gi, '');

  const chunks = bodyHtml.split(/<hr\s*\/?>/i).map((c) => c.trim()).filter(Boolean);
  const sections: LiturgicalSection[] = [];
  let blockCounter = 0;

  chunks.forEach((chunk, chunkIdx) => {
    const titleMatch = chunk.match(/<span class="titolo">([\s\S]*?)<\/span>/i);
    const citationMatch = chunk.match(/<span class="citazione">([\s\S]*?)<\/span>/i);

    const title = titleMatch
      ? decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, '')).trim()
      : `Reading ${chunkIdx + 1}`;
    const subtitle = citationMatch
      ? decodeHtmlEntities(citationMatch[1].replace(/<[^>]+>/g, '')).trim() || undefined
      : undefined;

    // Remove the title+citation <p> from the chunk before extracting body paragraphs
    const withoutHeader = chunk.replace(
      /<p[^>]*>[\s\S]*?<span class="titolo">[\s\S]*?<\/p>/i,
      ''
    );

    const pRegex = /<p([^>]*)>([\s\S]*?)<\/p>/gi;
    const blocks: LiturgicalBlock[] = [];
    const lowerTitle = title.toLowerCase();

    let pMatch: RegExpExecArray | null;
    while ((pMatch = pRegex.exec(withoutHeader)) !== null) {
      const inner = pMatch[2] || '';
      const text = htmlParagraphToLines(inner, true);
      if (!text) continue;
      if (/^R\.\s*:?$/i.test(text.trim())) continue;

      // Split double newlines (<br /><br />) into separate clean paragraphs so EN+VI aligns per stanza!
      const subParas = text
        .split(/\n{2,}/)
        .map((s) => s.replace(/^\n+|\n+$/g, ''))
        .filter(Boolean);

      for (const sub of subParas) {
        blockCounter += 1;
        const trimmed = sub.trim();
        let kind: BlockKind = 'reading';

        if (
          /^(At the end of the Gospel|All reply|Then he kisses|Or:|Short form)/i.test(trimmed)
        ) {
          kind = 'rubric';
        } else if (trimmed.startsWith('℟.') || trimmed.startsWith('R.')) {
          kind = 'antiphon';
        } else if (
          /^(The word of the Lord\.|The Gospel of the Lord\.|Praise to you, Lord Jesus Christ\.|Thanks be to God\.)$/i.test(
            trimmed
          ) ||
          trimmed.startsWith('✠')
        ) {
          kind = 'versicle';
        } else if (lowerTitle.includes('psalm')) {
          kind = 'psalm';
        } else if (lowerTitle.includes('acclamation') || lowerTitle.includes('alleluia')) {
          kind = 'acclamation';
        } else if (/^A reading from /i.test(trimmed)) {
          kind = 'rubric';
        }

        blocks.push({
          id: `ib-${chunkIdx + 1}-${blockCounter}`,
          kind,
          text: sub,
          preserveLines: true,
        });
      }
    }

    if (blocks.length > 0) {
      sections.push({
        id: `mass-sec-${chunkIdx + 1}`,
        title,
        subtitle,
        blocks,
      });
    }
  });

  return {
    date: isoDate,
    liturgicalDayTitle,
    sourcePageUrl: OFFICIAL_LINKS.iBreviary,
    copyrightNote: 'Daily Mass Readings sourced from iBreviary (ibreviary.com, English).',
    sections,
    sources: [{ url: OFFICIAL_LINKS.iBreviary, title: 'iBreviary Mass Readings (English)' }],
    fetchedAt: new Date().toISOString(),
  };
}

// ============================================================================
// Server / Node Live Fetchers (no CORS restrictions on server or GitHub Actions)
// ============================================================================

async function fetchTextWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 10000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
        ...(init.headers || {}),
      },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

const dayIndexCache = new Map<string, Partial<Record<HourId, string>>>();

export async function fetchLiveDivineOfficeDayIndex(
  isoDate: string,
  forceRefresh = false
): Promise<Partial<Record<HourId, string>>> {
  if (!forceRefresh && dayIndexCache.has(isoDate)) {
    return dayIndexCache.get(isoDate)!;
  }
  const compact = isoToCompactDate(isoDate);
  const indexUrl = `https://divineoffice.org/?date=${compact}`;
  const indexRes = await fetchTextWithTimeout(indexUrl);
  if (!indexRes.ok) {
    throw new Error(`DivineOffice index returned ${indexRes.status}`);
  }
  const indexHtml = await indexRes.text();
  const hourMap = parseDivineOfficeDayIndex(indexHtml, isoDate);
  dayIndexCache.set(isoDate, hourMap);
  return hourMap;
}

export async function fetchLiveDivineOfficeHour(
  isoDate: string,
  hour: HourId,
  fallbackDayTitle?: string
): Promise<LiturgicalHourData> {
  const hourMap = await fetchLiveDivineOfficeDayIndex(isoDate);
  const targetUrl = hourMap[hour];
  if (!targetUrl) {
    throw new Error(`Could not locate ${hour} link on DivineOffice.org for ${isoDate}`);
  }

  const pageRes = await fetchTextWithTimeout(targetUrl);
  if (!pageRes.ok) {
    throw new Error(`DivineOffice hour page returned ${pageRes.status}`);
  }
  const pageHtml = await pageRes.text();
  return parseDivineOfficeHourHtml(pageHtml, isoDate, hour, targetUrl, fallbackDayTitle);
}

export async function fetchLiveIBreviaryMass(
  isoDate: string,
  liturgicalDayTitle: string
): Promise<MassData> {
  const [year, month, day] = isoDate.split('-').map((n) => String(Number(n)));
  // Step 1: POST options to set English language & exact requested date, capturing PHPSESSID
  const formBody = new URLSearchParams({
    lang: 'en',
    giorno: day,
    mese: month,
    anno: year,
    ok: 'ok',
  }).toString();

  const optRes = await fetchTextWithTimeout('https://www.ibreviary.com/m/opzioni.php', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: formBody,
  });

  const setCookie = optRes.headers.get('set-cookie') || '';
  const sessionMatch = setCookie.match(/PHPSESSID=([^;]+)/i);
  const cookieHeader = sessionMatch ? `PHPSESSID=${sessionMatch[1]}` : '';

  // Step 2: Fetch English Mass Readings using that session cookie
  const readingsUrl = cookieHeader
    ? 'https://www.ibreviary.com/m/letture.php?s=letture'
    : `https://www.ibreviary.com/m/letture.php?s=letture&lang=en&giorno=${day}&mese=${month}&anno=${year}`;

  const readRes = await fetchTextWithTimeout(readingsUrl, {
    headers: cookieHeader ? { Cookie: cookieHeader } : {},
  });
  if (!readRes.ok) {
    throw new Error(`iBreviary returned ${readRes.status}`);
  }
  const html = await readRes.text();
  return parseIBreviaryMassHtml(html, isoDate, liturgicalDayTitle);
}
