// Builds sample-doc.json, a copy of what the Google Docs API returns, from plain text.
// Lines starting with "# " become Heading 1, "## " Heading 3. A tab separates columns, as in a doc.
// Songs here must be in the public domain. Run: node sample/make-sample.mjs

import { writeFileSync } from 'node:fs';

const setlist = `
# When the Saints Go Marching In
key: C   tempo: 110
Intro:\tG7 | G7 | C | C\t// piano pickup
Verse:\tC | C | C | C
\tC | C | G7 | G7
\tC | C7 | F | Fm
\tC | G7 | C | C
Chorus:\tVerse x2
Break:\t(F | F | C | C) x2\t// drums only
Verse
Chorus
Outro:\tC | G7 | C | x\t// slow down
# Amazing Grace
time: 3/4   tempo: 72   drawbars: 688600000
Hymn = G | G7 | C | G\t// three beats per bar
\tG | G | D | D
\tG | G7 | C | G
\tEm | D | G | G

Intro:\tEm | D | G | G
Verse 1:\tHymn\t// piano only
Verse 2:\tHymn
Verse 3:\tHymn x2\t// full organ
End:\tG | C | G | x
`;

const demo = `
# Demo Blues
key: A   tempo: 96   time: 4/4
drawbars: 888000000   preset: Jazz organ, percussion 3rd

## Organ version
Intro:\tE | D | A | E
Verse:\t(A | A | A | A
\tD | D | A | A
\tE | D | A | E) x3
Solo:\tVerse x2\t// piano takes the first round
This line is a free note: anything the parser does not know shows as written.
Reference: https://example.com/demo-blues
End:\tE | D | A | x
`;

const para = (text, style = 'NORMAL_TEXT') => ({
  paragraph: { paragraphStyle: { namedStyleType: style }, elements: [{ textRun: { content: `${text}\n` } }] },
});

const body = (src) =>
  src
    .trim()
    .split('\n')
    .map((l) => {
      if (l.startsWith('## ')) return para(l.slice(3), 'HEADING_3');
      if (l.startsWith('# ')) return para(l.slice(2), 'HEADING_1');
      return para(l);
    });

const tab = (title, src) => ({ tabProperties: { title }, documentTab: { body: { content: body(src) } } });

const doc = { title: 'Sample songs', tabs: [tab('Sample setlist', setlist), tab('Demo', demo)] };
writeFileSync(new URL('sample-doc.json', import.meta.url), `${JSON.stringify(doc, null, 2)}\n`);
