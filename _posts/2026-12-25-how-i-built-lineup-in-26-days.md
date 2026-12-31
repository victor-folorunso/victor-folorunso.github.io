---
title: How I built Lineup in 26 days
description: Lineup went from an empty folder to both app stores in 26 days. What I threw out, what broke, and why the faces nearly beat me.
date: 2026-12-25 12:00:00 +0100
updated: 2026-12-26
cover: /blog/media/lineup-cover.jpg
cover_alt: Three screens from Lineup, the robber's face, the police lineup and the newspaper verdict
tags: [Lineup, Games]
answer: "Lineup, my eyewitness memory game, took 26 days from the idea to both app stores. The first playable version was running the next day. Getting 77 faces that don't look like each other took most of the month."
faq:
  - q: What was the hardest part of making Lineup?
    a: The faces. Two people who look like twins make the game unfair, so every lineup is checked for faces that are too alike. 676 pictures were rejected before the 77 in the game passed.
  - q: Are the people in Lineup real?
    a: No. Every face in the game is an AI-generated picture. None of them is a photo of a real person.
  - q: Can I play Lineup now?
    a: Yes. It's free on the App Store for iPhone. On Android you can join the test on the Lineup page.
---

In Lineup you witness a robbery, and you see the robber's face once. Later the police show you a lineup. He may not be in it. Pick the wrong person and an innocent man goes to jail.

I had the idea on 28 November. On 24 December the game went to both app stores. This is how that really went.

## The first day

The code was going to be the easy part. The faces were the real project. Remember that sentence.

Before anything was built, I settled what to build it with and what it should look like. The next day I was playing it.

{% include gallery.html phones="yes" images="/blog/media/lineup-day1-face.jpg | A drawn cartoon face with angry eyebrows ; /blog/media/lineup-day1-lineup.jpg | Four drawn cartoon men in a police lineup ; /blog/media/lineup-day1-verdict.jpg | A verdict screen stamped Innocent jailed" caption="Day one. The faces were drawn stand-ins" %}

It was ugly, but it worked, and you could already jail an innocent man.

{% include gallery.html phones="yes" images="/apps/lineup/shots/shot-2-see-his-face-once.jpg | The robber's face under a street light ; /apps/lineup/shots/shot-3-pick-him-out.jpg | Four men in the police lineup ; /apps/lineup/shots/shot-5-read-how-it-ended.jpg | A newspaper with the headline Robber walks free" caption="The same three moments now, on my iPhone" %}

## Eight men, one face

A game about remembering faces needs faces you can tell apart. The faces in Lineup are AI-generated, and this is what I got:

{% include photo.html wide="yes" src="/blog/media/lineup-same-man.jpg" size="1250x750" alt="Eight AI-generated men with nearly the same face, hair and grey T-shirt" caption="These were meant to be eight different men. None of them is a real person" %}

If two people in a lineup look like twins, picking the wrong one isn't your memory failing. It's the game cheating. So the game got a check that measures how alike two faces are and throws out the ones that are too close.

Good idea. Then almost nothing passed. One lineup failed 66 times. The free picture service gave me about 90 pictures a day, so bad batches cost days.

I could have lowered the pass mark. I didn't. All of them must pass, and if they don't, make new faces.

Two things fixed it:

- **The descriptions.** The problem was how the people were described, not the service. So the descriptions were rewritten, and each person got their own nose, eyes, teeth and tattoos.
- **A bug.** It turned up on 23 December. Every retry was being given the same skin tone, hair and clothes. The game was asking for someone new and describing the same person.

About 2 a.m. on Christmas Eve, the last one passed. 12 cases, 77 faces. The 676 rejected photos are still on my laptop.

{% include photo.html wide="yes" src="/blog/media/lineup-finished-faces.jpg" size="1816x320" alt="Seven AI-generated older men who all look clearly different" caption="One finished lineup, in mixed order. I'm not telling you who did it" %}

## The parts I threw out

Plenty got made and then thrown away. Some of what I said no to:

- **Special sounds for each story.** They felt slapped on. I kept the main sounds and the police siren.
- **A detective character.** You're the witness. Why would you be the detective?
- **The first case list.** It was a grid of numbered boxes, and it was boring. Now it's an evidence board, with pinned photos and sealed envelopes.

{% include gallery.html phones="yes" images="/blog/media/lineup-case-grid.jpg | A plain grid of numbered boxes ; /apps/lineup/shots/shot-7-chapter-1-case-board.jpg | An evidence board with pinned photos and sealed envelopes" caption="The boring version, then the evidence board" %}

I lost one too. I wanted a smaller title on the home screen. Everyone I asked picked the big one, so the big one stayed.

## The last day

The release version had already scared me once. It crashed the moment it opened, because of the ads software. A test on an Android emulator caught that before anyone else saw it.

Then on 24 December Expo's free iPhone builds ran out, and [I don't have a Mac](/blog/publish-iphone-app-without-a-mac/). So the iPhone version was built on one of GitHub's Macs. When GitHub had no Mac free for the store screenshots, I took them on my own phone.

By that night Google had approved the Android test and the iPhone version was with Apple. Apple said yes too.

## Try it

Lineup is free [on the App Store](https://apps.apple.com/app/id6843669829).

On Android it's in testing, and [you can join here](/apps/lineup/). Google wants 12 testers for 14 days in a row before it can go public, so you'd really be helping. The first chapter is 12 cases, and it's free.

Then tell me how many innocent people you jailed.
