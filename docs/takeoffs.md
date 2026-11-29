# Takeoffs (Milestone 7)

Plan agreed with the owner, Nov 29, 2026. The takeoff measures nothing new: it
reads the job record (floor plan, survey, vanity and tile tabs) and turns it
into a materials list with prices.

## How it works

- **Every number comes from the record.** Wall lengths, ceiling height, the tub
  or shower and where it sits, doors and windows, tile layouts.
- **Rounded up to how you buy it.** Sheets, boxes, bags, kits, rolls.
- **Each line shows its math.** Tap a line: "Wall 1, 60″ × 81″ above the tub,
  6 sheets (2 reused offcuts)". Links back to the wall or the floor plan.
- **Nothing guessed silently.** Missing information shows as a line to finish,
  or uses a default marked "assumed".
- **Settings per job** (board, drywall sheet, Ardex height, ceiling) and
  **prices** kept on the phone for every job.
- **Hand overrides** (later, 7d): change any quantity, marked with why and
  when. Built together with overriding checks (backlog, Nov 29).

## The owner's answers (Nov 29, 2026)

1. **Board and tile matter most.** "we typically use a water resistant board
   material on tiled walls. we can separate those into names based on the
   generic product used and their dimensions":
   - Durock 60″ × 36″
   - DensShield 32″ × 60″
   - Other 48″ × 96″
2. **Waterproofing:** "typically use a Kerdi branded shower pan, curb and seam
   banding. the waterproofing is then applied and uses Ardex 8+9 sealing system
   with 2 coats up 4′ on the wall. but that height can be adjusted"
3. **Prices:** "I do want prices to see how it works"
4. **Drywall:** "all walls not around the shower or tub will be drywall"
5. **Framing is left off for now:** "we rarely build new walls from scratch in
   the small bathrooms and figure studs and blocking as we go. so for now, we
   may need to leave framing off until I can figure out something reliable for
   estimating what is needed."

## What counts as what (first version)

- **Wet walls** (water-resistant board): the part of each wall around the tub
  or shower. On the tub or shower's own wall, its length along the wall; on an
  end wall of an alcove, its depth from the corner. Board runs from the tub
  rim (or the shower pan) to the ceiling.
- **Drywall:** the rest of every wall, floor to ceiling. Ceiling drywall is a
  setting (off by default: often kept in a small bath remodel).
- **Sheet layout:** the old Sheet goods takeoff calculator, ported as is and
  checked against it: sheets laid with the long edge across the studs, end
  joints on studs at 16″ on center, joints staggered a bay, offcuts reused when
  they span two bays, last course ripped. **Changed from the old tool
  (Nov 29):** a wall section no longer than a sheet gets one piece per course,
  corner to corner with no joint, and those pieces share sheets between walls
  (a 60″ Durock sheet gives two 30″ tub-end pieces). The old rule kept only
  offcuts that spanned two stud bays, which put a whole sheet on every course
  of a 30″ tub end (10 sheets for a 5′ tub alcove instead of 6).
  Doors and windows aren't deducted (their offcuts go to headers and returns).
- **Kerdi shower pan and curb:** one each per shower, sized from the shower in
  the floor plan.
- **Kerdi-Band:** board seams and inside corners on the wet walls, the tub or
  pan to wall seam; rounded up to rolls.
- **Ardex 8+9:** the wet walls, 2 coats, from the tub rim or pan up to the set
  height (48″ to start); rounded up to kits by the coverage you set.
- **Prices:** sample prices to start, clearly marked; set your own once and
  every job uses them.

## Build order

- **7a. Built (Nov 29).** Port the sheet goods calculator (tested against the old one). Board,
  drywall, Kerdi, Ardex and prices from the record. Takeoffs screen.
- **7b.** Tile and setting materials from the tile layouts: tile by count
  (full tiles plus cuts) and boxes, thinset, grout, edge trim, niche parts.
- **7c.** Vanity, fixture and electrical counts (framing left off, see above).
- **7d.** Hand overrides for quantities and checks; shopping list; share as
  text; later a spreadsheet file.

## Open

- Ardex height: measured above the tub rim / shower pan, or above the floor?
  (Built as above the tub or pan; it's a setting.)
- Ardex 8+9 coverage per kit at 2 coats: set from the product sheet.
- Kerdi-Band roll length used (5 m or 10 m).

## Later ideas from building 7a

- Sheet layout drawing for each surface (the old calculator's diagram).
- Offcuts from long walls feeding short ones (now only short pieces are pooled).
- Drywall finishing (mud, tape, corner bead), screws, board tape.
