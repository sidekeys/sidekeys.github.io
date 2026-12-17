import { docToSetlists } from './parser.js';
import { renderSong } from './render.js';
import * as store from './store.js';
import { fetchDoc, parseDocId, preloadSignIn } from './google.js';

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
    showDoc(sample, 'Sample songs. Open the settings to connect your Google Doc.');
  }
  const settings = store.getSettings();
  if (settings.clientId && navigator.onLine) preloadSignIn().catch(() => {});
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
  view.scrollTop = 0;
}

async function refresh() {
  setStatus('Loading songs from Google Docs…');
  try {
    const doc = await fetchDoc(store.getSettings());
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
  const { docUrl, clientId } = store.getSettings();
  $('doc-url').value = docUrl;
  $('client-id').value = clientId;
  dialog.showModal();
}

function saveSettings(event) {
  const docUrl = $('doc-url').value.trim();
  const clientId = $('client-id').value.trim();
  if (docUrl && !parseDocId(docUrl)) {
    event.preventDefault();
    $('doc-url').setCustomValidity('This is not a Google Docs link.');
    $('doc-url').reportValidity();
    return;
  }
  store.saveSettings({ docUrl, clientId });
  if (clientId && navigator.onLine) preloadSignIn().catch(() => {});
}

function esc(text) {
  return text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
}

picker.addEventListener('change', () => show(Number(picker.value)));
$('prev').addEventListener('click', () => show(current - 1));
$('next').addEventListener('click', () => show(current + 1));
$('refresh').addEventListener('click', refresh);
$('open-settings').addEventListener('click', openSettings);
$('save-settings').addEventListener('click', saveSettings);
$('doc-url').addEventListener('input', (e) => e.target.setCustomValidity(''));

start();
