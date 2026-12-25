---
title: From a pencil sketch to a 3D fighting game
description: I drew a fighting game on lined paper and showed it to Claude. Here is how WAOFE went from stick figures to five 3D fighters, and what we threw away on the way.
date: 2026-12-25 13:00:00 +0100
cover: /blog/media/waofe-cover.jpg
cover_alt: A water fighter in blue robes throwing a wave taller than the other fighter
tags: [WAOFE, Claude, AI, Games]
answer: "WAOFE is a 3D fighting game about five elements: water, air, ordinary, fire and earth. I drew it in pencil on 29 November 2026, and Claude had a playable version the same day. Version 1.1 went to Apple on 24 December. I made the decisions and tested it on my iPhone; Claude wrote the code."
faq:
  - q: What does WAOFE stand for?
    a: Water, Air, Ordinary, Fire, Earth. They are the five elements you can fight with.
  - q: What is WAOFE made with?
    a: Godot 4 for the game, Blender for the fighters, motion capture for how they move, and a Cloudflare server for online fights.
  - q: Can I play WAOFE now?
    a: On Android you can join the test on the WAOFE page. The iPhone version is waiting for Apple's review. It's made for adults, because fights show blood. You can turn that off in Settings.
---

This is where it started. Lined paper and a pencil, on 29 November:

{% include photo.html wide="yes" src="/apps/waofe/progress/01-sketch-fight.jpg" alt="A pencil sketch titled WAOFE: two stick figures fighting with water and fire, health bars at the top and controls at the bottom" caption="Water on the left, fire on the right. Yes, that is a wave" %}

The name was already there. So were the five elements, the health bars and the controls. I asked Claude how hard it would be to make a fighting game like that, and sent it photos of my two sketches.

It built one the same day.

{% include photo.html src="/apps/waofe/progress/03-first-playable.jpg" alt="Two black silhouettes facing each other at sunset with the word Fight" caption="The first playable version" %}

## "i dont want a stickman game"

For nearly two weeks the fighters were black silhouettes. Everything around them got better: a logo, proper menus, five arenas. The fighters stayed stick figures.

Then I told Claude:

> i dont want a stickman game

On 11 December the silhouettes were thrown out, and five 3D people took their place. They move with motion capture, which means a real person did the moves first. Then each element got 20 moves of its own.

{% include gallery.html images="/apps/waofe/progress/05-arenas.jpg | Two silhouettes fighting in a lava arena ; /apps/waofe/progress/07-five-people.jpg | Five 3D fighters standing in a row" caption="5 December, then 11 December" %}

A day later the camera moved behind the player, and you could walk anywhere instead of only left and right. It was a different game by then.

## Four symbols instead of buttons

My sketch had one button for hands and one for legs. On 6 December those were replaced with four symbols: Dragon, Tiger, Crane and Tortoise.

You tap one, or slide across a few without lifting your thumb. The order changes the move.

## What went wrong

**The sounds.** Claude made the first ones from code, and I hated them. They were thrown away and replaced with real recordings.

**The AI kicked thin air.** The computer would stand across the arena and attack nobody. Now it waits until you're in range.

**Too much freezing.** In version 1.1 Claude gave too many moves the power to freeze you. On paper that sounds strong. When you're the one frozen, you're just watching. I found it by playing, and it was toned down.

**Hands inside chests.** Some fighters pushed their own hands through their own bodies. Claude's tests didn't notice. I did.

**No more free builds.** I don't have a Mac, so [a Mac in the cloud](/blog/publish-iphone-app-without-a-mac/) builds the iPhone version. The free allowance ran out, and we had to move to another service.

Most of these have something in common: the code was working, and the game was still wrong. You only find that by playing it.

## Where it is now

{% include video.html file="/apps/waofe/press/waofe-moves-17s.mp4" poster="/apps/waofe/press/poster.jpg" caption="Five moves from version 1.1. No sound in this one" %}

There's a story with six chapters, fights against the computer, a friend on the same Wi-Fi, or people online. There's also the Seal. One player in the world holds it at a time, and that player can use all five elements in one fight.

One thing still needs real people: Infinity online, where everyone fights everyone. It works against the computer. It hasn't been tested between real people yet.

## Who did what

I had the idea, drew it, played the builds on my iPhone and decided what stayed. Claude wrote the code, scripted the fighters and effects, ran the tests and sent the builds to the stores.

WAOFE is in testing on Android, and [you can join here](/apps/waofe/). The same page shows [how it changed](/apps/waofe/), picture by picture.
