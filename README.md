# UXShoes

**See your prototype through someone else's shoes.** No feet required.

Put a prototype in the place where it's used, on the device it's used on. Then see it through rain, sun glare, one hand free, a bumpy ride or sight loss. Pages open with a double-click: no server, no build, no account.

<p align="center"><img src="docs/images/hero.gif" width="420" alt="A phone showing directions, with rain running down the glass and a thumb reaching across the screen"></p>

## Start with an AI agent

Paste this into Claude Code, Codex or Cursor:

```text
Clone https://github.com/andywilsondesign/uxshoes and read its AGENTS.md.
Then run the "start" skill (skills/start/SKILL.md).
```

First it asks whether you'd like a quick tour of the example or to go straight to your own project. The example is a made-up demonstration; your project gets its own folder and the example stays as it is. For your own project, the agent asks five short questions:
- what you're designing;
- who it's for;
- where they are;
- what they're trying to do;
- what research you have.

Then it builds three scenarios with sensible conditions already on. You can answer "skip" to any question.

## Or try it in 30 seconds

1. Download or clone this repo.
2. Double-click `example/index.html`.
3. Press the accessibility button, bottom right.

## What's in the box

| | |
|---|---|
| ![Ordering on a desktop at home](docs/images/order.jpg) **Devices:** phone, tablet, watch, laptop, desktop. Phones and tablets turn sideways when a design needs it. | ![A phone in the rain, one thumb reaching](docs/images/directions.jpg) **Conditions:** rain, glare, on the move, one hand, gloves, a slow device, colour and sight loss. Some start switched on. |
| ![A watch on a bike in low sun](docs/images/ride.jpg) **Scenes:** a photo of the place, blurred behind the device. Hover over it to bring it into focus. | ![A tablet at a busy counter with the name hidden](docs/images/private.jpg) **Variants:** compare designs for the same moment with ← and →. A side panel holds the context. |

## Make it yours

- [Add a scenario](skills/add-scenario/SKILL.md) · [Add a variant](skills/add-variant/SKILL.md) · [Add a condition](skills/add-condition/SKILL.md) · [All skills](skills/)
- [Content reference](docs/content.md) · [Prototype kit](docs/kit.md) · [Conditions and their sources](conditions/README.md)
- Check your work: `python3 tools/check.py my-project`

## Please read: what this is, and what it isn't

UXShoes is a storytelling framework, not an accessibility tool. Its conditions are rough approximations that you tune to make a point.
- They don't show how any real person sees, hears or handles a product.
- They don't measure or certify accessibility.
- They are no substitute for research with the people concerned, or for testing against standards such as WCAG.

**Look after your eyes, and your audience's.** The blur, glare, motion and sight-loss effects are made to be uncomfortable, and staring at them can leave your eyes tired or strained.
- Use them in short looks: a few seconds to make the point, then turn them off.
- Take breaks, and stop if your eyes ache, you get a headache or you feel unwell.
- When you show them to others, say so first, keep it brief and let people look away. Motion and flicker can affect people with vestibular disorders, migraine or photosensitivity.

Treat it as a prospective exercise: a way for designers to tell a story and start a conversation. What you show with it, and what you conclude from it, is your responsibility. Use it at your own discretion. It's provided as it is, without warranty of any kind (see [LICENSE](LICENSE)).

## Fork it, and keep the thread

Have you changed how a condition looks, added a device or built something new? Fork the repo and make the change there, so it keeps its history. Then keep the thread:
- link back to this repo;
- say what you changed and why;
- if it could help others, open an issue or a pull request.

Corrections to a condition, with sources, are especially welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## About

Made by [Andy Wilson Design](https://andywilsondesign.com). Accessibility and usability sit at the heart of how I work. It matters to me professionally, and personally too: someone close to me sees the world differently, and that has changed how I see it. I'm always looking for ways technology can bring decision makers closer to the people they design and build for. If you'd like to collaborate, extend UXShoes or work together, get in touch through the website.

MIT licensed. The UXShoes name stays with Andy Wilson Design.
