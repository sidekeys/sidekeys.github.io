# Sidekeys

A rehearsal companion for keyboard players. It shows chord charts from a Google Doc, follows the keyboard's MIDI clock with a beat and bar display, and sends sounds and settings to the keyboard over MIDI. It runs in the browser, on an Android phone or a laptop, and works offline.

Open it at <https://sidekeys.github.io/>.

First supported keyboard: Roland VR-730.

## Status

Working:

- Chord charts from a Google Doc, as a compact grid.
- Setlists and songs from the doc's tabs and headings.
- Offline use, from the last loaded copy of the doc.
- Install to the home screen.

Planned:

- Beat and bar display from MIDI clock, with tempo.
- Section highlight and navigation, by touch or by keyboard (Bluetooth pedals work as keyboards).
- Drawbars and presets sent to the keyboard.
- Backing tracks.

## Browsers

| Browser | Charts | MIDI |
|---|---|---|
| Chrome on Android | Yes | Yes |
| Firefox, Chromium, Chrome or Edge on a laptop | Yes | Yes |
| Firefox on Android | Yes | No |
| Safari | Yes | No |

## Connect your Google Doc

1. Write your songs in a Google Doc. See the [song syntax](docs/syntax.md).
2. In Sidekeys, open the settings (⚙) and tap **Choose Google Doc**.
3. Sign in with Google and pick your doc.

Sidekeys can read only the doc you pick, and no other file. Tap ⟳ whenever you change the doc. Do this once on each device.

## Docs

- [Song syntax](docs/syntax.md)
- [Host your own copy](SETUP.md)

## Development

```sh
npm start   # serves the page on http://localhost:8000
npm test    # runs the parser tests
```

Without a chosen doc, the page shows the sample songs from `sample/sample-doc.json`. To change them, edit `sample/make-sample.mjs` and run `node sample/make-sample.mjs`. Sample songs must be in the public domain.

## Privacy

Sidekeys has no server. Your songs stay in the browser on your device. The app talks only to Google, to sign you in and to read the doc you pick.

## License

[MIT](LICENSE)
