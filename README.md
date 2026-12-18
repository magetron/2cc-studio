# 2CC studio

An interior planner for one flat: [index.html](index.html), with its model, textures and light grids in `data/`. A first visit downloads about 3.5 MB on a phone and 5.7 MB on a desktop (compressed). The rest of the furniture models load when a piece is chosen.

- **3D view, Plan, Walk and Rooms** across the top. In Walk, use the menu at the top left to jump to another room.
- **One side panel with three tabs.** **Ideas** shows ready-made layouts and storage for each room, with costs. **Furniture** is for swapping or adding IKEA pieces; in Rooms it shows everything in the room on screen. **Style** holds furniture sets, colours, what to show, measuring, saving and export. Use **Hide panel** to give the view the full width.
- **[View the listing in HD](index.html#advert)** (in **Style**) opens seven angles estimated from the estate agent's interior photos. In **HD view**, the **Photo angles** menu changes only the camera. Use **Use listed layout** to compare the photographed furniture, finishes and soft daylight, then **My layout** to return to your design. The change is one undo step and leaves saved designs alone. An obstructed viewpoint moves to the nearest clear spot in the same room. Direct links run from `#advert-1` through [`#advert-7`](index.html#advert-7). The last link starts with the grey sofa uncovered, as in the second listing.
- In HD, use **Swap** to choose an item in the room and try another from the same angle. For cabinets, the picker includes IKEA models that fit the available recess and clear nearby furniture. The study desk, chair, rug and daybed can be changed independently. **Undo** restores the previous item. The models use catalogue dimensions and approximate upholstery, joinery and finishes. They are not manufacturer CAD files.
- The listed layout includes the sage-covered sofa, stacked cushions, brass stools, patterned rugs, quilted mattress and study chair. These are modelled approximations of the listing photos. The viewer keeps its original plan dimensions and embeds no listing photos.
- **HD view** opens the current room at eye level. Drag to look around, use the arrow keys or WASD to move, and choose Sunlight, Soft sky or Lamplight. When the camera stops, the view is path traced on the graphics card: sun through the window frames, daylight from the windows, the ceiling and wall lights, and light bouncing between surfaces, then denoised and tone mapped. Light from the windows and lamps, and light bouncing between surfaces, is baked into a grid of light probes in the background, so a finished image takes about 2 seconds on a fast graphics card (measured on one desktop card), longer on laptops. The 3D view, Rooms and Walk are lit from the same grid once it is ready, with the same exposure and tone curve as HD, so they match the HD image; until then they use grids for the default layout baked into the page. Phones and iPads skip the path tracer, which stopped 3D on an iPhone: their views use the baked grids and HD uses the simpler lighting. **Save PNG** saves it at up to 2.4 megapixels (1 megapixel on phones). Browsers without floating-point render targets keep the simpler lighting. The garden outside is an illustrative generated backdrop.
- **Scanned finishes**: the floor and wooden furniture use photo-scanned oak and ash veneer, and the sofas, bedding and curtains use scanned linen and a woven upholstery fabric, with colour, roughness and fine relief. They add about 3.4 MB to a desktop's download. Phones download half-size copies (1.3 MB), made by `tools/phone-textures.ps1`, since they draw them at half size.
- **Rooms**: a close view of each room. Every piece of furniture and every fitting can be swapped for IKEA UK alternatives, with sizes, prices and links. The living room and kitchen can be split at any point or treated as one space.
- **Dining for guests** (under **Furniture** in the living room or kitchen): several ways to seat six, each with an everyday setup and a guest-night setup, and the new IKEA pieces each one needs.
- **Space check** for whatever is in the living room and kitchen: seats at the table, free floor in front of the kitchen units, room to pull out a chair, the narrowest point between the living-room door and the hob, and the sofa-to-TV distance. The targets (1 m in front of the kitchen, 75 cm behind a chair, 80 cm walkways) are rules of thumb, not regulations.
- Works on desktop and phone (pinch to zoom, arrows to walk).
- **中文** in the header switches the interface to Chinese: buttons, tabs, labels, room names and messages. Product names and idea write-ups stay in English. Links ending in `?lang=zh` open in Chinese, and a browser set to Chinese gets it automatically.

### [Layout ideas](index.html#ideas-window-square)

Try a room in the **Ideas** tab, then choose another room to combine the changes. **See in HD** puts you inside the design. **Whole flat** shows how the rooms connect. **Undo** reverses one switch and **Restore my starting layout** brings back the layout before the first comparison. Save a design explicitly to keep it in the browser.

**Study** shows the room at 2.44 × 2.88 m. This follows one listing floor plan. A second plan rounds the longer side to 2.90 m. In the overhead view, the arc shows the door swing. The green band measures the clear strip between rows of chairs, or beside the window for the side-by-side desks. The measurement includes chair backs and castors. With two people working, allow extra space for legs, turning and getting up.

**Tables** and **Living** are alternative arrangements for the same room. The table plans replace the bar with a 73–75 cm high top and chairs with 45 cm seats. **Pull chairs out 30 cm** moves the chairs in the model and recalculates the route to the kitchen. The same button works in the study. The estimate stays the same while you move the chairs this way.

| Dining set | Table and chairs | How it fits |
| --- | ---: | --- |
| [SANDSBERG](index.html#ideas-square) | £99 | A 67 cm square with two TEODORES chairs on adjacent sides. |
| [STENSELE](index.html#ideas-round) | £229 | A 70 cm round pedestal with two LISABO chairs. |
| [VIHALS](index.html#ideas-four) | £299 | Four LISABO chairs and a 120 cm table. Set the coffee table aside. |
| [NORDEN](index.html#ideas-leaf) | £349 or £449 | Raise one or both leaves for two or four LISABO chairs. |

Both compact tables also fit the rotated lounge. Use **Turn lounge 90°** to see the change and include the estimated TV installation cost.

**Bedroom** has three positions for the king. [Turn it 90°](index.html#ideas-island) with the head towards the window, [reverse it](index.html#ideas-reverse) against the partition, or keep it on its original wall. [Makeup by the window](index.html#ideas-vanity) adds a 70 × 42 cm BRIMNES dressing table and MARIUS stool for £74. The **Reverse the bed** button keeps the dressing table in place. The flip mirror is raised when Styling is on. Check the height seated, the wall anchoring and radiator access before ordering. The study-style work corner and the reading chair layouts shift the bed and bedside table 13 cm towards the built-in wardrobes.

**Shower** keeps the existing plumbing positions. [Mirror storage](index.html#ideas-groom) adds a mirror cabinet and shelves for £100. [Oak storage](index.html#ideas-drawers) replaces the basin unit and adds a cupboard for £395. [Glass shower](index.html#ideas-glass) combines a fixed panel, door and flat mirror for £348. These are product estimates only. Verify site dimensions, door swing, compatible tray, plumbing and installation costs with a fitter.

| Try a combination | How it works | Estimated spend |
| --- | --- | ---: |
| [Dressing table, study, dining and shower](index.html#ideas-vanity-window-square-groom) | Keep the king, add a window dressing table, stagger the two workstations, replace the bar with a dining set and fit ENHET storage. | £431 |
| [Study by the window and dine together](index.html#ideas-square-window) | Keep the oak desk, add a MICKE at right angles, and exchange the bar for the small square dining set. | £257 |
| [Work together, unwind apart](index.html#ideas-cinema-tandem-retreat) | Stagger the two study chairs, turn the lounge towards the bedroom partition and make a reading corner in the main bedroom. | £433–£498 |
| [Take calls separately, host six](index.html#ideas-quiet-supper) | Keep the original study and put the second desk in the bedroom. Trade the TV and breakfast bar for a six-seat table. | £347 |
| [Work side by side and keep the floor clear](index.html#ideas-row-stretch) | Line up two desks along the study wall and move the coffee table to the window for exercise. | £149 |

Opening a link in a new tab starts with the advertised furniture. In a running viewer, links change only the named rooms. A link can contain one plan per room, in viewing order. Study choices are `window`, `tandem` and `row`. Living choices are `cinema`, `supper`, `salon`, `stretch`, `square`, `squareturned`, `round`, `roundturned`, `leaf`, `leafopen` and `four`. Bedroom choices are `vanity`, `suite`, `island`, `reverse`, `quiet` and `retreat`. Shower choices are `groom`, `drawers` and `glass`.

The estimate includes the selected plans’ new IKEA UK pieces, checked 18 December 2026. The TV plan allows three to four hours of [London mounting labour](https://hausio.co.uk/tv-mounting-london) at £65 per hour, assuming the existing bracket and nearby sockets are suitable. Other advertised items are assumed available to reuse. Delivery, general assembly, removals, mounting materials, electronics and electrical work are excluded. Changing a plan’s furniture or positions removes that room from the estimate. Check doors, radiator clearance, dimensions and wall fixings on site.

### [Storage ideas](index.html#ideas-daily)

Open **Ideas → Storage ideas** for 14 bedroom arrangements and 13 more across the walk-in wardrobe, study, living room and hall. Use **Check space** to compare the floor in front of each closed cabinet and at the bed foot. **Previous** and **Next** keep this top view. The dashed strips end at a modelled obstacle, room boundary or 3 m. They do not simulate opening doors, drawer travel, handles or a person standing in the way.

| Try in 3D | What changes | Furniture estimate |
|---|---|---:|
| [Eight drawers, same bed](index.html#ideas-daily) | A low chest on the window return and a drawer tower in place of the nightstand give 218 L. | £164 |
| [Six drawers for two](index.html#ideas-six) | Reverse the bed and move it 18 cm towards the fitted run to fit a 140 cm VIHALS chest. | £179 |
| [Dressing wall and walk-in shelves](index.html#ideas-boudoir-bags) | Group the BRIMNES vanity, stool and five drawers beside the window. Add a 25 cm deep bookcase inside the walk-in. | £188 |
| [Window drawers and two desks](index.html#ideas-daily-filing) | Keep the original king and oak desk, add two bedroom chests, a second desk, a chair and ALEX drawers in the study. | £377 |
| [Storage under the king](index.html#ideas-ottoman) | Replace the frame with a [MALM ottoman](https://www.ikea.com/gb/en/p/malm-ottoman-bed-white-90404822/). Check the mattress and lifting space separately. | £449 |

Each room accepts one layout or storage idea. The walk-in wardrobe is independent of the bedroom. Check the curtains, radiator valves, sockets, wall fixings and door sweeps on site. Options that replace built-ins assume the units can be removed. Decorative accessories, installation, removal and making good are extra.

Texture scans from [Poly Haven](https://polyhaven.com), CC0: Oak Veneer 01 and Ash Veneer by Jenelle van Heerden, Rough Linen and Hessian 230 by colormass and Rico Cilliers. They are reduced and recoloured to each piece's colour.

IKEA names, sizes and prices were read from IKEA UK on 17/12/2026. Shapes and colours are approximate. Check the room, door swings and services before ordering anything.

## Build and test

Python 3, standard library only:

```
cd src
python build.py          # writes index.html, data/ and studio.glb
cd ..
python tests/verify.py
```

To use the page locally, serve the folder (`python -m http.server`) and open `index.html`. The editor tests run with `node tests/editor.mjs`, or in a browser at `/tests/editor.html` on the same server.

The model is split into one file per layer in `data/models/`: the fixed shell, each catalogue piece, fitting and furniture option. The page fetches the files the current layout uses, and others when a piece is swapped in. Catalogue thumbnails are PNG files in `data/thumbs/`.

Phones and iPads do not run the path tracer. They light the views from grids baked on a desktop and stored in `src/lightgrid.bin`. After changing the model, the default layout or the lighting, bake them again: run `python tools/receive_grid.py`, open the built page in a desktop browser, paste `tools/bake-grid.js` into the console, run `await bakeGrids()`, then build again.
