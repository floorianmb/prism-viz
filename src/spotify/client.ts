// Fixed JXA program for the installed macOS app. No vault text is ever evaluated.
export const script = String.raw`
function run(argv) {
 let app;
 try {
  app=Application("com.spotify.client");
  if(!app.running())return '{"state":"closed"}';
 }catch(e){return '{"state":"missing"}';}
 try {
  const state=app.playerState();
  if(state==="stopped")return '{"state":"idle"}';
  const track=app.currentTrack();
  if(!track || !track.name())return '{"state":"idle"}';
  switch(argv[0]){
   case "previous":app.previousTrack();break;
   case "next":app.nextTrack();break;
   case "play":app.play();break;
   case "pause":app.pause();break;
   case "seek":app.playerPosition=Number(argv[1]);break;
  }
  if(argv[0]!=="read")delay(0.18);
  const current=app.currentTrack();
  let uri="";try{uri=current.spotifyUrl();}catch(e){}
  let artwork="";try{artwork=current.artworkUrl();}catch(e){}
  return JSON.stringify({artwork:artwork,state:app.playerState(),title:current.name(),artist:current.artist(),duration:current.duration(),position:app.playerPosition(),uri:uri});
 }catch(e){
  if(e.errorNumber===-1743 || /-1743|not authorized/i.test(String(e)))return '{"state":"denied"}';
  return '{"state":"unavailable"}';
 }
}
`;
export type Command = "read" | "previous" | "next" | "play" | "pause" | "seek";
export type Track = {
	state: "playing" | "paused";
	title: string;
	artist: string;
	duration: number;
	position: number;
	at: number;
	link?: string;
	artwork?: string;
};
export type Status = "closed" | "missing" | "idle" | "unavailable" | "denied";
export type Snapshot = Status | Track;
export function argumentsFor(command: Command, seconds?: number) {
	const args = ["-l", "JavaScript", "-e", script, "--", command];
	if (command === "seek") {
		if (!Number.isFinite(seconds) || seconds === undefined || seconds < 0) throw new Error("Invalid position");
		args.push(String(Math.floor(seconds)));
	}
	return args;
}
// Accept only a Spotify CDN image identifier from the Mac app. Never request arbitrary track metadata as a URL.
export function artworkUrl(value: unknown) {
	if (typeof value !== "string") return;
	const match = /^https:\/\/i\.scdn\.co\/image\/([a-zA-Z0-9]{32,80})$/.exec(value);
	return match ? "https://i.scdn.co/image/" + match[1] : undefined;
}
export function parseTrack(text: string): Snapshot {
	const raw: unknown = JSON.parse(text);
	if (!raw || typeof raw !== "object") return "unavailable";
	const d = raw as Record<string, unknown>;
	switch (d.state) {
		case "closed":
		case "missing":
		case "denied":
		case "idle":
		case "unavailable":
			return d.state;
		case "playing":
		case "paused":
			break;
		default:
			return "unavailable";
	}
	if (typeof d.title !== "string" || !d.title) return "idle";
	const uri = typeof d.uri === "string" ? /^spotify:(track|episode):([a-zA-Z0-9]+)$/.exec(d.uri) : null;
	// Spotify's macOS scripting bridge returns duration in milliseconds, position in seconds.
	const duration = typeof d.duration === "number" && Number.isFinite(d.duration) ? Math.max(0, d.duration / 1000) : 0;
	const position = typeof d.position === "number" && Number.isFinite(d.position) ? Math.min(duration, Math.max(0, d.position)) : 0;
	return {
		state: d.state,
		title: d.title,
		artist: typeof d.artist === "string" ? d.artist : "",
		duration,
		position,
		at: Date.now(),
		artwork: artworkUrl(d.artwork),
		link: uri ? "https://open.spotify.com/" + uri[1] + "/" + uri[2] : undefined,
	};
}
export function elapsed(track: Track, now = Date.now()) {
	return Math.min(track.duration, track.position + (track.state === "playing" ? Math.max(0, now - track.at) / 1000 : 0));
}
