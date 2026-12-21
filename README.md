# /liquidify

**You built it. Now make it glass.**

<!-- Screenshot: add docs/assets/hero.jpg (the glass UI in a real app) and uncomment:
[![/liquidify: your app, in liquid glass](docs/assets/hero.jpg)](https://codybrat.github.io/liquidify-ui-skill/)
-->

`/liquidify` is an agent skill that teaches your agent to **build** real, refracting liquid glass
into the app you made, from scratch, with no glass library. It then turns the navbar, buttons,
tabs, cards, dialogs, menus and other controls into glass, with a ready colour theme so everything
matches.

This isn't a blur filter. CSS can only blur; liquid glass **bends** what's behind it. The skill
walks your agent through the whole build:
- a picture of the page painted behind each control;
- one shared WebGL2 engine;
- a glass shader with a curved bevel, refraction, colour split, frost, rim light and shadow;
- spring physics for hover and press.

Every control stays real, accessible DOM, and falls back to plain CSS without WebGL.

## Install

**Claude Code:**

```bash
/plugin marketplace add CodyBrat/liquidify-ui-skill
/plugin install liquidify@liquidify
```

Then run `/liquidify` inside any React project.

**Codex:**

```bash
codex plugin marketplace add CodyBrat/liquidify-ui-skill
codex plugin add liquidify@liquidify
```

To update it later:

```bash
codex plugin marketplace upgrade liquidify
codex plugin add liquidify@liquidify
```

**Any other agent:** one command with the [`skills`](https://github.com/vercel-labs/skills) CLI
(Cursor, Codex, Copilot, Gemini CLI, opencode and more):

```bash
npx skills add https://github.com/CodyBrat/liquidify-ui-skill --skill liquidify
```

Add `-g` to install it for every project; leave it off to install it for the current project only.

<details>
<summary>No installer? Copy the skill directly.</summary>

```bash
rsync -a --exclude '.DS_Store' skills/liquidify/ ~/.claude/skills/liquidify/
```

Restart Claude Code after copying.
</details>

### Also works with

This repo exposes the skill at each agent's standard discovery path through symlinks. No extra
config needed.

| Agent | How it finds the skill |
|---|---|
| **Claude Code** | `.claude/skills/liquidify/` (in addition to the `.claude-plugin/` marketplace install above) |
| **Codex CLI** | Reads `.agents/skills/liquidify/`, walking up to the repo root |
| **Google Antigravity** | `.agents/skills/liquidify/` at the project root, or `~/.gemini/config/skills/liquidify/` globally |
| **opencode** | `.opencode/skills/liquidify/` at the project root |
| **Other agents** | Point custom instructions at `skills/liquidify/SKILL.md`. See [`docs/other-agents.md`](docs/other-agents.md) |

> **Windows users:** symlinks need `git config core.symlinks true` (or
> `git clone -c core.symlinks=true`) and Developer Mode or Administrator rights. If they don't
> work on your system, copy `skills/liquidify/` into the agent's skill folder instead.

## Browse it online

Everything the skill knows is on the website, readable without installing anything:
the [skill](https://codybrat.github.io/liquidify-ui-skill/skill.html),
how the [engine](https://codybrat.github.io/liquidify-ui-skill/architecture.html),
the [shader](https://codybrat.github.io/liquidify-ui-skill/shader.html) and the
[page capture](https://codybrat.github.io/liquidify-ui-skill/backdrop.html) work, recipes for every
[control](https://codybrat.github.io/liquidify-ui-skill/controls.html), the
[theme](https://codybrat.github.io/liquidify-ui-skill/theme.html) (click a colour to copy it), and a
searchable list of [pitfalls](https://codybrat.github.io/liquidify-ui-skill/pitfalls.html). You can also
[download the skill as a .zip](https://codybrat.github.io/liquidify-ui-skill/liquidify-skill.zip).

## Use it

From any web project (React works out of the box; Vue, Svelte and plain JS get a short port), ask
your agent:

```text
/liquidify
```

Or aim it:

```text
/liquidify the navbar and the checkout page
/liquidify --brand          # keep your own colours, use the glass roles
/liquidify --check          # change nothing, report what renders wrong
```

Plain language works too: *"give this app the glass theme"*.

## What it does

1. **Reads your project:** framework, styling, where components live, and whether images come
   from another site (they'll need to be same-origin for the glass to bend them).
2. **Builds the glass core** in your codebase, as your own code:
   - `spring.ts`: damped springs.
   - `shader.ts`: the optics.
   - `engine.ts`: one shared WebGL2 context that draws every glass and stops when nothing moves.
   - `backdrop.ts`: paints the page behind each control.
   - `Glass.tsx`: `useGlass`, `GlassButton`, `GlassCard`.
3. **Proves it:** one clear glass button over something colourful, checked in a browser, before
   anything else changes.
4. **Applies the theme:** a dark, earthy base with paper-light cards, and one chartreuse kept for
   the main action. Each role (primary, secondary, toolbar, dark-on-light, success) gets its own
   tint. Run it with `--brand` to keep your colours instead.
5. **Converts the controls** using the design rules: glass for controls, plain panels for layout,
   tinted glass over flat backgrounds, sizes 32/40/48 px, at least 8 px apart.
6. **Checks it in a browser:** desktop and phone, dark and light mode, reduced motion, WebGL off.
   Then it fixes what it sees from a list of real failures.

The reference code inside the skill was written for it and tested in a fresh app before it shipped.

## Requirements

- An agent that supports Agent Skills: Claude Code, Codex CLI, opencode, Cursor, or any agent
  with custom instructions (see "Also works with")
- A web app. React (Next.js, Vite, React Router/Remix, Astro islands) is covered directly; Vue,
  Svelte and plain JS get a port of one small file
- No new dependencies: the glass is plain TypeScript and WebGL2
- Visitors' browsers need WebGL2 for the glass (every current browser); without it, controls keep
  their CSS look

## What's in this repo

- `skills/liquidify/`: the skill
  - `SKILL.md`: what liquid glass is, the build order, the rules, and how to verify
  - `references/architecture.md`: the shared engine, canvases, draw loop, fallbacks (+ `engine.ts`)
  - `references/shader.md`: every optical layer, its maths and constants (+ `shader.ts`)
  - `references/backdrop.md`: painting the page behind the glass, CORS, repaints (+ `backdrop.ts`)
  - `references/motion.md`: springs, hover, press, press light, reduced motion (+ `spring.ts`)
  - `references/react.md`: `useGlass` and components, and porting to Vue, Svelte, plain JS (+ `Glass.tsx`)
  - `references/controls.md`: recipes for buttons, tabs, cards, dialogs, menus, inputs and more
  - `references/design.md`: where glass goes, sizes, spacing, choosing controls, accessibility
  - `references/theme.md`: the palette and the tint for each role
  - `references/pitfalls.md`: symptom → cause → fix
- `docs/`: the website source. The landing page is hand-written; the docs pages, raw files and
  the skill .zip are generated from `skills/liquidify/` by `scripts/build-site.mjs`
- `plugin.json`: portable Agent Plugins manifest
- `.claude-plugin/`: Claude Code manifest and marketplace catalogue
- `.codex-plugin/`: Codex manifest
- `.claude/skills/liquidify/`, `.agents/skills/liquidify/`, `.opencode/skills/liquidify/`:
  symlinks → `skills/liquidify/`
- `scripts/`: the site build and the sanity checks run by CI
- `.github/`: CI, the website deploy, and `CODEOWNERS` (every change needs the maintainer's review)

## Credits

- The technique (one shared WebGL2 engine, a DOM-painted backdrop, the bevel, refraction and
  lighting model and their tuned values) was learned by studying
  [Liquid Glass](https://liquidglass.onemorethink.dev/docs) by bilalgursen (MIT). /liquidify
  ships no code from it: the skill teaches the technique, and its reference code was written
  from scratch.

## Contributing

/liquidify is open source: use it, fork it, change your fork however you like. This repository is
maintained by [@CodyBrat](https://github.com/CodyBrat), and only the maintainer merges. Bug reports
are the most useful thing you can send: the symptom, your framework, and a screenshot. Pull
requests are welcome as suggestions. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
