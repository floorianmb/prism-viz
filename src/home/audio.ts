import { setIcon, type Vault } from "obsidian";
import type { Tile } from "./model";
import { action, line } from "./ui";

export function clock(seconds: number) {
	if (!Number.isFinite(seconds)) return "–:––";
	return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}
export function audioFile(extension: string) {
	return /^(mp3|wav|m4a|ogg|flac|aac|webm|opus)$/i.test(extension);
}

// Keep the media element alive across layout changes, outside persisted widget state.
export class Players {
	private tracks = new Map<string, { audio: HTMLAudioElement; path: string; moved?: boolean }>();
	// A renamed file keeps playing under its new path; its media URL is rebuilt on the next draw.
	rename(from: string, to: string) {
		for (const player of this.tracks.values())
			if (player.path === from) {
				player.path = to;
				player.moved = true;
			}
	}
	retain(ids: Set<string>) {
		for (const [id, player] of this.tracks)
			if (!ids.has(id)) {
				player.audio.pause();
				player.audio.removeAttribute("src");
				player.audio.load();
				this.tracks.delete(id);
			}
	}
	draw(el: HTMLElement, vault: Vault, w: Tile) {
		const files = vault
			.getFiles()
			.filter((f) => (!w.folder || f.path.startsWith(w.folder + "/")) && audioFile(f.extension))
			.sort((a, b) => a.path.localeCompare(b.path));
		if (!files.length) {
			this.retain(new Set([...this.tracks.keys()].filter((id) => id !== w.id)));
			el.createDiv({ cls: "ph-hint", text: "Add audio files to your vault, then choose their folder in widget settings." });
			return;
		}
		const bar = line(el);
		bar.addClass("ph-tracks");
		const existing = this.tracks.get(w.id);
		const player = existing ?? { audio: el.createEl("audio"), path: "" };
		const audio = player.audio;
		// The loaded file left the folder (deleted, or moved by something that did not tell us): stop instead of jumping to another track.
		const removed = !!player.path && !files.some((f) => f.path === player.path);
		if (removed) {
			audio.pause();
			player.path = "";
		}
		audio.preload = "none";
		audio.controls = false;
		audio.setAttribute("aria-label", w.title);
		this.tracks.set(w.id, player);

		const select = bar.createEl("select", { attr: { "aria-label": "Track" } });
		const seek = line(el);
		seek.addClass("ph-seek");
		const current = seek.createSpan("ph-hint");
		const slider = seek.createEl("input", { type: "range", attr: { min: "0", step: "0.1", "aria-label": "Playback position" } });
		const duration = seek.createSpan("ph-hint");
		const controls = line(el);
		controls.addClass("ph-transport");
		const prev = action(controls, "Previous track", "skip-back", () => change(index - 1), "ph-icon");
		const toggle = action(
			controls,
			"Play",
			"play",
			async () => {
				if (audio.paused) await audio.play();
				else audio.pause();
			},
			"ph-icon mod-cta"
		);
		const next = action(controls, "Next track", "skip-forward", () => change(index + 1), "ph-icon");
		prev.disabled = next.disabled = files.length === 1;
		for (const f of files) select.createEl("option", { value: f.path, text: f.basename, attr: { title: f.path } });
		el.appendChild(audio);
		const mute = action(
			controls,
			"Mute",
			"volume-2",
			() => {
				audio.muted = !audio.muted;
			},
			"ph-icon"
		);
		const hint = el.createDiv({ cls: "ph-hint ph-track-error", attr: { role: "status" } });
		const label = (btn: HTMLButtonElement, text: string, icon: string) => {
			btn.title = text;
			btn.setAttribute("aria-label", text);
			setIcon(btn.firstElementChild as HTMLElement, icon);
		};
		const sync = () => {
			current.setText(clock(audio.currentTime));
			duration.setText(clock(audio.duration));
			slider.disabled = !Number.isFinite(audio.duration) || !audio.duration;
			slider.max = String(slider.disabled ? 1 : audio.duration);
			slider.value = String(audio.currentTime);
			slider.setAttribute("aria-valuetext", clock(audio.currentTime));
		};
		const state = () => {
			label(toggle, audio.paused ? "Play" : "Pause", audio.paused ? "play" : "pause");
			label(mute, audio.muted ? "Unmute" : "Mute", audio.muted ? "volume-x" : "volume-2");
		};
		slider.oninput = () => {
			audio.currentTime = slider.valueAsNumber;
			sync();
		};
		audio.ontimeupdate = audio.ondurationchange = audio.onemptied = sync;
		audio.onvolumechange = audio.onpause = state;
		sync();
		state();
		let index = Math.max(
			0,
			files.findIndex((f) => f.path === player.path)
		);
		const unavailable = () => hint.setText("This track could not be played. Try another file.");
		audio.onerror = unavailable;
		audio.onplay = () => {
			state();
			hint.empty();
			for (const other of this.tracks.values()) if (other !== player) other.audio.pause();
		};
		function change(i: number, user = true) {
			index = (i + files.length) % files.length;
			const f = files[index];
			select.selectedIndex = index;
			select.title = f.path;
			hint.empty();
			const moved = !!player.moved && player.path === f.path;
			if ((player.path === f.path && !moved) || el.inert) return;
			// Read playback state before assigning src: that resets the element to paused.
			const resume = moved ? !audio.paused : user && !audio.paused;
			const at = moved ? audio.currentTime : 0;
			player.path = f.path;
			player.moved = false;
			audio.src = vault.getResourcePath(f);
			if (at) audio.addEventListener(
				"loadedmetadata",
				() => {
					audio.currentTime = at;
				},
				{ once: true }
			);
			if (resume) void audio.play().catch(unavailable);
			state();
		}
		select.onchange = () => change(select.selectedIndex);
		change(index, false);
		if (removed) hint.setText("The track that was playing is no longer in this folder.");
	}
}
