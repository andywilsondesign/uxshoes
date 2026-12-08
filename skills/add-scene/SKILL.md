---
name: add-scene
description: Add a background scene (a photo of where a UXShoes scenario happens), with the image spec and a prompt for an image model.
---

# Add a scene

1. **Register it:** `scenes: { "station-platform": { label: "A busy platform", tint: "#5f6670" } }`. The tint shows until the image exists.
2. **Use it** in a scenario's `scenes`. The first is shown first; a prototype can switch with `UXSKIT.scene(id)`.
3. **The image** is `scenes/<id>.jpg`: landscape, about 1600 × 1000, under 700 KB. Rules are in `example/scenes/README.md`:
   - the middle stays clear, because the device is drawn there;
   - no screens, text, logos or number plates;
   - made-up people and places only.
4. **No image tool?** Write a prompt in the project's `scenes/README.md`, following the example's, and leave the tint. Don't use real photos of identifiable people without permission.
5. **Check:** `python3 tools/check.py <project>` warns about scenes with no image yet.
