# 2CC studio

An interior planner for one flat, in a single offline web page: [index.html](index.html).

- **3D view, Plan and Walk** for the whole flat.
- **HD view** opens the current room at eye level. Drag to look around, use the arrow keys or WASD to move, and choose Sunlight, Soft sky or Lamplight. When the camera stops, the view is path traced on the graphics card: sun through the window frames, daylight from the windows, the ceiling and wall lights, and light bouncing between surfaces, then denoised and tone mapped. Light from the windows and lamps, and light bouncing between surfaces, is baked into a grid of light probes in the background, so a finished image takes about 2 seconds on a fast graphics card (measured on one desktop card), longer on laptops and phones. The 3D view, Rooms and Walk are lit from the same grid once it is ready, with the same exposure and tone curve as HD, so they match the HD image; until then, and on browsers without floating-point render targets, they use the simpler illustrative lighting. **Save PNG** saves it at up to 2.4 megapixels (1 megapixel on phones). Browsers without floating-point render targets keep the simpler lighting. The garden outside is an illustrative generated backdrop.
- **Scanned finishes**: the floor and wooden furniture use photo-scanned oak and ash veneer, and the sofas, bedding and curtains use scanned linen and a woven upholstery fabric, with colour, roughness and fine relief. They add about 3 MB to the page.
- **Rooms**: a close view of each room. Every piece of furniture and every fitting can be swapped for IKEA UK alternatives, with sizes, prices and links. The living room and kitchen can be split at any point or treated as one space.
- **Dining layouts** for the living room and kitchen: several ways to seat six, each with an everyday setup and a guest-night setup, and the new IKEA pieces each one needs.
- **Space check** for whatever is in the living room and kitchen: seats at the table, free floor in front of the kitchen units, room to pull out a chair, the narrowest point between the living-room door and the hob, and the sofa-to-TV distance. The targets (1 m in front of the kitchen, 75 cm behind a chair, 80 cm walkways) are rules of thumb, not regulations.
- Works on desktop and phone (pinch to zoom, arrows to walk).

Texture scans from [Poly Haven](https://polyhaven.com), CC0: Oak Veneer 01 and Ash Veneer by Jenelle van Heerden, Rough Linen and Hessian 230 by colormass and Rico Cilliers. They are reduced and recoloured to each piece's colour.

IKEA names, sizes and prices were read from IKEA UK on 17/12/2026. Shapes and colours are approximate. Check the room, door swings and services before ordering anything.

## Build and test

Python 3, standard library only:

```
cd src
python build.py          # writes index.html and studio.glb
cd ..
python tests/verify.py
```

The editor tests run with `node tests/editor.mjs`, or without Node by serving the folder (`python -m http.server`) and opening `/tests/editor.html`.
