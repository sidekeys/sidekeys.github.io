// Turns a Google Docs API document (documents.get with includeTabsContent=true)
// into setlists of songs. The song syntax is described in docs/syntax.md.

const META_KEYS = ['key', 'tempo', 'time', 'drawbars', 'preset'];
const META_LINE = new RegExp(`^(${META_KEYS.join('|')})\\s*:`, 'i');
const META_PAIR = new RegExp(
  `\\b(${META_KEYS.join('|')})\\s*:\\s*(.*?)\\s*(?=\\b(?:${META_KEYS.join('|')})\\s*:|$)`,
  'gi',
);
const CLUE = /(?:^|\s)\/\/\s?(.*)$/; // "//" after a space, so URLs stay intact
const PROGRESSION = /^([^=|:()]+?)\s*=\s*(.*\|.*)$/;
const SECTION = /^([^\s:|=()][^:|=()]{0,30}?)\s*:\s*(.*)$/;
const REPEATS = /^(.*?)((?:\s+x\d+)+)$/i;
const CHORDISH = /^\(?([A-G]|x$|%|N\.?C)/;

export function docToSetlists(doc) {
  const tabs = doc.tabs ?? [{ tabProperties: { title: doc.title }, documentTab: { body: doc.body } }];
  const setlists = [];
  const walk = (list) => {
    for (const tab of list) {
      setlists.push(tabToSetlist(tab));
      walk(tab.childTabs ?? []);
    }
  };
  walk(tabs);
  return setlists.filter((s) => s.songs.length > 0);
}

// Text before the first Heading 1 becomes a song named after the tab, so it never disappears.
function tabToSetlist(tab) {
  const title = tab.tabProperties?.title ?? '';
  const leading = { title, lines: [] };
  const songs = [];
  let current = leading;
  for (const p of paragraphs(tab.documentTab?.body?.content ?? [])) {
    if (p.style === 'HEADING_1' || p.style === 'TITLE') {
      if (!p.text.trim()) continue;
      current = { title: p.text.trim(), lines: [] };
      songs.push(current);
    } else {
      current.lines.push(p);
    }
  }
  if (leading.lines.some((p) => p.text.trim())) songs.unshift(leading);
  return { title, songs: songs.map((s) => parseSong(s.title, s.lines)) };
}

function paragraphs(content) {
  const out = [];
  for (const el of content) {
    if (!el.paragraph) continue;
    const style = el.paragraph.paragraphStyle?.namedStyleType ?? 'NORMAL_TEXT';
    const text = (el.paragraph.elements ?? []).map(elementText).join('').replace(/\n$/, '');
    // A soft line break (Shift+Enter) shows as \u000b inside one paragraph.
    for (const line of text.split('\u000b')) out.push({ style, text: line });
  }
  return out;
}

function elementText(e) {
  if (e.textRun) return e.textRun.content;
  if (e.richLink) return e.richLink.richLinkProperties?.uri ?? '';
  return '';
}

export function parseSong(title, lines) {
  const song = { title, meta: {}, drawbars: null, progressions: [], items: [] };
  const names = new Set();
  let block = null; // section or progression that takes continuation rows
  let groupOpen = false;

  const addRow = (target, text, clue) => {
    const row = parseRow(text, groupOpen);
    if (row.open) groupOpen = true;
    if (row.close) groupOpen = false;
    if (clue) row.clue = clue;
    target.rows.push(row);
  };

  for (const { style, text: raw } of lines) {
    if (!raw.trim()) continue;
    if (style.startsWith('HEADING')) {
      song.items.push({ type: 'heading', text: raw.trim() });
      block = null;
      continue;
    }
    const text = raw.replace(/\t/g, ' ');
    const clueMatch = text.match(CLUE);
    const clue = clueMatch ? clueMatch[1].trim() : '';
    const line = (clueMatch ? text.slice(0, clueMatch.index) : text).trim();

    if (!line) {
      song.items.push({ type: 'note', text: clue });
      continue;
    }

    if (META_LINE.test(line)) {
      for (const m of line.matchAll(META_PAIR)) song.meta[m[1].toLowerCase()] = m[2];
      continue;
    }

    const prog = line.match(PROGRESSION);
    if (prog) {
      block = { name: prog[1].trim(), rows: [], clue };
      groupOpen = false;
      addRow(block, prog[2]);
      song.progressions.push(block);
      names.add(block.name.toLowerCase());
      continue;
    }

    const sec = line.match(SECTION);
    if (sec) {
      const body = sec[2].trim();
      const ref = body ? asRef(body, names) : null;
      if (body && !ref && !isBars(body)) {
        song.items.push({ type: 'note', text: raw.trim() });
        continue;
      }
      const label = sec[1].trim();
      block = { type: 'section', label, ref, rows: [], clue: '' };
      groupOpen = false;
      if (body && !ref) addRow(block, body, clue);
      else block.clue = clue;
      song.items.push(block);
      names.add(label.toLowerCase());
      continue;
    }

    const bare = asRef(line, names);
    if (bare) {
      block = { type: 'section', label: bare.name, ref: bare, rows: [], clue };
      groupOpen = false;
      song.items.push(block);
      continue;
    }

    if (isBars(line)) {
      if (!block) {
        block = { type: 'section', label: '', ref: null, rows: [], clue: '' };
        song.items.push(block);
      }
      addRow(block, line, clue);
      continue;
    }

    song.items.push({ type: 'note', text: raw.trim() });
  }

  song.drawbars = parseDrawbars(song.meta.drawbars);
  return song;
}

// "Intro x2" or "Verse" when the name is a known section or progression.
function asRef(text, names) {
  const m = text.match(REPEATS);
  const name = (m ? m[1] : text).trim();
  if (!names.has(name.toLowerCase())) return null;
  return { name, repeats: m ? repeatList(m[2]) : [] };
}

function isBars(text) {
  if (text.includes('|')) return true;
  return text.split(/\s+/).every((t) => CHORDISH.test(t));
}

export function parseRow(text, groupOpen = false) {
  let s = text.trim();
  const row = { bars: [], repeats: [], open: false, close: false };
  const rep = s.match(REPEATS);
  if (rep) {
    row.repeats = repeatList(rep[2]);
    s = rep[1].trim();
  }
  const opens = (s.match(/\(/g) ?? []).length;
  const closes = (s.match(/\)/g) ?? []).length;
  if (s.startsWith('(') && (opens > closes || (opens === 1 && closes === 1 && s.endsWith(')')))) {
    row.open = true;
    s = s.slice(1).trim();
  }
  if (s.endsWith(')') && (row.open || (groupOpen && closes > opens))) {
    row.close = true;
    s = s.slice(0, -1).trim();
  }
  const cells = s.split('|').map((c) => c.trim());
  if (cells.length > 1 && cells[0] === '') cells.shift();
  if (cells.length > 1 && cells[cells.length - 1] === '') cells.pop();
  row.bars = cells.map((c) => c.split(/\s+/).filter(Boolean));
  return row;
}

function repeatList(text) {
  return [...text.matchAll(/x(\d+)/gi)].map((m) => Number(m[1]));
}

// "585420344" → [5,8,5,4,2,0,3,4,4]. Spaces are allowed.
export function parseDrawbars(value) {
  if (!value) return null;
  const digits = value.replace(/\s/g, '');
  if (!/^[0-8]{9}$/.test(digits)) return null;
  return [...digits].map(Number);
}
