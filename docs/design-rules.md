# Design rules

The app's look and behavior rules, in one place. **Read this before changing
any screen.** When the owner gives a new rule, add it here the same day, dated,
in their words where possible. If a change breaks a rule, either fix the change
or ask the owner and update the rule. Don't let them quietly drift apart.

Status: **approved by the owner, Dec 5, 2026.** Rules marked *(Approved Dec 5)* were Claude's proposals that the owner approved.

---

## 1. One frame, four views

> "all the views existing, demo, framing and design should look and feel the
> same just like in plan mode." (Dec 5)

- Every drawing mode has the same four views, in this order, in the bar at the
  bottom: **Existing · Demo · Framing · Design**. Today that's the floor plan
  and each wall's elevation.
- **Every wall has a Design** (owner, Dec 7): the vanity, the tile, or on a
  plain wall, what stays from Existing (read only) plus what's added there.
  A wall tiled only part way (a tub's end wall) shows whole, with the tile run
  shaded; tap it for the tile layout (Dec 7).
- All four views of a drawing use **one shared frame**: the same card, the same
  tool row, the same drawing size. A view changes *what is drawn*, never *where
  the room or wall sits or how big it is*.
- **Same scale across the four views.** The room (plan) or the wall (elevation)
  lands in the same spot at the same size in every view. The scale comes from
  the room or wall itself, never from what's on it (labels, dims, points).
  Room for labels and dims is set aside the same way in every view.
- Switching views keeps the zoom and pan where they were.
- **Size**: in portrait, a taller drawing. On the walls in landscape, it zooms
  to the wall face (ceiling to floor, side walls in view) and lights up; tap
  again for the whole drawing. Labels above and dims below go off the edge
  while it's on. It stays on as you jump views. (owner, Dec 6)
- The drawing is pinned at the top. The page scrolls under it.

## 2. The tool row

- **Viewing**, on the drawing: **MEP · Dims · Build · Size** (the plan adds **Measure** after Dims).
  A view that doesn't use a tool shows it greyed out rather than dropping it, so nothing shifts.
  *(Approved Dec 5)* No minimize arrows at the bottom right (owner, Dec 15: "drop the arrows ... I
  think there is a better way"); a fresh idea for sizing the drawing is on the backlog.
- A view may add **one** link at the end of the row for a tool of its own
  (Design's **Tile**). It sits after Build, before Size.
- **MEP is a picker** (owner, Dec 15): tap it for **Off · All · Mechanical · Electrical · Plumbing**,
  the one showing marked. Same in viewing and Build, the plan and the walls.
- **Viewing, phone upright, floor plan** (owner, Dec 16): the plan fills the screen above a panel along
  the bottom, like a map app. Its top line ("1 to look at · 36.3 sq ft · 83 1/2″ ceiling") is always
  there; drag it or tap it for half (checks, then Walls / In the room / MEP); no higher (owner, Dec 16:
  "limit the checks card to the mid level"). It starts low each time; the drawing card ends just above it. No Size button here.
  Build uses the same panel (Dec 16), above the Build bar, keeping its stop as you go in and out; no Size
  button in Build upright either. Turn (viewing only) turns the plan 90° on screen.
- **Build, phone upright** (owner, Dec 15: "a row along the bottom in build is a good idea"):
  - top of the drawing: the view's name (a menu to switch views), **Size**, **Exit** (orange border:
    "let's keep exit. with an orange border for now that is clear");
  - a bar along the bottom, by the thumb, in words: **Undo · Redo · Dims · MEP ▾ · More · +**
    ("redo and undo are nice to have at all times"; "words are clear");
  - **More** holds what's used now and then: the plan's Rotate 90°, Labels and Measure; the vanity's
    Lines. Greyed where a screen has nothing in it.
- **Build, phone sideways**: the same tools in a column at the side, **Exit** first: **Exit · Undo ·
  Redo · Dims · MEP · More · Size**, + at the bottom. The column scrolls inside its box on a short
  phone, so nothing hides under the +.

## 3. Viewing and Build

> "Build is building; the rest is viewing." (Dec 3)
> "build mode is for building one thing at a time." (Dec 5)

- Every view opens in **viewing**: pan (one finger, once zoomed), pinch,
  double tap to zoom; tap anything to see its numbers, read only.
- **Build** is needed to change anything: drags, +, snaps, Demo marks,
  typing numbers.
- **In Build the drawing card has an orange outline** (owner, Dec 13:
  "sometimes I wonder if I am in build mode or just an enlarged screen").
  An outline, so nothing on the screen moves.
- **Dragging on the elevations** (owner, Dec 6; built on Existing, Design
  next): things hung on the wall drag up, down and sideways, in ½″ steps,
  snapping to the middle of the wall; the numbers show while you drag.
  **One direction per drag** (owner, Dec 6): the first move picks up-and-down
  or side-to-side, a dashed line shows it, and the other number can't drift.
  Lift and drag again to move the other way. A thing that only goes one way,
  dragged mostly the other way, stays put (Dec 7).
  MEP decides what you can grab, as with taps: off, everything drawn
  (outlets and switches as their plates); a trade on, only its points.
  An outlet's plate and its Electrical point are the same thing. Fixtures tied to the floor plan drag
  side to side only, once unlocked. Doors and windows: heights and width are
  typed, once unlocked. Dragging a linked item (Design) unlinks it.
- Build hides the job bar, the view bar and the wall arrows. It ends when you
  tap Exit, never on its own.
- **In Build, the view's name is a menu** (landscape: the header beside the
  drawing). Pick another view to keep building there, without going back to
  viewing first. A view with nothing to build (Framing) opens in viewing. The
  menu fits its header: two across when they fit, else one. (owner, Dec 5:
  "if you are in a build/edit mode you might want to hit a few things back to
  back so being able to jump from one to another may be helpful.")
- Landscape Build: the tools are in the column, so the drawing gets the whole
  card; nothing sits over it.
- The edit sheet looks the same everywhere: icon, name, Done; a
  "Viewing. Tap Build to change it." note when read only.

## 4. What shows when a view opens

> "by default the elevation in existing, demo framing and design should show
> outlets and switches in their rendered form. not as points." (Dec 5)

- **MEP off, Dims off** when a view opens (MEP is remembered per job, the same
  for the plan and the walls).
- MEP off: fixtures, doors, windows, mirrors and accessories, drawn as the real
  thing. **Outlets and switches are drawn as cover plates**, light boxes too.
  Plumbing, mechanical and other rough-in points are hidden.
- MEP on a trade: that trade's **points**, with their heights, for measuring.
  Everything else fades back. One trade at a time.
- Dims on: heights up the left side, the string of distances along the floor,
  the overall length.
- What each view adds:
  - **Existing**: what's there now, all in plain lines, even what's marked
    to come out (owner, Dec 12; the list under the drawing still says so).
  - **Demo**: what's there now, with what comes out in red dashed and hatched,
    and points to be capped in red. Same MEP rule as the others: with MEP
    off, plumbing points are hidden. Turn MEP on to cap points. *(Approved Dec 5)*
  - **Framing**: studs, plates, headers, blocking. New framing in orange.
    Boxes that stay or go in are shown, capped ones aren't.
  - **Design**: the finished room. New things in orange.

## 5. Drawing style

- **Walls look the same in all four views of a drawing.** Plan: walls are
  grey bands. Elevation: the wall face, its ends drawn as single lines like
  the floor and ceiling, no wall thickness (owner, Dec 11), the same way in
  every view.
- **The same thing is drawn the same way in every view** (a toilet is the
  same toilet on Existing, Demo and Design). Only its color and line change
  with its status.
- **Light fixtures** (owner, Dec 5): "Just showing the box in these views is
  understandable. seeing the whole fixture can be distracting unless it is
  part of the design or existing view." Existing and Design draw the fixture;
  Demo and Framing draw just the box.
- Colors and lines by status:
  - existing / stays: ink (black) lines
  - new: orange (`--accent`) lines, light orange fill (`--newfill`)
  - coming out / capped: red (`--bad`) dashed, hatched, in Demo only;
    plain in Existing, gone in Design (owner, Dec 12)
  - selected: orange outline
  - a default still to accept: an open orange circle with a ✓
- Centerlines: orange dash-dot, labeled above (℄ toilet 44″).
- Presentation (paper) is black on white.
- Colors and fonts match the old tools (`src/styles/app.css`, Barlow, light
  and dark).

## 6. Under the drawing

- **One status line** first: the most important thing for this view (worst
  check, "N defaults to accept", changes), "+N more", and a chevron. Tap it
  to bring its card up.
- Then the cards. Same card style everywhere.
- No headings or hints above the drawing ("Demo", "Build to mark…"). Help
  text goes under the drawing, short. *(Approved Dec 5)*
- Outside Build the floor plan's readout comes first (Dec 9): tiles, then
  Walls / In the room / MEP, read-only rows (tap: show it, its sheet). No
  editors under the drawing; Build edits. View buttons are words.
- Minimize at the floor plan's bottom right (portrait, outside Build): a small
  pinned plan to glance at, wall numbers only; tap again for the size it was.
  Hide is on the size button. No drag to resize. *(Owner, Dec 9)* The wall
  screens have it too, and while small MEP and Dims are hidden and off
  *(Owner, Dec 10)*.
- **The Fresh look, everywhere** (owner, Dec 10: "I want the new look to keep
  going for the rest of the app"). Light top bar with square buttons; cards
  without outlines (soft shadow, 16px corners); buttons, fields and tool
  buttons with 12px corners; tabs as a switch with the picked one raised; the
  four views in a dark bar on a frosted band at the bottom (the page blurs
  behind it), the one you're on in orange. The app's
  own colors and Barlow stay. One block at the end of `src/styles/app.css`.

## 7. Numbers and defaults

> "filled in heights that are a guess should be labeled 'default' ... once the
> user checks it, they have said, 'yes that will do or I have measured it or I
> don't care but accept it for visual purposes'." (Dec 5)

- Measurements always with ″; heights as AFF; positions from the wall's left
  corner as faced from inside.
- Number entry with the app's keypad (Next, nudges); the phone keyboard stays
  down.
- A number that is a guess shows **default** with an open orange ✓. The ✓ or
  typing the number accepts it. Things with defaults left get the ✓ on the
  drawing; the status line counts them.
- **Unlock to change it here** (owner, Dec 6): a number owned by another screen
  shows locked; Unlock lets you change it here too, and it changes there as
  well (it's the same number). Linked numbers (centered on the sink, a gap
  above the mirror) show linked; Unlink frees them, and they can be linked again.
  On Design (Dec 7): linked things don't drag; tap one, Unlink (it stays where
  it is, now as numbers), then drag or type. Link again puts it back on the
  rule. Unlinked, it no longer follows: move the mirror and an unlinked light
  stays put.
  Floor-plan things on Design (vanity, toilet, a light box or drain measured
  on the plan) unlock as on Existing; unlocked stays on until Lock.
  Sconces are a pair: dragging either one moves both (height, and the gap
  off the mirror on both sides).
- **A measurement lives in one place.** If a number belongs to another screen
  (width and place along a wall → floor plan), show it locked with a link
  there; don't copy it.

## 8. Words

- Plain trade language, no jargon. "Existing" (not "as found"); "Tile Layout
  and Planning", "Vanity Wall Layout", "Drawings"; the wall screen's tab is
  "Tile". New job: "Length", "Width", "Build it", "More than four walls: draw
  by hand"; the job home's wall row is "Elevations" (owner, Dec 7).

- **The job home shows; the builders edit** (owner, Dec 7). It leads with the
  floor plan drawing, then Elevations (every wall, "Empty" when nothing's on
  it), Drawings, the punch list and parts, and the Add-ons (greyed, still
  tappable). Picking a thing there opens the floor plan in Build with it
  placed and its sheet open.

## 9. Phone behavior (iPhone Safari)

- Focus a field only inside the tap's own handler.
- Never redraw the drawing under a finger on touch-down; act on the tap.
- Swallow stray clicks after a tap.
- Tap targets at least 44px. *(Approved Dec 5)*

## 10. Structure

- Each part (floor plan, elevations, tile, takeoff, survey,
  parts and punch) keeps its code in its own folder, sharing only the job
  record, so it could be switched on or off later, for example for
  subscription tiers (decisions, Dec 5). *(Approved Dec 5)*

---

## 11. Getting around (owner, Dec 12)

- **Home is the Jobs list.** The house button is on every top bar but Home's,
  and always goes there. Home (`screens/jobs.ts`): New job; Order today
  (parts to order today from every job and the running list, tap → that
  list); the running list; the jobs, most recent first ("Last worked on"
  outlined), each on its own card with a small plan, its open punch items and
  its parts. Adding to lists happens with the bolt or inside the job, not on
  Home. **Projects** (the house: a kitchen and a bath) show as one tinted
  block on Home with their jobs inside, placed by the newest job; the job home
  shows the project's name over the job's and a card with the house's other
  jobs; the ☰ menu lists them first ("Also in …").
- **The top bar is the same every time:** back at the left, the title (the
  job's name small above it on a job's screens), the screen's own extras, then
  the house, shortcuts (bolt) and the menu (☰), always last and in that order
  (`topbar` in `screens/shell.ts`).
- **The back arrow goes to the screen above,** never the last screen: Home →
  job home → floor plan, a wall, Drawings, punch list, parts, survey, takeoff
  (a sheet sits under Drawings). The floor plan and the walls are side by side
  under the job home, so back from any of them is one tap to the job home.
- **The phone's swipe is the last screen,** like a browser's. Moving between
  walls, views and sheets is sideways and stays as it is.
- **Build is exit-only;** a swipe back leaves Build and stays on the screen
  (`lib/buildHistory.ts`), the same as Leave Build.
- **The menu (☰)** opens a panel from the left (`screens/menu.ts`): Home,
  this job's screens, recent jobs, the running list, Settings, light or dark,
  and account and profile (coming with sync). A button, not a left-edge swipe:
  that's the phone's back. The bolt stays, lists only: "pen and paper with
  pre-filled mental questions at the ready."

- **The title is a menu on the plan and the walls** (owner, Dec 16): tap it for Plan / Elevations, in the
  same view. Other drawings (perspective, section) join it when they exist, never as greyed placeholders.
- **No house where Back already goes Home** (owner, Dec 21: "since the home button takes us to the upper level of the
  job home, which is the same destination, do we need both? I think seeing the name is important here"): the job home
  and Settings; their name gets the room.

## 12. Buttons (owner, Dec 12)

- **Every sheet closes with the same Done, at the right end of its top row**
  (`doneButton` in `lib/dom.ts`): plain, not orange. It reads Cancel only
  where closing throws away what was typed (New job, Project). The add grid's
  Close is Done too. Menus and the shortcuts panel close with ✕ or a tap
  outside.
- **Three kinds of button, no more:**
  - **Next step: orange,** one per screen at most (New job, Add a part, PDF of
    the set, Build it). A sheet over the screen can have its own.
  - **Plain: grey,** everything else, including Finish on a fixture's card,
    quick fixes, downloads, Skip, Leave.
  - **Delete: red outline,** only for what removes something (Delete, Start
    over, Take out the partition).
  - No text-only buttons.
- The job home: Draw the room is the orange until the room is closed; then
  Drawings is.
- Choices (owner, Dec 13): pick one = solid orange; pick many = soft orange with
  a ✓. Every picked choice must look picked.

## 13. One Build, every screen (owner, Dec 20)

> "the build tool should be universal and share all characteristics across the app. so we should write that down for
> sure."

Every screen you can build on (the floor plan, a wall's Existing / Demo / Framing / Design, the vanity layout, the
tile layout when it's worked on) works the same way, from one shared part (`src/screens/buildRow.ts`). A new Build
tool goes in the shared part first, then shows up on every screen; a screen never grows its own version.

- **The top row is the tool row.** In Build, upright, the drawing's top row holds the view's name and Exit. While a
  tool is on, its words, live numbers and buttons take that row, same height (40px), the view's name and Exit
  stepping aside: placing ("Toilet: tap the wall it's on" · Cancel), drawing (Undo · words · Cancel), Measure
  (Square/Free · length · Done), dragging ("Vanity: 9 1/4″ from left · 62 3/4″ from right"). Nothing gets a row of
  its own under the drawing.
- **Messages** show in that row for a moment (errors in red), not as a pop-up over the Build bar.
- **Cards:** tapping a thing in Build opens its card. Its icon, name and status sit in the top row ("[icon] Toilet ·
  Existing ▾") with **Undo** on the left and **Done** on the right; tap the name for its status and wall (owner, Dec 20).
  The card itself opens on its numbers, with no row above them. Every card is the same height,
  whatever was tapped; the drawing and its orange outline fit in the room above it. Undo keeps the card open.
  Leaving Build any way (Exit, the phone's swipe back) closes the card.
- **Aiming a spot** (Measure, a corner, a point): the crosshair, under the finger for a tap, riding above it once it
  slides, with dashed lines to the walls and their distances by the ring.
- **Measuring** turns the drawing black and white; color comes back on Done.
- **No text selection or magnifier** on any drawing.
- Sideways (no top row), the same words sit in a bar under the drawing or the column beside it.
- **Checked by the same tap checks on every Build screen** (`e2e/`): a screen that drifts fails them.

## 14. Detail views (owner, Dec 22)

A detail (the vanity zone; the shower valve wall next) opens full screen in Build's layout, locked:
the view's name top left, **Wall** (back to the whole wall) and **Edit** (a lock) top right, the
tool bar along the bottom with Dims, MEP and More. Taps show numbers read only. Edit unlocks
building right there (the +, drags, cards with fields, Undo and Redo); tap it again to lock. It
starts locked every time it opens. Owner: "make the button say edit". In a detail, floor-plan things
(the vanity, the toilet) move with no Unlock step; Undo is the safety (Dec 22). A detail's first-time
questions (the vanity setup) open over it and answer whether locked or not.

## 15. Switches that widen out of their button (owner, Dec 24)

A button with several on/off choices (MEP, Dims on the walls) widens in place into one row of switches, as the
phone's own headphone controls do (owner: "I like how apple handles the options for their spatialized stereo").
In the Build bar the row fills the bar up to the + and leaves the + showing; its corners match the app's buttons, not the phone's round ones (owner, Dec 24). Each choice is its own on/off switch. The row stays open while you tap ("usually a quick on, check the height,
off"); a tap anywhere outside closes it and does nothing else. At rest the button shows what's on (MEP: the
letters lit in their trades' colors). MEP: Mechanical · Electrical · Plumbing, off to start, no All. Dims on a
wall: Dims · Level lines · Plumb lines; the lines need Dims, and switching one on turns Dims on. The floor plan's
Dims is one switch, so it stays one tap.

## How these are checked

- Before a screen change: read this file; say in the PR which rules it touches.
- A browser check cycles the four views of a wall and fails if the wall
  outline moves or changes size (`scripts/check-wall-views.cjs`, prints each
  view's tool row and saves screenshots). The floor plan's views: planned.
- PRs that change a screen attach side-by-side screenshots of the four views.

## Known gaps (Dec 5, 2026)

Fixed Dec 5 (elevation consistency PR): Demo and Framing on the shared frame
and tool row, same wall spot and size in all four views, the wall drawn the
same way, Demo's MEP rule, light fixtures. Still open:

- The Tile view (Design on a wall with no vanity) uses the old tool's drawing
  and frame, so the wall doesn't line up with the other three (rules 1, 5).
- Framing has no MEP points yet; its MEP, Dims and Build are greyed out (rule 2).
- The browser check covers the wall views only; the floor plan's four views
  aren't checked yet.
