# Barbu Marketing Materials

Status: the three Gin Rummy learning-series Shorts, three evergreen quiz Shorts, Grieg-backed Hearts dilemma and
piano-backed store trailer are public on YouTube. The original Christmas adverts
are now Private; both teaching-first seasonal replacements are public.
Version 2 was published and its Google Play listing update submitted November 12,
2026; the last observed status was pre-review checks with automatic submission
after successful checks. Version 1 remains public during review. No paid advertising or
external uploads are performed by the capture script.

This is one execution channel within the [market-entry strategy](strategy.md).
That strategy owns audiences, organiser outreach, budgets, measurement and
monetisation decisions. The videos form the initial organic publishing
experiment; publication alone is not evidence of audience reach or acquisition.

The central offer is a learning and practice companion for card clubs and
people learning club-style games. Each video teaches one decision that can
help a newcomer prepare for the table or practise between club sessions.
Individual games, languages and countries are discovery experiments, not a
change to that positioning or a fixed geographical audience.

For Play search visibility, see the [discovery baseline and listing experiment](store-discovery.md).
It records the public search checks, unpublished copy proposal and Console
metrics still needed; it does not publish changes or interrupt a release review.

For the next store update, use **Learn Card Games by Barbu** as the common
English title while retaining Barbu as the brand and installed name. The
[Apple listing draft](../store-assets/apple-listing-next.md) and
[Google Play text draft](../store-assets/google-play/listing-premium-en-GB.draft.json)
are prepared locally, not published. Keep the existing YouTube artwork and
tagline; store metadata changes do not require re-rendering older videos.
The new Card Counting exercises belong in next-release promotion only after
the updated build is publicly downloadable.

## Club Starter Sheets

Draft one-page Whist, Gin Rummy and Bridge sheets give an organiser a small pilot to
assess before recommending Barbu: one worked card example, a download-page QR
code, exact lesson names, a short practice task and optional aggregate feedback.
They disclose English lessons, regional store availability and local-rule limitations.
They do not collect learner names or imply organiser endorsement.

Bridge starts with **The Dummy**. The sheet uses the first lesson position and
asks the organiser to count how many learners solve the paper choice without help
before trying the exercise in Barbu. It does not assume a particular bidding system.

```sh
task outreach:install
task outreach:starter-kits
```

The renderer also needs the root development dependencies and Playwright Chromium
(`npm ci` and `npx playwright install chromium`). Open
`release/marketing/starter-kits/index.html` for the preview and A4/US Letter PDFs.
It checks single-page output, text/section bounds and independently decodes each
QR at its rendered size. It does not access Gmail/Sheets, send invitations or
publish anything. Install/QR/PDF tooling lives in the isolated outreach package,
not the mobile game's dependency graph.

Content lives in [starter-kits.json](starter-kits.json); the shared template and
stylesheet live under `outreach/src/starterKits.ts` and `outreach/templates/`.
Generated PDFs, images, self-contained HTML and the check receipt are ignored
under `release/marketing/`; a clone regenerates them with the command above.

The public download page is `website/public/club-starter-kits.html`, linked from
the home page's For clubs section and the Gin Rummy guide. `task website:prepare`
regenerates the checked sheets and stages A4 and US Letter PDFs plus lightweight previews in
ignored `website/public/assets/starter-kits/`. The website serve/test/deploy tasks
run this preparation; the existing AWS hosting and backed-up deployment stay in
place. No personalised outreach data or unsubscribe tokens enter public assets.
Share the page, or link directly to its `#whist`, `#gin-rummy` or `#bridge` section.
Publication is separate from outreach approval; do not send an invitation just
because a kit is available. Existing contacts need an individually approved
reply, not re-importing as new contacts or bypassing duplicate safeguards.

