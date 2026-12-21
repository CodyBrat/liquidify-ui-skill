# /liquidify

**You built it. Now make it glass.**

<!-- Screenshot: add docs/assets/hero.jpg (the glass UI in a real app) and uncomment:
[![/liquidify: your app, in liquid glass](docs/assets/hero.jpg)](https://codybrat.github.io/liquidify-ui-skill/)
-->

`/liquidify` is an agent skill that turns the React app you built into refracting **Liquid Glass**:
the navbar, buttons, tabs, menus, selects, search, dialogs, inputs, accordions, badges, toasts,
sliders and switches. It comes with a ready colour theme, so everything matches. One command,
powered by the [Liquid Glass](https://liquidglass.onemorethink.dev/docs) component library.

This isn't a blur filter. The glass is drawn by a WebGL2 engine that bends whatever sits behind
it, and every control stays real, accessible DOM.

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
the [theme](https://codybrat.github.io/liquidify-ui-skill/theme.html) (click a colour to copy it),
every [component](https://codybrat.github.io/liquidify-ui-skill/components.html) snippet,
[framework notes](https://codybrat.github.io/liquidify-ui-skill/frameworks.html), and a searchable list of
[pitfalls](https://codybrat.github.io/liquidify-ui-skill/pitfalls.html). You can also
[download the skill as a .zip](https://codybrat.github.io/liquidify-ui-skill/liquidify-skill.zip).

## Use it

From any React project, ask your agent:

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

1. **Reads your project:** framework, Tailwind, and your existing CSS.
2. **Adds the library:** copies the Liquid Glass components in unchanged and sets up Tailwind v4
   alongside your CSS without breaking it.
3. **Applies the theme:** a dark, earthy base with paper-light cards, and one chartreuse kept for
   the main action. Each role (primary, secondary, toolbar, dark-on-light, success) gets its own
   tint. Run it with `--brand` to keep your colours instead.
4. **Converts the controls:** buttons, navbar, tabs, menus, selects, search, dialogs, inputs,
   accordions, badges, toasts, sliders, switches, and a success sweep for finished actions.
5. **Checks it in a browser:** desktop and phone, OS dark and light mode, and the console. Then
   it fixes what it sees, using a list of real failures: empty icons, white boxes in inputs,
   controls stretched across the screen, text that vanishes on hover, images that won't refract.

## Requirements

- An agent that supports Agent Skills: Claude Code, Codex CLI, opencode, Cursor, or any agent
  with custom instructions (see "Also works with")
- A **React 19** app: Next.js, Vite, React Router/Remix, or Astro with React islands
- Node.js 20+
- A browser with WebGL2 (every current browser)

## What's in this repo

- `skills/liquidify/`: the skill
  - `SKILL.md`: the workflow, setup and component mapping
  - `references/theme.md`: the palette and the tint for each role
  - `references/components.md`: snippets for every component
  - `references/frameworks.md`: Next.js, Vite, React Router/Remix and Astro specifics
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

- Glass components: [Liquid Glass](https://liquidglass.onemorethink.dev/docs) (MIT)
- Component behaviour: [UI SDK](https://www.npmjs.com/package/@ui-sdk/react) (`@ui-sdk/core`, `@ui-sdk/react`)

## Contributing

/liquidify is open source: use it, fork it, change your fork however you like. This repository is
maintained by [@CodyBrat](https://github.com/CodyBrat), and only the maintainer merges. Bug reports
are the most useful thing you can send: the symptom, your framework, and a screenshot. Pull
requests are welcome as suggestions. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
