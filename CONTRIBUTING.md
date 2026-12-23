# Contributing to Prism

Thank you for helping improve Prism! Bug reports, visualization showcases, documentation improvements and pull requests are all welcome.

## Where to start

- **Questions, feature ideas & Show & Tell:** [GitHub Discussions](https://github.com/floorianmb/prism-viz/discussions)
- **Bug reports:** [GitHub Issues](https://github.com/floorianmb/prism-viz/issues/new/choose)

When reporting a bug, including the ` ```viz ` block (or a minimal reproduction) and the output of *Copy prompt for agent* from the block menu makes it much faster to diagnose and fix.

## Local development

Requires Node.js 22+ (or 20+).

```bash
git clone https://github.com/floorianmb/prism-viz.git
cd prism-viz
npm install
npm test        # runs unit tests in test/*.test.ts (no Obsidian needed)
npm run build   # type-checks, bundles main.js, updates generated skill & lint files
npm run dev     # watch mode
```

To test your changes in Obsidian:

1. Open the [`examples/`](examples/) folder as an Obsidian vault (or use your own test vault).
2. Symlink or copy `main.js`, `manifest.json` and `styles.css` into `<vault>/.obsidian/plugins/prism-viz/`.
3. Enable **Prism** in *Settings → Community plugins* and reload Obsidian after builds.

## Pull request guidelines

1. **Keep changes focused:** one bug fix or feature per PR.
2. **Add tests for pure logic:** unit tests live in `test/*.test.ts` and run via `npm test`.
3. **Regenerate build artifacts when needed:** if you touch `src/agentRules.ts`, `src/lint.ts` or `scripts/prism-render.mjs`, run `npm run build` and commit the updated generated files (`skills/prism/reference.md`, `skills/prism/scripts/*`, `scripts/prism-lint.mjs`). CI checks that they stay in sync.
4. **Keep Prism offline and safe by default:** no external network calls, CDN scripts or telemetry without explicit opt-in consent.
5. **Preserve Obsidian compatibility:** respect `minAppVersion` in `manifest.json`, keep mobile (`isDesktopOnly: false`) working and keep `main.js` comfortably below Obsidian Sync's 5 MB file limit.

## Security

If you find a sandbox escape, CSP bypass or path-traversal issue, please report it privately via GitHub's *Security → Report a vulnerability* or by emailing `florianmeyerb@gmail.com` before disclosing publicly.
