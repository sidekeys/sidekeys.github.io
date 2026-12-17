# Host your own copy

The hosted app at <https://sidekeys.github.io/> uses its own Google Cloud project. To host Sidekeys elsewhere, create your own project and put its values in `js/config.js`. This takes about 15 minutes and costs nothing.

## 1. Create a project

1. Open <https://console.cloud.google.com/>.
2. In the project picker at the top, choose **New project**. Name it, for example, "Sidekeys". Create it and select it.
3. Note the **project number** from the project's **Dashboard**.

## 2. Turn on the APIs

1. Go to **APIs & Services → Library**.
2. Enable **Google Docs API**, **Google Drive API** and **Google Picker API**.

## 3. Set up the consent screen

1. Go to **APIs & Services → OAuth consent screen** (also called **Google Auth Platform**).
2. Choose **Get started**. Enter an app name and a support email address.
3. Audience: **External**.
4. Under **Data access**, add the scope `.../auth/drive.file`. It is the only scope Sidekeys needs.
5. Under **Audience → Test users**, add your own Google account.

In **Testing**, only test users can sign in. To open the app to everyone, choose **Audience → Publish app**.

## 4. Create the OAuth client

1. Go to **APIs & Services → Credentials** (or **Google Auth Platform → Clients**).
2. Choose **Create client → OAuth client ID**. Application type: **Web application**.
3. Under **Authorized JavaScript origins**, add your site's origin, for example `https://example.github.io`, and `http://localhost:8000` for the laptop.
4. Leave **Authorized redirect URIs** empty. Create the client.
5. Copy the client ID. It ends with `.apps.googleusercontent.com`. The app does not use the client secret: never publish it.

## 5. Create the API key

1. In **Credentials**, choose **Create credentials → API key**.
2. Under **Application restrictions**, choose **Websites** and add:
   - your site, for example `https://example.github.io/*`
   - `http://localhost:8000/*`, for the laptop
   - `https://docs.google.com/*`: the Picker runs in a frame from this site and sends the key from there.
3. Under **API restrictions**, choose **Google Picker API** only.

## 6. Put the values in the code

In `js/config.js`, set `clientId`, `apiKey` and `projectNumber`. The browser needs these values, so they are public by design. The restrictions above limit them to your site.
