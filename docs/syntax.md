# Song syntax

Sidekeys reads songs from a Google Doc. You write them in Google Docs, on any device.

## Doc structure

- A **tab** is a setlist.
- A **Heading 1** is a song. Heading 2 and Heading 3 are subheadings inside a song, for example "Organ version".
- Text before the first Heading 1 of a tab shows as a song named after the tab.

## Lines

Inside a song, each line is one of these:

| Line | Meaning |
|---|---|
| `key: C   tempo: 110   time: 4/4` | Song header. Known keys: `key`, `tempo`, `time`, `drawbars`, `preset`. One line or several. |
| `drawbars: 888000000` | Drawbar setting, 9 digits from 0 to 8. Shown as drawbars. |
| `Hymn = G \| G7 \| C \| G` | Named progression. Shown above the chart. Not played on its own. |
| `Verse:  C \| C \| G7 \| G7` | Section. Bars separated by `\|`. Spaces separate chords in a bar. `x` is no chord. |
| `C \| C7 \| F \| Fm` | Line of bars without a label: continues the section or progression above. |
| `(F \| F \| C \| C) x2` | Repeat of a group of bars, on one line or across lines. |
| `Chorus:  Verse x2` | Section that reuses another section or a named progression. |
| `Verse` | Bare label: repeats the last section with that name. |
| `... // drums only` | Clue. Shown small, under the bars. |
| Anything else | Free note. Shown as written. |

A typo never breaks a song: a line Sidekeys doesn't recognise shows as a note.

Chord names are shown as written. Sidekeys doesn't check them.

## Examples

```
When the Saints Go Marching In               ← Heading 1
key: C   tempo: 110
Intro:   G7 | G7 | C | C        // piano pickup
Verse:   C | C | C | C
         C | C | G7 | G7
         C | C7 | F | Fm
         C | G7 | C | C
Chorus:  Verse x2
Break:   (F | F | C | C) x2     // drums only
Verse
Chorus
Outro:   C | G7 | C | x         // slow down
```

```
Amazing Grace                                ← Heading 1
time: 3/4   tempo: 72   drawbars: 688600000
Hymn = G | G7 | C | G           // three beats per bar
       G | G | D | D
       G | G7 | C | G
       Em | D | G | G

Intro:    Em | D | G | G
Verse 1:  Hymn                  // piano only
Verse 2:  Hymn
Verse 3:  Hymn x2               // full organ
End:      G | C | G | x
```
