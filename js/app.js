import { docToSetlists } from './parser.js';
import { renderSong } from './render.js';
import * as store from './store.js';
import { chooseDoc, fetchDoc, preloadSignIn } from './google.js';
import { enableMidi, setSong } from './beatbar.js';

const $ = (id) => document.getElementById(id);
const picker = $('song');
const view = $('view');
const status = $('status');
const dialog = $('settings');
let songs = []; // flat list of { setlist, song }
let current = 0;

async function start() {
  const { doc, loadedAt } = store.getDoc();
  if (doc) {
    showDoc(doc, `Songs from ${new Date(loadedAt).toLocaleString()}`);
  } else {
    const sample = await (await fetch('sample/sample-doc.json')).json();
    showDoc(sample, 'Sample songs. Open the settings to choose your Google Doc.');
  }
  if (navigator.onLine) preloadSignIn().catch(() => {});
  if (store.getMidi().enabled) startMidi();
  store.requestPersistence();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
}

function showDoc(doc, message) {
  const setlists = docToSetlists(doc);
  songs = setlists.flatMap((setlist) => setlist.songs.map((song) => ({ setlist: setlist.title, song })));
  picker.innerHTML = setlists
    .map((setlist) => {
      const options = setlist.songs
        .map((song) => `<option value="${songs.findIndex((s) => s.song === song)}">${esc(song.title)}</option>`)
        .join('');
      return `<optgroup label="${esc(setlist.title)}">${options}</optgroup>`;
    })
    .join('');
  const saved = store.getCurrentSong();
  const index = songs.findIndex((s) => s.setlist === saved?.setlist && s.song.title === saved?.title);
  show(Math.max(index, 0));
  setStatus(message);
}

function show(i) {
  if (!songs.length) {
    view.innerHTML = '<p class="note">No songs found. Each song starts with a Heading 1.</p>';
    return;
  }
  current = (i + songs.length) % songs.length;
  const { setlist, song } = songs[current];
  picker.value = String(current);
  store.saveCurrentSong(setlist, song.title);
  view.innerHTML = renderSong(song);
  setSong(song);
  view.scrollTop = 0;
}

async function refresh() {
  setStatus('Loading songs from Google Docs…');
  try {
    const doc = await fetchDoc(store.getSettings().docId);
    store.saveDoc(doc);
    showDoc(doc, `Songs loaded at ${new Date().toLocaleTimeString()}`);
  } catch (err) {
    setStatus(err.message, true);
  }
}

function setStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle('error', isError);
}

function openSettings() {
  $('doc-name').textContent = store.getSettings().docName || 'none';
  $('midi-on').checked = store.getMidi().enabled;
  dialog.showModal();
}

// The picker opens over the page, so the settings dialog closes first.
async function pickDoc() {
  dialog.close();
  try {
    const doc = await chooseDoc();
    if (!doc) return;
    store.saveSettings({ docId: doc.id, docName: doc.name });
    await refresh();
  } catch (err) {
    setStatus(err.message, true);
  }
}

function startMidi() {
  const midiStatus = $('midi-status');
  midiStatus.textContent = 'Connecting to MIDI…';
  enableMidi((names) => {
    midiStatus.textContent = names.length
      ? `MIDI inputs: ${names.join(', ')}. The beat bar shows while clock arrives.`
      : 'No MIDI input found. Plug in the keyboard.';
  }).catch((err) => {
    midiStatus.textContent = err.message;
    setStatus(err.message, true);
  });
}

function esc(text) {
  return text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
}

picker.addEventListener('change', () => show(Number(picker.value)));
$('prev').addEventListener('click', () => show(current - 1));
$('next').addEventListener('click', () => show(current + 1));
$('refresh').addEventListener('click', refresh);
$('open-settings').addEventListener('click', openSettings);
$('choose-doc').addEventListener('click', pickDoc);
$('midi-on').addEventListener('change', (event) => {
  store.saveMidi({ ...store.getMidi(), enabled: event.target.checked });
  if (event.target.checked) startMidi();
  else $('midi-status').textContent = 'Reload the page to stop listening.';
});

start();
