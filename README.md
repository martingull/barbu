# Barbu

**Learn here. Play together.**

Barbu is a learning and practice companion for card clubs and people learning
club-style card games. Short interactive lessons, guided hands and single-player
practice help newcomers prepare for the table and existing players practise
between club sessions or explore another game. Clubs, teachers and organisers
are our primary outreach and recommendation partners; club membership is not
required to learn or play with friends and family.

This focus is not restricted to particular countries. Geographical outreach and
language choices are experiments, separate from actual store and payment
availability. See the [marketing strategy](docs/marketing/strategy.md).
Barbu is designed for phones, with Android and iPhone builds and a browser
development runtime.

Barbu is available on [Google Play](https://play.google.com/store/apps/details?id=com.martin.barbu) as **Learn Card Games by Barbu**, and on the [App Store](https://apps.apple.com/app/id6814799214) as **Barbu - The king of cards** in supported territories. Visit the [product website](https://siliciumveritas.com/) to choose your download store and explore the games; its source lives in [`website/`](website/).

## Games and Learning

The current source has seven free playable games plus a free skill activity,
and three Premium games. See [the feature map](FEATURES.md) for their rules and
product boundaries.

| Access | Games |
| --- | --- |
| Free | Hearts, Barbu (including Domino), Whist, Spades, Bridge, Gin Rummy, [Belote](docs/belote.md), Card Counting I |
| Premium | [Canasta](docs/canasta.md), [Euchre](docs/euchre.md), [Cribbage](docs/cribbage.md) |
| Development preview | [French Tarot](docs/french-tarot.md) |

The ten main games share **Learn | Guided | Play** navigation. Learn contains
rules, interactive examples, short decisions, mini-hands and review. Guided
offers full deals with automatic coaching; Play offers independent saved matches,
three opponent difficulties, stars, personal records and challenges. Card Counting
has Learn only. French Tarot currently has Learn and Play in its development preview.

Interactive opening examples now teach a focused rule or technique in all ten
main games. For example, Barbu's **Use trumps** compares a small winning trump
with the higher trump needed to beat an opponent's trump. Both positions use
Hearts Trumps; the No Hearts avoidance lesson remains separate. Existing
practice decisions and review pools are retained. See the [shared learning
formats](docs/game-architecture.md#shared-learning-formats).

All gameplay runs locally in TypeScript, shared by browser and installed builds. Svelte owns presentation and interaction; Tauri packages the native application. Rust handles startup and native integrations, not rules or scoring. Saves and learning progress are local; there is no gameplay server or player login. The Android billing test integration uses Google Play and RevenueCat.

The free catalog remains free. Canasta, Euchre and Cribbage use an optional
Premium subscription on supported Android builds. The recorded checkout configuration enables
Norway, the UK and the US; the Netherlands remains disabled. See the
[premium setup and release gates](docs/premium.md) and
[production preparation checklist](docs/premium-launch.md).

Play is against computer opponents, not online multiplayer. The next release's **Share Barbu** action shares the product website, where visitors choose their phone's download store. **Get out and play** opens an external Google Maps search for card clubs. Barbu does not operate a verified club directory, membership service or tournament booking system. Local tables may use different rules and conventions.

## Device Support

The current release target is **Android phones and iPhones in upright portrait**.
Tablet and iPad layouts are deferred; no dedicated watch, TV, automotive or XR
edition is supported. Browser gameplay and the desktop Tauri shell are development
and testing runtimes, not separately launched consumer products.

This is a support policy, not proof that every other device is blocked from
installation. Google Play form-factor settings and Device catalog exclusions
must be checked separately. The Android manifest keeps portrait hardware optional
and does not advertise a TV launcher or Wear OS edition. Apple release preparation
targets iPhone, with iPad compatibility-mode checks still required. See the
[Android device-support gate](docs/google-play-release.md#device-support-gate)
and [iPhone release scope](docs/app-store-release.md).

## Release Status

Last recorded release evidence (December 6, 2026):

- **Android:** the December 3 Publisher API audit confirmed production
  `1.0.11 / 1000015` and Alpha `1.0.12 / 1000016` in review. The developer later
  reported submitting `1.0.13 / 1000017`; its latest rollout is not independently
  confirmed. See the [Google Play runbook](docs/google-play-release.md#current-status).
- **iPhone:** Apple approved `1.0.13 (16)` and availability was restored on
  December 5 for 174 territories, excluding mainland China. The initial
  availability check showed 147 territories processing and 27 EU territories
  awaiting trader verification. Public lookup on December 6 confirmed version
  1.0.13 in Norway, the UK, US and Algeria; France and the Netherlands still
  returned no listing. This is the free catalog, with purchases disabled and Premium
  games hidden. See the [App Store runbook](docs/app-store-release.md#december-5-distribution).
- **Next release:** `1.0.14` includes subsequent interactive examples, expanded
  Card Counting and shared download links. Local signed Android code `1000018`
  and iPhone build `17` are verified candidates, not uploaded releases. Device
  acceptance and store submission remain outstanding.

Check live store status before advertising availability. See the [store listing
records](docs/marketing/store-discovery.md) and [store assets](docs/store-assets/google-play/README.md)
for names, copy, artwork and screenshot provenance. The runbooks retain the
dated release evidence and acceptance gates.

## Quick Start

For browser development, install a current Node.js LTS compatible with the locked dependencies and [Task](https://taskfile.dev/). Rust, Xcode and the Android SDK are not needed for browser gameplay.

```sh
npm ci
task dev
```

Open http://127.0.0.1:1420. Vite requires that port to be free. Browser mode uses the same rules and lessons as native builds, but does not verify native sharing, external links, safe areas or packaging.

For native development, install Rust and the relevant platform toolchain first. Use the [iOS](docs/app-store-release.md) or [Android](docs/google-play-release.md) runbook for device and store builds. `task tauri:dev` starts the desktop shell, not a phone build.

```sh
task tauri:dev
```

## Verification

```sh
npx playwright install chromium webkit # Once, and after browser dependency upgrades
task domain:test                       # Type-check and test gameplay
task build                             # Build the frontend
task ui:test                           # Browser interaction/layout tests
task play:test                         # Offline release-tool safeguards
task tauri:check                       # Native shell; requires Rust/toolchain
task verify                            # All of the above
```

The [Taskfile](Taskfile.yml) is the canonical command surface. Browser tests start or reuse the server on port 1420. Test installed builds on physical devices before release, including saved-game upgrades and native integrations.

## Documentation

- **[FEATURES.md](./FEATURES.md)**: Product control document (roadmap, current features, non-goals).
- **[Product methodology](docs/product-methodology.md)**: Learning design, engagement, evidence and acceptance criteria for every game.
- **[SCREEN_PLAN.md](./SCREEN_PLAN.md)**: UI boundaries, catalog structure, and navigation architecture.
- **[AGENTS.md](./AGENTS.md)**: Technical guidelines for AI agents working in this repository.
- **[Game architecture](docs/game-architecture.md)**: Source ownership, shared factories and the new-game checklist.
- **[Content](content/README.md)**: Lesson, reference and generated-exercise sources.
- **[Documentation index](docs/README.md)**: Game rules, release runbooks, public pages and historical audits.
- **[Market-entry strategy](docs/marketing/strategy.md)**: Audiences, competition, distribution experiments, measurement and monetisation boundaries.
- **[Outreach tooling](outreach/README.md)**: Isolated Gmail/Sheets CLI for reviewed club invitations; account connection required, with private records outside Git.
- **[THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)**: Dependency licenses and attribution.
- **[Google Play releases](./docs/google-play-release.md)**: Android packaging, API workflow and dated release evidence.
- **[App Store releases](docs/app-store-release.md)**: iPhone packaging, review and dated submission evidence.

## License

This repository is proprietary and all rights are reserved. See [LICENSE](./LICENSE).

## Silicium Veritas product website

`https://siliciumveritas.com/` now introduces Barbu. Source is in `website/public`,
with existing hosting ownership recorded in `website/ownership.json` and Pulumi
source in `website/infra`. Use `task website:serve` for local preview at
`http://localhost:4178`, `task website:test` for the phone/desktop browser checks,
and `task website:deploy` for a backed-up content release. Retain existing AWS/Pulumi
resource identities; the old isv-mainpage deployment is retired. The ISV repo
retains its newsletter drafting tools but no longer owns this domain.

The page explains learning and computer-opponent practice, with an organiser
contact route for clubs, teachers and community hosts. Do not imply online
multiplayer, club-management software, public iPhone availability or measured
customer results. Explee campaign sending/settings are managed separately;
editing this site does not authorize outreach or spending.

The site is buildless HTML/CSS with a small click-to-play video enhancement.
YouTube is loaded only after pressing Play; a direct video link remains available
without JavaScript. Website tests cover Chromium and WebKit, including narrow
screens, navigation, FAQ controls and the embed handoff (not external playback).
The logo and King of Hearts in `website/public/assets` are copies of the existing
app artwork, kept here so the website deploys independently of the game bundle.
