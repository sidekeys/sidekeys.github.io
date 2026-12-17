# Setup: Google client ID

The page reads your song doc with the Google Docs API. It needs an OAuth client ID from a Google Cloud project you own. This takes about 10 minutes and costs nothing.

## 1. Create a project

1. Open <https://console.cloud.google.com/>.
2. In the project picker at the top, choose **New project**. Name it, for example, "Sidekeys". Create it and select it.

## 2. Turn on the Google Docs API

1. Go to **APIs & Services → Library**.
2. Search for **Google Docs API** and choose **Enable**.

## 3. Set up the consent screen

1. Go to **APIs & Services → OAuth consent screen** (also called **Google Auth Platform**).
2. Choose **Get started**. Enter an app name ("Sidekeys") and your email address.
3. Audience: **External**.
4. Under **Audience → Test users**, add your own Google account.
5. Under **Data access**, add the scope `.../auth/documents.readonly`.

Leave the app in **Testing**. Only the test users can then sign in, and Google needs no review.

## 4. Create the client ID

1. Go to **APIs & Services → Credentials** (or **Google Auth Platform → Clients**).
2. Choose **Create client → OAuth client ID**. Application type: **Web application**.
3. Under **Authorized JavaScript origins**, add:
   - `http://localhost:8000`, for the laptop.
   - `https://sidekeys.github.io`, for the hosted page.
   - If you host your own copy, add your own origin instead.
4. Leave **Authorized redirect URIs** empty. Create the client.
5. Copy the client ID. It ends with `.apps.googleusercontent.com`.

## 5. Connect the page

1. Open <https://sidekeys.github.io/>. On a laptop you can also run `npm start` and open <http://localhost:8000>.
2. Open the settings (⚙). Paste the Google Doc link and the client ID. Save.
3. Tap ⟳. Google asks you to sign in and to allow read access to your docs. Google warns that the app is unverified: this is expected for a personal app in Testing.

The page keeps the doc on the device. Without network it shows the last loaded copy. Tap ⟳ again whenever you change the doc.

Enter the doc link and the client ID once on each device you use.
