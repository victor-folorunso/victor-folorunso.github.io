---
title: 10 odd one out puzzles, with answers
description: Four pictures, one doesn't belong. Ten puzzles from my game Odd One Out, with the answers hidden, and a new daily five you can play in your browser.
date: 2026-12-26 10:00:00 +0100
cover: /blog/media/odd-cover.jpg
cover_alt: Odd One Out's Daily Five on a phone, between two picture puzzles
tags: [Odd One Out, Games, Puzzles]
answer: "In an odd one out puzzle, three pictures share something and the fourth doesn't. The trick is that the first difference you see is often the wrong one. Here are ten with the answers hidden, plus five new ones to play every day."
faq:
  - q: Where can I play odd one out puzzles for free?
    a: You can play mine in your browser, with no account and no ads. The Daily Five gives everyone the same five puzzles each day.
  - q: What if I find a different answer?
    a: It happens, and it's half the fun. The game accepts one answer and tells you the reason after each puzzle. If yours is better, tell me.
  - q: Can I use these in a classroom?
    a: Yes. The Daily Five runs in the browser on a whiteboard, tablet or phone. Ask for the reason, not only the answer.
---

Four pictures. Three share something, one doesn't. Say your answer out loud before you open it, so you can't lie to yourself after.

<div class="puzzles">
{% include puzzle.html n="1" src="/blog/media/odd-01-zebra.jpg" alt="Zebra, bee, leopard and tiger" hint="It isn't the bee." answer="The leopard. The other three have stripes." %}
{% include puzzle.html n="2" src="/blog/media/odd-02-wood.jpg" alt="Duck, coin, wood and ice" hint="Think of a bucket of water." answer="The coin. It sinks. Wood, ice and ducks float." %}
{% include puzzle.html n="3" src="/blog/media/odd-03-popcorn.jpg" alt="Bread, popcorn, taco and corn" hint="What are they made of?" answer="The bread. The other three are corn. (Yes, a corn taco.)" %}
{% include puzzle.html n="4" src="/blog/media/odd-04-mammoth.jpg" alt="Mammoth, T-rex, rhinoceros and dodo" hint="You're looking for a survivor." answer="The rhinoceros. The other three are extinct." %}
{% include puzzle.html n="5" src="/blog/media/odd-05-ant.jpg" alt="Bee, spider, ant and beetle" hint="Count something." answer="The spider. It has eight legs. Insects have six." %}
{% include puzzle.html n="6" src="/blog/media/odd-06-sun.jpg" alt="Sun, light bulb, fire and mirror" hint="One of them is only pretending." answer="The mirror. It reflects light. The others make it." %}
{% include puzzle.html n="7" src="/blog/media/odd-07-bat.jpg" alt="Penguin, whale, bat and dog" hint="The one that flies is the trap." answer="The penguin. It's a bird. The others are mammals, even the bat." %}
{% include puzzle.html n="8" src="/blog/media/odd-08-tomato.jpg" alt="Pepper, tomato, carrot and cucumber" hint="Ask your biology teacher." answer="The carrot. It's a root. The other three are fruits." %}
{% include puzzle.html n="9" src="/blog/media/odd-09-shark.jpg" alt="Tropical fish, shark, whale and blowfish" hint="Not the biggest, not the spikiest. Well." answer="The whale. It's a mammal. The others are fish." %}
{% include puzzle.html n="10" src="/blog/media/odd-10-duck.jpg" alt="Parrot, duck, penguin and swan" hint="Please don't say penguin." answer="The parrot. The other three swim." %}
</div>

Eight or more is very good. If you said the penguin for number 10, you're in good company.

## Five new ones every day

These come from my game, Odd One Out. It now has a **Daily Five**: five puzzles a day, the same five for everybody, two tries at each. At the end you get a result to send to your friends, and it doesn't give the answers away:

> 🟩🟨🟥🟩🟩 4/5

Green is first try, yellow is second, red is the one we won't talk about.

{% include gallery.html phones="yes" images="/blog/media/odd-daily-five.jpg | The first Daily Five puzzle, with a doughnut, a cookie, a cupcake and a pretzel" caption="The first puzzle of the first day" %}

[Play today's five](/apps/odd1out/play/?daily). It opens in your browser, with nothing to install and no account.

## The same five for everyone, with no server

Everybody has to get the same puzzles, or comparing scores means nothing. The usual way is a server that hands out the day's set. I didn't want to run one for five pictures.

So the game works it out by itself:

1. It turns each puzzle's name into a number, using a sum that gives the same result on every device.
2. It sorts the puzzles by that number. The order looks random, but it's the same order everywhere.
3. It counts the days since 26 December 2026 and takes the next five in the line.

There are 500 puzzles in the game. The first 40 are left out, because new players have just seen them. That leaves 460, so it's about three months before one comes back.

## The hard part is being fair

Making a puzzle is easy. Making one with a single good answer isn't.

At the start of December I went through all the levels, looking for ones you could solve without thinking. If three pictures are round and one is square, nobody reads the pictures. I replaced 39 levels because the colour or the shape gave the answer away.

That's why number 1 has a bee in it. The bee looks like the answer. It's there to make you wrong.

{% include video.html file="/blog/media/odd-gameplay.mp4" poster="/blog/media/odd-gameplay.jpg" caption="Playing the normal levels in the browser" %}

## Where to play

- **In your browser:** [today's Daily Five](/apps/odd1out/play/?daily). For now the Daily Five is only here.
- **On iPhone:** Odd One Out is [on the App Store](https://apps.apple.com/app/id6837359227), with all the normal levels.
- **On Android:** it's still in testing. [You can join the test here](/apps/odd1out/#test).

So, what did you get out of ten? And which one do you want to argue about?
