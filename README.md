# DraftThat (was Plumb)

(Was "Bathroom Tools"; named Plumb by the owner, Dec 12, 2026: "like plum, with a b".)

A phone-first field app for bathroom remodel layout. One shared job record
feeds every screen: measure a wall or place a toilet once, and every tool sees
it. See [docs/combined-app-plan.md](docs/combined-app-plan.md) for goals,
scope and milestones.

## Status

**Lists and shortcuts** (Nov 30, built, in field testing)

- [x] Parts to order per job and a running list not tied to a job; Order today / Can wait / Ordered; Home Depot, Lowe's, Amazon search buttons; end-of-day reminder as a phone calendar alert
- [x] Punch list per job
- [x] Shortcuts button (bolt) on every screen: job home and the lists, with quick add
- [x] Send a list as a text

**Existing → demo → design** (plan in `docs/combined-app-plan.md`)

- [x] Step 1: plumbing and electrical points recorded with each existing fixture (flange, drains, supplies, valve, spout, shower head), plus light box, outlets, switch, handheld on their own; they stay when a fixture comes out
- [x] Step 2: Demo view: tap what comes out (fixtures, walls gutted or removed, floor, ceiling, capped points); demolition list with Copy; the takeoff follows the gutted walls
- [x] Step 3: the design ties into the existing points: a changes list in the Design view (move, new, cap, no change within 1″), arrows on the drawing, a count on the job page
- [x] Step 4: the wall screen's As found tab: the existing elevation with centerlines, its measurements, and this wall's changes; the new vanity compared on the vanity tab's sink centerlines
- [ ] Later: design ties into existing points, changes list · Step 4: existing vanity wall elevation

**Milestone 7 — Takeoffs** (in progress; plan in `docs/takeoffs.md`)

- [x] 7a: Takeoff screen (job page → Takeoff): water-resistant board around the tub or shower (Durock, DensShield or other), drywall everywhere else, Kerdi pan and curb for a shower, Kerdi-Band, Ardex 8+9 up a set height; prices (samples until you set yours, kept on the phone for every job); copy as text. The old sheet goods calculator ported and matched on 17 cases (`tests/fixtures/sheet-scenarios.json`)
- [x] 7b: tile counted from each wall's layout (whole tiles, cuts two to a tile, strips) into boxes; niche sill, shelves, prefab niche; thinset by trowel size; grout by joint volume; board on every tiled wall
- [ ] 7c: vanity, fixtures, electrical · 7d: hand overrides, shopping list. Framing left off for now

**Milestone 6 — Switch over** (done)

- [x] Nothing to import: all testing has been in the new app (owner, Nov 29). The old tools stay under `/legacy/` for reference; the takeoff calculator until Milestone 7
- [x] Version (build time and commit) at the bottom of the jobs screen, to tell whether the phone has the latest update
- [x] Checked with no signal: the app reloads, makes a job and opens every screen offline

**Milestone 5 — Survey and job home** (ready for field testing; Sheets card still open)

- [x] Site survey screen (job page → Site survey): the old Bathroom Site Survey's sections, flags, fan size and copyable report, matching the old tool on 5 recorded surveys (`tests/fixtures/survey-scenarios.json`)
- [x] On the shared record: contractor, homeowner, address and date are the job's; ceiling height is the room's; length and width come from the floor plan once the room is closed (real floor area for an odd-shaped room); toilet rough-in, tub length, drain side and vanity width come from the floor plan's existing fixtures; "Start the floor plan from this size" draws the room
- [x] Job page summary: the room in one line, then the open checks from every screen (survey flags, floor plan checks, each vanity wall's checks, each tile wall's slivers and small cuts), each linked to its screen

**Milestone 4 — Tile and niche** (ready for field testing)

- [x] Shower and tub walls as one group: end walls follow the back wall's tile, style and courses (grout lines wrap the corners) and stop 3″ past the tub or pan (whole wall when under 6″ would be left)

