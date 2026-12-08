# Scenes for the example

The viewer draws the device in the middle of the stage and puts a scene behind it, blurred, so you see the screen in its setting. Hover the scene to bring it into focus. Until an image is here, the stage shows a tinted placeholder, so nothing breaks.

Each scene is one JPEG named after its id: `scenes/<id>.jpg`.

## What every image needs

- Landscape, about 1600 × 1000 px or larger (the scene is shown blurred, so more adds little), JPEG, under 700 KB.
- Photorealistic, natural light, eye level unless the scene says otherwise, with a shallow depth of field.
- **Leave the middle clear.** The viewer draws the device there, so the image shows no screens, phones, tablets, monitors or watches at all.
- **Made-up people and places only:** no recognisable faces in close-up, no real brands, logos, readable signs, shop names or number plates. No text anywhere in the image.
- The busy part of the scene sits around the edges and behind the middle, not on top of it.

## The four scenes

| id | Step | Device placed in the middle |
|---|---|---|
| `home-desk` | Order the shoes | Desktop monitor |
| `wet-street` | Find the pickup point | Phone, held in front of you |
| `bike-traffic` | Ride there | Watch, on your wrist |
| `shopping-centre` | Sign and collect | Tablet on a counter, landscape |

## Prompt for an image model (Codex or similar)

Paste this as it is. It asks for four files.

```text
Make four photorealistic background images for a prototype viewer, saved as JPEG, 2400 × 1500 px,
under 700 KB each, into example/scenes/ with exactly these file names. A device (monitor, phone,
watch or tablet) will be drawn on top, in the middle of each image, by the software, so:
leave the centre of every image free of any screens or devices; show no phones, tablets, monitors,
laptops or watches anywhere; no text, logos, brand names, readable signs or number plates;
made-up people only, none recognisable in close-up. Natural light, shallow depth of field,
the busy detail around the edges and behind the centre.

1. home-desk.jpg — A calm home office in the late afternoon. The bottom third of the frame is the
   top of a wooden desk, seen from a seated person's eye level, with an empty space in the middle
   where a monitor would stand. Around that space: a mug, a small plant, a notebook and pen,
   a desk lamp, a shoebox at one side. Behind: a window with soft daylight, shelves, a chair back.

2. wet-street.jpg — A rain-soaked city pavement seen at walking eye level, as if you are holding
   something up in front of you. Heavy rain falling, visible streaks in the light, puddles with
   reflections, people with umbrellas hurrying past at the sides, wet shopfronts with no readable
   signs. Ahead, slightly off-centre at the kerb, a parked e-bike waiting in the rain.

3. bike-traffic.jpg — A first-person view from a bicycle in busy city traffic, bright low sun after
   rain. The handlebars and the rider's forearm cross the bottom of the frame, the wrist roughly in
   the lower middle with nothing on it. Around: a bus alongside, cars, a delivery van, other cyclists,
   a pedestrian crossing ahead, wet road shining with glare. Strong sense of motion and things
   happening on every side.

4. shopping-centre.jpg — A busy indoor shopping centre at a parcel collection counter, seen from the
   customer's side. The bottom quarter is the counter top, with an empty space in the middle where
   a tablet will lie. Behind the counter a shop assistant, slightly out of focus. All around and
   behind the customer's position: a queue forming close by, shoppers with bags passing within
   arm's length, someone glancing over towards the counter. Warm mall lighting, a feeling that
   other people could easily see what is on the counter.
```

The four images here were made this way. When yours land, open `../index.html` and check each one: the device should sit naturally in the clear middle.
