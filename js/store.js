// Everything the page keeps on the device. Nothing here leaves the browser.

const KEYS = { settings: 'settings', doc: 'doc', loadedAt: 'docLoadedAt', song: 'currentSong', midi: 'midi' };

export function getSettings() {
  const { docId = '', docName = '' } = readJson(KEYS.settings) ?? {};
  return { docId, docName };
}

export function saveSettings(settings) {
  localStorage.setItem(KEYS.settings, JSON.stringify(settings));
}

export function getDoc() {
  return { doc: readJson(KEYS.doc), loadedAt: localStorage.getItem(KEYS.loadedAt) };
}

export function saveDoc(doc) {
  localStorage.setItem(KEYS.doc, JSON.stringify(doc));
  localStorage.setItem(KEYS.loadedAt, new Date().toISOString());
}

export function getCurrentSong() {
  return readJson(KEYS.song);
}

export function saveCurrentSong(setlist, title) {
  localStorage.setItem(KEYS.song, JSON.stringify({ setlist, title }));
}

export function getMidi() {
  const { enabled = false, mode = 'button' } = readJson(KEYS.midi) ?? {};
  return { enabled, mode };
}

export function saveMidi(midi) {
  localStorage.setItem(KEYS.midi, JSON.stringify(midi));
}

// Asks the browser not to clear our data when storage runs low.
export async function requestPersistence() {
  if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
    await navigator.storage.persist();
  }
}

function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
