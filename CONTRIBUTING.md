# Contributing

/liquidify is open source under the [MIT licence](LICENSE): read it, use it, fork it, change your
fork however you like.

This repository itself is maintained by one person, [@CodyBrat](https://github.com/CodyBrat).
Only the maintainer merges, and every change to `main` goes through their review.

## The most useful things to send

- **A rendering bug:** open an issue with the symptom, your framework and versions, and a
  screenshot. If you found the cause and fix, add them in the shape of
  `skills/liquidify/references/pitfalls.md` (symptom → cause → fix).
- **A framework note:** something `/liquidify` got wrong in your stack (Vite, Remix, Astro…).

## Pull requests

Pull requests are welcome as suggestions. The maintainer may merge one, rework it in their own
commit, or close it. Keep each one small and focused, and make sure `node scripts/check-skill.mjs`
and `node scripts/check-docs.mjs` pass.
