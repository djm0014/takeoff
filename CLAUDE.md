# Plumb (bathroom tools) — notes for Claude

The app is called **DraftThat** (owner, Dec 19–20; the App Store name, draftthat.app); it was Plumb from Dec 12 and the code and docs still say Plumb in places. Icon: the owner's logo (Dec 28), a solid stroke and a dashed bow on orange #C2501A; light, dark and tinted (`public/icons/`, `assets/icon/`).

A phone-first field app for bathroom remodel layout, replacing four separate
tools (Claude artifacts) with one app on a shared job record. The owner is a
remodeling carpenter who tests every change on an iPhone in the field.

Read first: `docs/launch-plan.md` (the 4-week App Store plan, Dec 14: check items off as they ship), `docs/focus.md` (what we're working on now: the basic app first, add-ons parked, Dec 7),
`docs/design-rules.md` (look and behavior rules; **read before any screen change**),
`docs/decisions.md` (what the owner decided and why, newest first; add entries the same day),
`docs/mep-dimensions.md` (the owner's rules for what each MEP trade dimensions on every drawing, Dec 24; read before MEP dimension work),
`docs/details-plan.md` (one drawing for every wall, the vanity zone and shower valve wall details; steps, Dec 22),
`docs/combined-app-plan.md` (goals, scope, milestones),
`docs/backlog.md` (what's left, field-test notes), `README.md` (status).

## Working with the owner

- Plain trade language, no jargon. Measurements always with ″; heights "AFF".
- Explain what changed and what to check on the phone; say plainly what wasn't
  tested (real-phone behavior can't be checked here: iPhone Safari rules,
  keyboard, touch quirks).
- Keep a running list in `docs/backlog.md`: add their field notes there
  (dated, in their words), check items off when they ship.
- Workflow: develop on branch `claude/project-setup-repo-migration-224gw1`,
  push, open a PR to `main` when they want to test; they merge, GitHub Pages
  deploys (djm0014.github.io/takeoff). After a merge, restart the branch from
  `origin/main` before new work. One PR per testable change.
- They prefer moving forward over polishing; park non-blocking issues on the
  backlog.

## Tech

- Vite + TypeScript, no framework (`h()` in `src/lib/dom.ts`). PWA, works
  offline. Hash routes (`src/router.ts`): `#/`, `#/job/:id`, `#/job/:id/parts`, `#/parts`, `#/job/:id/punch`, `#/job/:id/drawings[/P-1|S-1]`, `#/job/:id/plan[/existing|demo|framing|design]`,
  `#/job/:id/wall/:wallId[/existing|demo|framing|design|vanity|tile|zone|valve]`, `#/settings[/title-block|paper|weights|bath|objects]`.
- The iPhone app (Dec 27, `docs/phone-build.md`): Capacitor 8, `capacitor.config.ts` (bundle id `app.draftthat`, iPhone only), the Xcode project in `ios/` (Swift Package Manager; `ios/App/App/public` is the copied build, not kept); `npm run ios` builds with `NATIVE=1` (`__NATIVE__`: no service worker, `dist/legacy` left out) and copies it in; `npm run ios:open` opens Xcode on the Mac. Debug (▶ Run) builds are `app.draftthat.dev`, Release (Archive) `app.draftthat` (Dec 29). In the app the page runs under the status bar (`env(safe-area-inset-top)` = 59 on the owner's phone, Dec 30); anything at the top when the top bar is hidden (Build) has to leave that room itself. Icon and launch screen in `ios/App/App/Assets.xcassets`, sources in `assets/icon/`.
- `npm test` (Vitest), `npm run build` (tsc + vite), `npm run test:e2e` (tap checks, owner Dec 19: Playwright,
  `e2e/*.spec.ts`, Chromium on an iPhone 13 screen; builds and serves on port 4318; helpers in `e2e/helpers.ts`).
  CI runs all three on every push; `main` deploys. A bug the owner finds by tapping gets a tap check here.
- Browser checks: Playwright + Chromium are preinstalled (`require('playwright')`
  with `NODE_PATH=$(npm root -g)`); use `devices['iPhone 13']` and
  `'iPhone 13 landscape'`, `npx vite preview` on a free port, `p.tap()` for touch.
  Chromium is not Safari: it won't show Safari-only behavior.

## Code map

- `src/data/model.ts` — the shared job record (job, survey, rooms, walls,
  items). All lengths are inches. `SCHEMA_VERSION` + `MIGRATIONS` for shape
  changes (optional new fields need no migration).
- `src/data/projects.ts` — projects (owner, Dec 12): jobs in the same house; `Job.project` {id, name} kept on each job; `homeEntries` groups Home; sheet `screens/projectSheet.ts` (add, move, take out, rename).
- `src/data/backup.ts` — Back up all jobs (owner, Dec 13): one file, every job + phone settings (`BACKUP_KEYS`), restore (newer copy wins), reminder after 7 days; screen part `screens/backup.ts` (☰ menu row, Home card and buttons).
- `src/data/storage.ts` — the only place that touches IndexedDB (Stage 2 sync
  swaps this). Reads wait for saves in progress. `jobfile.ts` export/import.
- `src/lib/` — `buildHistory.ts` (going into Build adds a history step: the phone's swipe back leaves Build and stays, owner Dec 12), `undo.ts` (Undo/Redo in Build: every save noted, restored in place), `inches.ts` (parse `59 1/2`, `4' 11"`; format to 1/16″),
  `keypad.ts` (the app's own number pad; fields opt in with `keypadAttrs()`),
  `autosave.ts`, `shareFile.ts` (Jan 2: sending a file, `shareFile`: in the iPhone app written to the cache with `@capacitor/filesystem` and shared with `@capacitor/share`; on the web the browser's share sheet or a download; the PDF, backups and `downloadText` all go through it; `inApp`), `dom.ts` (`doneButton`: the one way a sheet closes, owner Dec 12; `setToastHost`: a screen can take `toast` messages itself, the floor plan's tool row in Build, Dec 19), `theme.ts`.
- `src/plan/` — floor plan: `geometry.ts` (walk-the-room → walls, local
  frames), `items.ts` (door, window, tub, shower, toilet, vanity), `checks.ts`,
  `framing.ts`, `draw.ts`, `room.ts` (editing walls), `rules.ts` (numbers tied
  to Key Dimensions rows), `points.ts` (MEP points: mechanical (exhaust fan in the ceiling, register), electrical, plumbing (flange,
  drains, supplies, valve, head); the MEP button switches each trade on or off, off by default (Dec 24); item type 'point', stay when a fixture
  is demoed), `toTile.ts` (a wall measured to tile at one or both ends: `Wall.toTile`, the length adds the tile, thickness from Bath settings; choice `screens/toTileChoice.ts`, owner Dec 12), `switchLegs.ts` (owner Dec 11: overhead lights `ceilingLight`/`recessed`/`pendant` are ceiling points; a switch's `props.controls` lists what it turns on, drawn as curved dashed lines with Electrical on and on P-4; Turns on in the switch's sheet), `valveSpots`/`moveValve` in `points.ts` (a tub's or shower's valve and head on its back wall or an end wall, owner Dec 11), `outline` in `items.ts` (a vanity's top past the cabinet, `props.topSide`/`topFront`, ½″ and 1″; clearances measure to it, Dec 11), `wetTile.ts` (tile as found around an existing tub or shower on the Existing elevations: 4″ grid, rim/floor to `props.exTileTop` (72″), Demo tap sets `props.exTileOut`; owner Dec 11; `wetTileOn(…, design)`: the design's tile, new around a new tub/shower or tile coming out drawn in its look `TILE_LOOKS` (`props.newTileLook`, subway to start) to `props.newTileTop` (ceiling to start), set in the wall screen's Tile sheet (`tileSheet` in `existingTab.ts`, tap the tile); `wetFixturesSvg` (Dec 21: a tub or shower on the next wall seen from the side where it meets this wall, `endWall` in `points.ts`; the trim at its points, `placed` for drawings other than `drawExisting`) and `wetTileSvg` in `elevation.ts` draws it for the wall views and under the vanity builder's drawing (`ElevOpts.under`), Dec 18), `demo.ts` (demolition list from the Demo view's marks; tile out = gut to the studs over the tiled area, `tileDemoLines` in `wetTile.ts`, Dec 14), `bulkheads.ts` (owner, Dec 17: item type 'bulkhead' tied to a wall, `elevation` = bottom AFF, `props.full`/`props.across` refit by `fitBulkheads`; or an outline `props.shape` (corners along its wall from `position`, out), drawn on the plan with a crosshair (`squareFrom`/`closeOutline`/`outlineOnWall`; the floor plan's `startOutline`, `outlineAim` under the finger for a tap, 64px above once it drags, snaps walls/corners first, `aimSvg` lines to the walls via `toFace` in `measure.ts`, lift to set, Dec 19); dashed on the plan, the ceiling steps down on every wall it meets (`bulkheadsOn`/`drawBulkheads`; on elevations solid and drawn last, the tile stopping at its bottom, `bulkheadLayer` in `elevation.ts`, Dec 18), checks; not in Framing), `valveZone.ts` (the shower/tub valve wall detail, owner Dec 24, details-plan step 6: `valveZone` the tub's or shower's width on the wall with its valve (a tub's end wall: its depth), `valveSet` the placed valve, head, handheld, spout or their usual spots (`typical`), `drawValveZone` the one drawing over it with Plumbing on; route `valve` = `existingTab` in zone mode `{ zone: 'valve' }`, rough-in table From left / AFF / Off the valve; opened by tapping the valve trim (`data-valve`) or the tile card's button; `zoneFrame` in `vanityZone.ts` the clip, heights column and break lines both share), `mepDims.ts` (owner, Dec 24, `docs/mep-dimensions.md`: with Dims and a trade on, `drawExisting` dimensions only that trade: `mepDims` its heights, master centerlines from their tape points and runs off them, each run with the AFF it's drawn at (`Chain.at`); Dec 30, the owner's pick B: `mepAtThing` in `elevation.ts` draws them at the things (a point's spot off its ℄ at its height, the ℄'s tape run 6″ above its things, heights up from the floor beside each point, things on one line on one run), nothing up the left or under the floor; Tags (`mepTags`, the MEP button's fourth switch on the wall screens, localStorage `mepTags`; Dec 31) are boxes saying where each thing goes the way a lead would (`MepDims.says` built in `mepDims`: "Drain is 19″ AFF / and on the sink ℄", the supplies as a pair, each ℄'s own from its tape point), placed by `tagBoxes` in `elevation.ts` at the first clear spot around the thing, over the drawing, wrapped to fit (a detail's `zoneFrame` draws them over its cutoff); the toilet's ℄ and flange one box; MEP off, 'all' and `mepDims: false` (a detail's sheet) keep the wall's own), `mepPlan.ts` (Dec 25: the floor plan's MEP dimensions in `drawPlan`: `planXY` X and Y square to wall 1 to the nearer finished face (`rayToFace` on `room.inner`), lights in a line spaced; `nearestRef` outlets/switches to a corner, casing or vanity side; the note "MEP dimensions to finished wall"), `sideStops.ts` (`wallObstacles`: what's on a wall each side of a thing, where the vanity zone stops; `sinkSides`: what the sink's 15″ measures to, the corner or a tub, shower or vanity nearer, read into the vanity settings as `sidel`/`sider` by `readVanity`, Dec 24), `sections.ts` (owner, Dec 17: `JobDoc.sections` cuts {wallId, at, look}; `cutLine` square off the wall to the far wall, `drawSection` what it cuts solid (walls between a 4″ `FLOOR_THICK` floor and a 4″ `CEILING_THICK` ceiling, openings, bulkheads; fixtures it crosses drawn as seen, light) and past the cut in light lines (facing walls via `drawExisting`, side fixtures, bulkheads; nearest in front), Existing and Design, `sectionMarks` on the plan (the line only through the wall at each end, `SECTION_STUB` 6″ into the room, Dec 18); + → Drawings → Section cut, its sheet `sec:id` in the floor plan; sheets S-n in `drawings/sheets.ts` (two per cut: Existing, Design; `sectionId` `id:existing|design`), no notes on them yet), `items.ts` `curbRun` + `curb.ts` (Dec 25: a shower's curb along part of its front, `props.curbAt`/`curbW`, full width to start; `curbOpening`/`fitCurb` the gap a pony wall leaves; the glass stands on the run, `endSpan` adds the curb only at an end it reaches), `items.ts` `CURB_DEEP`/`curbOut`/`reach` (Dec 24: a shower's depth is its pan, wall to curb; the curb is past it, in `span`; saved jobs moved by schema 2), `endSpan` in `points.ts` (a tub or shower along its end wall, out past the curb), `library.ts` (the object library, owner Dec 18: `LIBRARY` entries with standard `sizes` and `top`/`front`/`side` views from the item's numbers, `libraryView`; Settings → Objects `#/settings/objects`, `renderObjects`; `restyle` maps its classes for each view: the plan's fixtures (`fixtureSymbol` in `draw.ts`), the elevations' fronts (`drawExisting`), the sections' fixtures (side or front as seen) draw from it; the vanity builder's vanity, toilet and mirror (`lib` in `vanity/draw.ts`; `props` splash, faucets, faucetBase/Top, seat/tank); the vanity builder's own things (owner, Dec 19: `from: 'vanity'`, `pedestal-sink`, `vanity-light`, `sconce`, `storage-cabinet`; the vanity entry draws `props.sink` under/vessel/ped, `sinkAt`, `faucetWall`; `vanityProps` in `vanity/draw.ts`, kept on the plan's vanity by `writeVanity`, filled in for older jobs by `syncVanityLooks` in `vanity/extras.ts`; `vanityExtras` gives the mirror/cabinet, light, sconces and built-in cabinet as items for sections); the shower's entry and glass (owner, Dec 21: `props.curb` curb/curbless, `props.glass` hinged/sliding/none, `props.doorSide`; `showerSetup`, `GLASS`; plan swing, wall glass, section edge; Dec 27: one enclosure picked from pictures in the shower's card (`glassRow`/`glassPic` in `floorPlan.ts`), `SHOWER_GLASS` none/panel/door/hinged/sliding/pony, `props.glassTop` one top, `props.doorW`; with a shower across a pony its glass decides the pony's, `ponyShower`/`ponyTopOf` in `ponyCap.ts`); shower and tub trim (owner, Dec 21: `from: 'trim'`, `valve-trim`, `shower-head`, `handheld`, `tub-spout`; `trimItem` makes one from a plumbing point, `TRIM` sizes; drawn on the wall views by `drawExisting` at the points, MEP off as the thing, Plumbing on under the point, or where `defaultPoints` would put them when a tub/shower has none placed); `faucet` square, 1″ thick; doors and windows keep their own plan/wall drawing; standard heights `EXISTING` in `standards.ts`), `pick.ts` (owner, Dec 18: what a tap on the plan meant: `pick` the nearest thing within `PICK_PX`, inside a fixture = it, a bulkhead by its outline, walls give way a little; `close` when two are about as near → the floor plan's "Which one?" menu `askWhich`), `measure.ts` (Measure on the plan, owner Dec 15: snap to corners, wall faces, fixture edges; square off a wall face; stud to stud; the floor plan's Measure button; Dec 20: aimed with the bulkhead's crosshair (`measureAimAt`, `mAim`, live line from the first spot), its words and length in the top row (`paintMeasureBar`, the bar under the drawing only sideways), one finger aims instead of panning (`panZoom` `oneFinger`); dragging a fixture or point in Build shows `paintDragDims`, dashed dimensions to its wall's corners and the numbers in the top row), `pointDetail.ts` (Simple / Detailed points, the owner's lists, Dec 9; sheet part `screens/pointDetails.ts` on the plan, wall and vanity sheets), `readout.ts` (under the plan outside Build, owner Dec 9: tiles + Walls / In the room / MEP rows, read only; sizes one way), `wallNames.ts` (wall names from what's on it, or `Wall.name` typed in the wall's sheet; owner Dec 9), `icons.ts` (card icons), `changes.ts` (design vs existing points: move,
  new, cap, no change within 1″; a new vanity uses the vanity tab's solve),
  `elevation.ts` (a wall as found), `walk.ts` (walking the room on the drawing:
  plain lines, Left/Right arrows at the last wall's end, ✓ Close when one wall
  gets back to the start), `place.ts` (a new fixture's first open spot; `placeAt`/`nearestWall`: pick the thing, then tap the wall, owner Dec 7: it goes where the wall was tapped, tight to a corner within 12″; `fitsWallToWall`: a tub or shower fills a wall with inside corners at both ends, 48–72″ (shower 30–72″), owner Dec 8; the floor plan's `startPlacing` lights the walls, "Tub: tap the wall it's on" under the drawing, Build on).
  `screens/roomSketch.ts`: Draw the room full screen (finger strokes snap
  straight, number pad for each length, Undo, ✓ Close); `Room.startHeading`
  keeps wall 1's drawn direction (geometry starts from it); `rotateRoom` in `plan/room.ts`
  turns the plan 90° (heading + plan-pinned notes; owner, Dec 7). `addPartition` splits a wall into
  five real walls (back, side, end, side, back; owner Dec 9), from the + grid (Partition, tap the wall; `partitionSpot`) or the wall's sheet in Build; `findPartition`/`setPartition`/`removePartition` change or take it out (Dec 11); a pony wall (Dec 25): `Wall.height` on its sides and end, Height in the card, `ponyOf` → `drawExisting` draws the whole back wall corner to corner (the pony end on, the other back wall light via `noFace`, `ponyBeside`), its sides only as tall, sections stop at it (a cut through it) and show it only as tall past the cut (the back wall behind above it, `ponyBeside: false`), the plan draws it lighter (`.wall.pony`) with "Pony 48″" past its end; its cap and glass (Dec 27, `src/plan/ponyCap.ts`: `Wall.cap` tile/stone, `Wall.glassTop` AFF on its sides and end, `ponyTop`, Cap / Glass on top in the partition's card; `ponyTopSvg` in `elevation.ts` on its sides and end on beside the back wall, `ponyTipEnds` in `room.ts` where the cap runs past; plan `pony-cap`/`pony-glass`; sections `sc-glass`); `minorWall`
  (under 8″, nothing on it: a partition's end) is left out of the Elevations row and the sheets.
- `src/vanity/` — the vanity's numbers and rules (the old Vanity Wall Solver's logic; drawn by the one wall drawing,
  `drawExisting`, since Dec 24): `settings.ts`, `solve.ts` (checks, quick fixes, schedule), `bind.ts` (record ↔
  settings), `draw.ts` (only `vanityProps`, the vanity's look kept on the plan's vanity, and the `ElevMep` type; the
  old builder's elevation drawing retired, details-plan step 7), `objects.ts` (the vanity's pieces and their fields,
  used by the zone's cards `objSheet.ts`), `wallItems.ts` (`devicePlate`: outlets, switches, light boxes drawn as the
  device when MEP is off, on all four wall views, points when Electrical is on (owner, Dec 5); things added on the
  elevation: outlets and switches as the plan's points, accessories as item type 'accessory' (not drawn on the plan);
  centering between two lines), `pics.ts` (owner, Dec 30: the vanity picked from pictures, `D.kind` floor/float/wall/ped via `vanityKind`/`setVanityKind` (a wall sink or pedestal is sink 'ped'; older walls read from the sink), `D.sink` under/dropin/vessel; `kindPic`/`sinkPic`; settings field types `pics` and `note`, drawn by `vanityPics` in `objSheet.ts` and the floor plan's `vanityPicsRow`; a floating vanity set by its top `ctr`, `fbox` 23″, rails `frail`/`fbrail`, `floatBottom`; `solve` `R.kind`/`R.hung` (bottom, blocking band, open back), schedule rows "(min.; follow the manufacturer's mounting instructions)"; on the plan's vanity `props.mount`/`boxHigh`/`blockLo`/`blockHi` and `height` = the counter, read back by `readVanity`; `library.ts` `floatBottom`, entries `floating-vanity`, `wall-sink`; `wallFraming.ts` blocking (min.)), `drag.ts` (dragging the vanity's pieces in the zone; overrides `mx`, `lx`, `recx`,
  blank = the rule; sconces as a pair, height and gap), `extras.ts`, `zoneChecks.ts`.
- `src/tile/` — tile and niche (the old Niche Rough-In Planner): `settings.ts`
  (answers, old S and IN merged), `solve.ts` (layout, options, cuts, sheets,
  framing), `draw.ts` (tile/framing elevations, sheets A-1 and A-2, exact SVG
  text of the old tool), `fields.ts` (setup steps), `bind.ts` (record ↔ settings),
  `looks.ts` (auto mode: named looks searched under the rules in `docs/tile-looks.md`),
  `group.ts` (shower/tub wall groups: end walls follow the back wall's tile and
  courses, stop past the tub), `count.ts` (tile counted from a layout).
- `src/survey/` — site survey: `survey.ts` (old tool's fields, flags, fan
  size, report, ported as is), `bind.ts` (record ↔ answers).
- `src/takeoff/` — takeoffs (plan and owner's rules in `docs/takeoffs.md`):
  `sheets.ts` (old sheet goods calculator, ported as is), `takeoff.ts` (surfaces,
  board, drywall, Kerdi, Ardex, prices from the record; framing left off on
  purpose), `prices.ts` (owner's prices, localStorage), `tile.ts` (tile, thinset, grout,
  niche parts; tile counted by `src/tile/count.ts`).
- `src/parts/` — parts to order (owner, Nov 30): `parts.ts` (a part, Order
  today / Can wait / Ordered, store search links for Home Depot, Lowe's,
  Amazon), `running.ts` (the running list, not tied to a job, kept in
  localStorage), `reminder.ts` (end-of-day reminder as a calendar .ics alert).
  A job's list is `JobDoc.parts`. Screen: `screens/partsScreen.ts`
  (`#/job/:id/parts`, `#/parts` for the running list). `punch.ts` (a job's
  punch list, `JobDoc.punch`, screen `screens/punchScreen.ts`,
  `#/job/:id/punch`). `quick.ts` hands an item typed in the shortcuts menu to
  its list's screen, which adds it as it opens (so the screen you left saves
  first and can't write over it).
- `src/settings/titleBlock.ts` — the title block (owner, Dec 11), kept on the phone (localStorage `titleBlock`): style None / Simple / Strip / Band (Simple to start), lines in groups (company, job, sheet) on/off and ordered, logo (small PNG data URL), lines of your own; `page.ts` draws it and `fitOf` gives the drawing the room it leaves. Screens: `screens/settingsScreen.ts` (Settings from the ☰ menu; Title block with a live sample sheet). `src/settings/bath.ts`: Bath settings (`#/settings/bath`, owner Dec 12: existing tile thickness; My numbers (`settings/myNumbers.ts`, Dec 13): the plan checks' numbers yours or off, `planRules()` read by `plan/checks.ts`; Default or your named set (`use`); starting heights `START_HEIGHTS`/`startOf()` read by `TYPICAL` in `plan/points.ts`, the plan's and walls' new points, `POINT_AFF`, and a new vanity wall in `vanity/bind.ts` (Dec 14); Kitchen settings later). `src/settings/tileBuilder.ts`: the tile builder behind Settings → Testing → Tile builder (preview), off to start (owner, Dec 18): off, tub/shower walls open on the wall with placeholder tile and the tile builder's buttons and sheets are hidden. `src/settings/doors.ts`: Doors (owner, Dec 15): casings Show/Hide and a new door's casing width (localStorage `doorSettings`); a door's own `props.casing`, `casingOf`/`casingShown` in `plan/items.ts`, drawn by `draw.ts` and `elevation.ts`, checked in `checks.ts`. `src/settings/paper.ts`: paper size (8½×11, 11×17, 18×24, 24×36) and Standard scale / To fit (localStorage `paper`); the Drawings screen's picker changes them for one set (`paperFor`). `src/settings/lineWeights.ts`: Heavy / Medium / Light pens in mm (localStorage `lineWeights`), set on the page as `--lw-h/-m/-l`; the `.ppage` rules in `app.css` map each line class to a pen, every stroke on paper non-scaling; plans get `wall-edge` (the walls' faces, paper only); `drawings/testSheet.ts` makes the test sheet PDF.
- `src/drawings/sheets.ts` — the job's sheets (P-1 plan without points, P-2
  existing and demo, P-3 plumbing, P-4 electrical, P-5 framing; E-n existing,
  vanity and tile elevations; D-n details, the vanity zone of each vanity wall and the valve wall of each tub or shower, Dec 24), made live from the record; `JobDoc.sheetsOff`
  leaves sheets out of the set (by `sheetKey`); empty sheets (`Sheet.empty`: no plumbing / electrical points) start out,
  `JobDoc.sheetsOn` puts them back (`inSet`/`setInSet`, Dec 8); `fitSheet` picks
  the scale and page turn for 8½×11. Screen `screens/drawingsScreen.ts` (on Screen, wall/detail/section sheets get `plan-svg` for the wall screens' even lines, Dec 31): list,
  one sheet (Screen / Paper). `page.ts` lays a sheet on an 8½×11 page as one
  SVG (landscape turned); `pdf.ts` makes the PDF on the phone (computed styles
  inlined, each page a 200 dpi JPEG) for the share sheet. iPhone won't open the
  print screen from a home-screen app: print through the share sheet.
  `notes.ts`: notes on the drawings (`JobDoc.drawNotes`), numbered bubbles
  pinned to the plan (room inches) or a wall (along it, AFF); resolve and
  archive like the punch list; shown on sheets, the floor plan and wall
  screens; N-1 notes page. `src/lib/panzoom.ts`: the app's own pinch, drag and
  double-tap zoom (viewBox; a tap's action runs on its click).
- Getting around (owner, Dec 12; design rules 11): Home is the Jobs list, the house on every other top bar goes there; back goes to the screen above (the floor plan and walls sit under the job home); the phone's swipe is the last screen.
- `src/screens/shortcuts.ts` — the shortcuts button (bolt) in every top bar
  (`shell.ts`): Job home and the lists, each with + (lists only, owner Dec 12). `src/screens/menu.ts` — the ☰ menu, last in every top bar: a panel from the left with Home, this job's screens, recent jobs, the running list, Settings, light or dark, account (greyed until sync).
- UI words (owner, Nov 30): "Existing Conditions" only on the job home's Job
  Planning Progress; "Existing" everywhere else; "Tile Layout and Planning",
  "Vanity Wall Layout", "Drawings"; the wall screen's tab is "Tile" (Dec 1). Icons in `src/plan/icons.ts`.
- `src/screens/` — `jobs` (Home, owner Dec 12: Order today across jobs, running list, job cards most recent first with a small plan and punch/parts counts), `newJob` (New job sheet: name, Length and Width → "Build it", or draw by hand; owner, Dec 7), `jobHome` (built around the floor plan, Dec 7: plan drawing with Existing/Demo/Design, "What's in the room now?" on an empty room, Elevations row of every wall, Drawings, punch list and parts, Add-ons greyed but tappable, job details; shows only, the builders edit), `handoff` (job home or New job → floor plan once: draw by hand, or add a thing in Build with its sheet open), `feetInches` (the ft/in field; `lengthField`: a length in one field, 8′ 5 1/2, read back under it, "tap ft" under 2′), `jobSteps` (the old Job Planning Progress, no longer on the job home), `takeoffScreen` (`#/job/:id/takeoff`), `surveyScreen` (`#/job/:id/survey`), `jobSummary` (open checks on the job page), `floorPlan`, `wallScreen` (tabs; route
  `#/job/:id/wall/:wallId/(existing|demo|framing|vanity|tile)`; the plan's bottom bar Existing / Demo / Framing / Design, the wall name, "Wall N of M" and size in the top bar with a small key plan `plan/keyPlan.ts` that opens big to pick a wall, wall arrows at the screen edges, the vanity checks in one line under the drawing; Design = the vanity, the tile on a tub/shower/tiled wall (a wall tiled part way, `tile/group.ts` `partialTile`, shows whole with the tile run shaded, tap → tile), else `#/…/design`: `existingTab` showing what stays (read only) plus new things added there (owner, Dec 7); the vanity's tool row has Tile), `existingTab` (one frame for Existing, Demo and Framing (design rule 1): Existing = tap for numbers, Build + add grid for what's there, door head and window sill/head; Demo = Build taps mark what comes out, tap the wall for gut/comes out; Framing from `plan/wallFraming.ts`, its unused tools greyed; all on `elevFrame`/`wallFace` in `plan/elevation.ts`, the vanity's compact drawing too; `scripts/check-wall-views.cjs` checks the four line up; `wallFit.ts`: Size in landscape zooms to the wall face, kept for the session; `plan/wallDrag.ts`: drag on the elevation in Build (wall-hung both ways, floor-plan things side to side once unlocked in the sheet)),
  `wallTab` (`defaultTab`: which view a wall opens on; a vanity wall opens on the wall itself, drawn by `drawExisting` with `vanityExtras`, tap the vanity → its zone detail (Dec 22, `docs/details-plan.md` steps 1–2: `plan/vanityZone.ts` `vanityZone` out to the nearest thing each side or `ZONE_REACH` 24″, `drawVanityZone` the one drawing over the zone with the wall views' Dims (`ExistingOpts.zone`, `lines`); route `zone` = `existingTab` in zone mode (`renderExistingTab(c, 'design', { zone: true })`, design rule 14): Build's layout locked, Edit (lock) unlocks building there, Wall back, Dims (`zoneDims`, on; Level lines `zoneLines`, Plumb lines `zonePlumb`) in the bar; the vanity and its own things open their cards there, `vanity/objSheet.ts` the vanity builder's fields (`objOfExtra`, `objSheetBody`, Link/Center, `setupBody` questions, `settingsBody` all settings; step 3b, Dec 22), locked read only with Edit; the vanity and toilet slide with no Unlock, the vanity's card types its spot; `vanity/zoneChecks.ts` the vanity's checks plus the plan's on the vanity and toilet, under the zone with the rough-in schedule; the old vanity builder screen is gone, `#/…/vanity` opens the zone; the zone's + adds only the vanity's pieces (mirror, medicine cabinet, light bar, sconces, vanity and wall outlets, step 3c), the picked thing outlined (`zoneActive`, `ExistingOpts.active` takes several ids); `drawExisting` draws the vanity's outlets (`vanityOutletPoints`)); with the tile builder off, every wall but a vanity wall opens on the wall itself; on, a tub/shower wall opens on the tile layout once it's set up, Dec 18), `tileTab`, `shell`, `pullPanel` (the panel along the bottom, upright, viewing and Build: low / half, drag, flick, tap; the plan and the wall screens, Dec 16–17; `mirrorLine` copies a screen's status line into its top line), `buildRow.ts` (one Build for every screen, design rule 13, owner Dec 20: `buildRow` the top row in Build (a tool's words and buttons, messages via `takeMessages`), `buildCard` a card's name with Undo and Done in that row, one height, the drawing fitted above it; used by the floor plan, the wall screens and the vanity layout; tap checks `e2e/build-cards.spec.ts`, `e2e/wall-build.spec.ts`), `measureTool.ts` (Measure for every Build screen, Dec 20: the screen gives `targets` (the plan's `measureTargets`, a wall's `elevationTargets` in `plan/measure.ts`), axes and label size; it does the crosshair (`crosshairSvg`, also the bulkhead outline's and a dragged ceiling point's), Square/Free, the top-row words, `monoDrawing`; `MEASURE_SNAP_PX`, `AIM_ABOVE_PX`), `buildRail` (one Build for all three: view header, landscape tool column (Exit first), + at its bottom, Undo tools; Dec 15: `buildBar` the upright Build bar Undo · Redo · Dims · MEP · More · +, `popMenu`, `openSwitches` (Dec 24, design rule 15: on/off switches widening out of their button, open until a tap outside), `mepTool` Mechanical/Electrical/Plumbing each on or off (`MepOn`, `mepHas`/`mepTrades` in `plan/points.ts`; `planMep:` keeps a comma list) with `mepShows`, `moreMenu`, `mirrorBtn`); the wall screens' Dims: Dims · Level lines · Plumb lines (`ExistingOpts.plumbLines`, `ex-plumb`).
- `src/data/defaults.ts` — numbers still at a default (`Item.defaults`, owner Dec 5): "default" ✓ in sheets (`screens/defaultMark.ts`), badge on drawings; typing or ✓ accepts; missing = accepted.
- `src/data/keyDimensions.ts` — mirror of `docs/key-dimensions.xlsx`.
- `public/legacy/` — the old tools, unchanged, served for comparison.
  Never edit them.

## Rules and decisions

- **A measurement lives in one place.** Screens read and write through the
  record (e.g. the vanity's width/place is the floor plan's vanity item; wall
  width comes from the floor plan; studs/finish live on the Wall).
- **Match the old tools first.** Each rebuilt screen is checked against the
  old tool's recorded output: `scripts/record-*-fixtures.cjs` drive the old
  tool in a browser and write `tests/fixtures/*.json`; tests require the new
  code to give the same checks and numbers. Differences are bugs unless
  deliberate and noted. Port logic as is first; improve after.
- **Rooms are walked** (on the drawing since Dec 2: type a length, tap the turn arrow): walls in the order walked from a starting corner,
  each with a length and a turn (±90° or any angle up to 135°); wall 1 runs the
  way it was drawn (`Room.startHeading`, 0 = up for older rooms). Bump-ins/alcoves are just walls. Positions along a wall are from
  its **left corner as faced from inside**; `v` is into the room.
- Existing → demo → design (plan in `docs/combined-app-plan.md`): points are
  recorded in Existing; the design ties into the ones that stay; 1″ = no change.
- **Build is building; the rest is viewing** (owner, Dec 3). Viewing: pan
  (one finger, once zoomed), pinch, double tap, taps show numbers read-only
  (`.viewing` sheets), no +, no drags, Demo marks need Build. Build: drags, +,
  snaps, edit sheets. Floor plan and vanity wall alike; zoom is kept across
  redraws (`panZoom` `start`/`onChange`).
- Floor plan: Existing / Demo / Framing / Design views (Design hides what
  comes out; Demo: tap to mark what
  comes out, walls gut/remove, floor/ceiling, cap points; no dragging); build mode (hides job bar
  and tabs, manual exit); Dims toggle; pinned drawing (side by side in
  landscape); views in a bar at the bottom; + on the drawing opens the add
  grid; tap an item, point or wall to pull its fields up in a sheet (no pad); cards fold to one line (Finish buttons, or tap the wall
  number or item icon); tap-and-slide drags along the wall.
- Number entry: the app's keypad (digits, eighths/16ths, ft, Next, nudges
  ±1″ ±1/8″) on touch screens; the phone keyboard stays down.
- iPhone Safari: focus a field only inside the tap's own event handler;
  never redraw the SVG under a finger on pointerdown; stray clicks after a tap
  are swallowed.
- Vanity wall: no section view, no Presentation view (by request). Presentation is black on white.
- Tile tab: wall width is stud to stud (floor plan length + 1/2″ each corner),
  read-only; the tub comes from the floor plan (end walls see the tub's end);
  build-up is written as the wall's finish thickness. Drawing tests compare
  sha1 fingerprints of the old tool's SVG text (`record-niche-fixtures.cjs`).
- Colors/fonts match the old tools (`src/styles/app.css`, Barlow, light/dark).

## Milestones

1. Foundation — done (custom domain still open).
2. Floor plan — done, in field testing.
3. Vanity wall — built, in field testing.
4. Tile and niche — built, in field testing (furring/tub-fit rules still open).
5. Survey and job home — built, in field testing (Sheets card still open). 6. Switch over — done, no import needed (see
   `docs/legacy-tools.md`); version shown on the jobs screen. 7. Takeoffs — 7a and 7b built (board, drywall, waterproofing, tile, setting materials, prices). 8. Sync and accounts.

Future, planned with the owner: a 3D / AR presentation view (three.js, AR Quick
Look via USDZ) between Survey and Takeoffs, and an App Store app later by
wrapping this code with Capacitor (no rewrite). Details in `docs/backlog.md`
under "3D and presentation".
