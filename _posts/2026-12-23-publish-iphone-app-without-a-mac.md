---
title: How I put iPhone apps on the App Store without a Mac
description: I have a Windows laptop and an iPhone, no Mac. Here is how I got my apps onto the App Store, what it cost, and what went wrong.
date: 2026-12-23 12:00:00 +0100
cover: /blog/media/no-mac-cover.jpg
cover_alt: ContactSync, LINKING and Odd One Out running on three phones
tags: [iPhone, App Store, Expo, Godot]
answer: "Yes, you can publish an iPhone app without owning a Mac. Rent one in the cloud for the build: Expo's EAS does it for React Native apps, and GitHub Actions has Mac machines for everything else. You still need an Apple Developer account ($99 a year) and a real iPhone to test on."
faq:
  - q: Can I build an iPhone app on Windows?
    a: You can write and test most of it on Windows, but the final build has to run on a Mac. That Mac can be a cloud machine from Expo EAS or GitHub Actions, so you don't have to own one.
  - q: How much does it cost to publish an iPhone app without a Mac?
    a: The Apple Developer Program is $99 a year and covers all your apps. The cloud builds can be free if you stay inside the free limits of EAS or GitHub Actions.
  - q: Do I need an iPhone?
    a: In practice, yes. The iPhone simulator only runs on a Mac, so TestFlight on a real iPhone is how you see your app before Apple does.
---

I build everything on a Windows laptop. I have an iPhone, but no Mac. You'd think that means Android only.

It doesn't. I now have three apps on the App Store: [ContactSync](/apps/contactsync/), [LINKING](/apps/linking/) and [Odd One Out](/apps/odd1out/). This is how.

## What you actually need

- **An Apple Developer account.** $99 a year, and one account covers every app. I paid on 17 November 2026 and was approved two days later.
- **A Mac in the cloud.** Apple's build tools only run on macOS, so something has to be a Mac. It just doesn't have to be yours.
- **An iPhone.** There's no iPhone simulator on Windows. My own phone is the first real test every time.

## If your app is React Native: Expo EAS

ContactSync and Odd One Out are made with Expo. EAS builds the iPhone version on Expo's machines and gives you a file ready for Apple:

```
npx eas-cli build --platform ios --profile production
```

That's really it for the build. The time goes into signing (certificates that prove the app is yours) and the App Store page.

## If it's anything else: GitHub Actions

LINKING is a Godot game, and EAS can't build those. But GitHub lets you run jobs on Mac machines. Mine does this:

1. Starts a Mac and installs Godot
2. Exports the game as an Xcode project
3. Builds and signs it with Xcode
4. Sends it straight to TestFlight

I push a tag from Windows, and a while later the new build is on my iPhone. One warning: on a private repo, Mac minutes use up your free allowance ten times faster than Linux ones.

{% include gallery.html phones="yes" images="/apps/contactsync/press/screen-1-home.jpg | ContactSync's home screen ; /apps/linking/press/screen-1-home.jpg | LINKING's home screen ; /apps/odd1out/press/screen-2-game.jpg | A level in Odd One Out" caption="ContactSync, LINKING and Odd One Out" %}

## What went wrong

**Things looked fine until they were on a real phone.** LINKING's home page didn't fit around the iPhone's notch, and the game crashed when you closed it. I only found both because I tested on my own phone.

**A button that did nothing cost me time.** Odd One Out showed a "no videos right now" card when there was no ad to play, and Apple asked for a screen recording to explain it. Now the button stays hidden until there's a video.

**Apple wants iPhone screenshots.** Not Android ones with the top bar cropped out. Take them on an iPhone.

## Was it worth it?

LINKING went live on 24 November, seven days after I paid for the account. No Mac, no rented office, just a laptop, a phone and patience with forms.

If you're on Windows and putting it off because of the Mac, stop putting it off.
