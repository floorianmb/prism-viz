// External browser + PKCE. The only listener is a short-lived, IPv4 loopback callback.
export const redirect = "http://127.0.0.1:43829/prism-spotify";
export const scopes = "user-read-playback-state user-modify-playback-state";
export const clientPattern = /^[a-zA-Z0-9]{32}$/;
function encode(bytes: Uint8Array) {
	return btoa(String.fromCharCode(...bytes))
		.replace(/\+/g, "-")
		.replace(/\//g, "_")
		.replace(/=+$/, "");
}
export async function authorization(client: string) {
	if (!clientPattern.test(client)) throw new Error("Check your Spotify client ID.");
	const state = encode(crypto.getRandomValues(new Uint8Array(32)));
	const verifier = encode(crypto.getRandomValues(new Uint8Array(64)));
	const challenge = encode(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
	const params = new URLSearchParams({
		response_type: "code",
		client_id: client,
		redirect_uri: redirect,
		scope: scopes,
		state,
		code_challenge_method: "S256",
		code_challenge: challenge,
	});
	return { state, verifier, url: "https://accounts.spotify.com/authorize?" + params.toString() };
}

export async function browserSignIn(
	client: string,
	signal: AbortSignal,
	open: (url: string) => void,
	createServer: typeof import("node:http").createServer
) {
	const auth = await authorization(client);
	const callback = new URL(redirect);
	const code = await new Promise<string>((resolve, reject) => {
		const server = createServer((req, res) => {
			res.setHeader("Content-Type", "text/plain; charset=utf-8");
			res.setHeader("Cache-Control", "no-store");
			res.setHeader("Content-Security-Policy", "default-src 'none'");
			res.setHeader("Referrer-Policy", "no-referrer");
			res.setHeader("Connection", "close");
			const path = req.url ?? "";
			const params = new URLSearchParams(path.slice(path.indexOf("?") + 1));
			if (
				done ||
				req.method !== "GET" ||
				req.headers.host !== callback.host ||
				path.split("?")[0] !== callback.pathname ||
				params.getAll("state").length !== 1 ||
				params.get("state") !== auth.state
			) {
				res.statusCode = 400;
				res.end("Invalid sign-in request.");
				return;
			}
			const code = params.get("code");
			if (!code || params.getAll("code").length !== 1 || params.has("error")) {
				res.end("Access not granted. Return to Obsidian.");
				finish();
				return;
			}
			res.end("Return to Prism in Obsidian to check your connection. You can close this tab.");
			finish(code);
		});
		let done = false;
		const abort = () => finish();
		const timeout = window.setTimeout(() => finish(undefined, "Sign-in timed out. Try again."), 180000);
		function finish(code?: string, message = "Sign-in cancelled.") {
			if (done) return;
			done = true;
			window.clearTimeout(timeout);
			signal.removeEventListener("abort", abort);
			server.close();
			if (code) resolve(code);
			else reject(new Error(message));
		}
		server.on("error", () => finish(undefined, "Could not start sign-in. Close any other sign-in windows and try again."));
		if (signal.aborted) {
			finish();
			return;
		}
		signal.addEventListener("abort", abort, { once: true });
		server.listen(Number(callback.port), callback.hostname, () => {
			if (done) {
				server.close();
				return;
			}
			try {
				open(auth.url);
			} catch {
				finish(undefined, "Could not open your browser.");
			}
		});
	});
	return { grant_type: "authorization_code", code, redirect_uri: redirect, client_id: client, code_verifier: auth.verifier };
}
