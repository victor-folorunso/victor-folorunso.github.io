# Notes for AI agents working on this repo

This is Victor's personal portfolio, served by GitHub Pages at
https://victor-folorunso.github.io/ . The site may be redesigned or rebuilt
from scratch at any time. Whatever you change, these must survive:

## Keep `app-ads.txt` at the root of the published site

`app-ads.txt` must stay reachable at
https://victor-folorunso.github.io/app-ads.txt with its exact content. It
tells advertisers that the ads in Victor's apps (publisher name
"wonderperk" on Google Play) really belong to his AdMob account
(pub-2133459960621292). If it disappears, his apps earn less from ads and
AdMob flags them. It covers every app under that AdMob account.

- Do not delete, rename, move or reformat it.
- If you switch to a framework or build step, make sure the file still ends
  up at the root of the published output (for example in `public/`).
- If more AdMob accounts or ad networks are added later, add lines to it;
  never remove the existing line.

## Do not take over these paths

These addresses are served by Victor's other repositories, not this one.
Do not create files or folders with these names here:

- `/apps/` (repo `apps`: his app pages, tester pages and privacy policies)
- `/linking-privacy/` (repo `linking-privacy`: LINKING's privacy policy,
  linked from Google Play)
- `/vi-studio/` (repo `vi-studio`: the Vi Studio website, listed on
  /websites/)

## Blog and about page

- A post is one Markdown file in `_posts/`, named `YYYY-MM-DD-short-title.md`.
  Copy `_drafts/template.md`; it shows pictures, videos, YouTube and galleries.
  Media goes in `blog/media/` (resize pictures to about 1600px wide first).
- GitHub Pages (Jekyll) builds it on push to `main`. The blog list, feed,
  sitemap, `llms.txt` and structured data update by themselves.
- Push to `redesign-3d` first: the "Site check" action builds the site the same
  way and keeps the result for download.
- Posts are in Victor's name: only true things, and he reads them before they go live.
- `about/index.html` holds the bio. Its questions feed the page and the structured data.

## Write about the work, not the tools

Site copy (pages, posts, tags, titles, file names, captions, structured data)
is about what Victor made: the idea, the design, the decisions, what broke and
how it was fixed. It never names or credits an AI coding tool or assistant.

- Say "I built", "I designed", "I changed". Don't claim something false either,
  such as writing every line by hand.
- Pictures that are AI-generated still say so (Lineup's faces), so nobody
  takes them for real people. Computer opponents in games are "the computer".
- `robots.txt` keeps its list of crawlers.
- `.github/scripts/check_copy.py` enforces this: before every push (run
  `git config core.hooksPath .githooks` once per clone) and in "Site check",
  on the source and on the built pages. Don't skip it with `--no-verify`, and
  don't loosen its word list to get something through: rewrite the copy.
- The same goes for the `apps` repo, where `build.py` does the check.

## Nine apps on the home page

The home page shows nine apps, in its list and as 3D phones, and stays at
nine (Victor, 25 December 2026). A new app goes on the all apps page (`/apps/`)
only, or takes the place of one of the nine if Victor picks which. The list in
`index.html` and `APPS` in `assets/js/world.js` must match.
