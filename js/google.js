// Reads the song doc with the Google Docs API, from the browser.
// The user picks the doc with the Google Picker. The app asks only for
// `drive.file`, so it can read that doc and no other file.
// The Google scripts load only when needed, so the page works offline.

import { GOOGLE } from './config.js';

const GIS_URL = 'https://accounts.google.com/gsi/client';
const GAPI_URL = 'https://apis.google.com/js/api.js';
const SCOPE = 'https://www.googleapis.com/auth/drive.file';

const loading = {};
let token = null; // { value, expiresAt }

function loadScript(url) {
  loading[url] ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = url;
    script.onload = resolve;
    script.onerror = () => {
      delete loading[url];
      script.remove();
      reject(new Error('Could not load Google sign-in. Are you online?'));
    };
    document.head.append(script);
  });
  return loading[url];
}

// Loads the Google scripts ahead of a tap, so the sign-in popup opens
// straight from the tap and the browser doesn't block it.
export function preloadSignIn() {
  return Promise.all([loadScript(GIS_URL), loadPicker()]);
}

function loadPicker() {
  return loadScript(GAPI_URL).then(
    () => new Promise((resolve) => gapi.load('picker', resolve)),
  );
}

// Opens the Google Picker. Resolves with { id, name } of the chosen doc,
// or null when the user closes the picker.
export async function chooseDoc() {
  const accessToken = await getToken();
  await loadPicker();
  const { picker } = google;
  return new Promise((resolve) => {
    const view = new picker.DocsView(picker.ViewId.DOCUMENTS).setMode(picker.DocsViewMode.LIST);
    new picker.PickerBuilder()
      .addView(view)
      .setOAuthToken(accessToken)
      .setDeveloperKey(GOOGLE.apiKey)
      .setAppId(GOOGLE.projectNumber)
      .setTitle('Choose your song doc')
      .setCallback((data) => {
        if (data.action === picker.Action.PICKED) {
          const [doc] = data.docs;
          resolve({ id: doc.id, name: doc.name });
        } else if (data.action === picker.Action.CANCEL) {
          resolve(null);
        }
      })
      .build()
      .setVisible(true);
  });
}

export async function fetchDoc(docId) {
  if (!docId) throw new Error('Choose your Google Doc in the settings.');
  const accessToken = await getToken();
  const res = await fetch(
    `https://docs.googleapis.com/v1/documents/${docId}?includeTabsContent=true`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (res.status === 401) token = null;
  if (res.status === 403 || res.status === 404) {
    throw new Error('Sidekeys cannot read this doc. Choose it again in the settings.');
  }
  if (!res.ok) throw new Error(`Google Docs answered ${res.status}: ${(await res.json()).error?.message ?? ''}`);
  return res.json();
}

async function getToken() {
  if (token && token.expiresAt > Date.now() + 60_000) return token.value;
  await loadScript(GIS_URL);
  return new Promise((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE.clientId,
      scope: SCOPE,
      callback: (res) => {
        if (res.error) return reject(new Error(`Google sign-in failed: ${res.error}`));
        token = { value: res.access_token, expiresAt: Date.now() + res.expires_in * 1000 };
        resolve(token.value);
      },
      error_callback: (err) => reject(new Error(`Google sign-in failed: ${err.message ?? err.type}`)),
    });
    client.requestAccessToken({ prompt: '' });
  });
}
