# Folorunso Victor Wonderful, personal website

Plain HTML, CSS and JavaScript, no framework, no build step (GitHub Pages turns the blog posts into pages). The home page is
a 3D world drawn live with Three.js, scrolled with GSAP, ScrollTrigger and
Lenis (all copied into `assets/lib/`, nothing loaded from a CDN). Served by
GitHub Pages at https://victor-folorunso.github.io/

## Files

```
index.html           Home: the 3D world, intro, apps, websites, stack, contact
assets/js/home.js    Home page: scrolling, the story, and starting the world
assets/js/world.js   The 3D world itself (islands, boat, comet, cottage...)
assets/lib/          Three.js, GSAP, ScrollTrigger, Lenis
assets/github.json   Contribution numbers shown on the home page
websites/index.html  Every website I built
theme.css            Shared colours and basics: home, /websites/ and /apps/
pages.css            The look of the inner pages: /websites/ and every /apps/ page
home.css             Home page only
home-lite.css        Home page without 3D: phones, tablets, and where 3D cannot run
images/              og.jpg (link preview), portrait, site screenshots in images/sites/
favicon.svg          Tab icon (images/touch-icon.png for phones)
sitemap.xml          For search engines, listed in robots.txt
app-ads.txt          Must stay (see below)
```

Handy flags on the home page: `?static` (the page without motion or 3D),
`?debug` (frame rate and the world on `window.__world`), `?snap`.

`/apps/` is not in this repo. It is built from the `apps` repo, whose pages
link `/theme.css` and `/pages.css` from here, so renaming or moving either
breaks them.

## Adding a website

Put a 1200x750 screenshot in `images/sites/` and a 320x200 copy in
`images/sites/small/`, add a row to `websites/index.html`, and to the
websites list in `index.html` if it should show on the home page.

## Link preview

`images/og.jpg` (1200x630) is what WhatsApp, LinkedIn, X and email apps show
when someone shares the link. Retake it if the hero changes.

## Files that must stay

`app-ads.txt` (the line that proves the ads in my apps belong to my AdMob
account) must stay at the root of the published site, whatever happens to
the design. `/apps/`, `/linking-privacy/` and `/vi-studio/` are served by other
repos, so nothing here may use those names. Details for anyone, or any AI agent,
editing this repo: `AGENTS.md`.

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
