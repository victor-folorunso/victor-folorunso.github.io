---
title: Claude and I built a game in 26 days
description: Lineup went from an empty folder to both app stores in 26 days, with Claude writing the code. What it did well, what it got wrong, and why the faces nearly beat us.
date: 2026-12-25 12:00:00 +0100
cover: /blog/media/lineup-cover.jpg
cover_alt: Three screens from Lineup, the robber's face, the police lineup and the newspaper verdict
tags: [Lineup, Claude, AI, Games]
answer: "Yes, you can build a real mobile game with Claude. It wrote the code, the scripts and the cases for my game, Lineup. My job was the idea, the rules, the taste, and saying no. The first playable version took a day. Getting 77 faces that don't look like each other took most of the month."
faq:
  - q: Can Claude build a whole mobile game?
    a: It can write the code, test it and prepare the store pages. Somebody still has to decide what the game is, play it, and throw out what feels wrong. For Lineup that was me.
  - q: Are the people in Lineup real?
    a: No. Every face in the game is made by AI. None of them is a photo of a real person.
  - q: Can I play Lineup now?
    a: On Android you can join the test on the Lineup page. The iPhone version is waiting for Apple's review.
---

In Lineup you witness a robbery, and you see the robber's face once. Later the police show you a lineup. He may not be in it. Pick the wrong person and an innocent man goes to jail.

I had the idea on 28 November. On 24 December the game went to both app stores. I built it with [Claude](https://claude.com), an AI that writes code, and this is how that really went.

## "You can't just build it like that"

I talked the idea through with ChatGPT first, then took that chat to Claude and asked if it could be built. Its answer was that the code is the easy part and the faces are the real project. Remember that sentence.

Then it started building straight away, and I had to stop it:

> hld up. you cant just build it like that

We hadn't decided what to build it with, or what it should look like. So we settled that first. Then I said "wire it up", and the next day I was playing it.

{% include gallery.html phones="yes" images="/blog/media/lineup-day1-face.jpg | A drawn cartoon face with angry eyebrows ; /blog/media/lineup-day1-lineup.jpg | Four drawn cartoon men in a police lineup ; /blog/media/lineup-day1-verdict.jpg | A verdict screen stamped Innocent jailed" caption="Day one. The faces were drawn stand-ins" %}

It was ugly, but it worked, and you could already jail an innocent man.

{% include gallery.html phones="yes" images="/apps/lineup/shots/shot-2-see-his-face-once.jpg | The robber's face under a street light ; /apps/lineup/shots/shot-3-pick-him-out.jpg | Four men in the police lineup ; /apps/lineup/shots/shot-5-read-how-it-ended.jpg | A newspaper with the headline Robber walks free" caption="The same three moments now, on my iPhone" %}

## The AI kept drawing the same man

A game about remembering faces needs faces you can tell apart. This is what we got:

{% include photo.html wide="yes" src="/blog/media/lineup-same-man.jpg" alt="Eight AI-generated men with nearly the same face, hair and grey T-shirt" caption="Eight different men, according to the AI. None of them is a real person" %}

If two people in a lineup look like twins, picking the wrong one isn't your memory failing. It's the game cheating. So Claude added a check that measures how alike two faces are and throws out the ones that are too close.

Good idea. Then almost nothing passed. One lineup failed 66 times. The free service we used gave us about 90 pictures a day, so bad batches cost us days.

I could have lowered the pass mark. I didn't. All of them must pass, and if they don't, make new faces.

Two things fixed it:

- **The prompts.** I said the problem was how we described people, not the service. So the prompts were rewritten, and each person got their own nose, eyes, teeth and tattoos.
- **A bug.** On 23 December Claude found its own mistake. Every retry was being given the same skin tone, hair and clothes. We were asking for someone new and describing the same person.

About 2 a.m. on Christmas Eve, the last one passed. 12 cases, 77 faces. The 676 rejected photos are still on my laptop.

{% include photo.html wide="yes" src="/blog/media/lineup-finished-faces.jpg" alt="Seven AI-generated older men who all look clearly different" caption="One finished lineup, in mixed order. I'm not telling you who did it" %}

## The parts I threw out

Claude is fast, so it also makes the wrong thing fast. Some of what I said no to:

- **Special sounds for each story.** They felt slapped on. We kept the main sounds and the police siren.
- **A detective character.** You're the witness. Why would you be the detective?
- **The first case list.** It was a grid of numbered boxes, and I called it AI slop. Now it's an evidence board, with pinned photos and sealed envelopes.

{% include gallery.html phones="yes" images="/blog/media/lineup-case-grid.jpg | A plain grid of numbered boxes ; /apps/lineup/shots/shot-7-chapter-1-case-board.jpg | An evidence board with pinned photos and sealed envelopes" caption="AI slop, then the evidence board" %}

I lost one too. I wanted a smaller title on the home screen. Everyone I asked picked the big one, so the big one stayed.

## The last day

The release version had already scared us once. It crashed the moment it opened, because of the ads software. Claude caught that on an Android emulator, before anyone else saw it.

Then on 24 December Expo's free iPhone builds ran out, and [I don't have a Mac](/blog/publish-iphone-app-without-a-mac/). So the iPhone version was built on one of GitHub's Macs. When GitHub had no Mac free for the store screenshots, I took them on my own phone.

By that night Google had approved the Android test and the iPhone version was with Apple.

## So who made it?

Claude wrote the code, the scripts, the cases, the sounds and the picture prompts. It did the testing and filled in the store forms.

I brought the idea, the name, the rules and the taste. I played it, and I said no a lot.

I don't think either of us makes this game alone in 26 days. Claude doesn't get tired after 66 failures. But it also didn't know the grid was boring until I told it.

## Try it

Lineup is in testing on Android, and [you can join here](/apps/lineup/). Google wants 12 testers for 14 days in a row before it can go public, so you'd really be helping. The first chapter is 12 cases, and it's free.

Then tell me how many innocent people you jailed.
