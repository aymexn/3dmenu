# BLACK BRISKET — Video Generation & Asset Production Spec

> **Current status:** The live entry page (`apps/web/src/components/BlackBrisketStory.tsx` at `/`) renders the corrected **golden-top / solid-black-bottom** Black Brisket burger using 7 photorealistic studio layer cutouts plus the completed hero composite (`apps/web/public/media/brisket/`). H.264 MP4 clips (`clip-a.mp4`, `clip-b.mp4`, `clip-c.mp4`) are pending future video generation (optional upgrade over the live interactive layered canvas).

## Exact Composition Lock (All Clips & Stills)

Include **only** these 6 components (no smash patty, no pickles, no tomatoes, no bacon, no sesame seeds, and **NO vertical half-and-half split buns**):
1. **Bicolour brioche bun** — **top bun:** 100% classic glossy golden-brown brioche; **bottom bun:** 100% deep matte-black vegetable-charcoal brioche.
2. **Pulled beef brisket** — dominant hero mound of dark mahogany shredded slow-cooked pulled beef.
3. **Caramelised onions** — rich, glossy, golden-brown slow-cooked onion ribbons.
4. **Iceberg lettuce** — crisp, finely shredded fresh iceberg lettuce.
5. **Wyke peppered cheddar** — creamy pale-gold cheddar flecked with coarse cracked black peppercorns.
6. **Flavoured mayonnaise** — subtle ivory flavoured mayonnaise inside the bun edge (confirm truffle vs house variant per restaurant location).

## Technical Encoding Requirements

- Resolution: `1920 × 1080` (16:9)
- Frame rate: `25 fps`
- Codec: `H.264` (`libx264`, `yuv420p`, `-an` no audio)
- Background color: flat `#110E09` (`rgb(17, 14, 9)`) at all borders

```bash
ffmpeg -y -i input.mp4 -an -vcodec libx264 -pix_fmt yuv420p -r 25 -vf scale=1920:1080 -g 250 -crf 20 -movflags +faststart apps/web/public/media/brisket/clip-a.mp4
```

## Generation Prompts

### Clip A — Assembly (`clip-a.mp4`, 4.24 s / 106 frames)
- **Start frame:** `apps/web/public/media/brisket/start-still.webp`
- **Prompt:** *Locked-off eye-level studio food commercial on a flat pure `#110E09` espresso-black background. Exact Black Brisket burger ingredients float vertically on one axis above a 100% solid matte-black vegetable-charcoal bottom brioche heel: dominant shredded pulled beef brisket, melted Wyke peppered cheddar with cracked black peppercorns, glossy golden-brown caramelised onions, crisp shredded iceberg lettuce, thin swirl of pale flavoured mayonnaise, and a 100% solid classic golden-brown glossy brioche top crown. They descend individually in natural gravity sequence and settle into the completed Black Brisket burger. Warm golden rim light highlighting brisket fibers. Strictly no half-and-half split buns, no smash patty, no pickles, no tomatoes, no bacon, no hands, no text, no camera shake.*

### Clip B — Close-Up & Exploded Stack (`clip-b.mp4`, 4.20 s / 105 frames)
- **Start frame:** Exact last frame of Clip A
- **Prompt:** *Smooth studio camera push-in onto the shredded pulled beef brisket, peppered Wyke cheddar, and glistening caramelised onions on a seamless `#110E09` dark background; transition smoothly into a perfectly straight-on exploded vertical column separating all 7 layers with equal clean black gaps: 100% golden top brioche bun, flavoured mayonnaise, iceberg lettuce, caramelised onions, Wyke peppered cheddar, dominant pulled beef brisket mound, 100% matte-black charcoal bottom bun. Hold steady for crisp label leader lines. Strictly no half-and-half split buns, no smash patty, no pickles, no tomatoes, no bacon, no artificial cheese pour, no text.*

### Clip C — Collapse & Final Reveal (`clip-c.mp4`, 3.30 s usable / 83 frames)
- **Start frame:** Exact last frame of Clip B
- **Prompt:** *From the exploded Black Brisket stack on flat `#110E09`, all layers glide smoothly down and close together into the completed Black Brisket burger (solid golden top bun, solid black charcoal bottom bun). Move into a luxury macro close-up highlighting the mahogany shredded pulled brisket, coarse black pepper flecks in Wyke cheddar, and glossy caramelised onions under warm `#D9A441` rim lighting. Trim cleanly at 3.30 s before any unwanted motion or fade-out. Strictly no pouring cheese sauce, no extra toppings, no fade to black, no text.*
