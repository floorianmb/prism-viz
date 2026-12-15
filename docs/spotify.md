# Now playing

In a configured personal desktop build, choose **Home → Widgets → Now playing → Connect Spotify**. Allow access in Spotify and return to Home. Choose Play on a device if prompted. If no device appears, open Spotify and start a song. Music plays in Spotify. Prism is a remote control. Spotify Premium is required.

## Privacy and disconnect

Only pressing **Connect Spotify** starts sign-in. Prism opens the system browser and waits for a one-time response on 127.0.0.1 for up to three minutes. The browser sends the response directly to this computer. Prism exchanges it with accounts.spotify.com and requests permission to read and control playback. No password is entered into Prism.

Prism retrieves playback state and active devices from api.spotify.com, sends user-selected commands there, and loads cover art from i.scdn.co. These requests expose your network address to Spotify. No notes, paths, or listening history are sent to a Prism backend or AI service. There is no Prism backend. Displayed track details, device information and session tokens are kept in memory only. They are excluded from widget packages and plugin data. Spotify and the browser handle their own cookies and cache. See [Spotify's privacy policy](https://www.spotify.com/legal/privacy-policy/).

Use **Disconnect Spotify** on the card or **Disconnect** in Prism settings. Disconnect clears local session data and leaves your music playing. Removing the last card or unloading Prism also clears the session. To revoke access at Spotify, visit [Manage apps](https://www.spotify.com/account/apps/). Sign in again after restarting Obsidian.

## Maintainer setup

The standard build omits the Spotify client. The personal build is for private desktop testing with authorized accounts. Never distribute a personal app ID as a public service. Spotify sets separate [access requirements](https://developer.spotify.com/personal/documentation/web-api/concepts/access-tiers) for distribution.

1. Register a Web API application in the [Spotify dashboard](https://developer.spotify.com/dashboard) with redirect URI `http://127.0.0.1:43829/prism-spotify`. Allow `user-read-playback-state` and `user-modify-playback-state`.
2. Run `SPOTIFY_CLIENT_ID=<public-id> npm run build:personal` with the app's public identifier. Never include a client secret. The desktop app uses [PKCE](https://developer.spotify.com/personal/documentation/web-api/concepts/authorization-code-pkce-flow).
3. Use `build/personal/main.js` with the root manifest and stylesheet for private testing. The root `main.js` remains the standard build. Verify the login, playback and disconnect on a real Premium account before considering deployment.

The two Spotify logos in src/spotify are original assets from Spotify’s [design guidelines](https://developer.spotify.com/design), used only to attribute Spotify content. Spotify retains its marks and rights. No sponsorship is implied.
