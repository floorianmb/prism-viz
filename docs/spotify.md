# Now playing on macOS

1. Play a song in the Spotify desktop app on this Mac.
2. In Prism Home choose **Widgets → Now playing**.
3. If macOS asks, allow Obsidian to control Spotify.

The card shows album art, title, artist and playback position. If the cover is unavailable, the music icon stays in place. Pause, resume, skip or drag the position slider. Music keeps playing in Spotify when you close Home. Some tracks may restrict seeking or skipping. The Spotify logo links to the current track when Spotify supplies a link.

The card reads the open Mac app. A browser tab or a phone alone cannot supply playback. Imported and synced cards ask you to choose **Show current song** on this Mac first. Gallery previews do not access Spotify.

If access was denied, open **System Settings → Privacy & Security → Automation**, enable Spotify under Obsidian and choose **Try again**. [Apple's instructions](https://support.apple.com/guide/mac-help/mchl07817563/mac) explain how to change or revoke this permission.

## Privacy

Prism uses the local automation interface provided by the installed Spotify app. While the card is visible it runs a fixed JavaScript for Automation script via /usr/bin/osascript. Prism reuses the process between updates and closes it when you close Home or after 12 seconds without a request. Commands are predefined and a seek value is passed separately as a number. The script does not read notes, start Spotify, or use account credentials. Prism does not call Spotify's Web API or require a second sign-in. The Mac app supplies an artwork address. For an enabled card, Prism loads the cover from i.scdn.co over HTTPS without sending a referrer. This discloses your IP address and the requested image identifier to Spotify's image server. Obsidian may cache the image. Turn off **Load album covers from Spotify** in the card editor to keep the controls entirely local. Local permission flags stay on this device. No song information or playback history is written to the vault or included in a package.

The Spotify logos in src/spotify are original assets from Spotify’s [design guidelines](https://developer.spotify.com/design), used to identify the source of the playback information. Spotify retains its marks and rights. No sponsorship is implied.
