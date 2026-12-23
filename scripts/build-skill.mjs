// Generates skills/prism/reference.md from the same source as PRISM.md (src/agentRules.ts)
// and syncs scripts/prism-render.mjs into skills/prism/scripts/, so the agent skill and
// the in-vault reference never drift apart.
import esbuild from "esbuild";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "node:url";
import { libTextPlugin } from "./lib-text-plugin.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = await esbuild.build({
	entryPoints: [path.join(root, "src/agentRules.ts")],
	bundle: true,
	write: false,
	format: "esm",
	platform: "neutral",
	logLevel: "error",
	plugins: [libTextPlugin],
});
const mod = await import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));
const text = mod
	.agentRules()
	.replace(/^---\n[\s\S]*?\n---\n/, "") // frontmatter belongs to PRISM.md only
	.replace(/\n## Text for CLAUDE\.md \/ AGENTS\.md[\s\S]*$/, "\n") // the skill replaces that snippet
	.replace(/^<!-- prism:agent-rules -->\n/m, "")
	.replace(/ Regenerate this file with the command "Prism: Generate agent rules"\./, "");
const skillDir = path.join(root, "skills", "prism");
fs.mkdirSync(path.join(skillDir, "scripts"), { recursive: true });
fs.writeFileSync(path.join(skillDir, "reference.md"), text);
fs.copyFileSync(path.join(root, "scripts", "prism-render.mjs"), path.join(skillDir, "scripts", "prism-render.mjs"));
console.log("skills/prism/reference.md and skills/prism/scripts/prism-render.mjs written");
