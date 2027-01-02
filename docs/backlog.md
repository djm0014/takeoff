# Backlog

Running list of changes to make, from field testing and ideas along the way.
Newest notes at the top of each section. Check items off when they ship.

## What's open, in order (refocused Dec 7, 2026)

The owner paused big new features to refine the basic app: floor plan and
elevations, with demo, the punch list and parts to order. Tile, takeoff,
survey and framing are add-ons. The plan, the core path audit and the fix order
are in **`docs/focus.md`**; read it first. The sections below keep the history
(the owner's words and what shipped).

**1. Core path (fix now, in the order in `focus.md`)**

- [x] New job asks about the room first (Length, Width, "Build it", "More than
  four walls: draw by hand"); the job home redesigned around the plan, with
  Elevations (every wall, "Empty" placeholder) and Add-ons greyed but
  tappable (owner's comments on the mock-up, Dec 7). Built Dec 7.
- [x] Length and width typed in one field each (feet, inches and fractions
  on the app's number pad), owner Dec 7: "we already have the infrastructure
  to allow length and width entry using the app's calculator where you can
  input feet, inches and fractions in one field." New job and the floor
  plan's start. Built Dec 7. (Each wall's own length in the floor plan still
  has separate ft and in boxes.)
- [x] Rotate the plan 90° (owner, Dec 7: "they built it one way from a sketch
  but realize rotating 90° is easier to understand"). Built Dec 7: Room card
  and landscape Build column; turns every view, the job home and the sheets.
  Portrait Build row: with step 4.
- [x] Partition after the fact is still clunky (owner, Dec 9: "I need to use
  it more to figure out what it is. I think just trying to find the add button
  and making it go to the right place."). Idea: Partition in the + add grid,
  pick it, tap the wall where it goes (like a fixture), numbers in the sheet. Built Dec 11: Partition in
  the + grid (Walls), tap the wall where it goes (tight to a tub or shower end
  within 12″, as deep as it, else 30″), its sheet opens on the numbers. Tap
  any of its walls later: From left corner / Into the room / Thickness,
  Update, or Take it out (one wall again, things on the back walls kept).
- [x] Wall numbers crowd on a partition (owner, Dec 9: "the wall labels are
  getting pretty tight together especially on the partition since they are
  technically 3 different elevations"). Idea: no number on the 4 1/2″ end;
  the sides' numbers sit out at the partition's tip. Built Dec 9: no number or
  dimension on the end; the sides' numbers just past the tip, one each side;
  the depth dimensioned once, on the side without a fixture.
- [ ] The Fresh look on every screen (owner, Dec 10: "I want the new look to
  keep going for the rest of the app"). Step 1 built Dec 10: the shared
  pieces (top bar, cards, buttons, fields, chips, tabs, sheets, tool buttons,
  the floating views bar). Dec 10: frosted views bar, Parts and Punch lists,
  wall finder. Next: screen-by-screen touch-ups the owner flags (Survey and
  Takeoff sections, the tile setup).
- [x] Under the plan: the Fresh look readout (owner, Dec 9, from the mockups:
  "the fresh look is pretty slick"). Text views (Existing, Demo, Framing,
  Design), no icons: "I actually like the text ... better than the icons".
  Walls / In the room / MEP switch; wall rows with number tag, name and the
  length at the end of the line. Built Dec 9 (step 1): tiles (Checks, Floor,
  Ceiling or defaults to confirm), the switch, read-only rows that light the
  thing on the plan and open its sheet; wall and fixture editors gone outside
  Build (Room card keeps Add wall, Rotate, Start over, ceiling).
- [x] Wall names (owner, Dec 9: "most people do say 'shower back wall' or
  'window wall' to identify walls with unique characteristics"). Built Dec 9:
  named from what's on it (Tub wall, Tub end wall, Shower back wall, Shower
  side wall, Vanity wall, Toilet wall, Vanity and toilet wall, Door wall,
  Window wall, Partition, else Wall N) until you type your own in the wall's
  sheet in Build; on the readout, wall screen, job home's Elevations and the
  sheet titles, number tags kept. Dec 11: in the takeoff lines and the demo
  list too ("Wall 3 · Toilet wall").
- [x] In the room: key sizes for ordering and parts, written one way (owner,
  Dec 9: "an object gets its length and width. the door gets its width.").
  Built Dec 9 with the readout (`sizeOf`); box ticked Dec 11.
- [x] MEP readout, more detail, no tally (owner, Dec 9: "it is good to know how
  many outlets are double or triple gang vs single gang or GFCI or AFCI. light
  boxes are good to know if they are round or square. does the design call
  for a rocker switch or toggle switch?"). Needs those choices on the points.
  Built Dec 9 from the owner's list ("simple" or "detailed" per point): outlets
  gangs + standard/GFCI/AFCI; switches gangs + toggle/rocker/dimmer/fan timer;
  light boxes round/square + vanity light/sconce/ceiling light; supplies
  1/2″ or 3/8″ + copper/PEX/steel/CPVC; drains 1 1/2″ or 2″; valve stays
  valve; fan CFM + 4″/6″ duct. Not yet on the drawings' labels or the sheets.
- [x] Vanity outlet missing from the MEP readout (owner, Dec 9: "it should be
  identical to a normal outlet as an object. just called a vanity outlet").
  Fixed Dec 9: Simple / Detailed in its sheet, listed under MEP. Dec 11
  (owner: "there is no need to distinguish them from other outlets. those
  names just act as a way finder. they will be whatever type of outlet is
  chosen. we can still have them link so default heights and such can be
  assigned. but they are just outlets."): the vanity, bidet and wall outlets
  are all listed as plain outlets ("2-gang GFCI outlet"), "by the vanity" /
  "by the toilet (bidet)" only in the line under; each has its own Simple /
  Detailed in its sheet.
- [x] The Room and Doors/windows/fixtures lists under the floor plan (owner,
  Dec 9: "I'm wondering what the utility of these wall drop downs and object
  drop downs are since most things are probably edited and built in build
  mode"). Idea: short read-only lists (tap a row to show it on the plan),
  actions moved into Build.
- [x] Push the plan out of the way (owner, Dec 9: "a tap and drag up would
  shrink the plan window to a menu bar or something that could be tapped and
  dragged down to open again to the original size. so I'm thinking keep the
  sizing buttons, but sometimes I just want the plan out of the way to read
  what is underneath"). Idea: a grab strip under the drawing (not the drawing
  itself, which pans and pinches). Built Dec 9: a grab strip under the plan
  (portrait, outside Build): drag up (or tap) puts it away to the "Show the
  drawing" bar, drag down makes it bigger; drag the bar down to bring it back.
  Replaced Dec 9 (owner: "I'm finding the feature not as easy as I had in
  mind. especially with the scrolling behind it... perhaps disappearing
  completely isn't that much help anyway. in reality it would be nice to
  always have a plan to glance at handy"): a minimize button at the plan's
  bottom right shrinks it to a small pinned plan (no dimensions); tap it again
  for the size it was. Hide stays on the size button. Drag strip removed.
- [x] Add a partition (owner, Dec 9: "I think had I put a wall in between the
  shower and tub which is what is actually there, I could have used the fit
  to space feature for both"; "this is a common build"). Built Dec 9: a
  wall's sheet in Build, "+ Add a partition"; five real walls, each side its
  own elevation. Moving or removing it after it's added: built Dec 11.
- [x] Tub and shower fit between two walls (owner, Dec 8: "most of the time in
  existing conditions those two will be fit between two walls"). Built Dec 8:
  on placing, and a "Wall to wall" snap in the sheet.
- [x] Adding a fixture: pick it, then tap the wall it's on (owner, Dec 7: "perhaps
  the user picks an object and then has to select the wall that will hold
  it."). Replaces auto spots by the rules. Built Dec 7: it goes where the
  wall was tapped, tight to a corner within 12″ (a toilet 15″ off it).
- [x] Placing something puts you in Build: the job home's buttons open the floor
  plan in Build, pick the wall, the sheet opens ready to change; Done stays in
  Build (owner approved Dec 7). Built Dec 7.
- [x] MEP, Dims and Build buttons off wall 2's number and the top dimension
  string. Owner, Dec 7: "if I rotate, the buttons go on top of the plan."
  Built Dec 7: a strip above the drawing on the floor plan (portrait); Rotate
  in the portrait Build row. Wall screens' tool rows unchanged. Landscape
  (viewing) had the strip beside the drawing, owner's screenshot Dec 7: fixed
  the same day, stacked above it.
- Elevations from the job home: list the walls; drop "Add a vanity, tub or
  shower in Design"; "No changes from the design" only once there's a design
  (built Dec 7: before a design the line says what's on the wall).
- [x] Drawings: empty sheets left out to start; the scale's stray gap (built
  Dec 8).
- [x] The app's font (Barlow) has no foot mark ′: on screen "8′-0″" shows a gap
  after the ′ (seen Dec 8 on the job home). Paper already uses plain '. Fixed
  Dec 11: plain ' everywhere (8'-0″).
- Drawings: finish the
  drawings (see Drawings, "To finish the drawings"); line weights once seen on
  paper; arrows and clouds on notes. (Title block built Dec 11.)
- Settings (Dec 11, 2026). Owner: "I think we need to build in the settings
  menu now so we can start thinking about it. the title block builder looks
  great." Built: Settings (sliders button on the Jobs screen), Title block
  (None / Simple / Strip / Band, lines on/off and in order, logo, lines of
  your own), Look. Next, in order:
  - [x] Paper and scale (built Dec 11: Settings › Paper and scale, and a
    picker on the Drawings screen for one set). Owner: "what happens when the user wants to print
    11x17 or 24x18? ... an economical option might be simple 8.5x11 with a 'to
    fit' option for plans and elevations. some may want a scale for sure. but
    some may want to max out the drawing on a printer they have at home."
    Plan: paper 8½×11, 11×17, 18×24, 24×36; the title block keeps its printed
    size and the drawing gets the extra room; "To fit (not to scale)" or
    "Standard scale" (to fit: no scale bar, "Not to scale, written dimensions
    govern"). Settings sets the default; the PDF step can change it per set.
  - [x] Line weights (built Dec 11): Heavy / Medium / Light in mm, paper only,
    from the
    mockup. Owner: "a good place to start. I think it will grow".
  - [ ] Title block, later: job or permit # (a field on the job), revisions
    (per job), drag ≡ to reorder instead of the arrows if the arrows are slow.
- Revisit drawing the floor plan. Owner, Dec 2: "I also want to add a note to
  revisit the floor plan drawing again. I tried it on the fly today and
  struggled to get something quickly and had to edit a lot."
- Walking the room: refine once the owner has used it ("I still need to think
  about how to refine it").
- Floor plan field fixes: snaps for doors and windows (a margin off the wall);
  door jamb minimum from a corner; center things; crowded dimensions at short
  walls.
- Undo / Redo in the edit sheet (Dec 7).
- Elevations: drag the mirror or light up and down; plain-wall Design on the
  drawings.
- UX review items that touch the core: the add grid says whether it adds
  existing or new; the same tool row on every drawing; Notes in the shortcuts
  menu; the screen explanations behind an ⓘ; contractor, homeowner and address
  asked in one place.
- Demo table kit: a sample job, a one-tap reset, offline check, QR code.

**2. Add-ons (kept and working; fixes only until the core is smooth)**

- Tile and niche: backsplash in the tile setup (owner, Dec 1); "already
  framed" means between existing studs; furring and tub-fit rules; Schluter
  rough-opening sizes; sliver fixes; tub placement and the 60″ tub in a 60″
  alcove; plumbing on the tub/shower wall; sheets hard to read on a phone; the
  Tile tab in the plan and vanity builder style.
- Vanity checks and fixes: recessed medicine cabinet against the studs; item
  details and product link; blocking for accessories; accessories on the Tile
  and Existing tabs.
- Takeoff: square feet per box; Ardex coverage per kit; code checklist (flood
  test); one "set your prices" note; takeoff → ordering list; 7c and 7d.
- Survey (owner, Dec 7: keep it, "but not necessarily in the basic app").
- Framing: "could be better at some point" (owner, Dec 7).
- Checks: override a check by hand.
- "Just this wall"; pages for other people (crew, tile setter, "what fits").

**3. Later**

- Accounts (Milestone 8): punch list and notes shared with the crew (photos,
  which trade); client progress page; reminders by text or email; running list
  off the phone; tools-for-tomorrow list shared; prices hidden from crew; who
  changed what; subscription tiers.
- Settle first: one bathroom per job, or several rooms in one job? (Open
  questions, at the bottom.)
- 3D view and AR; voice notes and hold-to-talk; Bluetooth laser measures; a
  photo of a stud sketch on its wall; App Store version (Capacitor); custom
  domain; task list during the job.

## PDFs and backups in the iPhone app, Jan 2, 2027

- [x] From the owner's work list for Jan 2 ("setting up PDF and in app backups"). In the app, "Print or send the PDF",
  "Back up all jobs", a job's file and the order reminder open iPhone's own share sheet (Print, Save to Files, AirDrop,
  Mail); the web version unchanged. Closing the share sheet without saving no longer counts as a backup.
- [ ] Owner to check on the phone: Share on a PDF and the set, Back up all jobs, Restore from a backup in the app.

## MEP tags as sentences, Dec 31, 2026

- [x] Owner: "in the tag box a simple statement like 'drain is 19″ AFF and 2″ left of vanity CL' ... the statements
  are something a foreman or lead would say." Built; wording waiting on the owner's critique.
- [ ] Later (owner): the drain's diameter in its sentence.
- [x] Dec 31, owner: "the tags are getting cutoff by the detail cutoff. they should extend if possible. if not, they
  should wrap." Tags now draw over a detail's cutoff, up to the drawing's edge, and wrap past that. The valve wall's
  separate "Valve ℄" tag dropped (the valve's own tag says where it is).
- [x] Dec 31, owner: "on the drawings tab, the 'screen' views show odd line weights on some drawings. all paper print
  drawings ... have consistent line weights." Wall, detail and section sheets on Screen now draw with the wall
  screens' lines (the same width at any size or zoom).
- [x] Dec 31, owner: "let's combine toilet CL and flange into one box ... that should read 'toilet centerline is 40″
  from the corner and 12″ off the wall.'"

## MEP dimensions at the things, Dec 30, 2026

- [x] Owner: "right now they are part of the dimensions string at the bottom. but they aren't helpful there. closer to
  what is being measured would be more useful." Picked B (at the thing) from a mockup, with Tags on and off. Built on
  the wall views and the vanity and valve details.
- [ ] Watch on a busy wall (a valve, head, handheld and spout on one line, outlets near the vanity): runs may touch.

## The vanity from pictures, Dec 30, 2026

- [x] Owner (Dec 29): "what do you think about vanity options showing up like the shower glass options?" Built: the
  pictures, the floating vanity set by its top, blocking (min.) with the manufacturer's note, the open back check,
  library objects Floating vanity and Wall-mounted sink. Tap check `e2e/vanity-pics.spec.ts`.
- [ ] Maybe: the same manufacturer's note on grab bar blocking (offered Dec 30, not decided).
- [ ] Integrated sink (one piece with the top), if it comes up.

## The iPhone app, Dec 29, 2026

- [x] Owner (first build on the phone): "in the app the screen is too tall" (Dec 30: "in build mode the problem is
  still the same with buttons behind the clock and battery"). Measured with Safari's inspector on the phone: the
  status bar's room is reported fine (59), but Build hides the top bar and its own top row never left that room (in
  the bookmark the page starts below the clock, so it never came up). Fix: Build's pinned drawing pads by the
  status bar's room. The first try (the app handing the height to the page, Dec 29) wasn't needed and is taken
  out. Tap check `e2e/app-status-bar.spec.ts`.

## Restore from a file, Dec 28, 2026

- [x] Owner: "I backed up before reinstalling and can see the backup file. but when I press "restore from a file"
  and select the backup, nothing loads". Fix: the file field is put on the page while the picker is open (iPhone,
  the home-screen app especially, can drop a loose one before the file comes back), read with FileReader too, and
  `text/plain` accepted. Tap check `e2e/backup-restore.spec.ts`. Not checked on an iPhone here.

## Pricing tiers after launch, Dec 28, 2026

Owner asked about kitchen + bath as a tier, tile as an add-on, and crew access "an additional $5 per month for each
user". Plan: **you pay for the rooms you draw and the people who edit**; everything else comes with the tier.

- [ ] **Free:** the sample job + one job; PDFs marked as free (launch).
- [ ] **Bath Pro** (launch, ~$14.99/mo or ~$119.99/yr, 14-day trial; price still the owner's call).
- [ ] **Kitchen Pro** and **Kitchen + Bath** (~$19.99–$24.99/mo) when kitchens are built; Bath Pro subscribers keep
  their price and get the upgrade offered (one Apple subscription group, moves prorated).
- [ ] **Crew** (with accounts and sync): extra editing seats (~$5/mo each) or Team tiers (up to 3, up to 5), easier
  through Apple than per seat. Viewers free (plumber, client, inspector: drawings and notes). Roles: Owner
  (everything, billing), Crew (edits jobs they're added to, punch, parts), Viewer.
- Not doing: tile (or other features) as paid add-ons; tile is part of a bathroom.

## New tile in the design, Dec 18, 2026

Owner, Dec 18: "the tile builder and vanity builder I believe are behind in terms of UI. I plan to release the tile
builder after the app has launched but I want to keep it updated as we go. the issue I'm running into is existing
tile is shown in elevations as simple square patterns. but when I add a shower in design, nothing shows in the shower
walls. even a representation of tile in a subway style is good enough. but something needs to fill the space."

- [x] Design views draw new tile around a new tub or shower (or one whose old tile comes out): 3×6 subway, running
  bond, over the same area as existing tile (its wall over its length, the end walls over its depth), from the rim
  (or floor) to the ceiling, "New tile". An old tub or shower that stays shows its tile as found, "Tile stays".
  Shows on the wall screens' Design, the job home's elevations and past the cut in sections. Tap it for the tile
  layout.
- [x] A tub or shower wall opens on the wall itself (with the tile drawn in) until its tile layout is set up; after
  that, Design opens the tile layout as before.
- [x] Owner, Dec 18 (screenshot of the job home): "something isn't working. on the home page I can see the shower
  elevation and tile. but none of the other shower walls show the tile. because the tile builder isn't something
  that needs to be worked out 100% by the launch we just need a placeholder. but something useable to illustrate
  that tile will be going on that wall. how can we do that and keep the tile builder out of the workflow of the app
  but still accessible for design and testing?" Fixed Dec 18: the vanity builder's drawing (the vanity wall's
  Design, its sheet and the job home) draws the tile too; a wall with only tile on it isn't "Empty" on the job home.
  Placeholder: tap the tile in Design → Tile sheet: Tile to AFF (or To the ceiling) and a look (Subway 3×6, Subway
  4×12, Square 4×4, Large 12×24), kept on the tub or shower so all its walls follow. The tile builder sits behind
  Settings → Testing → Tile builder (preview), off to start: off, tub and shower walls open on the wall itself, the
  Tile buttons (vanity tools, the plan's tub/shower sheet) and the tile sheets in Drawings are hidden; on, as before.
- [ ] Tile builder's UI to bring up to date before its release (after launch).

## Object library, Dec 18, 2026

Owner, Dec 18: "do we have or do we need to have an object library with front and side views of our objects for
reference across all views and drawings? how is that handled?" ... "tell me more about the object library. is it a
file with images?" ... "yes. let's start there."

- [x] Step 1: `src/plan/library.ts`, one entry per thing (toilet, vanity, tub, shower, mirror, medicine cabinet,
  door, window): its standard numbers, and its top, front and side views drawn from its own numbers (not pictures).
  Settings → Objects shows every one at its standard size, with its numbers, to check the shapes.
- [x] Owner reviewed, Dec 18: "only change for these basic objects is the shower. pan is 1″ (really depends on what
  each person uses) and the curb is 4″ deep by 3″ tall. for illustrative purposes. perhaps later that is adjustable.
  but those look good otherwise. we can proceed with applying that." Shower: 1″ pan, 4″ × 3″ curb on its open side.
- [x] Step 2 (Dec 18): the floor plan's tub, shower, toilet and vanity, the wall elevations' fronts (vanity, toilet,
  tub, shower, mirror, medicine cabinet) and the sections' fixtures (side or front, as seen) draw from the library.
  Doors and windows on the plan and walls keep their own drawing (they cut the wall, casings, swings). The vanity
  and tile tabs keep their own drawings for now (matched to the old tools).
- [x] Owner, Dec 18 (screenshot of the vanity's faucet with a sketch): "let's update the vanity builder objects to
  the library as well. the vanity builder is the one that I use the most and I'd like for that to be consistent. for
  the vanity, let's keep the one you already have but make the faucet rectangular so you can show some thickness.
  something like the screenshot but not as thick." Built Dec 18: the library faucet is square, 1″ thick (base, post,
  arm, spout down), front and side; the vanity builder's vanity (top, doors, legs, backsplash, a faucet per sink),
  toilet (at that wall's seat and tank heights) and mirror or medicine cabinet come from the library. A vanity 48″
  and wider gets four doors everywhere. The sinks (undermount, vessel), pedestal sink, lights, sconces, storage
  cabinet and outlets keep the builder's own drawing.
- [ ] Later: the shower's pan and curb adjustable per job (owner: "perhaps later that is adjustable").
- [ ] Later: new things as library entries (pedestal sink, freestanding tub, wall-hung toilet).

## Sections, Dec 17, 2026

Owner, Dec 17: "I want to move into a section drawing. the basement bathroom ... has a bulkhead/soffit ... ceiling
height drops a good bit in front of the vanity"; after bulkheads: "ok let's move to sections. I can keep testing to
get notes for bulkhead elevations."

- [x] Step 1: + → Drawings → **Section cut**, tap a wall where it starts: square off that wall, straight across to
  the far wall, named A, B, C… Drawn on the plan (every view but Framing) and P-1: a dash-dot line, a lettered bubble
  each end, arrows the way it looks. Tap it: its sheet (From left corner, Look the other way ⇄, Open the section,
  Delete). Kept on its wall, so it follows the room.
- [x] The section, S-1, S-2… in Drawings (screen, paper, PDF), as the design stands: the two walls it cuts (an
  opening where it cuts a door or window), floor and ceiling, each bulkhead it runs under (cut, its bottom AFF), each
  fixture it crosses (vanity with its top, tub rim, shower curb, toilet tank and bowl), heights up the left, the
  stretches along the cut and the whole under the floor.
- [x] Owner, Dec 18 (screenshot of S-1 on Loretta's Basement): "the view past the cut matters most. angled and
  jogged I won't need. Existing is also important. anything the section cuts through should be a solid black. no
  hatching. walls should stop at the ceiling and nothing should go below the floor. let's add a floor thickness of
  4″ standard for sections." Built Dec 18: past the cut in light lines (the walls you look at, drawn like their
  elevations with what's on them; fixtures on the side walls from the side; bulkheads), nearest in front; each cut
  as two sheets, Existing and Design (the cut's sheet on the plan opens the one for the view you're in); walls,
  floor and bulkheads cut solid; walls floor to ceiling on a 4″ floor; the heights' names beside their numbers (they
  ran together). Fixtures the cut passes through are outlined heavy, not filled (ask the owner).
- [x] Owner, Dec 18 (screenshot of S-2 on paper): "I don't know exactly how to handle the objects that are cut
  through. the section is going to highlight bulkhead changes and mainly ceiling conditions. so given the scale, it
  may just be better to show the object's elevation view. it doesn't really change anything. the ceiling should also
  have a 4″ thickness for continuity around the cut." Built Dec 18: fixtures the cut passes through drawn like the
  view past the cut (light, from the side, one label); a 4″ ceiling over the walls like the floor.
- [ ] Not doing: cuts at an angle or with a jog (owner: "I won't need").
- [ ] Later: notes on a section sheet; points (MEP) past the cut.

## Taps and placing, Dec 18, 2026

Owner, Dec 18 (screenshot of a towel bar being placed on the vanity wall, with its crosshair and the distance from the
left corner): "I was having trouble redrawing the bulkhead. I've notice as more items get placed, the snaps and taps
tend to hit the wrong object and it is difficult to get the bulkhead to go where it needs to. this isn't just specific
to bulkheads. in plan, trying to tap a wall to get to the elevation or another setting takes a couple of attempts. I am
also a fan of object placement in elevation mode where the x/y axis appears and shows dimensions. but I don't know if
we need a bulkhead mode or something else."

- [x] Owner: "yes. that sounds good. proceed." Taps on the plan (Dec 18): the thing nearest the middle of the
  fingertip, not whatever's drawn on top (inside a fixture is that fixture, a bulkhead only by its outline, a wall
  by its band and a little behind the things against it, a cut by its marks); two about as near → "Which one?" menu
  where the finger was. With MEP on, only that trade's points, as before. A wall's number circle still opens it.
- [x] Owner: "merged. go ahead with the crosshair." Drawing a bulkhead outline (Dec 19): put a finger down and drag;
  a crosshair 64px above the finger, dashed lines along and across the room out to the walls, the distance to the
  nearer wall each way; snaps to room corners, wall faces and the outline's own corners first, a fixture's edge only
  when right on it; square off the last corner; lift to set it. Drag back onto the first corner (it rings) to close.
  A finger can start on the drawing and slide below it for corners near the bottom wall.
- [x] Owner, Dec 19 (screenshot): "that method is fantastic. fantastic. the only observation is I think the user will
  figure out how it works. so we don't need the instructions taking up that much space. perhaps while the bulkhead
  tool is active, we hide the "design" label and exit button. once the user presses cancel, the buttons reappear."
  Built Dec 19: while drawing, the instructions sit in the drawing's top row (orange outline, light orange fill, no
  "Bulkhead:"), the view badge and Exit hidden; the bar under the drawing keeps Last side, Undo and Cancel.
- [x] Owner, Dec 19: "do you think we can find a way for cancel and undo to take up less space? these buttons alone,
  while needed, use a full row and shrinks the plan." Built: Undo and Cancel at the ends of the instruction row; once
  two corners are down the Last side box takes the words' place; no row under the drawing.
- [x] Owner, Dec 19 (screen recording): "I think the tapping is off. I tried tapping in the top corner and it registered
  outside of the drawing." The crosshair sat 64px above the finger even for a quick tap. Fixed: a tap sets the corner
  where it touched; the crosshair moves up above the finger only once it drags. Also no Copy / Look Up popup on the
  drawing while drawing.
- [x] Owner, Dec 19: "much better. that is working and clear. this method of drawing is very well done. I want to use
  this elsewhere like for measuring. it points out projected intersections with the dashed lines very well. where else
  do you think we can apply this?"
- [ ] Saved for later (owner, Dec 19: "I want to save these suggestions for later. I will pick them up soon."). Proposed for the crosshair: Measure on the plan; ceiling points (recessed lights,
  fan, register) by their distances off two walls; dragging a bulkhead's corners; placing a section cut, a partition
  and a note bubble; drawing the room by hand; Measure on elevations.

## The top row in Build, Dec 19, 2026

Owner, Dec 19: "the way the text moves to the top bar in build mode for instructions is also a good idea. how can we
take advantage of that bar in build mode while a tool is in use or elsewhere in the app?" Ideas (saved, owner to pick):

- [ ] One rule: the drawing's top row is the tool row. While a tool is on, its words, live numbers and Cancel / Done
  sit there, the view badge and Exit step aside; nothing gets a row of its own under the drawing.
- [x] Placing a fixture, partition or section cut: "Tub: tap the wall it's on" and Cancel move up from under the drawing. (Owner, Dec 19: "let's start with the 'moving the placing instructions and messages up top' suggestion. they may address some visual disturbances." Built Dec 19.)
- [x] Measure: the length (and stud to stud) and Done in the top row instead of the bar under the drawing. Built Dec 20
  (below).
- [x] Dragging something on the plan: its live place, "Vanity: 12″ from left · 18″ from right" (as the towel bar on
  the vanity wall shows). Built Dec 20 (below).
- [x] Owner, Dec 20: "I think we should start with tightening up the measuring tool and showing dimensions while
  dragging like in the bulkhead tool." Built: **Measure** uses the bulkhead's crosshair: a finger down shows it under
  the finger, with dashed lines out to the walls and their distances; once it slides, the crosshair rides 64px above
  the finger; lift to set the spot (corners, wall faces and fixture edges snap; the second spot holds square off a wall
  face). While aiming the second spot a dashed line runs from the first with the length live. Measure's words, the
  length, stud to stud and Done sit in the top row (viewing and Build, upright); one finger aims instead of panning,
  two still pinch. **Dragging** a fixture or point along its wall in Build: dashed dimensions from it to each corner of
  its wall, live, and "Vanity: 9 1/4″ from left · 62 3/4″ from right" in the top row (a toilet and a point to their
  centerline, ℄). Tap checks: `e2e/measure-drag.spec.ts`.
- [x] Owner, Dec 20 (screenshots): "the y axis measurement in measure mode seems to be covered by my finger at times
  when using my left hand ... what is the mechanism for allowing a free measurement from point A to point B anywhere vs
  the measuring that occurs on an axis? sometimes the measuring tool would lock to X or Y and I couldn't figure out why
  ... the iphone's highlight and magnify feature popped up on occasion by accident ... when the measuring tool is
  active, all other lines and objects should go to black and white ... when moving objects, I think the top tool line
  should have "undo" show up opposite of done. it would be nice across the whole app to undo or redo while in build mode
  instead of having to exit." Built: the crosshair's distances sit right by its ring (not halfway out, where a finger
  can be), and while aiming the first spot the top row reads them too ("16 1/2″ · 30″ to the walls"). The lock: a
  first spot on a wall face holds the second square off that wall; now the top row says so ("Second spot: square off
  the wall") with **Free** on the left to let it go anywhere (**Square** to hold it again). No text selection or
  magnifier on the drawing. While measuring the drawing is black and white; color comes back on Done. Every card in
  Build has **Undo** opposite Done in the top row (the Build bar's Undo is under the card); undoing keeps the card
  open. Redo stays in the Build bar.
- [x] Owner, Dec 20: "we've done a lot of changes to the plan mode. how can we make sure other build modes are synced
  up? as in elevation etc. especially with the tool/info bar across the top?" Then: "yes. let's start there. the build
  tool should be universal and share all characteristics across the app. so we should write that down for sure."
  Built: design rule 13 (One Build, every screen); the floor plan's top row and cards moved into one shared part
  (`src/screens/buildRow.ts`: `buildRow`, `buildCard`), the floor plan on it unchanged; the wall screens (Existing,
  Demo, Framing, Design) and the vanity layout on it: the view's name and tools in a strip above the drawing (the
  wall in the same spot as before), the card's name with Undo and Done in the top row, one height, the drawing and its
  orange outline above it, Undo keeping the card open, leaving Build (Exit or swipe back) closing it, the numbers while
  dragging in the top row, messages in the top row. Tap checks `e2e/wall-build.spec.ts` (Existing and the vanity
  layout) next to the floor plan's.
- [x] Owner, Dec 20: "yes let's do 1 and 2" (Measure on the wall screens; ceiling points with the crosshair). Built:
  Measure moved into the shared Build part (`src/screens/measureTool.ts`): the floor plan on it unchanged, and the
  wall screens (Existing, Demo, Framing, Design) and the vanity layout get it the same way: the Measure button after
  Dims (More in Build), the crosshair snapping to the floor, ceiling, wall ends and the outline of each thing on the
  wall, square off the floor or a wall end (Free to let it go), "18″ from left · 48″ AFF" while aiming, the length and
  Done in the top row, the drawing black and white. **Ceiling points** (exhaust fan, ceiling light, recessed, pendant)
  drag anywhere in the room in Build, riding above the finger with the crosshair, the top row reading "Exhaust fan:
  27 3/4″ off wall 4 · 11 3/4″ off wall 3"; their card's numbers follow. Owner, earlier the same day: "the on screen
  placement and live dimensions is especially helpful for things like the exhaust fan."
- [x] Owner, Dec 20 (screenshots): "I know I said I wanted to keep the icons in edit mode, maybe we can move it to the
  info tool bar ... the edit card has a row at the top that stays as you scroll. so it loses valuable screen area just
  to hold an icon, a button to mark the objects status and a button to select which wall it is on." Then: "no worries
  about the trade off. this kind of change would rarely happen." Built (shared Build part): the top row reads
  "[icon] Toilet · Existing ▾"; tap it for the status and the wall; the card has no top row now and opens on its
  numbers. Every Build screen (floor plan, walls, vanity layout).
- [x] Owner, Dec 21 (screenshot): "when I tap on the vanity, it still has an old format in the card ... for consistency,
  we should move the icon and the wall and status up top like other objects." Fixed: the vanity's card was wrapped
  in a box to fit "Open the vanity layout" above it, which kept its row from moving up. Now "[icon] Vanity · New ▾"
  up top like the rest; the layout link is first in the card and scrolls with it.
- [x] Owner, Dec 21: "I merged, but it says 2 tests failed. it doesn't look like the app is updating." The new vanity
  card tap check jumped to Design while still in Build (Build's back-history step sent it back to Existing on
  GitHub's slower machine), so the run failed and GitHub held the update back. The check now leaves Build first.
  The app itself was fine.
- [x] Owner, Dec 21 (screenshot of the job home): "until we have framing as a done deal, I think the 3 view buttons
  should span across the bottom of the plan so there isn't empty space." Built: Existing · Demo · Design in three
  equal columns across the plan card.
- [x] Owner, Dec 21: "what about the buttons at the top? right now you can't read the job name. since the home button
  takes us to the upper level of the job home, which is the same destination, do we need both?" Built: no house where
  Back already goes Home (the job home, Settings); the job's name gets the room and goes to two lines before
  it's cut off. Tap check `e2e/top-bar.spec.ts`.
- [x] Owner, Dec 21: "Im not seeing elevation views of shower head, valve or handheld in either MEP mode or MEP off.
  do we have those objects in the object library yet? how are they drawn? I think they should be visible in both
  plumbing MEP and with MEP off in elevation." They weren't in the library: the valve, head, handheld and spout were
  only blue tagged circles with Plumbing on, and only once "Place its plumbing points" was tapped in the tub's or
  shower's card. Built: Shower and tub trim in the object library (valve trim 7″ plate with lever, shower head on its
  arm, handheld in its holder with the hose, tub spout; Settings → Objects), drawn on the wall views at the points:
  MEP off the trim itself, Plumbing on the points over it, faint. A tub or shower without its points placed shows its
  trim where they'd start. Tap check `e2e/trim.spec.ts`.
- [x] Owner, Dec 21: "while we are on the topic of showers, I think we should establish curb bs curbless and shower
  door type. there are 2 really. sliding double doors and a hinged glass door with an accompanying fixed glass panel.
  those see important details that I think will be good to show." Built: a shower's card (More) has Entry (Curb /
  Curbless), Glass (Hinged door + panel / Sliding doors / None) and, with a hinged door, Door on the (Left / Right).
  New showers start with a curb, a hinged door on the right; older ones keep no glass until picked. Drawn from the
  object library: the plan shows the glass on the curb's center (or the floor's edge, curbless) and the hinged door's
  swing out into the room; the wall shows the door and panel 72″ tall with hinges and handle, or the two sliding
  doors with the top rail, track and towel-bar handles; sections show the glass from the side. Typical numbers for
  now: 24″ door off the wall, glass 72″ above the curb. "More" in a card now stays open after a pick. Tap check
  `e2e/shower-glass.spec.ts`.
- [x] Owner, Dec 21 (screenshots of the vanity wall's Design view and section S-2): "the checks for the shower door
  works. I tried both types. however, in elevation the shower wall with the shower head and valve and glass panel and
  curb + pan do not show up. in section, they all show up." Two gaps: the vanity builder's drawing (and the job
  home's small walls and the vanity sheets) never got the trim, and no wall view drew a tub or shower that runs into
  the wall from the next wall over; only sections did. Built: `wetFixturesSvg` in `plan/elevation.ts`, used by every
  wall drawing: the tub or shower from the side (pan, curb, glass edge; a tub's end) where it meets the wall, and the
  trim at its points. Tap check `e2e/shower-side.spec.ts`.
- [x] Owner, Dec 21 (screenshot, vanity wall Design, Plumbing on): "yes. looks like the points need to be marked ...
  in elevation with MEP on for plumbing, everything needs to be greyed out or dimmed except for the points themselves.
  so for now, that is the shower head and shower valve." Built: the vanity builder's drawing marks the valve, head,
  handheld and spout points (blue circle and tag) over their trim with Plumbing on; with any MEP on the tile, glass,
  trim, bulkheads, devices and labels go dim on every wall view, the points stay full. Tap check
  `e2e/valve-points.spec.ts`. Not yet: tapping those points on the vanity wall (they're tappable on Existing).
- [ ] Owner, Dec 21–22: one drawing for every wall, and detail drawings: the vanity zone (out to the nearest object
  each side, 24″ if none; the vanity edited there) and the shower valve wall. The plan and its 7 steps:
  `docs/details-plan.md`.
  - [x] Step 1 (Dec 22): a vanity wall opens on the wall itself, drawn like every wall (mirror, light, sconces,
    cabinet from the object library); tap the vanity or its things for the vanity builder. Tap check
    `e2e/one-drawing.spec.ts`.
  - [x] Step 2 (Dec 22): the vanity zone detail. Tap the vanity on its wall: the stretch around it, out to the
    nearest thing each side or 24″, zoomed and dimensioned (sink ℄ to each side, the vanity, heights AFF up the
    side, drain/supplies/outlets with height and off the ℄, mirror and light widths). View only; "Edit in the vanity
    builder" from it.
  - [x] Owner, Dec 22 (screenshot of the zone): "before editing, I think we should maximize this view mode ... I just
    want the max sized view of the vanity so I can easily see key dimensions ... they should also match the style and
    color of the rest of the app and have the ability to project the dashed line to the level. let's also put the
    named string on the left like the rest of the app." Built: the zone fills the screen (no card under it), drawn
    with the wall views' own Dims (heights named up the left, dashed lines out to each, the string along the floor
    and the sink ℄ to each side under it); Lines turns the dashed lines on and off; Build opens the vanity builder.
  - [x] Owner, Dec 22: detail mode, "make the button say edit". Built (step 3a): the vanity zone opens in Build's
    layout, locked; Edit unlocks the +, drags, cards and Undo there; Wall goes back. Tap check
    `e2e/one-drawing.spec.ts`.
  - [x] Owner, Dec 22: "when I tap the vanity in the detail view it wants me to go to build to change it ... when I
    unlock edit and tap the medicine cabinet, it sends me back to the full wall view. so the workflow doesn't seem
    nailed down yet. the vanity detail view is a zoomed in view of the vanity and immediate area. if one wants to
    adjust the layout of the elevation, they should just tap the vanity in plan > open vanity viewer > unlock viewer >
    edit > lock or close out (locks automatically)". The vanity, mirror or cabinet, light, sconces and built-in
    cabinet open their cards on the zone; locked, read only with "Locked. Tap Edit to change it." and Edit.
  - [x] Owner, Dec 22: "I agree that the locked to the plan utility isn't much help. that may have been an idea
    before the undo/redo combo came into the picture. so let's proceed with opening up edits in elevation for the
    vanity. can we also do the last part ... so we can start removing the vanity drawing builder of old". Done: the
    vanity and toilet slide on the zone with no Unlock; the vanity's card types its spot and width; the plan's
    clearances show while it moves; checks with quick fixes, rough-in schedule, all settings and the setup questions
    on the zone; Link/Center on the cards; mirror, light, sconces, cabinet drag. The old vanity builder screen is gone.
    Tap check `e2e/zone-edit.spec.ts`.
  - [x] Owner, Dec 22, step 3c (then: "let's add vanity related items only ... bidet outlet and storage cabinet don't
    need to be options in the detail. then just the selected object's outline"). Built; tap check in `e2e/zone-edit.spec.ts`.
    Was: "the vanity detail build/edit view should have the ability to add all
    vanity components. sconces and whatever else was in the old vanity builder as objects to add. 2. the objects
    selected should have an orange box like all other build tools."
  - [x] Owner, Dec 22 (screenshot, a door left of the vanity): "looks like the objects that the cutoff line goes
    through still show though." The strip kept for the heights column showed the wall past the break line (the whole
    door, its name, an outlet). The zone now clips to its own stretch of wall and draws the heights column and strings
    on their own; a thing the break line cuts through goes without its name (idea 5 of Dec 22).
  - [ ] The other walls still lock floor-plan things (Unlock in the card) outside the zone. Same call there?
  - [ ] Clean-up (step 7): the vanity builder's leftover CSS, `vanity/draw.ts` once D-1 replaces the E sheet.
  - [ ] The zone's bar unlocked is tight upright (Undo, Redo, Dims, Lines, MEP, More, +: "MEP" shortens to "ME…").
  - [x] Owner, Dec 22 (screenshots of the zone, Dims off and on): "I think it is just a matter of figuring out how to
    use the dimension string on the x axis most efficiently. maybe it moves directly under the floor and the text
    'corner' and 'toilet' go away ... the default size isn't maxed out without dimensions ... any ideas on how to
    maximize this view?" Then: "let's start with 1 and 2. I can test that and then see if we should carry it over to
    build." Built on the zone only: (1) the frame fits what's drawn (room above only for the centerline labels that
    show, none for a thing cut off at the edge); (2) the two strings tight under the floor, the end words gone.
  - [x] Owner, Dec 22 (screen recording): "there is a bug when accessing the detail. I have to scroll to the next wall
    and go back to the vanity wall and then I am able to open the detail view." The vanity's "Open the vanity layout"
    on the plan still went to the old vanity builder, where the vanity doesn't open the zone. It now says "Open the
    vanity zone" and goes there (the vanity questions still ask first when not done); the plan's other vanity links
    too. Tap check `e2e/vanity-zone-link.spec.ts`. Owner: "we need to tighten up the current detail view" before
    applying it elsewhere.
  - [x] Owner, Dec 23: "yes. proceed with 1 and 2. it works so far." The wall views (Existing, Demo, Framing,
    Design; viewing and Build) share a tighter frame: two rows of centerline labels above, the strings right under
    the floor, no "Left corner" word (the wall's length stays under its right end with Dims off). The floor plan
    stays as is.
  - [x] Idea 3 (the top row over the drawing) dropped, owner Dec 24: "I don't think it is worth it. the moment you go
    to build mode that space becomes an area where information is displayed."
  - [x] Idea 4, owner Dec 24 (screen recording of Apple's Spatialize Stereo control): MEP and Dims as switches that
    widen out of their button, open until a tap outside. MEP: Mechanical · Electrical · Plumbing, each on or off, no
    All ("I don't remember the reason to show all MEP at once anymore"). Dims on a wall: Dims · Level lines · Plumb
    lines (new, "we can test it"). Tap check `e2e/switches.spec.ts`.
  - [x] Details-plan steps 4 and 5 (owner, Dec 24: "you can go ahead with 4 and 5"): the sink's 15″ to the nearest
    tub, shower or vanity; D-1 vanity zone sheets. Two things at one height now share its line, both named
    ("Outlet · Faucet top").
  - [x] Details-plan steps 6 and 7 (owner, Dec 24: "let's finish up with the shower valve/head zone detail and any
    cleanup after that"): the shower or tub valve wall detail (tap the valve or head on the wall, or "Valve wall
    detail" in the tile card), a D sheet for it; the vanity builder's own drawing retired (the vanity wall's E sheet
    is the one wall drawing now). Tap check `e2e/valve-zone.spec.ts`.
  - [ ] Valve wall detail, next: the niche, the curb and the glass on it (the plan named them; not drawn there yet).
  - [ ] Found in testing, Dec 24: a detail (vanity zone, valve wall) counts as Build and adds a step to the phone's
    history; jumping to another screen before it lands can send the phone's back to the wrong screen. Only seen
    with screens changed faster than a person taps; watch for a back swipe that lands somewhere odd.
  - [ ] Owner to check on paper: the D sheets (vanity zone, valve wall) printed (owner, Dec 24: "I'll test with some
    print outs tomorrow for the zone details").
  - [x] Owner, Dec 24 (screenshots): "don't make the corners as rounded like in iOS. they should match the radius of
    the buttons in the app"; "dims fills the space between the + and the rest of the bar. the same needs to happen for
    MEP instead of covering the + bar"; "center the words on their initial buttons. MEP doesn't look centered." Done.
  - [ ] Plumb lines: see if they help in the field (owner: "we can test it").
- [x] Owner, Dec 24: "that shower pan rectangle if it has a curb, should start from the curb to the wall ... we need
  a way to center the valve between the curb and wall." Built: the curb past the pan, the drain at the pan's center,
  "Center between the curb and the wall" in the valve's card.
- [x] Owner, Dec 24: "we need a way to specify the height of the pony wall. right now, a partition wall goes all the
  way up and cuts off the full wall elevation. a partition should show its width and height in the elevation of a
  full wall." Built Dec 25: Height in the partition's card; the whole wall on each back wall's elevation.
  - [x] Pony wall: a cap (its top) on the plan and elevations; glass on top. Built Dec 27: Cap None / Tile / Stone,
    Fixed glass with its top AFF, in the partition's card.
  - [x] The shower's glass and the pony glass as one enclosure: pictures in the shower's card (Dec 27).
  - [ ] Glass, next: clamps or channel; glass stopping short of the pony's end; the glass numbers (door width, 72″,
    cap sizes) in My numbers.
  - [ ] Later (owner, Dec 27: "let's add a shower that turns a corner to our list of things to do later"): a shower
    open on two sides, the curb turning the corner, with a return panel (or door) on the second side.
  - [x] Owner, Dec 25: "the sections are showing a full height wall but a line at the top of the pony wall." Fixed:
    sections show it only as tall; the plan draws it lighter with its height.
  - [x] Owner, Dec 25: "the curb then becomes the width of the opening like a threshold." Built: the curb's start and
    length in the shower's card, Fit curb to the opening, Curb full width.
- [ ] MEP dimensions per `docs/mep-dimensions.md` (owner, Dec 24): build them trade by trade once the centerline tape
  points are settled. Done so far: the exhaust fan's box field; wall views and details with a trade on (Dec 24,
  "it seems a bit messy"). The floor plan's X and Y "to finished wall" and the space between lights (Dec 25). Next: ceiling and wall
  registers, the fan box's size dimensioned, "℄ measured from" in the cards.
  - [ ] Hide the panel in a detail, or one thin line?
  - [ ] Owner, Dec 22: "I'll figure out the key dimensions at some point." Which dimensions the vanity zone shows
    (the drain, supplies and outlets off the ℄ came off with the clutter; mirror and light widths too).
  - [ ] Owner, Dec 22: maximize the view "perhaps app wide as well at some point": the drawing as big as the screen
    allows on the plan and every wall view.
- [ ] Shower glass, next: the door's width and glass height in the card or My numbers; a check that the door's swing
  clears the toilet, vanity and room door; a door hung off the panel instead of the wall; a neo-angle or corner shower.
- [ ] Shower and tub trim in sections and the framing view (not drawn there yet); the trim's sizes in My numbers.
- [ ] Next on the shared Build: the crosshair for placing a section cut, a partition, a note; dragging a bulkhead
  outline's corners; floor points (register) anywhere too; the tile layout (an add-on) onto it when it's worked on.
- [ ] Demo in Build: "Tap what comes out" and how many are marked.
- [x] Messages that now pop up over the bottom bar ("That doesn't make a shape yet", "Plan turned 90°", what Undo
  undid) shown briefly in the top row instead. Built Dec 19 for the floor plan in Build (upright): a message shows in
  the tool row for a few seconds (errors in red), then the row goes back to the tool's words or away. The wall screens
  and viewing still use the pop-up at the bottom.
- [ ] The wall screens the same: placing and dragging on an elevation, Demo marks, Measure on a wall later.
- [ ] Drawing the room by hand: the wall being drawn, its length and the turn.

- [x] Owner, Dec 19 (screen recording): "when filling the screen, the plan shrinks a little. technically it shouldn't
  as the idea is that the bar takes up the same screen space as the "design" and "exit" buttons." The tool row was 8px
  taller (48 vs 40). Fixed: exactly the same height; the drawing keeps its size.
- [x] Owner, Dec 19 (screenshot and screen recording): "if we eliminate the top part of the "add new" card and
  rearrange that information to fit in the tool bar, we could gain crucial screen area back and see more of the plan
  when placing objects." And a bug: "the exit button closed build, but not the "done" part of the card. if we move
  done up and hide exit, you can't exit until pressing done." Built: in upright Build, "Add new · part of the design"
  (or "Add what's there now · Existing") and Done sit in the tool row, Exit and the view badge step aside; the card is
  just the tiles and 84px shorter, so more plan shows. The phone's swipe back closes the card too. Landscape keeps the
  card's own heading (no tool row there).
- [x] Owner, Dec 19 (screenshots): "I can't see the full plan when adding or editing objects. it's great that the plan
  is big. shrinking to half height to read checks is too small for editing objects. any thoughts?" Built (owner: "do
  it all in one PR"): in upright Build a card opens short (its name, New/Wall, Done and the first buttons; the add card
  one row of tiles); drag its top up, or tap it, for the rest, down for short; typing in a field opens it all. While a
  card is up the plan fits into the room above it, the whole room in sight, full size again when it closes.
- [x] Owner, Dec 19: "the short cards I think are too short. they aren't useful in build mode and a swipe down from
  the top of the card to close it activates the iphone feature that brings the screen down for easier reach. I think
  they can be eliminated in build mode." Taken out: cards open at their full height again, no dragging the card. The
  plan still fits above an open card.
- [x] Owner, Dec 19 (screenshots, screen recording): "1. ... I remember the done going in place of exit in build mode
  in the tool row. 2. the object box stays open even after exiting build mode. ... 4. the orange build mode outline is
  missing when adding a new object or editing one on the plan. 5. the edit object card should shrink to the size of
  the add object card. it is legible and much smaller." Built: every card in upright Build (a thing, a wall, a section
  cut) puts its name and Done in the tool row, Exit hidden; its head keeps only the New/Existing and wall pickers;
  editing cards are the add card's size (they scroll); leaving Build any way closes the card; the plan's box and its
  orange outline end just above the card.
- [x] Owner, Dec 19 (screen recording): "1. the tool bar looks to have some kind of transparency or blur. 2. ... the
  cards should all be the same size no matter the object tapped while in build mode. 3. the object icons are gone. we
  need to keep those." Built: every card in upright Build is one height (shorter ones leave space at the bottom); the
  thing's icon is back at the left of the card's top row, next to the pickers. The blur looks like the iPhone's own
  blur under the clock (the newer iOS does it at the top edge): the plan had moved up to 6px from the top on Dec 19,
  into that strip; now 16px. To check on the phone; if it still blurs, it's something else.
- [x] Owner, Dec 19 (screen recording): "tapping an object brings up the card in the correct place. tapping the object
  again or tapping a different object then enlarges the plan and moves it behind the card along with the orange
  border." Fixed: the plan always fits the room above the card. And on the blur: "the text on the job home page is
  not blurred in that area." Likely Safari's top-edge blur, which it leaves off when a bar is pinned to the top (the
  top bar when viewing); in Build nothing was pinned there. The plan's strip is now pinned to the top in Build. To
  check on the phone; if the blur is gone, the plan can go back up to 6px from the top.
- [x] Owner, Dec 19: "seems to be fixed ... spot checking and noticing bugs/errors etc is much more work than I had
  imagined." Built: tap checks (`npm run test:e2e`, `e2e/`) that run on every push: Build's tool row, the add and
  edit cards (name and Done up top, Exit hidden, one size, icons), the plan above the card on every tap, Done back to
  full size, swipe back closing the card, sideways keeping the card's heading. And the plan back to 6px from the top
  in Build (the blur was Safari's, fixed by pinning the strip).
- [x] Owner, Dec 19 (screenshots): "1. the medicine cabinet shows an outline in a dashed line which I believe
  represents the rough in dimensions. that is fine. but when in MEP mode, that outline changes color to match the MEP
  color each time. it should just stay black or whatever default is. 2. in section, the medicine cabinet doesn't show
  up in the wall when looking past the section. 3. the centerlines are hiding behind the bulkhead. the centerline
  should always be visible." Built: the rough opening keeps its own look with MEP on; the vanity layout's mirror or
  medicine cabinet is drawn on the vanity wall past a section cut (Design); the CL and WC lines are drawn again over a
  bulkhead (vanity wall screen, its sheet, the job home's small drawing).
- [x] ~~Past a section cut, the vanity layout's light over the mirror and its sconces aren't drawn yet.~~ Done below.
- [x] Owner, Dec 19: "anything that is added in vanity builder mode should also be viewable in an elevation and section
  if it is applicable. so lets make that change. and also add any items not in the library that are in the vanity
  builder for review. pedestal sink, sconces, etc." Built: the object library has the vanity builder's pedestal sink,
  light bar, sconce and built-in cabinet (Settings → Objects, "From the vanity builder"), and the vanity entry draws
  the builder's sink type (undermount bowl dashed, vessels on the top, pedestal) and wall-mount faucets. The vanity
  wall's drawing uses them. The floor plan's vanity keeps the builder's look, so the plan, elevations and sections draw
  a pedestal as a pedestal and a bowl at each sink. Sections (Design) show the mirror or cabinet, light bar, sconces and
  built-in cabinet, on the facing wall and from the side.
- [ ] The built-in cabinet isn't drawn on the floor plan yet (it's set up on the vanity wall); a pedestal's plan label
  still says "Vanity".
- [ ] More tap checks as bugs turn up: the bulkhead outline (tap under the finger, crosshair after a drag), "Which
  one?" picking, the wall screens' Build, Measure.
- [x] Owner, Dec 19 (screen recording): "it looks like the build window still has some space it can occupy
  vertically ... not much. but every pixel counts." The Build bar left the home bar's strip empty; it now sits down in
  it like the views bar (about 18 points back for the plan, on the wall screens too).
- [x] Owner, Dec 19 (screenshots, screen recording): "the build window ... it looks like there is still space to
  reclaim between screens." In Build the floor plan's card sat 24px from the top (three 8px gaps); the wall screens
  sat 6px. Now 6px on the floor plan too: the plan 18px taller in Build.
- [ ] Short cards and the fitted plan on the wall screens (vanity, Existing/Demo/Design) and for viewing sheets, if
  the floor plan's works out.

## Plan clutter, Dec 18, 2026

Owner, Dec 18 (screenshot of Loretta's plan in Design Build, two section cuts): "the plan view is getting a little
crowded. I think we should add an on/off for the code clearance checks visual in the more button. we can see if the
clearance works or not in the notes below the drawing. still nice to be able to turn on and off though. the section
cut lines should extend through the wall near the marker but not more than 6" inside the wall. one can infer where it
goes through. the bulkhead label can join the labels group for an on/off that goes with the fixture labels."

- [x] More → Clearances: hide them / show them (shown to start, kept on this phone); the checks under the plan stay.
- [x] Section cut lines: only through the wall at each end, 6″ into the room (on the plan and the sheets).
- [x] The bulkhead label goes with Labels on screen; the sheets keep it.

## Bulkheads, Dec 17, 2026

Owner, Dec 17: "the basement bathroom ... has a bulkhead/soffit ... ceiling height drops a good bit in front of the
vanity ... I think we first need to figure out how to indicate bulkheads in a plan first." Answers: "they are
rectangles along the wall. sometimes a rectangular beam bulkhead will run across the ceiling. but they should be
thought of as an entity that will always be tied to a wall ... let's call them bulkheads ... from the finished floor
to the bottom of the bulkhead is how it will be measured." On the mockup: "a plain dashed line will work for
bulkheads on the plan. a line can indicate it elsewhere. no need for coloring"; "include in all except framing. it
will probably have its own framing anyway"; "include the checks that you mentioned"; "the option to fill wall to
wall in either direction would be helpful ... 'length along the wall' it could add 'full length' and 'out from the
wall' could be ... 'to the far wall'".

- [x] Bulkhead in the + grid (Walls), pick it and tap its wall; its sheet: From left / From right, Length, Out,
  Bottom AFF (a foot under the ceiling to start, marked a default), ⇤ Full length ⇥ (on to start), Out to the far
  wall ⇥, "Ceiling 96″: drops 12″". Both follow the walls when they change.
- [x] Plan: dashed outline, "Bulkhead 84″" beside it (on the sheets too). Existing, Demo (tap to mark it coming
  out), Design; not Framing. Only its outline takes a tap, so the vanity under it still does.
- [x] Elevations: the ceiling steps down where it meets a wall: its own wall along its length, the end walls and
  the far wall its profile. Existing, Demo, Design, the vanity tab and the sheets; Dims writes "Bulkhead" up the
  heights.
- [x] Checks: a door head (or casing), window, mirror, medicine cabinet, light box, shower head or accessory higher
  than its bottom; under 6′4″ headroom (warn; confirm on the code check list). The vanity tab: mirror, light bar or
  sconce tops against it.
- [x] Owner, Dec 18 (screenshot of the vanity wall, tile showing through the bulkhead): "in an elevation, you
  shouldn't be able to see through the bulkhead. I may have said yes previously but I think it doesn't depict things
  accurately ... the tile will go up to and around the bulkhead since it is built out from the wall." Built Dec 18:
  bulkheads drawn solid, in front of everything on the wall, on every elevation (wall views, vanity builder, sheets,
  job home, past the cut in sections). Owner, Dec 18 (sketch, orange box over the bulkhead): "the tile runs up to the
  bottom of the bulkhead and physically cannot go higher because of the bulkhead. further to the right, it can
  continue." So the tile stops at the bulkhead's bottom (no tile on its face) and runs on to the ceiling past it.
- [x] Owner, Dec 18 (screenshot of a section through the door): "the door elevation side view should simply portray a
  doorway in side view. so the outline of the door jamb should be the same as the wall thickness ... no need to show
  the slab or trim." Built Dec 18: the library's door from the side and a section cut through a door or window show
  the opening as an outline the wall's thickness.
- [ ] Next: the section drawing (a cut line across the plan, section A–A on its own sheet).
- [x] Owner, Dec 17 (screenshot, Loretta's Basement, two bulkheads at 76″ drawn as an L around the vanity, toilet
  and door): "they are showing up. only thing I noticed was that items can be seen behind it. but we can add that
  to our list. a custom rectilinear shape would be nice or a connect points like the measuring tool to make one
  solid block ... it would all have a shared height AFF." Their two labels landed on top of each other. Proposed:
  draw a bulkhead's outline by tapping corners (Measure's snaps, square turns only), one shape, one bottom AFF,
  one label; kept on the wall it starts from so it follows that wall. Owner: "no change to the objects being seen through.
  disregard that. proceed with the outline bulkhead shape change." Built Dec 17: + → Walls → **Bulkhead shape**,
  tap corner after corner (each snaps like Measure: room corners, wall faces, fixture edges; every side held square to
  wall 1), each side's length shown, Last side typed on the keypad moves the last corner, Undo, tap the first corner
  to close (an L closes itself). One outline, one Bottom AFF, one label inside it; kept on the wall it runs along
  most. Its sheet: From left / From right (moves the whole shape), Bottom AFF, Redraw its outline, Make it a
  rectangle; a rectangle's sheet has Draw its outline.
- [ ] Later: drag an outline's corner in Build; type each side of an outline in its sheet.
- [ ] Later: the tile tab doesn't stop the tile at a bulkhead yet; the wet-wall tile as found still runs to the
  ceiling under one; takeoffs don't add its drywall; its own framing (owner: "it will probably have its own
  framing anyway").

## Viewing layout, Dec 16, 2026

Owner: "Im still not satisfied with how view mode works. the idea is to be able to see the plan to a
degree when reviewing checks and other items." Mockup on the review page
(https://claude.ai/artifact/4g5zYNwaZfZTpWvzNurT9H): a panel you pull up (low / half / full, like Apple
Maps) and the plan zooming to a check, wall or thing tapped in it.

- [x] Owner's answers: "1. panel starts low 2. only light it up 3. confirmed" (Size gone while viewing).
- [x] Floor plan, phone upright: the panel (low / half / full; drag or tap its top line), the plan filling
  the space above it, Size gone. Rows light things up as before (no zoom). Sideways unchanged.
- [x] Smooth drag (owner, Dec 16, with a screen recording: "it seems delayed. not smooth with the dragging.
  apple maps shows the movement as I am dragging"): the panel and the plan follow the thumb every frame,
  glide to the nearest stop on release; a quick flick goes one stop that way.
- [x] Build too (owner, Dec 16: "can we apply the same UI for build mode as well? just the sliding card
  resizer we did for view mode"): the panel sits above the Build bar; same stops and drag. Size gone in
  Build upright too. ("we already have rotate and I'll see if it is worth doing in build mode like view
  mode": Turn stays viewing only for now.)
- [x] Owner, Dec 16: "the orange frame should be above the checks card" (the card ran under the panel)
  and "I don't think we need the smallest plan size. so we can limit the checks card to the mid level":
  two stops, low and half; the card ends just above the panel.
- [x] The wall screens the same way (owner, Dec 17: "can we apply this configuration to elevation view and
  build?"): Existing, Demo, Framing and the vanity, viewing and Build; the top line is the line that sat under
  the drawing ("1 thing on this wall", the vanity's first check). The vanity's setup questions keep the old
  layout while they're up. One shared piece (`screens/pullPanel.ts`) for the plan and the walls.
- [ ] The tile screen (an add-on) the same way, when it's worked on.
- [x] Owner, Dec 17 (screenshot, sideways): "it looks like this idea was implemented in landscape mode. but it is
  ineffective there and makes it difficult to navigate. can we revert to how landscape functioned before".
  Sideways was never meant to have it: turning the phone left the panel on from upright. Fixed: sideways is
  side by side again on the plan, the walls and the vanity.
- [ ] Owner, Dec 17 (screen recording): "going from horizontal build - exiting build still in horizontal- then
  turning upright. the buttons are not reacting to taps or drags. the only way to bring them back is to
  initiate the back action by slowing swiping to the right". Likely iPhone Safari keeping the page scrolled
  under the locked panel, and reporting the new size late. Fix Dec 17: the page jumps to the top when the
  panel turns on, and lays out again once a turn settles. Not reproducible in Chromium; check on the phone.
- [x] **Plan / Elevation from the title** (owner, Dec 16; built Dec 17): "another way to get to elevation view mode
  should be by tapping the job name 'ABC Floor Plan' at the top left. tapping pops up a menu like 'more'
  and shows Plan and Elevation as options. perhaps one day perspective or section or isometric will be
  an option." Tap the title on the floor plan or a wall: Show · Plan / Elevations. From the plan, the wall
  last tapped (else wall 1) in the same view; from a wall, the plan in the same view. The wall screen's key
  plan button sits beside the title.
- [x] **Rotate while viewing** (owner, Dec 16): "I think a rotate button is actually key here with the new
  layout. to maximize space, rotating for max space while shrunk might be desirable." Then: "that button
  goes on the bottom right and slides up with the plan ... I only want it to rotate 90 once. tapping again
  undoes the rotation." Built Dec 16: Turn, at the drawing's bottom right, viewing only; on screen only
  (the job, sheets and Build keep the plan's own turn; Rotate in Build's More still turns it for good).

## Wall numbers, Dec 16, 2026

Owner: "the wall labels take up space when dims is turned on. and sometimes they appear in spots that
hide what is underneath ... should we add that as a hide/unhide? because we continue to run into issues
with partitions or corners where the circle and number are too big." And: "the circles seem to limit the
size of the drawing in PDF ... that is where is seems like an invisible boundary sits."

- [x] Smaller circles; with Dims on, on the overall dimension line beside its length (no margin of their
  own); with Dims off, just outside the wall, off the wall band and corners. The PDF plan fits a scale
  bigger on letter (3/4″ = 1′-0″ for a 5′ × 8′ bath, was 1/2″).
- [x] Wall numbers show / hide in the plan's More (Build), kept on the phone; the sheets always keep them.
- [x] Hidden to start on the phone, viewing and Build (owner, Dec 16: "hiding the wall number in build
  mode and view mode is our best bet to beat clutter"); More → Wall numbers shows them.
- [x] A short jog's number (7 1/2″ in Loretta's Basement) sat on its own length on the sheet: now beyond it.

## Button layout review, Dec 15, 2026

Owner: "is there anything on our backlog to address the button layout or how best to lay out the key
buttons in view mode and build mode?" Comparison page of every drawing screen, upright and sideways,
viewing and Build: https://claude.ai/artifact/4g5zYNwaZfZTpWvzNurT9H

- [x] Sideways floor plan Build: the tools pushed Size and View (the way out) off the column on an
  iPhone 13 (it was already one too many before Measure). Stopgap Dec 15: Measure out of Build, View
  first in the column, the rest scrolls inside its box.
- [x] Owner's reactions (Dec 15): "in build mode, redo and undo are nice to have at all times ... rotate
  is used rarely ... dims on/off is important. MEP is the only way to view other trades ... we flip to
  different trades with a menu"; "a row along the bottom in build is a good idea"; "words are clear";
  "keep exit. with an orange border"; "drop the arrows in view mode"; "same MEP picker in view yes. but
  in both build and view, add an option for 'All'"; "put measure in more". Built Dec 15: Build bar,
  MEP picker with All, More, Exit with an orange border, arrows gone.
- [ ] A fresh idea for sizing the drawing while viewing (owner, Dec 15: "the top button is hard to
  reach, and we've tried the minimize or swipe up feature ... I like the arrows at the bottom, but I
  think there is a better way").
- [ ] The tile screen's Build (an add-on): its own row still; bring it to the bar when it's worked on.
- [ ] (Was the first look:) one plan for every drawing screen. Found: upright Build rows
  full (view name squeezed to an icon; Redo, Labels, Measure only sideways); words and icons mixed;
  "Exit" upright vs "View" sideways; Size twice while viewing; the views bar covers the lower third
  sideways; each screen adds its own extra.

## Door casings, Dec 15, 2026

Owner: "show or hide door casings. that can be a helpful feature when designing in tight spaces. so the
settings would show and hide and set a default width for placing doors that can be adjusted in the
door object itself."

- [x] Settings → Doors: casings Show / Hide, and the casing width a new door starts with (2 1/4″).
  Each door has Casing width in its sheet (0 = none). Drawn on the plan (both faces of the wall) and
  the elevations (legs and head), on the sheets too; the checks warn when something tight to the wall
  runs into a casing.
- [ ] Windows: casing or stool and apron, the same way, if wanted.

## Measure, Dec 15, 2026

Owner: "I meant measuring in the app. say I want to know how long from point A to point B so I can
decide on a shower pan size." And: "I think we should definitely do it. when placing objects you can
already see measurements in real time which is helpful."

- [x] Measure on the floor plan (Dec 15): tap two spots; corners, wall faces and fixture edges snap;
  from a wall face the line holds square and stops on the facing wall or edge; the bar reads the length
  and, wall face to wall face, stud to stud (each wall's finish added back).
- [ ] Measure on the elevations (tap two spots, across or up).
- [ ] "Keep it on the drawing": a measurement kept as a dimension on the sheets.

## Field notes, Dec 14, 2026

- [x] "the option to demo the floor doesn't seem to be working." The Floor choice only showed under
  the drawing outside Build; in Build a tap on the floor did nothing. Now in Build on the Demo view,
  tap the floor: comes up / stays (like walls). Floor and Ceiling chips still under the drawing.
- [x] "when building an existing shower/tub, the auto tile in the drawings should just automatically
  go to the ceiling rather than the 72″ default." Tile up to AFF starts at the ceiling; a number typed
  in its sheet still wins.
- [x] "I built a 10'x10' room quickly to name a project but didn't have a way to restart without
  deleting the project. I wanted to restart with drawing the room by hand." Start over was hidden in
  the Room card's ⋯ menu. Now a "Start the room over" button on the Room card; then Length and Width,
  or draw by hand.
- [x] "if one side of the shower is on a wall the runs the length of the room but only the tiled
  portion of the shower is getting demo'd, how can we make that notation? right now marking the tile in
  elevation for demo doesn't show up in the demo list." Tile out now means the tile and the board
  behind it come out to the studs over the tiled area only: on the wall's Demo card and the plan's
  Demolition list, with its size and place ("36″ wide × 96″ tall, 60″ to 96″ from the left corner,
  floor to 96″ AFF"). Left off when the whole wall is gutted. Drawing label "Tile out, gut to studs".
- [ ] "there were some other quirks that I noticed when inputting measurements but we can review
  those later."

## Vanity setup, Dec 13, 2026

- [x] Owner: "in the vanity wall builder, when I tap on items to include, there is no
  indication of what I tap. all the buttons stay the same." Pick-many chips had no picked
  look at all (only pick-one chips did). Now soft orange with a ✓. Also fixes a switch's
  Turns on and the wall views' What it is, which had the same problem.
- [x] Owner: "when I skipped to layout after tapping just vanity, an outlet and mirror showed
  up in the design." A new vanity wall starts with Mirror, Lights and Vanity outlet picked
  (the old vanity tool's starting answers); they were picked but didn't look it. Now they
  show. Owner: "it should just be mirror and lights." Done: a wall's first vanity starts
  without the vanity outlet (`FIRST_TIME` in `vanity/bind.ts`).
- [x] Owner: "the mirror and lights place with the vanity. but the vanity builder doesn't show
  up." The wall kept its old vanity answers (setup done) after the old vanity came out. A vanity
  placed on a wall with no other vanity kept now starts the setup over (`freshVanityWall`).
- [x] Owner: "the mirror doesn't appear in the quick reference elevation ... though it is on
  the actual elevation." The job home's small Design elevation of a vanity wall is now the
  vanity layout's own drawing (mirror, lights, outlets).
- [x] Owner: "the user should have the option to place items manually aside from the default
  mirror and light, but also they should have the option to go through the builder." The
  vanity screen has a Vanity setup card just under the checks: Setup questions any time, or
  Build and + by hand. (Redo setup questions was there, at the bottom of the screen.)
- [x] Owner: "the option for a bidet outlet ... should only show up if a toilet is also being
  placed on the same wall. if a user has already placed a toilet before doing the vanity
  builder, it should be able to recognize that ... and a bidet outlet then becomes an option to
  place at its default location near the toilet." Bidet outlet only with a toilet on the wall
  (12″ right of the toilet centerline to start).
- [x] Owner: "we should review the questions ... the vanity builder is a tool to help get a
  layout design in quickly by answering questions rather than placing objects and adjusting by
  hand." Trimmed (Dec 13): 4 short steps (what's on the wall, vanity and faucet, mirror, lights
  and outlets; the cabinet when picked). The wall and toilet steps are gone (the floor plan and
  Framing know them); keep-the-drain and the light box are asked only when Existing has one on
  the wall. A line at the top says what came from the floor plan. Everything is still in the
  full form. Next: questions under the live drawing; a button in the plan's vanity sheet.
- [x] Questions under the live drawing (Dec 13).
- [x] Owner: "sometimes I wonder if I am in build mode or just an enlarged screen. what can we
  do? I was thinking maybe the card's outline is orange or something." Orange outline in Build.
- [x] "Lay out the vanity wall" in the plan's vanity sheet (step 3, Dec 13).
- [ ] Landscape (owner's screenshot, Dec 13): the questions show fine, but the next-wall arrow sits
  on top of the "Lights" chip at the right edge.

## Small build, Dec 12, 2026

- [x] Owner: "the number input keypad blocks the input field" (landscape, Build, a point's
  sheet). The sheet now sits above the pad and its header scrolls away while typing.
- [x] Owner: "'next' and 'done' in the calculator is confusing. I don't think we need next
  anywhere." Next is gone; one tall Done.
- [x] Default ✓ goes away when a number is typed: confirmed as wanted (already worked).
- [x] Owner: "I keep coming up about an inch to an inch and a half short when closing a wall
  after measuring tile to tile in a shower/tub. my hunch is that tile is usually proud of the
  drywall or plaster ... the width of wall 4 affects closing up wall 6." Plan lengths are to the
  drywall face, so a tub's back wall measured tile to tile is short by the tile at both ends
  (about 1/2″ each). Wants a way to say "measured to tile". Built: To tile under the length
  (option 1). Owner: "Im wondering if people already do this addition mentally when measuring?"
  Test for ease of use. Then (same day) the thickness moved to Settings → Bath settings; the
  wall only asks None / One end / Both ends.
- [ ] Owner: "when we put the 'my numbers' section into settings we won't forget": **My numbers
  goes in Bath settings** (a placeholder is there now), and Kitchen settings gets its own later.

## Laser tape measure, Dec 12, 2026

Owner: "rebuilding will give me more field testing. I might see how things go with a laser tape measure."

- [ ] Field test: rebuild jobs measuring with a laser; note what's slow.
- [ ] Bluetooth lasers (Leica Disto, Bosch GLM): iPhone Safari can't talk Bluetooth, so a straight
  link waits for the App Store version (Capacitor). Some lasers can act as a keyboard and type the
  number in; our own number pad keeps the phone keyboard down, so check whether that still lands.

## Jobs lost when the home-screen icon was deleted, Dec 12, 2026

Owner: "I deleted the bookmark on my homepage for the new name and icon. now the work appears to be deleted"

- [ ] Why: jobs live only on the phone, inside the home-screen app. iPhone throws that
  storage away when the icon is deleted. Nothing was on a server to bring back.
- [x] Back up all jobs: one file with every job, from the ☰ menu (share sheet → Files / iCloud Drive),
  and Import puts them all back. (Dec 13: also on Home; Restore from a file takes a backup or one
  job file; the newer copy of a job wins; settings and the running list ride along.)
- [x] A reminder on Home when the last backup is more than a week old (Dec 13).
- [ ] The real fix is sync (Milestone 8): jobs kept on a server too.

## App name, Dec 12, 2026

Later, Dec 12: "Plumb" looks registered for software. Come back to the name.

- [ ] Owner: "there are quite a few plumb apps on the app store. some
  construction related. some photography. but they distinguish themselves
  with a : + short description". Pick the part after the colon (App Store
  name is 30 characters). Ideas: Plumb: Bathroom Layout (front runner),
  Plumb: Bath Remodel Planner, Plumb: Bath Rough-In & Layout, Plumb: Wet
  Wall Planner. Home-screen name stays "Plumb". Check trademarks before the
  App Store version.

## Navigation and buttons review, Dec 12, 2026

- [ ] Owner: "a more comprehensive review of the UX. specifically back buttons
  and where they go, a dedicated "home page" and home button that is available
  anywhere etc. I can't put my finger on it and I'm going to start taking notes
  on the flow and page navigation." Map of today's screens and back targets
  drawn Dec 12 (an Artifact page). Found: two homes (Jobs, job home) and the
  house only on a wall and a single sheet; back goes to a set screen, not where
  you came from (wall from the job home → floor plan; Tile layout → floor plan;
  parts from a wall → job home; running list in a job → Jobs); Build hides the
  top bar; Settings only from Jobs. Owner's answers Dec 12 (decisions.md).
  - [x] Step 1: one top bar, house → Home everywhere, back to the screen
    above (a wall → job home), swipe back in Build leaves Build. Dec 12.
  - [x] Step 2: ☰ menu button: Home, this job, recent jobs, running list,
    Settings, light or dark; account and profile greyed until sync. Bolt
    stays, lists only. Dec 12. (Owner confirmed step 1: "I can confirm that
    is working".)
  - [x] Step 3: home page: most recent job first, jobs clearly separated,
    each job's punch and parts counts, today's parts across jobs. Dec 12.
  - [x] Step 4: projects: jobs in the same house linked (a kitchen and a
    bath). Dec 12.
- [ ] Owner: "start on one of the other big objects of consistent buttons."
  First look Dec 12: sheets close three ways (orange Done, text Done, grey
  Done; Close on the add grid); orange means both "next step" and "close";
  parts list buttons 36px tall. Idea to react to: one top bar order,
  three button kinds (next step, plain, delete), one Done spot.
  - [x] Every sheet closes with the same plain Done in the same spot. Dec 12.
  - [x] One orange per screen at most; three kinds (next step, plain, delete). Dec 12.

## Field test, Dec 11, 2026

- [x] Owner (Dec 12): "so was there a reason in existing elevations that items
  marked for demo appear with a red dashed line outline?" No good reason. Built
  Dec 12: Existing draws everything plain, like the floor plan; red dashed only
  in Demo.
- [x] Owner: "elevation of existing should show tile for a shower
  automatically. it can be a simple square grid of 4x4 tiles to illustrate the
  shower area and have the option to be demo'd in the elevation". Built
  Dec 11: a 4″ grid on the tub's or shower's walls, up to 72″ (Tile up to in
  its sheet); tap it in Demo to mark it coming out.
- [x] Owner, Dec 11: "the vanity overhang now intrudes into the wall area.
  this has a 1/2" overhand. but you can see that the top now moves into the
  wall." Fixed Dec 11: the top stops at the wall at a corner. Owner, Dec 11:
  "the vanity in elevation at least still shows the top moving into the
  wall. the plan looks ok." Fixed Dec 11 on the Existing elevation too.
- [x] Owner, Dec 11: "elevation drawings don't show wall thickness. can we
  adjust the whole app to only show a single line as the end of the wall?
  similar to the floor and ceiling." Done Dec 11.
- [x] Owner: "when placing plumbing points for the shower, you should be able
  to choose which wall the shower head and valve go on. the option to center on
  the wall should exist." Built Dec 11: Valve and head on (back wall or an
  end wall) in the tub's or shower's sheet; Center on wall in each wall
  point's sheet. Not yet on the wall screens' point sheets.
- [x] Owner: "does the vanity assume an overhang? if I measure the base, is
  there a default overhang that then shows up in elevation?" Answer (Dec 11):
  Vanity width and depth are the cabinet ("Cabinet, without the top"). The
  elevation draws the top 1/2″ past the cabinet each side; the plan draws the
  cabinet only, no top. Owner: "let's add the overhang for the vanity. tight
  spaces may need that precision from time to time." Built Dec 11: Top past
  sides (½″) and Top past front (1″); clearances measure to the top.
- [x] (Bulkheads built Dec 17, see "Bulkheads, Dec 17, 2026".) Owner: "I'm not sure how we handle soffitted ceilings say in this
  basement bathroom we are starting soon. but we should probably come up with
  something." Nothing handles them yet (one ceiling height per room). Owner,
  Dec 11, with a sketched wall elevation (84 1/2″ ceiling, a soffit down to
  77 1/2″ in the middle of the wall, back up to 84 1/2″): "the soffit/bulkhead
  is complicated. there are a few different heights above the floor. likely
  housing plumbing and mechanical systems ... there is another height change
  if I drew the section further closer but on the same plane." Thinking:
  ceiling areas on the plan, each with its own height (a drop is a box on
  the plan: where, how far out, bottom AFF), shown on every wall it meets.

## Floor plan

Number entry (Nov 25, 2026):

- [x] **App's own number pad** for measurements, so the phone keyboard never
  covers the drawing: digits, eighths (16ths on a toggle), ft, Next, Done.
  The first digit replaces the old value; a fraction keeps the whole inches.
- [x] **Nudge buttons** on the pad for distances: −1″, −1/8″, +1/8″, +1″.
- [ ] Customize the nudge steps (now set in `NUDGES` in `src/lib/keypad.ts`).
- [ ] Bluetooth laser measure (Bosch, Leica) straight into a field. Only
  possible on Android: iPhone browsers don't let web apps use Bluetooth.

From the second phone test (Nov 24, 2026):

- [x] Pinned drawing works as intended so far.
- [x] **Landscape layout.** Drawing on the left filling the height, fields
  scrolling on the right, number pad docked under the fields only. The size
  button switches the drawing between about half and two thirds of the width,
  or hides it.
- [x] **Bigger drawing** (Nov 25): build mode hides the job bar and view tabs
  until you tap Exit; a Dims button turns dimension strings off (wall numbers
  move onto the walls); dimensions take less room when on; items have a
  fingertip-size touch area. Landscape, build mode with dims off draws the
  room about 2.6× the size it was.
- [x] Taps on items didn't register until a field had been used (iPhone
  Safari). Fixed; first tap works.
- [x] **Tap selects instead of opening the number pad** (Nov 25). Tapping an
  item or a wall (or its number) in the drawing turns it orange and brings its
  card or row to the top of the fields, name first, outlined in orange. Tap a
  field to change a number. Walls weren't tappable in the drawing before.
- [ ] The Dims and Build buttons can sit on top of the top dimension string.
  Keep the drawing clear of them, or move them.
- [x] Fixture labels caught taps, so touching an item on its name did nothing.
  Labels and dimension text now let taps through.
- [x] **Highlight the item being edited in orange,** like the wall. Today an
  item only gets a slightly heavier outline while its fields are in use.
- [x] **Tap an item in the drawing to edit it.** A quick tap (no slide) scrolls
  to that item's fields and puts the cursor in its first one (its distance
  from the left corner), so a known dimension can be typed in. Tap and slide
  keeps dragging it along the wall as now.

From the first phone test (Nov 24, 2026):

- [x] **Keep the drawing in view while editing.** The drawing is pinned under
  the top bar (half screen, bigger, or hidden), the wall or item being edited
  is highlighted, and an arrow shows which way the next wall goes. To check on
  a real phone: the drawing shrinks while the keyboard is up, so the field you're
  typing in stays visible.
- [ ] **Door jamb minimum from a wall.** Set a minimum distance from a corner
  to a door jamb (for trim and the door's swing), and flag doors closer than
  that.
- [ ] **Center things.** Center an item on its wall, or between two things,
  like a pedestal sink centered between a side wall and the toilet.
- [ ] **Make walking the room more intuitive.** It worked but wasn't as
  intuitive as expected. Keep testing with real sketches and note exactly
  where it trips you up (which step, what you expected to happen).

Known from building it:

- [ ] Dimension strings can still crowd at very short walls next to a jog.
- [ ] Angled corners: framing is laid out to the framing faces and flagged to
  check by hand; no corner framing details yet.
- [x] Fractions can't be typed on a phone's number keypad (no `/` key).
  Fixed by the app's own number pad.

## Vanity wall (Milestone 3)

Design idea (Nov 28, 2026):

- [ ] **Backsplash height from the tile courses.** "for a backsplash I think we
  should consider making its vertical dimension correlated to tile height. so
  in the instance of a 6″ vertical tile, we make the backsplash 6″ + top and
  bottom grout line. then a cap on top if for instance this extends onto a
  shower pony wall or something. or say 2 courses tall for horizontally
  oriented tile. I guess the backsplash should be thought of in terms of course
  height unless it is some kind of mosaic tile. it could also be a different
  dimension from the wall tile." Today the vanity's backsplash height is a
  plain number (`bs`, default 4″). Idea: pick a backsplash tile (or the wall
  tile) and a number of courses, plus an optional cap; the height follows.

From building it (Nov 26, 2026):

- [x] Build mode on the vanity wall (Dec 1, 2026). Owner: "when viewing the
  vanity wall, build mode should be an option as well. it is easier to make
  changes when I can see everything that is important in the proper place
  while in that view." Build hides the job bar and tabs and makes the drawing
  bigger; tap the mirror, light, sconces, faucet, drain, vanity, toilet,
  outlets or cabinet (in or out of Build) for its fields in a sheet.
- [x] Light height by AFF (Dec 1). Owner: "right now, the vanity light height is
  controlled by the 'above mirror' input dimension. but that is only relevant
  sometimes. AFF is also important too." Set the light by: Gap above mirror,
  or Box height. A bar set down onto the mirror is flagged with a fix; an
  existing box staying gets "Set the light at the existing box".
- [x] Locked to the plan (Dec 1). Owner: "maybe the objects start as locked to
  plan and you have to manually unlock the thing you want to adjust." In the
  sheet, where the vanity and toilet sit (and the existing drain and light box
  measured on the floor plan) start locked; Unlock changes them on the floor
  plan too.
- [x] The vanity screen ran wider than the phone (owner's screenshot, Dec 1):
  long quick-fix buttons now wrap.
- [x] Elevation builder like the plan's (Dec 1). Owner: "I think the builder in
  elevation should look and function identically to the builder in plan.
  objects in the elevation view that are placed in plan like the vanity toilet
  and tub should still be locked with an option to unlock." Same sheet (icon,
  short boxes, More), + on the drawing with an add grid, Build mode tag no
  longer covers the CL and WC labels.
- [x] Add wall items (Dec 1): mirror, medicine cabinet (surface or recessed),
  light box, vanity outlet, outlets, switches, towel bar, towel ring, TP holder,
  robe hook, grab bar. Outlets and switches are the floor plan's points (they
  show there, and in the changes list); accessories don't draw on the floor plan
  (owner: "if it shows in the floor plan, it will be cluttered"). Added items go
  in the rough-in schedule; a grab bar gets its blocking.
- [x] Center between two things (Dec 1). Owner: "objects on a wall in elevation
  should have the option to be centered between other objects. so the mirror
  could be centered between light and vanity" ... "the reference can depend on
  what is there. it is a visual thing". Pick two (backsplash top, counter,
  faucet, light box, mirror, ceiling, corners, vanity edges, centerlines, other
  items) and tap Center: a snap, not a rule. Centering the mirror on the light
  box holds the box at its height.
- [x] "Tile and niche" is now "Tile" (Dec 1).
- [ ] Blocking for towel bars, rings, TP holders and robe hooks (owner: "no need
  for blocking at this stage but keep it on the backlog. sometimes these things
  aren't decided until it is too late"). The grab bar has blocking now.
- [ ] Backsplash in the tile setup (owner, Dec 1: "it will be a backsplash so we
  should also adjust the questionnaire to include 'backsplash' as one of the
  answers on the first screen of the tile builder"; "4” is typical. it usually
  runs the width of the vanity"). Next PR.
- [ ] Accessories and outlets on the Tile and Existing tabs' elevations too.
- [ ] Dims toggle on the wall screen; Build mode on the Tile and Existing tabs.
- [ ] Drag the mirror or light up and down on the drawing (now: tap, then type
  or nudge).
- [ ] A vanity added from the wall screen is "new", so the floor plan shows it
  in the Design view, not Existing. Consider asking existing or new.
- Decision: no section at the sink (by request).
- Decision: the old tool's per-wall "toilet measured from the right wall" choice is
  gone: the toilet comes from the floor plan, measured from the left corner.

Idea (Nov 25, 2026):

- [ ] **Item details and product link.** Double-tap (or long press, or an ⓘ on
  the item's card) opens one item on its own: its size, height AFF and rough-in
  numbers, plus a product link, model number, notes, and an attached spec
  sheet or photo kept on the phone with the job. Key spec numbers (rough opening
  W × H, recess depth) are typed in; the app can't read them off a
  manufacturer's site. Phones use double-tap to zoom, so the drawing would turn
  that off.
- [ ] **Check a recessed medicine cabinet against the studs.** With its rough
  opening stored, check it on the wall's stud layout: fits the stud bay, or
  needs a stud cut with a header and cripples, and where the bottom lands AFF.

### Wall elevations linked like the plan (Dec 5, 2026)

Owner: "I think the elevations mode should be linked like the plans are. so at
the bottom of the plan mode you can see icons to navigate to existing, demo,
design and framing. is it possible to structure the vanity section in the same
way? I don't know how this would handle multiple walls however." And:
"presentation can go away completely. it is a vestige of an earlier idea."
Screens drawn on a design canvas (Wall Elevations Screens, Dec 5).

- [x] Step 1: the plan's bottom bar on the wall screen (Existing, Demo,
  Framing, Design); "Wall 2 of 4" with arrows; a key plan in the corner (tap a
  wall to go to it); the view stays the same going between the plan and a
  wall. Design shows the vanity or tile drawing (a small switch when a wall
  has both); Existing is today's As found; Framing is the tile tab's framing;
  Demo marks on the wall are new.
  Built Dec 5: Framing is a new drawing of the wall's studs (16″ o.c. from the
  first stud, else 16″ from the left corner), plates, door and window
  openings, and blocking for grab bars, the valve and the vanity, with a
  "Framing to do" list. Demo marks need Build, the same marks as the plan's
  Demo view (fixtures out, points capped, wall gut / comes out).
- [x] Remove the vanity Presentation view.
- [x] Landscape: the wall header (title, arrows, key plan, Vanity/Tile) takes
  a lot of height; fold it into one short row. (Dec 5: one row in landscape.)
- [x] Wall arrows beside the drawing, Vanity / Tile switch gone (Dec 5, with a
  screenshot): "let's move the arrows that change the wall to the left and
  right of the elevation itself as close to the edge of the screen as possible
  while still looking thought out. I don't think they need a box around them
  but they need to not be obtrusive." And: "the sub header for Vanity and Tile
  is more confusing than it is helpful. we still need the ability to enter the
  tile builder from the elevation view I think." Done: thin chevrons at the
  screen's edges, no box; Design opens the vanity on a vanity wall (the tile
  on a wall without one); a Tile button in the vanity's tool row opens the
  tile builder, and Design at the bottom comes back.
- [x] Bigger drawing on the wall screen (Dec 5, with a screenshot): "my main
  challenge with the last request although unstated, was to increase the size
  of the elevation by eliminating the Vanity/Tile header and the wall name and
  size header. the issue is the wall elevation locator which is very helpful.
  I don't want to lose that. the checks are also helpful at a glance on that
  screen, though not easy to notice without some scrolling." And: "the key
  plan should definitely increase in size in order to make a specific wall
  selection when tapped." Done: the wall's name, number and size and a small
  key plan in the top bar (the header above the drawing is gone); tapping the
  key plan opens it big to pick a wall; the vanity's checks in one line under
  the drawing (worst first, +N more), tap it for the Checks card.
- [ ] One-line status under Existing, Demo and Framing too (e.g. "2 things
  come out", "3 blocking spots").
- [ ] Ask: does the Tile tab's own Presentation view go too?
- [ ] Step 2: one Design drawing per wall, vanity and tile together.
- [ ] Later: all walls unfolded side by side (landscape), tap one to open it.

### Existing elevation, built like Design (Dec 5, 2026)

Owner: "moving to the existing view. this one needs a lot of catching up. I
want it to match the style of the design view. all the views existing, demo,
framing and design should look and feel the same just like in plan mode. I
should have the ability to build in the existing view as well so that placing
existing outlets and wall items are easy. I imagine the workflow would be that
the user places wall mounted items and adjusts heights of things like doors and
windows is done in elevation." Mocked up on the Wall Elevations Screens canvas
(Existing row); "the assumed workflow is good for now."

- [x] Existing elevation: the Design view's look and tools (MEP, Dims, Build,
  size), Build to place outlets, switches, boxes, plumbing points and wall
  items as existing, and to set door and window heights (door head; window sill and head).
  Width and place along the wall stay on the floor plan (shown locked with a Floor plan link). Shipped Dec 5: tap anything for its numbers, + add grid in Build, "On this wall now" list, changes in one line.
- [x] Build hides the wall arrows: "build mode is for building one thing at a
  time."
- [x] Outlets and switches drawn as the devices (Dec 5, after #73): "by
  default the elevation in existing, demo framing and design should show
  outlets and switches in their rendered form. not as points. it is important
  to see at a glance where existing outlets and switches are. same for in demo
  so one can know if that box is staying or moving or being eliminated. when
  cycling through MEP you should see points for measurement." MEP off draws
  cover plates (and a light box as a round canopy) on Existing, Design and
  Framing; Demo always draws them (red when capped); MEP Electrical shows the
  points.
- [x] Defaults marked and accepted: "filled in heights that are a guess should
  be labeled 'default'... anything for that matter that is a default should
  have a check mark next to it to indicate that it needs to be accepted. just
  a visual reminder that the object was placed without an actual measurement.
  once the user checks it, they have said, 'yes that will do or I have
  measured it or I don't care but accept it for visual purposes'." Typing a
  number accepts it too.
  Shipped Dec 5 for things put on a wall in Existing and Design (+ add grid):
  "default" with an open orange ✓ by each guessed number, a ✓ badge on the
  drawing, "N defaults to accept" in Existing's status line, "Accept all on
  this wall". Old jobs count as accepted.
- [x] The four wall views the same (Dec 5, after the design rules): Demo and
  Framing get Existing's frame and tool row (MEP · Dims · Build · Size;
  Framing greys out the ones it doesn't use); the wall sits in the same spot
  at the same size in all four; the wall is drawn the same way (face and side
  walls); Demo hides plumbing points until MEP is on; Existing draws the light
  fixture, Demo and Framing the box; Tile moved after Build on Design.
  Demo in Build: tap a fixture or box to mark it, tap the wall itself for gut
  or comes out. `scripts/check-wall-views.cjs` checks the four line up.
- [x] Build view menu on the walls, as the floor plan's (Dec 5, with
  screenshots): "if you are in a build/edit mode you might want to hit a few
  things back to back so being able to jump from one to another may be
  helpful rather than going back to view mode. visually I think the dropdown
  needs to be sized to fit the buttons." Menu sized to its header.
- [x] Landscape elevation Build, bigger drawing (Dec 5): "there is a lot of
  negative space ... even zooming in it gets cut off by something." The card
  kept a strip on top for the portrait tool row; gone in landscape Build
  (drawing about 18% bigger, zoom no longer clipped).
- [x] Landscape: more room still (Dec 6). Size zooms to the wall face in
  landscape (about a third bigger in Build); tap again to go back; kept when
  jumping views. Chosen over a tighter frame.
- [ ] Drag on the elevations (Dec 6): "I noticed that in build mode for
  elevation, I can't move objects that are strictly on the wall and not tied
  to the floor plan ... I think all wall mounted objects should have the same
  drag to move like in the floor plan." Owner's answers: "floor fixtures must
  be unlocked to move. dragging side to side is allowed after acknowledgment
  of unlocking from the floor plan ... wall objects do not start off locked.
  they can move by dragging." "heights of doors and windows should be set by
  typing a number. width can also be set. but these objects should also be
  unlocked first." "the linked items come unlinked when dragging. if they are
  linked to start, there should be an 'unlink' button to acknowledge that your
  linked system is now unlinked. it should retain the ability to auto center
  and link with other vanity objects like it is currently as well."
  Plan: Existing first, then Design. Existing built Dec 6: drag in Build,
  Unlock / Lock in the sheet for floor-plan things, door size and window
  width typed after Unlock.
- [x] One direction per drag (Dec 6): "I'm wondering if the dragging is
  better suited locked to an axis vs just free form ... on a phone so 1 finger
  operation would be better." First move picks the direction, dashed guide.
- [x] Drag on Design (vanity wall), with Unlink for linked items (Dec 7).
  Mirror, light bar, vanity outlet, bidet outlet and storage cabinet start
  linked: tap one, Unlink, then drag. Link again puts it back on the rule.
  The wall outlet and things added with + drag from the start.
- [x] Design drag, part 2 (Dec 7): the vanity and toilet slide side to side
  after Unlock in their sheet (moves them on the floor plan too). With MEP on:
  the existing light box (Electrical), the sink drain and the supplies
  (Plumbing; supplies up and down as a pair, the drain side to side only when
  it's the existing drain kept in place). Unlock now stays on after the sheet
  closes, until Lock. A drag the way a thing doesn't go leaves it alone.
- [x] Sconces drag on Design (Dec 7): Unlink first; either one moves both.
  Up and down sets the box height; side to side sets the gap from the mirror,
  the same both sides.
- [ ] Design drag, not planned: the faucet stays typed (its spot comes from
  the sink). Two mirrors, two bars or two pairs of sconces (one per sink)
  stay on the rule.
- [ ] Undo / Redo in the edit sheet (Dec 7): "an undo/redo button in the edit
  screen when an object is selected. at the moment you have to press done which
  closes the edit window then go to the tool bar to tap undo. it might be nice
  to have the option to undo/redo if just playing around with positioning while
  the edit screen is open"
- [x] Design on every wall (Dec 7): "all walls should show up in design with
  their existing objects if not marked for demo. the example being a wall
  with an entry door with only a switch. I don't want to remove any of those
  objects but it would be nice to tap the design button in elevation and add
  say a medicine cabinet without going through the vanity or tile builder."
  So: a wall with no vanity and no tile opens Design showing what stays from
  Existing (door, switch, …), with Build and + to add things (medicine
  cabinet, accessories, outlets) right there.
  Built Dec 7: Design opens this way on a wall with no vanity, tub, shower or
  tile layout. What stays from Existing shows (read only there; change it in
  Existing); + adds new things; "Put a vanity here" and "Tile this wall".
- [x] A wall tiled part way (Dec 7): "if a wall has tile say 3' from the
  corner out to encompass the tub, the rest of the wall doesn't show. ... wall
  6 has a door and extends a few more feet in the floor plan." Design on a
  tub or shower end wall whose tile stops short now shows the whole wall
  (door and all) with the tile run shaded; tap it for the tile layout.
- [ ] Design on a plain wall on the drawings: the new things (medicine cabinet,
  accessories) aren't on a sheet yet; only Existing elevations are.
- [ ] The Tile view (wall with no vanity) has its own menu (Tile, Presentation,
  Framing, Sheets), not the wall's four views.
- [ ] Framing with MEP: points on the framing drawing (MEP greyed out there for now).
- [ ] The Tile view (Design on a wall with no vanity) still uses the old tool's
  drawing and frame, so it doesn't line up with the other three.
- [ ] Defaults, next: the floor plan's new items (door, window, fixtures);
  the vanity's own numbers in Design (counter height, mirror, light box…).
- [ ] My defaults: the default heights and sizes come from a list the user
  builds (their own standards) instead of numbers built into the app; later
  synced with their account.

## Tile and niche (Milestone 4)

- [ ] **Niche builder in section** (Dec 4, 2026): "in tile builder, a niche
  builder in section that allows the user to adjust thicknesses of material so
  they get the best configuration for framing. essentially a virtual layout
  tool of the tile, backer board, thinset etc. they can set that as their
  standard". A cut through the niche and wall showing each layer (stud or
  blocking, backer board, waterproofing, thinset, tile), each thickness
  adjustable, with the framing rough opening worked out from the finished
  size. The builder saves their usual build-up as their standard for new
  walls. Ties into the build-up already written as the wall's finish
  thickness.

From the first phone test (Nov 27, 2026):

- [x] **Move the niche left or right one stud bay** when it has to fit an
  existing bay, like the up/down a course and taller/shorter buttons.
- [x] **Slivers at the corners.** "No matter how I adjusted the pattern, half
  bond, 1/3, the end tiles ended up with 3/16″ slivers on every other or every
  3rd row." Tile already chosen and ordered, so changing tile size isn't an
  option; changing the grout joint only does so much. Needs a way to fix it.
  Plan (agreed direction): a quick fix that moves the layout line off center
  about a quarter tile for half bond (3″ on 12″ tile), about a sixth for 1/3
  offset, left or right, showing the corner pieces each way. Built (Nov 27):
  the Cuts card offers it when a corner piece is under your smallest cut.
- [x] Second phone test (Nov 27): "the 1/3 offset doesn't seem to recognize
  sliver cuts... the cut list shows it though." The quick fix measured a
  different tile position than the layout used, so it showed 4 9/16″ while the
  Cuts list had a 1/2″ sliver. Fixed: a moved line is one exact position, and
  the fix checks each move in full before showing it. (The Tile drawing does
  color slivers red; Presentation hides cut colors on purpose.)
- [x] **Auto mode with named looks** (step 1 built Nov 28: Classic, Balanced, Simple; Offset next) (idea, Nov 28, 2026): "present several
  options that we could name that follow certain visual rules", e.g.
  Symmetrical, Balanced, Offset (1/3, "more organic feel"), Fit the framing;
  each finds the best fit for the wall, keeps the sliver rules and applies the
  fixes on its own. Niche size and shape too (square, tall, linear). Manual
  mode keeps today's quick fixes. Rules: `docs/tile-looks.md` (from the questionnaire, Nov 28).
- [x] Nov 28: "perhaps our rules were too limiting. in actuality, all walls
  should have all options except for the Simple look. the simple look should
  be an option only if the niche is positioned between studs." Classic and
  Balanced now always show (closest fit with the broken rule named); Simple
  only for a niche that must fit an existing stud bay.
- [x] Nov 28: "niche sill and head lining up with grout lines should be what
  all custom niches aim to do. any input dimensions related to niche size in
  the setup questions should be understood as 'not a limitation'." Looks now
  snap the sill and head to grout lines, moving an already-framed niche's
  sill or head block when needed ("reframe: …" on the card); niche sizes are
  targets, not limits.
- [ ] **"Already framed" means "between existing studs"** (Nov 28): "when I
  select 'niche is already framed' that should be treated as 'follow
  existing stud spacing'... we aren't going to encounter an already framed
  niche that we reuse for a new project. we may however, encounter a pre
  fabricated niche whose size can't change but will always be able to be fit
  between 2 existing studs as long as they are at least 14.5″ wide."
  Done (Nov 28): the first question is now "How is the niche built?" (New
  blocking / Between existing studs); walls saved as "Already framed" open as
  between existing studs.
- [x] **Prefabricated niche** (Nov 28): "those prefab niches sit flush with
  the 1/2″ schluter board. they do have rough framing on all sides. I'd still
  assume a 1/16th″ gap on all sides for tolerance... others I have seen are
  framed the same way but can have up to a 1″ lip as the frame." Built: third
  answer to "How is the niche built?"; Schluter KERDI-BOARD-SN 12×6, 12×12,
  12×20, 12×28 or your own sizes; lip (0 for Schluter: tile runs to the
  opening); rough opening from the box, framed 1/16″ larger each side; inside
  not tiled; the bottom lands on a grout line; the rough-in sheet says when the
  opening is wider than the bay (trim or move a stud).
- [ ] Check the Schluter rough-opening sizes: the planner starts from 14 3/8″
  wide and the same allowance on the height (e.g. 30 3/8″ for 12×28). Fix the
  presets once you have the box or spec sheet in hand.
- [x] **Style first** (Nov 28): "perhaps we should name the look we want
  first. the tiles are ordered to look and feel the classic, balanced, and
  organic styles. then the niche goes in. the rule makes the style after all.
  we just need to make the niche fit." Plan: Style on the Tile step (Classic,
  Balanced, Organic); results open on that style's layout; the niche fits it;
  Simple becomes the "Between existing studs" framing choice, not a style.
  Answers: "we can build the organic style in and amongst the changes. keep
  simple... but not for niches that aren't bound by studs." Built: Style on
  the Tile step; results open on that style; Organic (random-looking) added;
  Simple only for a niche between existing studs or a prefab.
- [x] Nov 28, before merging: "let's set the smallest of organic to 2″ and
  allow a 4th step" (mix in 1/4 offset). Done: random steps 2″ and up; Organic
  may use a 1/4 offset, falling back to random offsets (with a note) where a
  1/4 offset can't keep the corners a quarter tile.
- [x] Nov 28: "I kept noticing that balanced and classic were becoming the
  same thing... every wall should be able to portray each of the looks."
  Classic is running bond only, Balanced stacked (or 1/3, 1/4 offset), each
  style in its own patterns on every wall.
- [x] Nov 28: "the organic style noticeably slows down all adjustments and
  views." Cause: every course of a random wall has its own offset, so checks
  that look at 2 kinds of course for running bond looked at ~40, and the
  line-move quick fix tried 6 full layouts on every redraw. Fixed: checks
  inside the niche use only its own courses, corner pieces are worked out once
  per position, and Organic skips the line-move fix (no single layout line).
  A course move now takes about as long as Classic.
- [x] Nov 28: "quick edits to the niche width... more like increase by 25%,
  50%, 100% or custom", wider and narrower, "with the option to revert to
  original". Fine-tune has a Width row: −50%, −25%, +25%, +50%, +100%, a
  custom width, and Back to original width. A width set this way stays within
  1/2″ of what was asked (the planner's own targets still move up to 2″).
- [x] Nov 28: "the niche size will reset or change when certain quick fixes
  are done... once I have selected an option for a fix to the ceiling tile
  and tub tile fix, that should be locked in unless I revert. where the ledger
  is and what kind of sliver at the ceiling remains is independent of the
  look." Causes: every change worked the layout out again from scratch
  (re-picking the width within 2″ and the planner's options), and a change on
  the Adjust card put the whole style back on the wall. Now: the niche size
  is locked from the first quick fix (Back to original size / width undo
  changes); tapping a planner option locks the first course (Let the planner
  choose unlocks); the style is only put back on the wall when picked or when
  setup answers change. Switching style fits the niche to that style, keeping
  a locked first course.
- [ ] More sliver fixes if the line move isn't enough: split the sliver with
  the next tile into two pieces; fur or trim an end wall while it's still
  framing; a grout change of 1/16″ or less.
- [x] **Niche size reset after changing the centering** (or any other answer
  on the Adjust card), so the course moves had to be made again. Now the niche
  stays at the sill and height you moved it to; it only goes back to the
  planner's size when the courses themselves move (tile size, tub height),
  and it says so. The Reset button is now "Back to original size".

From building it (Nov 27, 2026):

- [ ] Wall width is read-only on the Tile tab: stud to stud is the floor plan's
  length plus 1/2″ drywall each corner. If you measure stud to stud after
  demo, you enter (that − 1″) in the floor plan. Consider typing stud to stud
  on the Tile tab and writing the floor plan length back.
- [ ] The floor plan's default tub is 60″ long; in a 60″ stud-to-stud alcove the
  finished wall is 59″, so the tub is "longer" than the wall in the plan.
  Check how the floor plan's checks treat that.
- [ ] Tub placement (wall to wall, left, right, middle) comes from where the
  tub sits in the floor plan. A tub "in the middle" is laid out centered, like
  the old tool, even if the plan has it off center.
- [ ] Furring and tub-fit rules still open (as in the old tool): it says when
  furring is needed but doesn't add it to the framing.
- Decision: changing the shelf position re-solves the options (the old tool kept
  the options it had until another answer changed).
- Build mode and Dims on the Tile tab: see Vanity wall (one item for the wall screen).
- [ ] Sheets are hard to read on a phone screen; download opens them full size.
  Consider pinch-zoom on the drawing, and a PDF export of the sheets.
- [x] Linked walls sharing a first course: shower and tub wall groups, the back
  wall leads (Nov 29, 2026).
- [x] End walls can't change the back wall's look, spacing or tile; set by hand
  to override, with when and why (Nov 29: "if the back wall sets the look,
  spacing etc. then I shouldn't be able to adjust settings in the adjoining walls
  that affect the back wall unless through a manual override").
- [ ] Plumbing on the wall (Nov 29): valve, shower head, handheld, tub spout.
  "the valve and shower head if on the same wall are always going to be in line
  with each other. if a handheld shower head is part of the plan, that is offset
  from the main shower head and valve by 6” to accommodate the connected water
  hose and mount so it doesn’t get in the way of the handle." Which wall they go
  on is asked ("they aren’t always on the same wall").
- [ ] Framing view of an end wall that stops part way shows studs only to the
  tile stop.

## Survey and job home (Milestone 5)

- [x] Site survey on the job record (Nov 28, 2026).
- [x] Job home: a summary with the open checks from every screen (Nov 29, 2026).
- [ ] The summary lists tile slivers and small cuts, not the style rules a
  closest-fit layout breaks (working those out is slow on Organic). Add if wanted.
- [ ] The Sheets card is now the **Drawings** step on the job home ("coming"):
  one place for every printable sheet (tile A-1/A-2, vanity schedule, survey
  report). See "What's open" at the top.
- [ ] Survey answers typed before the floor plan existed (tub length, vanity
  width, toilet rough-in) don't place fixtures in the plan yet; only the room
  size starts the plan. Decide whether they should.
- [x] ~~Old survey's saved answers aren't imported~~: no import needed
  (Milestone 6, Nov 29: nothing in the old tools worth bringing over).

## Goal: the App Store by February (Dec 10, 2026)

- [ ] Owner, Dec 10: "the store demo I think can wait. I'm giving myself a
  goal of February. but by then I want to have a real app that functions in
  the app store." Wrap with Capacitor (planned), Apple developer account,
  icons and splash, privacy policy, TestFlight in January, then review.

## Working on a computer (Dec 11, 2026)

- [ ] Owner, Dec 11: "if people in the future want to be able to work on
  this on a computer, do we consider a different layout so that it is
  prioritized for interface via computer? or just squeeze the all into a
  window". Agreed plan: one app, a layout that changes with the screen
  size, phone first. On a big screen: the drawing big in the middle, the
  bottom sheets as a panel docked on the right (drawing and numbers seen
  together), the bottom bars as a left rail, the real keyboard for numbers
  (the app's pad off), scroll wheel to zoom, click and drag, Ctrl+Z; Drawings
  with the sheet list beside the sheet. Lean toward desk work: the set,
  title block, takeoffs and pricing, sending to a client or cabinet maker.
  After sync and accounts (Milestone 8): until then a job lives on one phone.
  iPad uses the same layout and comes with the App Store version. Until then:
  new screens shouldn't assume a phone-sized screen.

## Kitchens (idea, Dec 10, 2026)

- [ ] Owner, Dec 10: "I still want to be able to do kitchens as well. they
  have more components but I think can use the same framework here.
  cabinetry is what I would need to actually figure out. the precision there
  is important. I'm just not sure yet how involved cabinetry details will be.
  especially if this is what someone would use to communicate to a cabinet
  maker." Proposed levels: (1) site conditions for the cabinet maker (walls to
  1/16″, measured at several heights, out of square, floor out of level,
  openings with casing, soffits, MEP); (2) cabinet layout (runs of standard
  boxes with the usual names like B30 and W3030, fillers, appliance openings,
  elevations, kitchen checks); (3) shop drawings and cut lists: leave to the
  cabinet maker's own software. Do 1 and 2. Timing changed, see below; first step: a room type on the record (bathroom / kitchen).
- [ ] Kitchens before February (owner, Dec 10): "I don't think I can demo
  without kitchens being ready. a major part of the remodeling industry is
  kitchens and bathrooms." Scope, owner's words: "we usually provide
  measurments to the cabinet maker. I think the cabinet maker could benefit
  from clean floor plans and elevations of the space. perhaps in a format that
  can be imported into popular programs"; "being able to see cabinets in an
  elevation or section is helpful for planning and visualization. they can be
  simple boxes with doors and drawers like we've done for the storage cabinet
  in the vanity builder. I don't plan to hand cut sheets to a cabinet maker";
  "this will simply be a layout and planning tool. knowing what sizes or
  combination of sizes will fit in a space is what helps." So: kitchen room
  type, appliances, cabinet runs (standard sizes), simple boxes on plan,
  elevation and a section, "what fits" options per run, measurements sheet,
  export (DXF to look into). Owner is researching how cabinet drawings are
  made first; not started.

## 3D and presentation (future milestone)

Discussed Nov 27, 2026. For showing clients the design.

- [ ] **3D view in the web app.** A third view beside the floor plan and the
  walls, built from the job record we already have: walls raised to the
  ceiling height from the walked room, doors, windows and fixtures placed from
  the floor plan, heights from the vanity wall (counter, mirror, cabinet,
  lights). Clean "white model" look; orbit around it with a finger. Uses
  three.js, which runs well in iPhone Safari. Small rooms are an easy load.
- [ ] **View in AR, no app needed.** Export the model as USDZ (three.js can) and
  open it in iPhone AR Quick Look: the new vanity shows in the real room through
  the camera, at full scale.
- [ ] **Materials and finishes** for presentations: tile, vanity color, wood,
  glass. Not photo-realistic rendering (heavy for a phone, little gain).
- [ ] **Fixture models**: simple stand-ins sized to the job's numbers first.
  Exact product models (manufacturer 3D files) later, if worth collecting.

Limits: photo-real renders, exact product libraries, and battery/heat with long
3D sessions. LiDAR room scanning (Apple RoomPlan) and Bluetooth laser measures
on iPhone need an App Store app; a web page can't use them. Room scanning: maybe
one day, not a headline feature (owner, Dec 28: "I have seen other apps and the
accuracy just isn't there").

**If it goes to the App Store later:** keep the TypeScript code and wrap it with
**Capacitor** (a native app shell around the web app, with plugins for LiDAR
scanning, Bluetooth laser measures, files and camera). No language change or
rewrite. React Native or Flutter would mean a rewrite; native Swift only makes
sense for an AR-first, iPhone-only product. The code is already set up for it:
layout math and drawings are separate from the screens, and storage sits behind
one module. The App Store also needs an Apple Developer account ($99/yr), a Mac
with Xcode or a cloud build service, Apple's review, a privacy policy, and a
separate Android listing if wanted.

## Takeoffs (Milestone 7)

- [ ] Framing left off (Nov 29, 2026): "we rarely build new walls from scratch
  in the small bathrooms and figure studs and blocking as we go. so for now, we
  may need to leave framing off until I can figure out something reliable for
  estimating what is needed."
- [x] Ardex height: up to 72″ AFF by default, from the owner's IRC 2024
  R702.4 text (72″ above the drain); warns when set lower (Nov 29).
- [ ] Code checklist on the job (from R702.4): flood test (2″ of water, 24
  hours, documented), curb at least 2″ above the finished shower floor, liner
  at least 3″ above the threshold, liner clamped to the drain, no drywall in
  shower walls. Tie to the real code text once the book is in hand.
- [ ] Ardex 8+9 coverage per kit: 100 sq ft a coat assumed; set it from the
  product sheet on the Takeoff screen.
- [ ] Sample prices show until real ones are entered (tap a line).
- [ ] Tile: set square feet per box from the box (10 assumed). Edge trim
  (Schluter profiles) and floor tile not counted yet; which profile do you use?

## Existing, demo, design (Nov 29, 2026)

Plan in `docs/combined-app-plan.md`. Owner's answers: "mostly gut to studs.
some linen closet walls may come out from time to time or pony walls or shower
divider walls. rarely does the room itself get expanded if ever." No-change
tolerance 1″ ("it may change later after some testing"). Existing centerlines
aren't measured today, but are worth measuring to say what moves and by how much.

- [x] 1. Plumbing and electrical points in Existing, added with each fixture
  (Nov 29): toilet flange and supply; sink drain, hot, cold; tub drain, and
  valve, spout and head on the wall at the drain end; shower drain, valve and
  head. Light box, outlet, switch, valve, shower head, handheld added on their
  own (handheld 6″ off the head line). Status Existing / New / Cap. Points stay
  when their fixture is set to Remove.
- [x] Field notes (Nov 29): "moving the fixture to the correct wall from the
  default is easy. but the plumbing points do not travel with it. they should
  be placed after fixtures are set as a 'place plumbing points' feature all at
  once perhaps." Now: **Place plumbing points** after the fixtures are set;
  "Put them back on the fixture" on a fixture moved later.
- [x] "we should add mirror and medicine cabinet to objects that can be placed
  in the existing plan" (Nov 29): centerline, width, height, bottom AFF;
  medicine cabinet recessed or surface.
- [x] Fold cards down (Nov 29): "can we also have object data input areas
  collapse after putting the data in? there is a lot of scrolling to get to
  where you want. perhaps a 'finish wall' or 'finish vanity' would collapse all
  entry fields to just 'Wall 1' and 'Vanity.'" Finish wall N / Finish toilet /
  Done on a point fold the card to one line with its numbers; tap the line, or
  the thing on the drawing, to open it. Kept on the phone per job.
- [x] Tap to fold (Nov 29): "can a double click on that icon hide the input
  fields instead of a 'finish' button?... iconography on the objects like the
  toilet, shower or vanity". Built as a single tap (owner agreed): tap a wall's
  number or an item's icon to point it out on the drawing and fold or open its
  card. Finish buttons kept. Icons drawn like the plan symbols.
- [x] UI pass, part 1 (Nov 30): sketches at
  https://claude.ai/artifact/BKgjbTmxpRTqXDPRnxUCso with the owner's comments.
  Names: "Job Planning Progress"; "Existing Conditions" on that page only,
  "Existing" everywhere else; "Tile Layout and Planning"; "Vanity Wall Layout";
  "Drawings" (was Sheets). Icons from the owner's references, redrawn: wrecking
  ball (Demo), studs and blocking (Framing), hands framing a scene (Design; the
  pencil is for editing), toilet in elevation, vanity with doors and legs and no
  bowl, mirror with a frame, short faucet with low handles. Job home is the step
  checklist with Continue and Details. Light and dark both.
- [x] UI pass, part 2 (Nov 30): floor plan views in a bar at the bottom with the
  owner's icons; a + on the drawing opens the add grid (fixtures, on the wall,
  plumbing and electrical, onto a wall you pick); tapping a fixture, point or
  wall on the drawing pulls its fields up in a sheet (above the number pad while
  typing; Done folds its card in the list).
- [x] Build mode shows its view (Nov 30): "when in build mode you can't know for
  sure which view you are in... add at the top left in highlighted orange which
  view the build mode is building in". The view's icon and name, top left of
  the drawing, like the selected tab. Switching views still means leaving
  Build mode ("good for keeping things safe from accidental edits").
- [x] Bug (Nov 30): "I rotated to landscape and decreased the size of the plan
  until it hid. but now there is nothing to bring it back even after closing out
  and restarting". The size button had moved onto the drawing (PR #36), so it
  hid with it. A "Show the drawing" bar now takes the drawing's place when hidden.
- [x] UI notes (Nov 30): "I think we need a way to get back to the main screen
  in a single tap... I don't always need to go to the plan before going to the
  home page" (a house button on the wall screen's top bar goes to the job home);
  "the window should be smaller and go to the bottom of the screen so that the
  plan can be viewed in full" (the + add grid is compact, at the very bottom).
- [x] Editing sheet like the add grid (Nov 30): "the screenshot here shows what
  it looks like when editing an existing item. I think they should behave the
  same way". The edit sheet sits at the very bottom too, shorter, over the tabs.
- [x] Shorter edit sheet (Nov 30): "most inputs will be 2-4 digits. and a lot
  of times fixtures will be tight against a wall. either left or right."
  Status and wall as pickers in the header; ⇤ Left wall / Center / Right wall ⇥
  snaps (a toilet snaps its centerline 15″ off the side wall); short number
  boxes, up to four across, with From right beside From left (type either);
  plumbing points one line each; drain side, swing, links, Delete under More.
- [ ] Snaps for doors and windows (Nov 30): "they usually have a margin against
  a wall and can't sit exactly on it" (e.g. snap to a set margin off the corner).
- [ ] UI pass, next: the wall screen (walls strip, Existing / Vanity / Tile
  switch, elevation first) and the takeoff (total bar). The vanity tab got
  Build mode and tap-to-change Dec 1.
- [x] A UI pass once existing → demo → design is done (owner: "I guess I need to
  think about UI at some point"). Done Nov 30 (job home, floor plan).
- Survey fixtures not laying out the floor plan: same item as under Survey and
  job home.
- [x] 2. Demo tab and demolition plan (Nov 29): tap a fixture, mirror, door or
  window to mark it coming out; tap a wall to gut it to the studs, again for
  the wall coming out; tap a point to cap it; floor comes up, ceiling comes
  down. Demolition list with Copy. Once walls are marked, the takeoff boards
  only gutted walls; a ceiling coming down gets drywall.
- [ ] Demo: a wall coming out doesn't change the room's shape in Design yet
  (drawn dashed); rare per the owner.
- [x] 3. Design ties into existing points; changes list (Nov 29). Each new
  fixture's points (placed in Design, or its typical ones) match the nearest
  existing point of the same kind that stays (same wall for wall points; a tub
  drain can serve a shower). Within 1″ both ways: no change; otherwise "move the
  sink drain 3″ right". New where nothing matches; existing points nothing uses
  listed to cap; a toilet rough-in that doesn't match the flange is flagged; a
  new mirror or medicine cabinet needs a light box on its centerline, 4″ above
  its top. Design view card with Copy, arrows on the drawing, a count on the job
  page.
- [x] Design hides what comes out (Nov 29): "once an item is marked as Demo or
  remove, that object doesn't show in the design tab. that way I can place new
  objects even in the same place as the old but I wont see 2 tubs on top of
  each other." Hidden on the drawing and in the cards; the plumbing points that
  stay still show; capped points are hidden.
- [x] As found: the drain's centerline stops at the drain (Nov 29: "the
  centerline of the sink in a vanity is what the mirror and light/sconces
  usually work off of. so in the elevation view, there is no need to project
  the centerline of the drain up above drain itself.")
- [ ] Changes into the Framing view's rough-in schedule.
- [x] 4. Existing wall elevation (Nov 29): the wall screen's **As found** tab
  draws the wall as found (fixtures, mirror or medicine cabinet, door, window,
  every point at its height AFF, centerlines for the toilet, drain, mirror,
  light and valve), the measurements (saved on the floor plan's items, entered
  once), and this wall's changes. The vanity tab reads the existing drain and
  light box from the points (read-only). A new vanity is compared on the vanity
  tab's sink centerlines, drain and supply heights and light boxes. Light boxes,
  outlets and switches the design doesn't touch stay (not "cap").

## UX review (Dec 2, 2026)

A new job walked from scratch on an iPhone-sized screen, looking for where a
first-time user would stumble. Owner: "is there any way for you to review the
workflow or the app so far as a whole and consider what might make it more user
friendly?" On the room: "building a room should be as simple and fast as
possible so the user can see something real pretty much immediately. I
typically sketch out a room first with the measurements on paper and then input
into the app. I can't say that is the same for everyone so I think we need a
good clean direct to app input that is easy to do for anyone." On doors and
windows: "do you think once the walls are closed in that a prompt for 'any
windows?' or 'any doors' would be better?"

First five minutes (built Dec 2):

- [x] An empty job opens on the room entry only (two sides for a square room, or
  walk it), no empty drawing, no red check before anything's entered.
- [x] When the room closes, the walls fold to one line each.
- [x] "What's in the room now?" (Existing) / "What's going in?" (Design): big
  buttons, door first, then window, tub, shower, toilet, vanity. Stays until
  there's a door and a fixture.
- [x] New fixtures and doors go in the first open spot (no more piling up on
  wall 1 with red overlap checks).
- [x] The vanity setup no longer asks "Who is this bathroom for?" again (set on
  the job, in Details; still in the vanity form).
- [x] Jobs screen: the old tools' links are gone (still at /legacy/).
- [x] Item labels off the printed sheets (owner: "we can simply name the drawing
  sheet to specify demo vs new").

- [x] Walk the room on the drawing (Dec 2). Owner: "building the room is still
  kind of clunky. instead of the turn left or right 90 buttons, is there a way
  to have arrows appear on the plan itself that can be tapped so one doesn't
  have to imagine walking along the wall ... instead of wall thickness
  appearing we just keep a simple line drawing ... we have other data to
  collect like 2x4 or 2x6 wall but in all honesty, one can't really know until
  demo anyway. just assume." Type a wall's length; Left and Right arrows appear
  at its end on the drawing (and as buttons); a ✓ Close arrow when one wall can
  get back to the start fills in the last wall. Plain lines while walking, studs
  assumed 2×4 (change later by tapping a wall). "Back one wall", "Type every
  wall instead". Angles other than 90°: tap the wall afterwards.

- [x] Draw the room full screen (Dec 2). Owner: "the process for building it
  just isn't simple enough. I really think it should be a separate screen mode
  that has no fields to input data except for when you input the wall
  dimension. so a full screen experience ... I can see a vertical finger drag
  followed by a dimension input and the option to add another, undo or close
  off after each stroke." And: "keeping it in the orientation in which it is
  drawn is important yes. one will likely position themselves in a way that
  allows them to look into the room through the door and draw it that way. but
  let's test that out." Draw the room: drag a line (snaps to up, down, left,
  right) from anywhere; the number pad comes up for its length; Undo; ✓ Close
  when one wall gets back to the start; tap a length to fix it. The room keeps
  the direction wall 1 was drawn (Room.startHeading). Square corners only for
  now; angles by tapping a wall after.
- [x] Lengths in feet and inches on the drawing screen (Dec 2). Owner: "when I
  pressed 9 and then 'ft' it saved that and figured it was done ... sometimes a
  user may get a measurement that someone calls out as 9 foot 2 ... when I input
  inches I can type 110 but tapping the 1/2" or 1/8" doesn't register in the
  length. it closes the number pad". One length box now: 9, ft, 2 → 9′-2″;
  110, ½ → 110 ½″; a readout beside it says what it understood; the pad stays
  up until Done. Bigger length labels on the drawing.
- [x] Closing the room without guessing (Dec 3). Owner: "I don't see the
  option to close in the walls anymore. when I get to the wall before the
  leftover connecting piece that will close the wall, I feel there should be an
  option to 'extend to starting point line' ... then simply a 'close' button.
  I think finishing the last 2 walls isn't always perfect ... I doubt
  measurements from within a room will ever perfectly close a room ... it
  closed up on a route I didn't understand and was incorrect." A faint
  crosshair through the start; "Line up with the start: …" while typing a wall
  that runs the way wall 1 does (only that wall changes); ✓ Close here (this
  wall runs to the start) or ✓ Close (one wall straight across). No
  fill-in-the-last-two on the drawing screen. Bubbles about 30% smaller, sized
  to the screen so they stay readable when the pad is up.
- [x] Viewing vs Build (Dec 3). Owner: "there really isn't much of a difference
  in the plan build mode ... should we differentiate the two more?" then "this
  makes a lot of sense ... Build is building. the other is for viewing. let's
  think of it that way moving forward." Viewing: one finger pans (once zoomed
  in), pinch zooms, double tap zooms; a tap shows the numbers read-only with
  "Viewing. Tap Build to change it."; no +; nothing slides by accident; in
  Demo, marking needs Build. Build: drag along the wall, +, snaps, edit
  sheets, as before. Same on the vanity wall.
- [x] Build shows what you're building (Dec 3). Owner: "I don't think we need to
  see all the walls listed in build mode ... if I want to edit a wall, I can
  click it and change dimensions." The wall list and item cards hide in Build
  (checks stay).
- [x] A wall edit that opens the room (Dec 3). Owner: "we need the same wall
  extension logic as when we do the walkthrough where it can tell the distance
  needed to close the gap ... I think the user would be better off deleting
  the walls one at a time or maybe 2-3 connected walls and redrawing to close
  the loop again." Crosshair through the starting corner; a card "The room is
  open by …" with one-wall fixes (each changes one wall's length) and "Take off
  and redraw: Last 1 / 2 / 3" (asks first, then Draw the room from there).
  "Fill in last two walls" is gone; a drawn room no longer falls back to the
  walk or its "Wall N →" arrow. No moving walls (by decision).
- [x] No turn words in wall construction (Dec 3). Owner: "add to the backlog that
  we can eliminate all language in wall construction about turning left or
  right 90°." Gone from the wall cards and sheets ("Then turn to wall N", Right
  90° / Left 90°, "turn right" in the folded line) and from the old arrow walk
  (an unfinished room shows "Keep drawing the room" / "Start over"). "Type
  every wall instead" and "Insert a wall after this one" are gone too (they
  needed turns). An angled corner, if a room has one, shows its angle and "Make
  it square".
- [x] Landscape Build tool column (Dec 3). Owner: "I think a slim column is a
  good idea. I also think they should be in the right hand panel with the
  checks. so they might need to be icons. a tape measure for dimensions ...
  perhaps the existing label can stay for now ... the + button menu is too wide.
  I think it should pop up over the right hand panel and be two object icons
  wide ... it may need a rounded box around the column". In landscape Build: a
  rounded column at the left of the right-hand panel with Add (+), Points (a
  point ring; its word says All/Plumb/Elec/None), Dims (tape measure), Size,
  View (an eye: back to viewing). Nothing on the drawing but the view tag;
  sheets and the + menu open over the right panel beside the column, two icons
  wide. Portrait unchanged.
- [x] Column on the far right, + as the round button under it (Dec 3). Owner:
  "let's swap the icon column with the points box so the column is on the
  right ... remove the word add and move the + icon to the bottom of the
  column ... go back to the original circle size ... that way there is
  continuity between the views."
- [x] Editing in landscape Build (Dec 3). Owner: "when editing an object, the icon
  panel and + button get in the way. is it possible to hide those and expand
  the edit window to the far right to fit all of its input fields? no side
  scrolling." While an edit sheet is open the column and + step aside and the
  sheet runs to the right edge; name and Done on top, the status and wall
  pickers on the next line. The + menu still opens beside the column.
- [x] Job home: fewer steps (Dec 3). Owner: "in regards to the home screen, how
  relevant is the 'existing, demo and design' sections" / "perfect. let's do
  that. and set up an 'Elevations' section that would include the subsections
  of vanity wall and tile layout and planning". Floor plan is one step with
  Existing Conditions, Demo and Design as slim rows inside; Elevations is one
  step with Vanity Wall Layout and Tile Layout and Planning. Tap a row to go
  there; tap the step for its first part not done. Each counts as one step in
  the progress bar; a part with nothing to lay out (no vanity, no tub or
  shower) is greyed and not counted.
- [ ] Build mode the same across every screen, in look and feel (owner, Dec 3:
  "let's add a note to synchronize build mode across all areas in look and
  feel. plan drawings favor landscape. elevations favor portrait. so they
  should be optimized for each."). The floor plan's landscape column, the
  vanity wall's Build, the Tile tab and Existing tab: one set of tools and
  icons; plans laid out for landscape first, elevations for portrait first.
- [x] Demo only marks what comes out (Dec 4). Owner: "let's also remove the
  ability to add items or objects in the Demo plan/build mode. it is only to
  mark items for removal. including the floor. I added new toilets and they did
  not appear in the demo plan but they did show up in the design plan." The +
  was hidden in portrait Demo but still showed in landscape Build (and Build
  brought it back in portrait). Now no + in Demo or Framing anywhere. (New
  fixtures belong to Design, so they never show in Demo.)
- [x] Landscape Build: the view as a header, a full-height column (Dec 4). Owner:
  "move the 'design' label to its own bubble above the scrollable 'checks'
  window ... a nice clear header that fills the space between the drawing
  window and the column of buttons on the right. the + button should move to
  the bottom of the screen and we should expand the column of buttons to fill
  the space ... we need more buttons but I don't know what we need. any ideas
  would be helpful". The header shows the view; tap it to switch views.
  Column: Undo, Redo, Labels (fixture names on the drawing on/off), Points,
  Dims, Size, View; + at the bottom.
- [x] Build the same across screens, step 1 (Dec 4): Undo/Redo shared by the
  floor plan and the vanity wall (Undo on the portrait tool row of both).
- [x] One Build across the app (Dec 4). Owner: "ok let's move forward with the
  vanity and tile landscape. I want it to be the exact same as the plan
  landscape builder. it should be identical in its function and appearance. if
  this means rewriting how it is portrayed now, that is fine. I think the
  horizontal build mode in landscape should be the same throughout this app.
  even if portrait is preferable in elevation. that may just be for the user
  to determine". Floor plan, vanity wall and Tile share one Build
  (`src/screens/buildRail.ts`): landscape has the view header ("Wall 1 · Tile /
  Tile", tap to switch views), the full-height column (Undo, Redo, the screen's
  own toggles, Size, View) and + at the bottom (kept as a blank spot where
  there's nothing to add); portrait has the view badge and one row (Undo, the
  toggles as icons, Exit, Size). Viewing pinches and pans on all three. The
  Tile tab got Build for the first time.
- [ ] Tile tab: tap the drawing to edit (the niche, the courses) in the sheet,
  as the plan and vanity wall do; for now its fields stay in the panel beside
  the drawing in Build. And what the Tile + adds (a niche? a bench?).
- [x] MEP instead of Points (Dec 4). Owner: "in the view screen, instead of
  'points' what if we change it to MEP for mechanical, electrical, plumbing? I
  don't know how much mechanical there will be but they are all known to be
  together in traditional plans. this would act as a view that shows each
  category isolated so solves our challenge of showing an electrical plan and
  plumbing plan. I think the default should be off. tapping the button turns
  on mechanical first ... then electrical ... then plumbing ... restarts the
  cycle. UI wise, I don't know what would be best." One button that cycles
  (one tap each, as described): the letters M E P with the one showing lit in
  its color (green, gold, blue, the points' colors), plus the trade's name when
  not in Build. Off by default. Adding a point turns on its trade so it isn't
  hidden. Mechanical points to start: Exhaust fan (ceiling) and Register
  (floor), in the + menu. Drawings get a Mechanical plan sheet when a job has
  any. Design's move arrows follow the trade showing.
- [x] MEP in every plan view, the rest drawn light (Dec 4). Owner: "the MEP
  button should be available in all plan views. also, I think when MEP is
  active, all objects lose any fill color or shading and get a light line
  weight. I think it is important to be able to see the corresponding MEP
  objects with ease. while a toilet is a plumbing object, the flange location
  is more important ... the boxes for clearances goes away. the orange fill
  goes away and the object lines become less important but still visible."
  MEP shows in Existing, Demo, Framing and Design; with a trade on, fixtures,
  doors and windows are thin gray lines, no fill, no clearance boxes, and the
  points are heavier. The plumbing, electrical and mechanical sheets print the
  same way. In Demo, turn a trade on to see and cap its points.
- [x] MEP on: only its points can be tapped, only its points dimensioned
  (Dec 4). Owner: "let's also make the only objects selectable in MEP mode the
  corresponding MEP points. I'm also thinking that when getting dimensions in
  MEP mode, the only objects that should be dimensioned are the MEP objects
  themselves. since their centerlines are what matters. sometimes they get put
  in place before objects go in." Fixtures, doors, windows and walls don't
  respond to taps while a trade is on. Dims: along each wall from the corner
  to each point's centerline, plus the out-from-wall number for floor and
  ceiling points (flange, drains, fan, register).
- [x] Vanity wall elevation: Dims, heights on the left, dashed lines, MEP
  (Dec 5). Owner: "I want to add the dims button here too. I like the vertical
  string of key heights on the right, but it should be off until turned on ...
  the dimensions on the X-axis will be our Dims. the key levels for object
  heights will be moved to the left and only appear when Dims is on. let's
  also split the objects up into MEP as well and have it behave identical to
  the plan MEP mode. all the key elevation levels are good to have except the
  toilet tank top. we can lose that one. we just need to organize them
  better. I also think it would be helpful to have horizontal dashed lines
  that lead to the object from the object height column. the horizontal
  extension lines should be able to turned off also." Built: Dims (off to
  start) shows the string along the floor and the heights up the left; Lines
  (on with Dims, can be turned off) runs a dashed line from each height to its
  thing. MEP is the plan's button and setting: off hides the rough-in (drain,
  supplies, boxes, outlets, switches) and lists the fixtures' heights (ceiling,
  counter, splash, faucet, mirror, cabinet); a trade lists only its points'
  heights and dimensions their centerlines along the floor, draws the rest
  light, and only its points open when tapped. Tank top is gone. The
  presentation and the E- sheets still show everything.
- [x] Vanity wall: a bigger drawing with Dims on in portrait (Dec 5). Owner:
  "in portrait the dimensions shrink the drawing too much which defeats the
  benefit in portrait mode ... how can we get the plan to be bigger?" Built:
  only the numbers up the left; each name sits small on its dashed line inside
  the wall (none with Lines off). Pinch, drag and double tap zoom work in Build
  too on the vanity wall (nothing there drags). Sheets keep the names in the
  column.
- [ ] Ceiling lights and fans: dashed arcs back to their switch (owner, Dec 4:
  "will eventually have dashed arc lines back to their corresponding switch but
  that will be later if we decide to link them with objects"). Needs a link
  from a light or fan to its switch.
- [ ] More mechanical points if needed (duct runs, a wall register, heater);
  what else the owner wants under M.
- [ ] More Build column ideas to try: Notes (drop a note on the drawing),
  Snap on/off, Whole drawing (zoom out), Checks on/off.
- [ ] Icons for Points and Exit to settle (owner: "not sure what for exit ... not
  sure what for the points"); now a point ring and an eye.
- [ ] (Was:) Landscape Build mode: the buttons across the top (view tag, Points, Dims,
  Exit, size) cover parts of the plan (owner, Dec 3: "lets add to backlog for UI
  to have landscape build mode run the buttons to a better location. I don't
  know where that is yet. and maybe develop some icons instead. still thinking
  about it but I want to record it before I forget."). Ideas to try: a slim
  column down one side in landscape; icons instead of words (points, dims,
  build/exit, size).
- [ ] More ways to tell viewing and Build apart (owner: "after this change I'll
  keep track of some other ways to distinguish the two").
- [ ] Draw the room: angled walls (long press?), and a way to start a stroke
  from any corner; see how it tests in the field.

Next, one at a time:

- [x] Existing or new: the add grid says which it's adding ("Add what's there
  now" / "Add new", with a line on switching views). Dec 3.
- [ ] The Tile tab in the same builder style as the plan and vanity wall.
- [ ] The same small tool row on every drawing (Dims, Build, Whole drawing);
  two-finger pan on the floor plan (one finger moves fixtures).
- [x] Notes in the shortcuts menu: "Notes on the drawings", n open, to N-1.
  Dec 3.
- [ ] The explanations on each screen ("Existing conditions as measured…", "How
  it's figured") behind an ⓘ once read.
- [x] Takeoff: one "Set your prices once" note (lines with sample prices marked
  *). Dec 3.
- [ ] Contractor, homeowner, address on both the survey and job details (same
  data, asked in two places).

## Drawings (Dec 2, 2026)

Owner, what matters most: "an option scaled for print on 8.5x11 for ease of home
printing", "an option scaled for excellent viewing on an iphone screen", "ability
to add comments ... the idea being that if no physical drawing exists, notes can
be made easily digitally and then printed later or simply edited on the plan
itself", "plans", "elevations". Sketches 11–14 on the UI canvas. Title block:
"leave filler in for the title block for now". No finger sketching.

- [x] Step 1: the Drawings screen (job home → Drawings): P-1 floor plan, P-2
  existing and demo, an elevation for each vanity wall (with what was added on
  it) and each finished tile wall. On the phone: fit to the screen, pinch to
  zoom. Paper 8½×11: the biggest standard scale that fits (½″, ¾″…), the page
  turned to allow it, a scale bar, general notes and a filler title block.
  Print this sheet or Print all.
- [x] Step 2: notes on the drawings (built Dec 2). Tap + Note, then the spot;
  write it (the keyboard comes up). Numbered bubbles pinned to the room, shown
  on every drawing of that spot and on the floor plan and wall screens. Resolve,
  then Archive; Put back. "Also add to punch list". Printed: open notes as
  bubbles and listed in the title block; a notes page (N-1) with a key plan and
  every open note.
- [x] Zoom on the drawings (Dec 2). Owner: "pinching to zoom is kind of clunky
  ... it is acting like an image when you pinch to zoom ... I had envisioned a
  single tap and drag to move around a zoomed in object". The app zooms the
  drawing itself: pinch redraws it sharp, one finger drags, double tap zooms in
  or back out, Whole drawing resets. Lines stay thin when zoomed.
- [x] (Done above.) Notes on the drawings. Owner: "notes should also appear where they
  correspond to. I think they should behave just like the punchlist list and
  can be marked as resolved and go to an archive. the idea is that notes can be
  made on the fly and can be resolved later. whether that is adjusting the plan
  like moving something 5" or having confirmed with the boss that the client
  desires a 36" vanity if it fits." Numbered bubbles pinned to the room, shown
  on the floor plan and wall screens too; resolve → archive; printed beside the
  drawing or on a notes page with a key plan.
- [x] Printing through a PDF (Dec 2). Owner: "the print button isn't
  responding. should we treat it like the share button we use for notes and
  such? that was working". iPhone won't open the print screen from a
  home-screen app, so the app makes a PDF (letter pages at the drawing's scale,
  200 dpi) and hands it to the share sheet: Print, Messages, Mail, Files.
**To finish the drawings** (owner, Dec 2: "I think we should wrap that part up first"):

- [x] Pick which sheets go in the set: "In the set" / "Left out" on each sheet;
  PDF of the set.
- [x] Plumbing and electrical plans (owner, Dec 2: "it would be wise to add a
  plumbing plan and an electrical plan. these are pretty standard but they would
  help declutter the floor plan. so we'll have to think about those 2 views in
  the floor plan section of the design and existing tabs too"). P-3 Plumbing
  plan and P-4 Electrical plan (the design, that trade's points, what moves and
  what's new); P-1 is now walls, fixtures and dimensions only. On the floor
  plan, a Points button in Existing and Design: Points (all), Plumbing,
  Electrical, No points.
- [x] Existing elevations as sheets: every wall with something on it, as found.
- [x] Framing plan as a sheet (P-5).
- [ ] Dimensions to each point on the plumbing and electrical plans (from the
  wall's left corner, like a rough-in plan), and a legend of the letters.
- [ ] The tile walls' framing elevations and niche details (the Tile tab's A-1
  and A-2) in the set.
- [ ] Lists as sheets: the rough-in schedule (vanity wall), the plumbing and
  electrical changes, the demolition list (the job step said "plans,
  elevations and lists").
- [x] The real title block: company name, phone, license (set once for every
  job), and a logo. Built Dec 11: Settings › Title block, four styles.
- [x] Line weights tuned on paper (Dec 11: Settings › Line weights, test sheet).
- [ ] The PDF's lettering in Barlow, not Helvetica.
- [x] Check a print's scale against the scale bar on paper. Owner, Dec 2: "I
  verified that the scale is correct".
- [ ] Step 3: arrows and clouds on notes.
- [x] First printed sheet (Dec 2): "success!" (P-1 of Carl's Bath on paper).
- [x] Labels crowd on the printed plan (seen on that print): "Toilet (new)" runs
  into the flange tag, "Mirror (new)" and "Vanity (new)" print on top of each
  other, the shower label sits on its drain. Owner (Dec 2): "remove labels in
  the drawing since we can simply name the drawing sheet to specify demo vs new
  etc." Take the item labels off the sheets; the sheet's name says which it is.
- [x] Line weights on the printed sheets (owner: "line weights but I don't even
  know how we address that"). Built Dec 11: three pens in Settings.
- [ ] Line weights, later (owner: "I think it will grow as time goes on"):
  more groups (MEP, new vs existing, notes), jamb lines at door openings on
  the plan, a closer look at the screen's paper preview (it shows lines
  heavier than they print).
- [x] The title block: company name, phone, license, logo (built Dec 11).
- [ ] Existing elevations (walls with points but no vanity or tile) as sheets.

- [x] Overhead lighting and switch legs (owner, Dec 11: "we need to be able to
  add overhead lighting into the electrical plan and curved lines from the
  switch to the fixture. similar to how electrical plans actually work").
  Built Dec 11: Ceiling light, Recessed light, Pendant in the + grid; a
  switch's Turns on; curved dashed lines on the electrical plan and P-4.
- [ ] Electrical plan, next: a symbol legend on P-4 (the owner's example has
  one), 3-way switches (two switches on one light), and switch legs on the
  wall screens' sheets (only the floor plan's switch sheet has Turns on).

## Parts to order (Nov 30, 2026)

Owner: "building a supply or parts list in app during construction that can
link to home depot or amazon or a pre programmed parts supplier so if I need to
order something I can click the link and the words I typed or spoke would
direct to the search bar". Stores: "for now, home depot, amazon and lowe's."
Lists: "one list for each job. a running list is also a good idea for quick
thoughts about what to order before one forgets. it should somehow
differentiate itself from specific job lists." Reminders: "some things you
can't forget to order at the end of the day and some things can wait."
Sketches 7–10 on the UI canvas: "that looks excellent and reads cleanly."

- [x] A job's parts list (orange) and a running list not tied to a job (yellow,
  dashed, notepad icon, on the Jobs screen above the jobs). Order today / Can
  wait / Ordered. Home Depot, Lowe's and Amazon buttons search the part's
  words. Check off to Ordered ("Lowe's · Today", or Have it). Move a part
  between a job and the running list. Quick add keeps going for several parts.
- [x] End-of-day reminder as a repeating phone calendar alert (time, days).
  The owner understands it goes off even when everything's ordered.
- [ ] Reminder from the app itself that reads what's left to order, and text
  or email (owner: "eventually with a full fledged app, the reminder can come
  from the app itself with an accurate read on the materials left to order").
  Needs the server (Milestone 8) or the App Store version.
- [ ] The running list is kept on the phone (like prices), not in a job file:
  export doesn't carry it. Moves to the server with sync (Milestone 8).
- [ ] Takeoff → ordering list (owner: "that is mainly an estimating tool but
  could very well become an ordering list. so we should keep that in mind").
- [ ] Speak a part (hold to talk; see Voice entry). The mic in the add sheet
  isn't there yet.
- [ ] A "pre programmed parts supplier" beyond the three stores: an editable
  search link.

## Shortcuts and punch list (Nov 30, 2026)

- [x] **Done adds the typed item** (Dec 10, 2026): "when adding a note or
  punch list item, I am tempted to tap “done” after typing the item. but done
  closes the window and doesn't add the item. “add, keep going” saves it but
  also doesn't close the window." Done (or a tap outside) adds it, then
  closes; parts list too.

Owner: "a button somewhere, maybe near the dark mode icon that is a shortcut to
a few options. maybe once tapped it can open a shortcut to the current job's
order list and another list similar to the order list that is a punch list.
sometimes those thoughts arise as I see something and need to record it.
ideally this would be a list shared amongst everyone on the project. that
could be a permissions thing later." "I'm sure it will grow to other items
aside from ordering and punchlist."

- [x] Shortcuts button (lightning bolt) beside the dark mode button on every
  screen: Job home, Parts to order, Punch list, Running list, each with + to
  jot it down right there (the list opens with it added, Go back returns).
- [x] A punch list per job (blue): open / done, where on the job, "Order a
  part for it". Parts and punch list cards side by side on the job home.
- [ ] Punch list shared with everyone on the project, with permissions
  (Milestone 8, accounts).
- [x] Archive done items (Dec 1). Owner: "can we quickly add the ability to
  archive the competed tasks in the punch list? maybe a master list of exported
  tasks for the project. I also want to be able to share the completed tasks on
  the screen before archiving and deleting from the screen." Done items: Send
  done, then Archive (off the screen, into the job's archive at the bottom).
  The archive is the job's master list: Send the archive, Put back on the list,
  or Delete for good.
- [ ] Punch list: a photo with each item; who it's for (trade); print or send.
- [ ] **Photos on a job** (owner, Dec 28, after launch): take a picture of existing conditions or a punch item and
  keep it with the job (camera through the App Store app).
- [x] Send a list as a text (owner, Nov 30: "an export feature for the current
  punch out list and materials to order that can be sent as a text message
  ... a dash or something to distinguish the items"): Send on the parts list,
  running list and punch list opens the phone's share sheet. A dash for each
  item, Order today first; ordered parts and done punch items left out.
- [ ] More shortcuts as they come up (owner expects it to grow).
- [ ] Home button (owner: "I see the home button on some screens but not
  all"): only the wall screen has one, because its back arrow goes to the
  floor plan; everywhere else in a job the back arrow goes to the job home.
  Job home is now also the first shortcut on every job screen. Owner is
  tracking where it's missed.

## Pages for other people (Nov 30, 2026)

**A later project** (owner, Nov 30: "I want to put those 3 items as a later
project"): Print or share on every sheet, the crew page (demo and new), and
the tile setter page.

Owner's answers about paper, texts and memory, and the plan they lead to, are in
`docs/combined-app-plan.md` under "What sets it apart".

- [ ] **Carpenter in the field first** (owner, Nov 30: "some carpenters in the
  field may need to use the app to print a page or solve a wall that the
  boss/owner may not have gotten around to"):
  - "Just this wall": start from one wall's width (and tub, vanity or niche)
    without walking the room. Today a wall has to be added in the floor plan
    first; the room doesn't have to be closed.
  - Print or share from the phone: a Print button on each sheet and page.
    Today the tile sheets only download.
  - Later, with accounts: crew can solve and print; prices and labor costs can
    be hidden from crew; the owner sees what was changed in the field.
- [ ] **Tools for tomorrow / next project**, shared with the crew. Owner: "we
  rely on memory to communicate to others which tools we might need the next
  day or for the next project then have to remember to text the group".
- [ ] **Tile setter page**: layout, start lines, courses, niche, cuts. Owner:
  "the tile setter usually has to figure things out himself after the framing
  is done with little instruction".
- [ ] **Crew page: what comes out, what stays, what's new** (Demo list +
  changes list). Owner: "knowing what gets demoed and what is a new feature is
  also usually verbally communicated".
- [ ] **Client page, read-only**: milestones ("tub set") and punch items.
  Owner: "a way to check in and be kept in the loop".
- [ ] **What fits, for the client**: biggest vanity, toilet rough-in, mirror and
  light fixture sizes, with a decide-by date. Owner: "so they can make a more
  informed decision about what to buy and even possibly by what day".
- [ ] Task list during the job (not only close-out).
- [ ] Photo of a stud sketch kept on its wall.
- Before accounts these go out as a page or PDF by text; after Milestone 8,
  live read-only links.

## Voice entry (idea, Nov 30, 2026)

Owner: "some contractors in my experience like to take voice notes. typing is
cumbersome at times because of gloves etc. what do you think about having a
voice mode that can be activated that will guide a user through the questions
or walking a wall that will show instructions on screen and what the microphone
picked up in text for as confirmation? it would be a way to measure and input
maybe the basic data points without typing." Answers: **hold to talk**; nobody
they know uses a Bluetooth laser measure, "compatibility in the future would be
nice."

- [ ] 1. Voice notes: a mic button on a wall, fixture or the job records an
  audio note kept with the job (works in Safari, offline).
- [ ] 2. Try-out: hold-to-talk entry for wall lengths only, with a reader for
  how measurements are said ("five-four and a half", "sixty-three and a
  quarter", "eight foot two", "five-eighths shy of sixty"), tested like the inch
  reader. Find out whether speech recognition works on the owner's iPhone, in
  the home-screen app and with poor signal (Safari's is Apple's server-side
  recognizer; flaky in home-screen apps).
- [ ] 3. If it works: the guided walk-through (big prompt, what was heard, what
  it was taken as, "next / redo / back / right / left / done"; prompts read
  aloud as an option), then fixtures and ceiling height.
- [ ] 4. With the App Store version (Capacitor): on-device speech that works
  offline, and Bluetooth laser measures (Bosch, Leica) filling the field.

## Checks

- [ ] **Override a check by hand** (Nov 29, 2026): "we'll need a way to
  override some of the checks and indicate that it is manually overwritten and
  why and when. a lot of these small bathrooms will not meet some of these
  clearance checks. and that is just the truth." An overridden check stays
  listed but marked (who/when/why), drops out of the job summary's count, and
  prints on the sheets as accepted. Applies to floor plan clearances, vanity
  checks and survey flags.
- [ ] **Your own checks** (Dec 4, 2026): "ability for user to set their own
  'checks' as to be compliant with their own code and rules of thumb. this
  isn't an architect stamping app but a way for builders to keep rules and
  applicable codes within reach when planning and building." Each builder
  keeps their own set: change the numbers on the built-in checks (e.g. toilet
  side room 15″ → 16″, clear in front 21″ → 24″), turn checks off, and add
  their own rules with a note on where it comes from (local code, inspector,
  rule of thumb). Saved as their standard for every job. Goes with the Key
  Dimensions rows (`src/plan/rules.ts`) and the override above.
- [ ] **View, edit and set defaults and checks** (Dec 10, 2026): "at what
  point to we add in the ability to view, edit and set defaults and checks?
  ... this is something the user could personalize after we build a default
  library of some common ones like toilet clearance and such." Plan: no new
  database; a "My numbers" screen (in Settings → Bath settings, owner Dec 12) reading the Key Dimensions library, the
  builder's changes saved on the phone (like prices) and carried by sync
  later. Two lists: checks (warn below/above) and starting numbers (outlet
  height, vanity height...). Step 1 before it: move the numbers still written
  into the vanity, tile and survey code over to the rules table.
  - [x] Step 1 (Dec 13): the floor plan's six clearance checks in Bath settings → My numbers:
    your number or Off, standard and source shown, Back to standard. Kept on the phone, in the backup.
  - [x] Default and My numbers (Dec 13): the app loads Default; a change makes your own set, which
    you can name; "Using: Default | yours" picks between them and Default never loses yours.
  - [x] Starting heights (Dec 14): outlet, low wall outlet, bidet outlet, switch, wall light, sink
    drain and supplies, toilet supply, tub and shower valve, shower head, counter. A new thing starts
    at the set in use; a job already laid out keeps its numbers. Owner, Dec 13: "let's have the app load
    the defaults and when a user overrides the default ... that becomes 'my numbers'".
  - [ ] Toilet seat height and the mirror (both set by the vanity presets today) as starting numbers.
  - [ ] Code check list (Dec 13, owner verifying on the code sites): update the numbers, add the
    edition to each ("IRC 2021 R307.1"), and a "reminders, not a code review" line at the top of My
    numbers. Sheet: https://claude.ai/artifact/Vb6SvTY415zDx1rURXZpyu
  - [ ] A change on one job stays on that job. Later maybe "Use this as my number" in a sheet.
- [ ] **Styles** (owner, Dec 13): "I haven't yet found myself using the vanity presets. perhaps that
  gets built in to some kind of 'style' where the user could set tight dimensions or checks like add
  a grab bar for aging in place. they could load a style that would help them remember what all goes
  in or is left out." The presets (Tight / Standard / Comfort / Aging in place) become loadable sets
  like My numbers, each with a short list of what goes in.
  - [ ] The vanity's own checks (toilet side room, sink to wall) still use their built-in numbers.
  - [ ] Your own added rules with a note on where they come from.

## App

- [x] **Show which version is running** (e.g. a date or number on the jobs
  screen), so a field test can tell whether the phone picked up the latest
  update. The app updates itself in the background; the open copy keeps
  running until it's closed and reopened (Nov 27, 2026).
- [ ] Custom domain for the site.

### Subscription tiers (idea, Dec 5, 2026)

Owner: "perhaps we have a basic plan that covers floor plans and elevations.
another tier adds the tile builder for walls, niches and floors. another tier
adds takeoff. top tier has all features." Planned, not now: needs accounts
(Milestone 8). See `decisions.md`, Dec 5.

- [ ] Tiers: basic (plan + elevations), + tile, + takeoff, all.

### App Store version: things to plan for (Dec 4, 2026)

Owner: "if I do decide to pursue building an app store ready app with your
help, what are some real world problems I'll need to consider broadly.
especially if it is a way to make money". What we talked through:

- [ ] **Prove people will pay first.** Get 5–10 other remodelers using it free
  through TestFlight (Apple's test copies) before building payments. Places to
  find them: supply houses, tile shops, builder groups, Facebook remodeling
  groups, NARI. Decide who pays: the working owner, or a company for its crews.
- [ ] **Apple's rules and costs.** $99/year developer account (set up an LLC
  first). Every release is reviewed (a day or two); apps that are just a
  website in a wrapper get rejected, so it has to work like an app (offline,
  camera, sharing, notifications). Apple's cut: 15% under $1M a year (small
  business program), else 30%; the rules on paying outside the app have been
  changing in the US, so check what's current then.
- [ ] **Accounts and sync (Milestone 8).** Paying users expect jobs on every
  device, shared with a helper, safe if a phone dies. Needs a server and
  logins (a monthly bill that grows with users); Apple requires account
  deletion inside the app and "Sign in with Apple" when other logins are
  offered; two people editing the same job offline has to merge cleanly.
- [ ] **Clients' data and privacy.** Jobs hold names, addresses, photos: a
  privacy policy, Apple's privacy labels, secure storage, backups (lost data
  loses customers fastest).
- [ ] **Liability.** The app gives clearances, rough-in heights and checks.
  Terms of service ("verify in the field"), say "typical" rather than "code
  required", ask the insurance agent about errors-and-omissions coverage.
  Codes differ by town: see "Your own checks" above.
- [ ] **Pricing.** Trade apps usually charge a monthly subscription (often
  $10–40/month a user) with a free trial; a one-time price doesn't pay for
  servers or upkeep. Common setup: one job free; more jobs, sync and PDF
  sheets paid.
- [ ] **Upkeep and support.** iOS changes every year and can break things;
  paying customers expect answers. Android from the same code (Capacitor) is
  possible later, but it's another store, more phones to test, more support.
- [ ] **Keep the code handoff-ready.** The owner owns the code and decisions;
  keep the notes (CLAUDE.md, this backlog), tests and plain structure so
  another developer could pick it up.
- [ ] **Name and business side.** Check the app name for trademarks and in the
  App Store. Apple collects sales tax in most places; the income is business
  income: talk to an accountant.
- [ ] **Suggested order:** keep field testing on your own jobs → other
  remodelers on TestFlight free → accounts and sync → free trial and
  subscription → submit to the App Store.

## Open questions (from the plan)

- [ ] More than one bathroom per job: one job with several rooms, or one job per bathroom?
- [ ] Is an estimate or price a separate record, or part of the job?
- [x] Does the contractor see the same app, or a read-only report and sheets?
  Answered Nov 30: the working owner is the target user and uses the app; other
  people (client, subs, crew) get read-only pages. See the plan, "What sets it
  apart".
- Furring and tub-fit rules: same item as under Tile and niche.
