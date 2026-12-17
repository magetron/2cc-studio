# IKEA UK product research brief (17/12/2026)

Purpose: a 3D interior planner for a London flat needs real IKEA UK products to swap into each room. Every value you report must come from an IKEA UK product page (https://www.ikea.com/gb/en/p/...) that you actually fetched in this run. Search results and snippets are only for finding the URL: always fetch the product page itself before reporting a value. Never fill a value from memory. If a value is not on the page, use null and say so in `notes`.

How to work
- Find each product with WebSearch (e.g. `site:ikea.com/gb/en/p MALM bed frame`) or by guessing the URL pattern, then fetch the product page.
- If the named product is no longer sold on IKEA UK, pick the closest current IKEA UK product in the same role, set `"substitute": true` and say what it replaces.
- Prefer the variant named in your list. If the list says "King", use the UK King (150 × 200 cm mattress) variant where IKEA UK offers it.
- Product dimensions come from the page's "Measurements" / "Product size" / "Weight & measurements" section, NOT the "Package details" block.

Output: write a JSON array to the file path given in your task (UTF-8, pretty-printed). One object per product:

```json
{
  "id": "short-kebab-id, e.g. malm-bed-oak",
  "role": "what it is used for, e.g. bed, bedside table, pendant lamp",
  "found": true,
  "substitute": false,
  "url": "the exact product page URL you fetched (with the article number)",
  "heading": "the product heading exactly as on the page",
  "colour": "colour/finish wording exactly as on the page",
  "price": "price exactly as shown, e.g. £149",
  "dims_verbatim": ["every product dimension line, verbatim, e.g. 'Width: 156 cm'"],
  "w_cm": 0, "d_cm": 0, "h_cm": 0,
  "look": "2-4 sentences for 3D modelling, from the page text: overall shape, legs/base, doors/drawers, materials, colours",
  "notes": "anything uncertain, missing or substituted"
}
```

Field rules for w/d/h: `w_cm` = side-to-side width seen from the front; `d_cm` = front-to-back depth; `h_cm` = height. Beds: w = overall bed width, d = overall bed length. Rugs: w and d = the two sides, h = pile height if listed else null. Round items: w = d = diameter. Lamps: diameter for w/d, and h = lamp height (for pendants, shade height; put cord length in dims_verbatim). Use numbers only, taken from the dimension lines.

When done, reply with a short summary only: how many found, which were substituted or not found, and the output file path. Do not paste the JSON into your reply.
