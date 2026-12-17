# 2CC studio

An interior planner for one flat, in a single offline web page: [index.html](index.html).

- **3D view, Plan and Walk** for the whole flat.
- **Rooms**: a close view of each room. Every piece of furniture and every fitting can be swapped for IKEA UK alternatives, with sizes, prices and links. The living room and kitchen can be split at any point or treated as one space.
- Works on desktop and phone (pinch to zoom, arrows to walk).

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
