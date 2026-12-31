---
title: I turned my website into a 3D world
description: My portfolio used to be a normal page. Now you scroll over a sea of floating islands. How it's made, what broke, and why phones don't get it.
date: 2026-12-23 13:00:00 +0100
cover: /blog/media/world-sunrise.jpg
cover_alt: The home page, a glassy blob floating over the sea at sunrise with islands behind it
tags: [Three.js, Web design, Portfolio]
answer: "The site is one HTML page with a live 3D scene behind it, drawn with Three.js. GSAP and Lenis tie the camera to your scrolling. There is no framework, no build step and no paid hosting: it runs on GitHub Pages."
---

My portfolio used to be a normal page. Name, projects, email. It looked like everyone else's.

So I rebuilt it as a place. You arrive at sunrise over the sea, and scrolling flies you from island to island until it's night. [Go and look](/) if you're on a computer.

## It's all drawn live

None of it is a video. Your computer draws every frame, which is why you can poke things. The blob at the start will complain if you poke it. Keep going, it has opinions.

It's made with three things:

- **Three.js** draws the 3D: the islands, the water, the sky
- **GSAP** ties the camera to how far you've scrolled
- **Lenis** makes the scrolling smooth

That's it. No framework, and it's hosted for free on GitHub Pages.

{% include photo.html wide="yes" src="/blog/media/world-stack.jpg" size="1600x900" alt="A glass case holding a tiny server room on a floating slab, with a light pole running through it" caption="Each layer of my stack opens into a little glass case" %}

## I had to take it off phones

I tried the 3D world on phones too, and it looked awful. It was cramped, heavy and slow. So phones and tablets now get their own version: same words, no 3D, my apps in front.

A speed test on a phone went from 52 out of 100 to somewhere between 63 and 75. Nobody waits for an island to load on mobile data.

## Size by height, not only width

On my own laptop everything looked too big. I had to zoom out to 75% before it felt right. The reason was silly: the text sized itself by how **wide** the window was, and a laptop window is wide but short. Now it follows the height as well.

If your site looks right on a big monitor and huge on a laptop, check that first.

## There are things I haven't told you about

Some of the islands have something on them. One of them is not a nerd's house. If you see a shooting star, click it.

Most people will never notice. That's fine. They're for the ones who do.