- [x] Tile tab on the wall screen (from the floor plan's wall menu, a tub or shower card, or the job page), next to the Vanity tab
- [x] The old Niche Rough-In Planner's setup questions, best options, fine-tune by whole courses, inside-the-niche choices, rough-in sheet, cuts and Adjust card
- [x] Tile, presentation and framing drawings; sheets A-1 (elevations, niche detail, notes) and A-2 (niche section), downloadable as SVG for 11×17
- [x] Added since the first field test: niche course moves stay put when other answers change ("Back to original size" to undo); move a stud-bay niche left or right one bay; a quick fix that moves the layout line off center to get rid of corner slivers
- [x] Style first: Classic, Balanced, Organic (random-looking), and Simple for a niche bound by studs; the results open on the style's best layout under the rules in `docs/tile-looks.md`; niche shapes square, tall, linear; "Modified" after a change; the style's name on the sheets
- [x] Setup: "How is the niche built?" New blocking, Between existing studs, or a prefabricated niche (Schluter KERDI-BOARD-SN sizes or your own)
- [x] Matches the old tool on 14 walls, down to the exact drawings (`tests/fixtures/niche-scenarios.json`)
- [x] On the shared record: wall width (stud to stud) and ceiling from the floor plan; the tub from the floor plan, including the tub end on each end wall of an alcove; tub height kept on the tub; stud depth and first stud on the wall (shared with the vanity); build-up saved as the wall's finish thickness

**Milestone 3 — Vanity wall** (ready for field testing)

- [x] Wall screen (from the floor plan's wall menu, the vanity's card, or the job page) with the Vanity tab
- [x] The old Vanity Wall Solver's setup questions, checks with quick fixes and undo, rough-in schedule, elevation and presentation drawings (no section, by request)
- [x] Matches the old tool on six vanity walls, including two quick fixes (`tests/fixtures/vanity-scenarios.json`)
- [x] On the shared record: wall width and ceiling from the floor plan; studs, finish and first stud on the wall; the job's preset; the floor plan's toilet and vanity (moving either one moves it on both screens)

**Milestone 2 — Floor plan** (ready for field testing)

- [x] Walk-the-room entry: each wall's length and the turn to the next (90°, or any angle up to 135°); rectangle shortcut
- [x] Room closure check, with which direction is off for square rooms, and "fill in the last two walls"
- [x] Doors, windows, tub, shower, toilet, vanity on any wall; existing / new / remove
- [x] Existing and design views, drag along a wall, clearance checks that work in any room shape
- [x] Checks match the old tool on rectangular rooms (`tests/fixtures/floorplan-scenarios.json`)
- [x] Framing view: studs, blocking, rough-in schedule, framing takeoff (matches the old tool on rectangles; outside corners handled; angled corners flagged to check by hand)

Decisions made in this milestone:

- Bump-ins and alcoves are no longer a separate thing: they are walls in the walk.
- Walls are numbered in the order you walk them, not clockwise from the top.
- Plan dimensions show feet and inches from 24″ up (`4'-9`), plain inches below.

**Milestone 1 — Foundation** (done except the custom domain)

- [x] Vite + TypeScript build, installable on a phone (works with no signal)
- [x] Style file: Barlow fonts, light and dark themes, 44 px tap targets
- [x] Inch input (`59 1/2`, `59-1/2`, `59.5`, `59″`, `4' 11 1/2"`) and 1/16″ formatting
- [x] Shared job record with a version number and upgrade path
- [x] Storage module (IndexedDB on the phone, swappable for sync later)
- [x] Job list: new, open, rename, duplicate, delete, export and import a job file
- [x] Tests run on every push
- [x] Old tools copied in unchanged, served at `/legacy/…` ([docs/legacy-tools.md](docs/legacy-tools.md))
- [x] Key Dimensions table (`src/data/keyDimensions.ts`, from `docs/key-dimensions.xlsx`)
- [x] Colors and fonts match the old tools
- [ ] Custom domain

## Working on it

```sh
npm install
npm run dev        # local server with live reload
npm test           # run the tests once
npm run test:watch # rerun tests on every change
npm run build      # typecheck and build to dist/
```

## Layout

```
src/
  data/      job record (model.ts), storage module, job file export/import
  lib/       shared code: inches, DOM helpers, theme
  screens/   one file per screen
  styles/    the one style file
tests/       automated tests (Vitest)
public/      icons and files served as-is
  legacy/    unchanged copies of the old tools, for comparison
docs/        plan, key dimensions sheet, service sheet, tool ideas
marketing/   contractor landing page (not part of the app build yet)
```

## Rules

- All lengths are stored as inches (numbers). Format with `formatInches`;
  heights with `formatAFF`.
- A measurement lives in exactly one place in the job record.
- Screens read and write jobs only through `jobs()` in `src/data/storage.ts`.
- When the job record's shape changes, bump `SCHEMA_VERSION` and add a step to
  `MIGRATIONS` in `src/data/model.ts`, with a test.

## Releases

Pushes to `main` build, test and publish to GitHub Pages. Tag each release
(`v0.1.0`, …) so a bad update can be rolled back on a job day.
