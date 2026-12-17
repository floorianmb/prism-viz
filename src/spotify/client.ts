// Fixed JXA program for the installed macOS app. No vault text is ever evaluated.
export const script = String.raw`
ObjC.import("Foundation");
function run() {
 const input=$.NSFileHandle.fileHandleWithStandardInput;
 const output=$.NSFileHandle.fileHandleWithStandardOutput;
 let app, metadata, rest="";
 while(true){
  const chunk=ObjC.unwrap($.NSString.alloc.initWithDataEncoding(input.availableData,$.NSUTF8StringEncoding));
  if(!chunk) return;
  rest+=chunk;
  let end;
  while((end=rest.indexOf("\n"))>=0){
   const argv=rest.slice(0,end).split(" ");
   rest=rest.slice(end+1);
   const result=execute(argv);
   output.writeData($(result+"\n").dataUsingEncoding($.NSUTF8StringEncoding));
  }
 }
 function execute(argv) {
  try {
   if(!app)app=Application("com.spotify.client");
   if(!app.running()){app=metadata=null;return '{"state":"closed"}';}
  }catch(e){return '{"state":"missing"}';}
  try {
   const state=app.playerState();
   if(state==="stopped")return '{"state":"idle"}';
   switch(argv[0]){
    case "previous":app.previousTrack();break;
    case "next":app.nextTrack();break;
    case "play":app.play();break;
    case "pause":app.pause();break;
    case "seek":app.playerPosition=Number(argv[1]);break;
   }
   const current=app.currentTrack();
   if(!current)return '{"state":"idle"}';
   let uri="";try{uri=current.spotifyUrl();}catch(e){}
   // Reuse only the current song's static fields. Position and state are always live.
   if(!uri || !metadata || uri!==metadata.uri || !metadata.artwork){
    let artwork="";try{artwork=current.artworkUrl();}catch(e){}
    metadata={uri:uri,artwork:artwork,title:current.name(),artist:current.artist(),duration:current.duration()};
   }
   return JSON.stringify(Object.assign({},metadata,{
    state:argv[0]==="read"?state:app.playerState(),
    position:app.playerPosition()
   }));
  }catch(e){
   if(e.errorNumber===-1743 || /-1743|not authorized/i.test(String(e)))return '{"state":"denied"}';
   return '{"state":"unavailable"}';
  }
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
// The pipe accepts one closed-set command per line, never script or vault content.
export function message(command: Command, seconds?: number) {
	switch (command) {
		case "play":
		case "pause":
		case "previous":
		case "next":
		case "read":
			return command + "\n";
		case "seek":
			if (seconds === undefined || !Number.isFinite(seconds) || seconds < 0) throw new Error("Invalid position");
			return "seek " + Math.floor(seconds) + "\n";
		default:
			throw new Error("Invalid action");
	}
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

export function preview(track: Track, command: Command, seconds?: number, now = Date.now()): Track {
	if (command === "seek" && seconds !== undefined && Number.isFinite(seconds))
		return { ...track, position: Math.max(0, Math.min(track.duration, Math.floor(seconds))), at: now };
	if (command === "play" || command === "pause")
		return { ...track, state: command === "play" ? "playing" : "paused", position: elapsed(track, now), at: now };
	return track;
}

// After a burst even a matching reply can describe an earlier click.
// Check again after Spotify settles, with a bounded grace period if it disagrees.
export function playbackCheck(expected: Track["state"], actual: Track["state"], ageMs: number) {
	if (ageMs < 350) return 350 - ageMs;
	if (actual !== expected && ageMs < 1100) return Math.min(300, 1100 - ageMs);
	return undefined;
}

// Back off a failing read instead of polling forever or giving up at the first
// hiccup (Spotify still starting, a slow permission prompt). `failures` counts
// consecutive "unavailable" results including this one. Denied and missing stay
// terminal because only the user can fix them; Infinity waits for "Try again".
export function pollDelay(result: Status, failures: number) {
	switch (result) {
		case "closed":
		case "idle":
			return 10000;
		case "unavailable":
			return [10000, 20000, 40000][failures - 1] ?? Infinity;
		default:
			return Infinity;
	}
}

// The first Apple event of a new helper may sit behind the macOS Automation
// prompt, which the user needs time to answer. Later reads are quick.
export function requestTimeout(first: boolean) {
	return first ? 90000 : 30000;
}