Published November 27, 2026:
[club starter kits](https://siliciumveritas.com/club-starter-kits.html).
The live page, previews and four PDFs were checked over HTTPS against the local
files after the CloudFront invalidation completed. Website tests cover five
viewport/browser profiles, including script-free downloads. The sheets remain
labelled drafts for organiser review; publication is not an accepted club pilot.
The deployment backup and receipt are in ignored
`release/website/20261127T143729Z/`.

December 6 update: the homepage, guide and starter sheets now use the common
download destination with both store choices. All four PDFs were checked for
valid QR codes, single-page layout and byte-for-byte agreement with the public
downloads. All 75 website tests passed. The backup and receipt are in
`release/website/20261206T152813Z/`. No video or outreach campaign was changed.

December 11 update: the [Bridge starter sheet](https://siliciumveritas.com/club-starter-kits.html#bridge)
was published alongside Whist and Gin Rummy. The live page, Bridge preview,
and both one-page PDFs matched the checked local files over HTTPS after
CloudFront refreshed. All 100 website tests passed before deployment. The
backup and receipt are in `release/website/20261211T175822Z/`. No emails were sent.

## Google Play Store Trailer

The current submitted trailer is
[version 2: Learn here. Play together.](https://www.youtube.com/watch?v=FeuhyBNAAv0).
See its publication record below. The following recipe describes version 1,
which remains public on the dedicated [Barbu channel](https://www.youtube.com/@BarbuLearnCardGames):
[Barbu: Learn Card Games | Official Preview](https://www.youtube.com/watch?v=dCkYZDe2oN4).
YouTube categorises this portrait upload as a Short; Play uses the standard watch
URL without sharing parameters. Studio confirmed public visibility, embedding
enabled, no age restriction and no copyright claims. The audience setting was
corrected to not Made for Kids with Martin's approval, and the description
includes the recording credit below.

The Play API validated, committed and freshly verified the `en-GB` video URL on
November 11. Listing text, images, app details and release tracks were unchanged.
Martin also approved submitting the existing pending trader-status declaration.
Publishing overview subsequently showed pre-review checks, with automatic review
submission after successful checks. This is not confirmation of public listing
availability. Receipts are in ignored
`release/google-play/store-video-1794397303061/`.

Separate from the quiz shorts: a 36-second, 1080 x 1920 portrait trailer with
actual Hearts decisions and feedback, the learning path, a guided Hearts trick,
a Gin Rummy discard and scoring explanation, and the game catalog. The final
three seconds carry the Barbu identity and "Learn here. Play together."

With the local server running on port 1420:

```sh
node scripts/marketing/render-store-trailer.mjs
```

Preview: `http://localhost:1420/release/marketing/store-trailer/preview.html`.
The MP4, source recording, full-resolution UI captures, sampled video frames and
provenance are generated under ignored `release/marketing/store-trailer/`.
The editable timing and headlines are in [store-trailer.json](store-trailer.json).
This command rebuilds from the current UI, not an old local export. Review any
recapture against the production version before publishing.

The edit keeps the real UI intact, apart from making its outer background match
the full-bleed green. The guided-hand sequence (12-20.5 seconds) uses the entire
frame without an additional trailer heading: a 360 x 640 capture instead of
360 x 560, giving the responsive table and hand more room without cropping or
shrinking them. The renderer checks table-slot spacing and visible controls.
Each shot has one editorial spotlight: the table, the selected card, or the
explanation. Unrelated interface elements are dimmed in the same green, and a
gold outline identifies the focus. Focus bounds come from actual DOM elements,
not hand-positioned coordinates. The highlights are video annotations, not
features added to the game. Selection holds last 1.5-2 seconds; captions describe
the specific action instead of repeating generic feature claims.
Both Hearts explanations last 4.5 seconds, and the Gin score breakdown lasts
5 seconds. The extra six seconds compared with the first cut go to reading and
card decisions, not the catalog or end card. Export length, frame count and
preview copy follow the storyboard's declared duration; each stage gets a
midpoint inspection frame named `preview-<stage-id>.png`.
Only chapter boundaries dissolve; card selections and
feedback are actual browser states. It does not change phone saves or game code.
The trailer has quiet piano music and remains understandable when muted. No
third-party video footage, price claims, store badges or download prompts are included. The Tricky
Bridge reference informed pacing, not artwork or copy.

Google Play supports portrait previews and recommends early gameplay, at least
80% representative experience, and short videos that work muted. This trailer
shows the interface for 33 of 36 seconds. For future replacements, upload to
YouTube as public or unlisted, enable embedding, disable monetization and avoid
age restrictions. Add that video's URL to the main listing. The renderer does
not upload anything or alter Play Console.

Source checked November 11, 2026:
[Google Play preview-video requirements](https://support.google.com/googleplay/android-developer/answer/9866151?hl=en).

### Version 2 Trailer

Approved November 11 and published November 12, 2026:
[Barbu: Learn Card Games | Learn here. Play together.](https://www.youtube.com/watch?v=FeuhyBNAAv0).
The first attempt hit YouTube's daily upload limit; Martin chose to wait rather
than perform channel verification. The retry succeeded. Studio confirmed Public,
not Made for Kids, no age restriction, embedding enabled and copyright checks
with no issues found. Anonymous oEmbed returned the correct title and channel.
The description credits the Beethoven recording and links to Google Play.

The Play API validated, committed and freshly verified the replacement `en-GB`
video URL on November 12. Listing text, images, app details and release tracks
were verified unchanged. With Martin's approval to replace the video during
review, the commit used `CANCEL_IN_REVIEW_AND_SUBMIT`, retaining the previously
approved trader-status declaration. Publishing overview showed those two changes
under pre-review checks, with automatic submission after successful checks.
This does not confirm approval or public listing availability. Version 1 remains
public while the replacement is reviewed. Backups and receipts are in ignored
`release/google-play/store-video-1794490533632/`.

```sh
node scripts/marketing/render-store-trailer.mjs --version 2
```

Preview: http://localhost:1420/release/marketing/store-trailer-v2/preview.html

This 30-second trailer follows one learning journey: inspect a Hearts pass
hand (0-4s), select three cards (4-10s), read the actual feedback (10-16s), see a
guided decision and trick explanation (16-23s), then explore the partnership
catalog (23-27s) and close with "Learn here. Play together." over that same
interface (27-30s). It omits the separate Gin scoring demonstration and the
full-screen logo ending. The opening crops to the hand and real action buttons;
the coach is revealed after the choice rather than competing with it upfront.

The versioned storyboard is [store-trailer-v2.json](store-trailer-v2.json).
It inherits the existing background and verified Beethoven recording from the
original recipe. The shared renderer handles encoding, audio, provenance and
checks; `capture-store-journey.mjs` owns only the new real-browser capture flow.
The 390 x 850 capture uses actual responsive cards, with at least 100-pixel card
widths in the hand close-ups. The three selection shots retain the same crop
and scale. UI text, controls, selection states and rule outcomes are not rewritten.

Outputs, silent alternative and per-scene inspection frames stay in ignored
`release/marketing/store-trailer-v2/`. The preview links back to version 1 for
comparison. Review pacing and readability with sound off as well as on; verify
the footage against the public build and rerun YouTube copyright checks before
any future store submission. Do not reuse the disputed Vltava recording here.

### Store Trailer Music

Beethoven's *Für Elise*, WoO 59, performed by V. Gao (Gaodifan), recorded July 18,
2006. The [recording's Commons page](https://commons.wikimedia.org/wiki/File:FurElise.ogg)
lists a worldwide public-domain release and CC0 1.0, including commercial reuse.
This is clearance information for this recording, not an assumption that every
recording of Beethoven is free to use. Checked November 11, 2026; the reviewed
page revision, download URL, licence and SHA-256 are in `store-trailer.json`.

The renderer downloads the original Ogg only when absent, validates its pinned
checksum, and caches it alongside the ignored export. A clone needs network
access for the first render; no music binary or credentials are stored in Git.
The opening 36 seconds (30 seconds for version 2) are trimmed, normalised towards -24 LUFS, faded in over
0.8 seconds and out over the final 3 seconds, and encoded as stereo AAC at 48 kHz.
The main MP4 contains music; `barbu-store-trailer-silent.mp4` preserves the same
picture without audio. The preview provides both downloads and music credits.

Suggested YouTube description credit: "Music: Für Elise, WoO 59, by Ludwig van
Beethoven. Performed by V. Gao (Gaodifan), via Wikimedia Commons, CC0 1.0.
Excerpt with loudness adjustment and fades. https://commons.wikimedia.org/wiki/File:FurElise.ogg"

Check YouTube's copyright checks before adding the trailer to Play Console.
The public-domain dedication does not guarantee that an automated Content ID
claim will never occur; retain the source and licence evidence if one does.

## Current Three-Video Pilot

The original Christmas adverts were made Private on November 11, 2026.
For their published, teaching-first replacements, see
[Christmas card-table Shorts](christmas-shorts.md). The evergreen quiz videos
below are unchanged; the Grieg-backed Hearts dilemma has its own replacement
record below.

All three published Shorts use one borderless layout and capture/render pipeline. The
storyboards, exercise selectors, expected feedback and base post captions
live in [learning-shorts.json](learning-shorts.json).

| Video | Lesson idea | Local preview (under `release/marketing/`) | Published Short |
| --- | --- | --- | --- |
| 01 Hearts | Pass the exposed queen, king and ace of spades in this hand | `hearts-pass-three/preview.html` | [Watch](https://www.youtube.com/shorts/L0XjoP9RTyI) |
| 02 Gin Rummy | Discard K♠, keep three melds, leave two deadwood points | `gin-find-the-discard/preview.html` | [Watch](https://www.youtube.com/shorts/IxSzRsMINXw) |
| 03 Gin Rummy | Two deadwood points allow a knock, but not gin | `gin-knock-or-gin/preview.html` | [Watch](https://www.youtube.com/shorts/zBTSt8WoQ5s) |

Each preview includes an MP4 download, draft caption and links to the other
videos. Each video stands alone; the two Gin videos also form a small sequence.
All three were published publicly on `@BarbuLearnCardGames` on November 11,
2026, with the recipe titles and captions plus Google Play and trailer URLs.
The videos are set to not Made for Kids, consistent with the confirmed general
audience. YouTube's upload checks reported no issues; Studio listed all three
as Public/Published and anonymous oEmbed requests resolved their titles and
channel. No paid promotion, scheduled posts or community outreach was performed.

The channel profile now has a saved "Get Barbu on Google Play" link to
`https://play.google.com/store/apps/details?id=com.martin.barbu`.
URLs in Shorts descriptions are not clickable; direct viewers to the channel
profile rather than claiming a clickable description link. A related-video link
to the trailer could not be added: YouTube requested one-time advanced-feature
verification. Martin must complete that verification before we add those links.
No identity verification or channel-wide audience changes were performed.

### Gin Knock or Gin: Larger-Card Version

Published November 15, 2026:
[Gin Rummy: can you knock or go gin?](https://www.youtube.com/shorts/YSz8LAFvlD0).
This is a separate larger-card version of
the original [Gin Rummy quiz](https://www.youtube.com/shorts/zBTSt8WoQ5s).
The original export and public video remain unchanged. This version retains
the same lesson, wording and 24-second timing, with cards
roughly 40% wider (109 pixels in the 1080-pixel export).

```sh
node scripts/marketing/render-learning-short.mjs gin-knock-or-gin --large-cards --music morning-mood
```

Preview: http://localhost:1420/release/marketing/gin-knock-or-gin-large-cards/preview.html

The optional shared-renderer flag uses the newer 390 x 850 capture viewport,
requires card widths of at least 100 pixels in the export, and positions the
answer buttons below the measured hand crop with a 32-pixel gap. Stage overlap,
safe-margin, real lesson feedback and video decoding checks still apply.
The MP4 and inspection frames remain under ignored
`release/marketing/gin-knock-or-gin-large-cards/`. Subsequent renders are local
drafts and do not replace the published video automatically.
The main MP4 uses the opening of Grieg's *Morning Mood*, reusing the reviewed
Musopen recording and checksum from the Hearts dilemma. It is mixed quietly
at a -26 LUFS normalization target with a 0.8-second fade-in and 2.5-second
fade-out. The preview includes the source credit and a separate silent MP4.
The recording's public-domain dedication was rechecked on November 15, 2026;
check YouTube's copyright results before publishing.

Studio confirmed publication with copyright checks complete and no issues found.
The new Short is not Made for Kids, has no age restriction, permits embedding,
and has comments enabled with basic moderation. The description credits the
recording, links to Google Play and asks whether viewers would knock or continue.
Anonymous oEmbed verified the title and Barbu channel. The original remains
public to preserve its views and comments; no comments were posted or paid
promotion started.

### Gin Rummy Learning Series

Three Shorts prepared and published November 25, 2026. The series teaches one decision
per Short before a seven-second invitation to open the channel's Google Play
link. It does not require viewers to find the website or search the store.
The earlier public uploads, channel settings and store listing are unchanged.

Recipe: [gin-series-shorts.json](gin-series-shorts.json). It reuses the real
Gin Rummy exercises, shared capture renderer, enlarged cards and the reviewed
Grieg/Musopen recording. The source recipe and renderer belong in Git; MP4s,
captures, soundtrack copies and previews remain ignored render output.

| Episode | Decision | Starting lesson | Published Short |
| --- | --- | --- | --- |
| Probably not the gin you came for | Discard K♠, preserve three melds and leave 2♦ unmatched | Sets and runs | [Watch](https://www.youtube.com/shorts/mI6b3JfI20c) |
| Gin. Hold the tonic. | Two deadwood points allow a knock, not gin; continuing is legal | Knock or keep playing | [Watch](https://www.youtube.com/shorts/GxYjTj7iGy0) |
| No gin. Still a rough finish. | A different deal: your 8♣ loses to Barbu's 2♥ after any layoffs | Layoffs and undercuts | [Watch](https://www.youtube.com/shorts/-DEuQW-VAMs) |

Each 31-second video stands alone: a three-second gin/tonic wordplay opening,
eight seconds to inspect the choice, five for the reveal, eight for explanation
and seven for the next step. The joke adds time rather than taking it away from
reading the hand. The third
episode isolates the actual unmatched cards from the exposed lesson hands;
the capture verifies both complete ten-card hands and the domain checks verify
that every other card forms a meld. Its 16-point result explicitly uses Classic
scoring (8 minus 2 plus a 10-point bonus), not a universal club scoring claim.

With Barbu running on port 1420:

```sh
node scripts/marketing/render-learning-short.mjs gin-series-01-discard --campaign gin-series
node scripts/marketing/render-learning-short.mjs gin-series-02-knock --campaign gin-series
node scripts/marketing/render-learning-short.mjs gin-series-03-undercut --campaign gin-series
```

Review all three at
http://localhost:1420/release/marketing/gin-series/index.html.
Each episode links to its MP4, silent alternative, caption, music credit and
discussion starter. The renderer checks real lesson choices and feedback,
minimum hand-card size, image loading, editorial overlap, safe margins, audio,
video dimensions, duration and decoding. `task domain:test` checks the series
against the authored lessons and actual Gin scoring, including its profile-link
invitation and the transition to a different deal in episode three.

Studio confirmed all three as Public/Published with copyright checks complete
and no issues found. Each has its approved caption and full Grieg/Musopen credit,
English language, Education category, not Made for Kids, no age restriction,
embedding enabled and comments on with Basic moderation for Anyone. There is no
third-party paid promotion. The realistic-AI question was answered No for these
actual-gameplay edits and the existing orchestral recording. Anonymous oEmbed
checks returned the matching titles and Barbu channel for all three. Receipts,
file checksums and metadata remain in ignored
`release/marketing/gin-series/youtube-publication-2026-11-25.json`.
No discussion comments, paid promotion, scheduled posts or changes to older
videos were made.

For future versions, approve each preview and caption and check YouTube's music
results. Use the named channel profile link, not a claim that Shorts description
or comment URLs are clickable. A related-video link may complement this route
only if the channel has the required feature access; it is not required here.
Record new publication URLs after upload; a re-render does not replace a public
video automatically. No paid promotion, new tracking, scheduled publishing or
install-attribution claim is part of this series.

### Website Gin Feature

The November 20 website update features the larger-card Gin Short `YSz8LAFvlD0`
on the homepage and an original worked guide at `/gin-rummy.html`. It does not
replace the Google Play trailer or edit either published Gin upload. The poster
is a tracked copy of `gin-knock-or-gin-large-cards/preview-question.png`, so the
site does not depend on ignored movie exports being present after a clone.
The guide's ten-card example matches the first authored knock exercise.

The guide is linked from the homepage and sitemap, with a distinct title,
description and canonical URL. See [website search setup](../../website/infra/README.md#search-discovery)
for Search Console submission and the outstanding CloudFront soft-404 issue.
Do not claim that views explain why the Gin videos attract interest or that the
new page already ranks; neither audience motivation nor search performance has
been established. The channel profile's Play Store link remains the download
route from Shorts, whose description URLs are not clickable.

### Teaching-First Experiment

Published November 11, 2026: [Hearts: pass the spades or the hearts?](https://www.youtube.com/shorts/pnhAxxTyEWI).
This is the larger-card replacement: cards are about 40% larger, using the same
390 x 850 capture viewport as the Christmas dilemmas. Timing, wording and the
Grieg recording are unchanged. The [original small-card upload](https://www.youtube.com/shorts/upRR_KVTZhg)
is now Private, not deleted. The replacement passed render layout/decoding checks,
390px and 1280px browser playback checks, and YouTube's copyright checks with no
issues found at publication. No comments were reposted or created.
This format tests a useful card-table
discussion rather than another seasonal advert. Cards appear in the first frame
and remain visible through the reasoning. There is no download pitch, countdown,
large logo ending. The small Barbu mark identifies the source.

The first draft asks which three cards to pass in Hearts. It demonstrates one
defensible choice, explains the lack of low spades, then brings the remaining
high hearts back into focus and invites alternative reasoning. It does not
claim that every player should always pass Q♠, K♠ and A♠.

Recipe: [table-talk-shorts.json](table-talk-shorts.json), reusing the original
lesson capture and the same renderer, not a separate gameplay implementation.

```sh
node scripts/marketing/render-learning-short.mjs hearts-pass-dilemma --campaign table-talk
```

Preview: http://localhost:1420/release/marketing/hearts-pass-dilemma/preview.html

The 32-second edit has seven seconds to inspect the hand, six seconds of
selection, seven seconds of reasoning, seven seconds on the remaining risk and
five seconds for the discussion question. Outputs stay under ignored
`release/marketing/hearts-pass-dilemma/`. Additional render assertions require
cards in every stage and prohibit store calls to action in the teaching format.
The earlier published videos are unchanged. This upload is public, with comments
enabled (basic moderation, anyone can comment), not Made for Kids, and the full
Grieg/Musopen credit in its description. Studio reported copyright checks complete
with no issues at publication. No comments, paid promotion or store-listing changes
were made. Unlike the Christmas remixes, this edit has no generated photographic
backdrop; its AI-use setting is No for the realistic-alteration categories shown
in Studio. Future renders remain local drafts, not automatic YouTube replacements.

The soundtrack is the opening of Grieg's *Morning Mood* from *Peer Gynt*,
performed by the Czech National Symphony Orchestra as the Musopen Symphony
Orchestra. The [specific recording](https://commons.wikimedia.org/wiki/File:Musopen_-_Morning.ogg#Licensing)
was released into the public domain by Musopen; this is separate from the
composition's copyright status. The source URL, checksum and courtesy credit
are retained in the recipe. The renderer downloads the recording on first use
and checks its hash, normalizes the excerpt to -26 LUFS before fades, and adds
a 0.8-second fade-in and 2.5-second fade-out. Source audio stays in ignored
render output. A silent alternative is available on the preview page. Check
YouTube's copyright results before publishing; a public-domain recording can
still encounter an automated claim.

### Distribution and Measurement

- Treat these three posts as a first organic test, not a promise of Shorts-feed reach.
- Share the relevant quiz with existing testers and club organisers; disclose
  authorship and ask permission before posting in moderated groups. Avoid mass
  posting, paid engagement or requests for positive ratings.
- Review Shorts analytics after roughly 48 hours and again after seven days:
  engaged views, stayed-to-watch versus swiped-away, average viewing duration,
  percentage viewed, subscribers and useful comments. Do not judge by raw views alone.
- Compare Google Play acquisition over the same period, but do not claim installs
  were caused by YouTube without attribution evidence. The current profile link
  is a plain store URL, not a per-video attribution setup.
- Make the next quiz based on the clearest response; a Whist decision would test
  the audience behind our "learn whist" discovery concern. Do not buy ads yet.

Platform guidance checked November 11, 2026:
[Shorts uploads](https://support.google.com/youtube/answer/12779649),
[clickable-link rules](https://support.google.com/youtube/answer/13748639).

With the local Barbu server available on port 1420:

```sh
node scripts/marketing/render-learning-short.mjs hearts-pass-three
node scripts/marketing/render-learning-short.mjs gin-find-the-discard
node scripts/marketing/render-learning-short.mjs gin-knock-or-gin
```

Each export is silent, 24 seconds, 1080 x 1920, H.264 at 30 fps. The shared
renderer checks actual card counts, selections and lesson feedback before
encoding, then checks transparent crops, overlap-free frames and video decoding.
The original `render-hearts-pass.mjs` command remains a compatibility wrapper.

Keep the visual template stable for this initial audience test. Assess whether
the main takeaway is readable without the smaller gameplay text. A narrated
version can be a later comparison, not an assumed improvement. Before publishing,
review each native platform preview and approve the caption and destination.

## First Video: Pass Three in Hearts

Prepared November 10, 2026. Google Play's production API now reports 1.0.6
(1000007) as published, and the public Norway listing responds without login.
The new draft therefore ends with "Free on Google Play", not "Follow for launch".

Run with the local Barbu server available on port 1420:

```sh
node scripts/marketing/render-hearts-pass.mjs
```

Open `release/marketing/hearts-pass-three/preview.html` directly in a browser,
or play `release/marketing/hearts-pass-three/barbu-hearts-pass-three.mp4`.
The export is 24 seconds, 1080 x 1920, H.264 at 30 fps, silent. Its edit uses
actual lesson screenshots and card art, not generated gameplay. The original
browser recording, screenshots and provenance are kept alongside the export.
Gameplay crops use a temporary transparent screenshot backdrop, so cards and
feedback sit directly on the same full-bleed green as the rest of the video.
There is no decorative frame. The preview preserves the 9:16 aspect ratio and
uses matching green outside the video on differently proportioned screens.
The renderer uses an isolated browser and a repeatable exercise seed; it does
not change production UI, phone progress or the store listing.

Storyboard:

- 0-3 seconds: the queen of spades and her 13-point cost.
- 3-9 seconds: see the hand and choose a pass, with a three-second countdown.
- 9-12.6 seconds: real selection states for Q♠, K♠ and A♠.
- 12.6-19 seconds: the actual "Good pass" response and a concise explanation.
- 19-24 seconds: Barbu, "Learn here. Play together.", and Google Play.

This is a hand-specific lesson, not a claim to always pass these cards. They
are the only spades in this exercise. High hearts still need care, and incoming
cards may change the plan. Nothing is uploaded or posted by this script.

Suggested post title: **Which three cards would you pass in Hearts?**

Suggested caption:

> Q♠, K♠ and A♠ are your only spades. What would you pass? In this hand,
> passing all three removes the queen and the two cards that could catch her
> later. Recheck your plan after receiving cards. Learn Hearts with Barbu,
> free on Google Play. Learn here. Play together. #Hearts #CardGames #Barbu

Destination: https://play.google.com/store/apps/details?id=com.martin.barbu

Verify the native platform preview before posting; overlay positions vary.
Review this silent edit before adding narration or properly licensed music.
Earlier prototypes below retain pre-launch wording and must not be posted as-is.

## Creative Direction

Lead with a card decision, give viewers time to choose, then show the result.
One useful idea per short, followed by a brief Barbu sign-off. The audience is
new and returning card-club players, including people learning a club-style
game before joining a group. Club membership is not required. Keep the teaching
useful to clubs and their learners rather than turning Barbu into a generic
casual-game or character-entertainment channel.
Test this approach before investing in cinematic generated footage.

The first two scripts and platform captions are in `shorts.json`:

- Hearts: would you play the ace? A low club avoids this trick's heart penalty.
- Gin Rummy: discard the king, preserving three melds and leaving two deadwood.

These are real guided exercises, not recordings of complete matches. The
browser captures use the same TypeScript rules as the installed game. They show
the current working tree, not necessarily the submitted App Store build.
In particular, verify Gin availability before promoting it as downloadable.
Static holds use full-resolution screenshots from the same session to preserve
small card labels; the recording supplies the selection/result transitions.

## Rebuild

Prerequisites: installed npm dependencies, Playwright Chromium, `ffmpeg` and
`ffprobe` on PATH. Start `npm run dev -- --port 1420`, then run:

```sh
node scripts/marketing/render-shorts.mjs
```

`BARBU_CAPTURE_URL` can select another local server. The script uses separate
browser storage and does not modify phone saves. It checks the real feedback,
image loading, page errors, output dimensions and duration. The source commit
and dirty-worktree status are recorded with each export. Re-running replaces
the generated drafts; it does not alter game code.

Outputs under ignored `release/marketing/shorts/`:

- Two MP4s: 1080 x 1920, H.264, 30 fps, 18 seconds, without audio.
- Per-short raw browser video, title plates, actual lesson screenshots,
  opening/reveal/ending preview frames, and `capture.json` provenance.

Review all three preview frames and watch the complete MP4 on a phone. Important
copy stays away from the extreme top, bottom and right edge, but check each
platform's upload preview because its controls and captions can cover content.
There is no soundtrack, so no third-party music license is assumed.

## OpenAI Workflow

The scripts, captions and edit structure were authored with OpenAI assistance;
the logo/card art are existing Barbu assets. The gameplay itself is not generated.

Optional narration text is included in `shorts.json`. An OpenAI API credential
was not available when preparing this pilot; no speech request was made. A later
voice pass can use OpenAI text-to-speech, then retime the edit to the actual audio.
Disclose AI narration to viewers if it is added; do not claim a silent draft has
voiceover. Keep API credentials outside the repository and frontend bundle.

OpenAI lists September 24, 2026 as the shutdown date for Sora 2 and the Videos API.
Do not build a new production workflow around that endpoint.

- [OpenAI deprecations](https://developers.openai.com/api/docs/deprecations)
- [OpenAI text-to-speech and disclosure](https://developers.openai.com/api/docs/guides/text-to-speech)

## Distribution Checklist

1. Confirm the Barbu TikTok and YouTube channel handles and ownership.
2. Approve the complete video, title, caption and destination link for each post.
3. Keep "Follow for launch" while availability is unconfirmed. Google Play
   production was in review at the November 4 check; verify the current state
   and a non-tester install before changing the call to action. Verify Apple
   availability separately. Closed testing is not a public release. Do not send
   public audiences through an unexplained tester-enrollment flow.
4. Upload natively to each platform or connect an authorized scheduling service
   such as Metricool. Nothing is connected or scheduled by this pilot.
5. Check platform-specific AI/commercial-content disclosures at publication.
   Verify music rights separately if audio is added; a platform library track
   must not be assumed licensed for cross-posting or advertising.
6. Verify the final mobile preview, captions, profile identity and link before
   making each post public. Never buy reach or start a paid campaign implicitly.

Start with these two organic posts on different days. This is an experiment,
not an audience-growth guarantee. Record results after 24 hours and seven days:

| Short | Platform | Post URL | Date | Views | Avg. watch time | Completion | Profile visits | Link clicks | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Hearts | TikTok | | | | | | | | |
| Hearts | YouTube | | | | | | | | |
| Gin Rummy | TikTok | | | | | | | | |
| Gin Rummy | YouTube | | | | | | | | |

Use only metrics actually available in each account; leave unavailable fields
blank rather than inferring installs from views. Try a different opening hook
on the next batch while keeping the lesson format comparable.
