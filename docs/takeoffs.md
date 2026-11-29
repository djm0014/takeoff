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
- **Ardex 8+9:** the wet walls, 2 coats, from the tub rim or pan up to a set
  height above the floor: **72″ AFF to start** (the code, below). Set lower,
  the takeoff warns. Rounded up to kits by the coverage you set.
- **Prices:** sample prices to start, clearly marked; set your own once and
  every job uses them.

## Build order

- **7a. Built (Nov 29).** Port the sheet goods calculator (tested against the old one). Board,
  drywall, Kerdi, Ardex and prices from the record. Takeoffs screen.
- **7b. Built (Nov 29).** Tile and setting materials from the tile layouts:
  - **Tile counted from the layout,** the same pieces the tile drawing draws
    (checked against it on all 14 recorded walls): whole tiles, cut pieces (two
    to a tile when they fit, like the two ends of a course), and strips for the
    niche frame, bullnose edge and niche returns (niche depth = stud depth).
    Plus breakage (5% to start), then boxes by the square feet on the box
    (10 assumed until set; this job only). Tile price is this job's.
  - **Niche parts:** marble sill, shelves, a prefab niche, one line each.
  - **Thinset:** by the trowel the tile takes (long side up to 8″: 1/4″ × 1/4″,
    95 sq ft a 50 lb bag; up to 16″: 1/4″ × 3/8″, 60; larger: 1/2″ × 1/2″, 40).
  - **Grout:** joint volume (joint length per tile × joint width × tile
    thickness) at 0.065 lb per cubic inch, plus 15%, in 25 lb bags.
  - **Board follows the tile:** a wall with a finished tile layout gets
    water-resistant board wherever it's tiled ("a water resistant board
    material on tiled walls"). Ardex and Kerdi-Band stay on the wet area.
  - Not yet: edge trim (Schluter profiles), floor tile, an accent tile in the
    niche.
- **7c.** Vanity, fixture and electrical counts (framing left off, see above).
- **7d.** Hand overrides for quantities and checks; shopping list; share as
  text; later a spreadsheet file.

## Code (owner's text, Nov 29, 2026)

From a summary of IRC 2024 R702.4 the owner pasted (jaspector.com; not the
code book itself, so confirm against the adopted code):

- Waterproof liner or membrane under all shower floors and on shower walls up
  to at least **72″ above the drain**.
- Shower walls finished with a non-absorbent surface to at least 72″ above the
  drain. Cement board or other non-paper-faced backer behind tile in wet areas;
  no gypsum drywall in shower walls.
- Floor membrane from the drain to at least 3″ above the threshold (the same
  text also says 6″ above the top of the curb: confirm which).
- Flood test: 2″ of water for 24 hours before the walls are covered (bonded
  membranes: after the membrane cures, before tile). Document start, depth,
  end, result.
- Liner clamped to the drain body; curb at least 2″ above the finished shower
  floor; caulk, not grout, at inside corners and floor-to-wall joints.
- Local amendments: some places require 40-mil CPE/PVC liner, exterior-rated
  cement board in humid coastal areas, or an approved product list.

What the app does with it: Ardex up to 72″ AFF by default (72″ above the
drain is close to 72″ AFF; the pan is only a little above the floor), a
warning when set lower, and water-resistant board only on wet walls. The
rest (flood test, curb height, liner height) are checklist items for later.

## Open

- The owner buys the code book (Nov 29): tie these numbers to the real
  section text, and to the edition the local building department adopted.
- Tub with a shower head: treated like a shower (72″). Confirm.
- Ardex 8+9 coverage per kit at 2 coats: set from the product sheet.
- Kerdi-Band roll length used (5 m or 10 m).

## Later ideas from building 7a

- Sheet layout drawing for each surface (the old calculator's diagram).
- Offcuts from long walls feeding short ones (now only short pieces are pooled).
- Drywall finishing (mud, tape, corner bead), screws, board tape.
