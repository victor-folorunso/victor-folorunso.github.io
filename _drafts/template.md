---
title: The title people will see
description: One or two plain sentences. Google and link previews show this.
cover: /blog/media/your-picture.jpg
cover_alt: What the picture shows
tags: [LINKING, Games]
# answer: Optional. If the title is a question, answer it here in two sentences.
# faq:
#   - q: A question people ask?
#     a: The answer.
---

Copy this file into `_posts`, named like `2026-12-31-my-post.md`. Write normally.

## A heading

A [link](https://example.com), **bold**, and a picture:

![What's in the picture](/blog/media/another-picture.jpg)

{% include video.html file="/blog/media/clip.mp4" poster="/blog/media/clip.jpg" caption="A video" %}

{% include youtube.html id="VIDEO_ID" title="A YouTube video" %}

{% include gallery.html images="/blog/media/one.jpg | First picture ; /blog/media/two.jpg | Second picture" %}
