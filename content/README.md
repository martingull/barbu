# Content

Content is split by responsibility, not duplicated into one JSON file per game.

- [games/barbu.json](games/barbu.json) holds structured Barbu reference material.
- [barbu-practice.json](barbu-practice.json) and
  [hearts-practice.json](hearts-practice.json) supply generated-exercise templates.
- [hearts-follow-ups.json](hearts-follow-ups.json) supplies reinforcement decisions.

The generators and evaluators live in [src/domain](../src/domain/), sharing rules
with full play on browser and native builds. Templates are not a second engine.

Authored courses, short exercises and learning adapters live under
[src/lessons](../src/lessons/) in per-game folders. The thin course catalog is
[courses.ts](../src/lessons/courses.ts). Do not maintain a second JSON copy here.

Use the shared learning formats: short concepts, interactive worked examples,
supported and independent decisions, mini-hands and optional review. Define
interactive opening positions through `course.example.interactiveSteps` or a
custom exercise adapter, and reuse the normal rule evaluator and feedback UI.
An introductory lesson should keep the named objective stable. Barbu's
[Use trumps examples](../src/lessons/barbu/learning.ts) stay in Hearts Trumps:
first win cheaply, then beat a higher trump. Do not mix avoidance contracts
into that exercise. Its three original practice decisions and review companions
remain separate from the two opening examples.

Follow the [product methodology](../docs/product-methodology.md#lesson-design-rules)
when selecting objectives, authoring contrasts and grading alternatives. Use
its acceptance checklist before treating a new curriculum as complete.

Player-facing references are assembled in
[referenceCatalog.ts](../src/games/referenceCatalog.ts), with separate Gin Rummy
and Canasta reference modules. Catalog collections and Learn/Guided/Play metadata belong
in [src/games](../src/games/). A reference or registered definition alone does not
make a game available: [access policy](../src/games/accessPolicy.ts) owns the
free and Premium catalog, and [catalog visibility](../src/games/catalog.ts)
owns previews. Canasta, Euchre and Cribbage require verified Premium access in
supported public builds; their internal previews are not purchases. French
Tarot remains development-only.

Use family metadata for classification and keep varieties attached to the core
game. Record rule sources and deliberate limitations in `docs/<game>.md`; use
original learner-facing explanations without internal development roadmaps.
See [game architecture](../docs/game-architecture.md) before adding content.
