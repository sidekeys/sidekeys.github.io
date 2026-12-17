// Reads the song doc with the Google Docs API, from the browser.
// The Google sign-in script loads only when needed, so the page works offline.

const GIS_URL = 'https://accounts.google.com/gsi/client';
const SCOPE = 'https://www.googleapis.com/auth/documents.readonly';

let gisLoading = null;
let token = null; // { value, expiresAt }

// Accepts a full Google Docs link or a bare document ID.
export function parseDocId(input) {
  const text = (input ?? '').trim();
  const fromUrl = text.match(/\/document\/d\/([\w-]+)/);
  if (fromUrl) return fromUrl[1];
  return /^[\w-]{20,}$/.test(text) ? text : null;
}

// Loads the sign-in script ahead of a tap on "refresh", so the sign-in popup
// opens straight from the tap and the browser doesn't block it.
export function preloadSignIn() {
  if (!gisLoading) {
    gisLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = GIS_URL;
      script.onload = resolve;
      script.onerror = () => {
        gisLoading = null;
        reject(new Error('Could not load Google sign-in. Are you online?'));
      };
      document.head.append(script);
    });
  }
  return gisLoading;
}

export async function fetchDoc({ docUrl, clientId }) {
  const docId = parseDocId(docUrl);
  if (!docId) throw new Error('Set the Google Doc link in the settings.');
  if (!clientId) throw new Error('Set the Google client ID in the settings.');
  const accessToken = await getToken(clientId);
  const res = await fetch(
    `https://docs.googleapis.com/v1/documents/${docId}?includeTabsContent=true`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (res.status === 401) token = null;
  if (!res.ok) throw new Error(`Google Docs answered ${res.status}: ${(await res.json()).error?.message ?? ''}`);
  return res.json();
}

async function getToken(clientId) {
  if (token && token.expiresAt > Date.now() + 60_000) return token.value;
  await preloadSignIn();
  return new Promise((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: clientId,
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
