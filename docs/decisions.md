# Decisions

What the owner chose on purpose, newest first: the decision, the owner's words
where we have them, and where it's written up. Read this when you want the
"why" behind something. Add an entry the same day a decision is made. A
decision about how the app looks or behaves also goes in `design-rules.md`.

To change a decision, add a new entry that says so. Don't edit the old one.

---

## Jan 1, 2027

- **Your own rules, not a code book.** DraftThat won't be a "to code" checker. Owner: "I'm wondering now if the
  better option is simply to make the app easy to add your own building codes, rules of thumb, tricks of the trade
  etc that help you stay on track. so instead of being a code book, you build in as much as you want or as little as
  you want or turn it off and fly by the seat of your pants ... we could include 20 universal codes to start and some
  rules of thumb etc. but this app can't be a 'to code' checker." Two kinds of rules: **number rules** on what the app
  measures (My numbers grown up) and **checklist items** it can't measure, tied to a fixture or a stage, checked off
  like the punch list. A starter set of about 20 common numbers and rules of thumb, each editable or deletable,
  labeled a starting point, not code. Everywhere: "Your rules. DraftThat doesn't check code; confirm with your local
  inspector." Before launch: reword the checks and My numbers as your rules. After launch (behind sync): checklist
  items, then shared company rule sets (needs sync; a Pro feature). The code check spreadsheet becomes the source of
  the starter set, not something to keep current.
- **A code quality pass before launch,** in the launch plan: a review of saving, backup, restore and shared job
  files; a big-job speed check; error reporting at launch; cleanup PRs now and then. Owner: "I just want to make sure
  what gets built is solid."

## Dec 31, 2026

- **MEP tags are sentences, not names.** Each says where the thing goes the way a foreman would answer "where's the
  drain going?" ("Drain is 19″ AFF and on the sink ℄"), and may cover the drawing, since some will read it on a phone.
  Owner: "I don't know what the statements are yet. but I figure you can fill them in and I can critique if needed."

## Dec 30, 2026

- **MEP dimensions go at the things, not under the floor.** A point's spot is dimensioned at its own height off its
  centerline, its height up from the floor beside it, each centerline's tape run just above its things. Tags (the
  things' names) switch on and off with the trades. Owner: "make their locations the focus ... the tags can be
  turned on and off if someone wants to read about what it is." Written up in `docs/mep-dimensions.md`.

- **The vanity is picked from pictures.** What it is (Vanity, Floating, Wall sink, Pedestal) and the sink
  (Undermount, Drop-in, Vessel), side views like the drawings, in the vanity's card on the floor plan, the vanity
  zone and the setup questions. The picture decides the questions. Owner: "vanity options showing up like the
  shower glass options".
- **A floating vanity is set by its top.** Top AFF is typed; the space under it is shown, not typed (the top less
  1 ½″ and the cabinet, 23″ to start). Owner: "usually set by the top height. nothing requires the space underneath
  to be a certain amount".
- **Blocking is shown as the minimum** behind a floating vanity's hanging rail or a wall sink's hanger, with the
  note "Blocking shown is the minimum. Follow the manufacturer's mounting instructions." Owner: "leave a note to
  follow manufacturer's recommendations while still showing blocking. like we do for grab bars and such."
- **The vanity's top height lives on the plan's vanity** (it was only in the vanity layout, so walls drew 32″
  whatever the counter was). A measurement lives in one place.

## Dec 29, 2026

- **Builds run from Xcode use `app.draftthat.dev`; only the store upload uses `app.draftthat`.** A personal Apple ID
  (free) team that makes a build registers the bundle id to itself, and Apple can then refuse it to the LLC's
  developer account. Debug (▶ Run) and Release (Archive) now carry different ids; the dev build can sit next to the
  store app on the phone later.

- **Reopen on the last screen after the phone shuts the app down** (owner: "the refresh phenomenon ... goes back to a
  home screen"). The screen only, in viewing; within 12 hours; on the launch list.

- **The vanity picked from pictures, before launch** (owner: "it would simplify the measurements and buttons to press
  to get a vanity to show up"): vanity, floating vanity (bottom 12″ AFF to start; "12-15" underneath. easy to
  clean"), wall-mounted sink, pedestal; then the sink type. No console sinks ("I don't see many console setups").

## Dec 28, 2026

- **Launch with a sample job and first-time tips, no tutorial; photos after launch; room scanning maybe one day**
  (owner: "add sample job and first time tips. photos on the backlog. I'm not that interested in room scanning as I
  have seen other apps and the accuracy just isn't there"). No accounts at launch still stands (Dec 14).

- **Free to try, pay to deliver** (owner: "you'll have to convince me on free forever with all the tools to draw the
  bathroom, print, make PDFs ... I guess I don't understand how that is a good idea for the sake of the app as a way
  to make money"). Free: the sample job and one job, every drawing on screen, PDFs marked as free. DraftThat Pro (a
  subscription with a free trial, from launch): clean PDFs and prints, unlimited jobs, and later sync, sharing and
  kitchens. On deleting a job to start another free one: "the second they want to work on a new bathroom while
  still editing an existing one, they'll probably pay"; the PDF mark is the real line either way.

## Dec 27, 2026

- **The iPhone project, and the app is DraftThat everywhere** (owner: "yes lets go ahead and start with the iPhone
  project. I suppose we'll need an app icon design"). Capacitor 8 (9 needs a newer Node than the project and CI run),
  Swift Package Manager (no CocoaPods), bundle id `app.draftthat`, **iPhone only** at launch (iPad would mean iPad
  screenshots and review on iPad). The app's build has no service worker (`__NATIVE__`). Icon: the owner's own logo (Dec 28: "I've got a logo I want to use and app icon"), a solid stroke and a dashed bow
  on orange #C2501A, with its dark and tinted versions for the iPhone's dark and tinted home screens; it replaces the
  first try (the website's older mark). The few places the app still said "Plumb" (page title, home-screen name, file
  messages) now say DraftThat, and the web app's icon matches; backup and job files keep their old kind so old backups
  still restore. Guide: `docs/phone-build.md`.

- **The shower's glass is one enclosure, picked from pictures in the shower's card** (owner: "do you think the shower
  enclosure should be its own setup? or a selection of options via the object itself? I don't know what the best
  answer is. I just want this to be something anyone can figure out. and while it is detailed, these details are
  important to establish when making a drawing even if just to show to a client." → recommended on the shower, owner:
  "yes. proceed with this method"). Six small plans: None, Fixed panel (walk-in, 24″ opening to start), Hinged door
  (fills the opening), Door + panel (24″ door), Sliding doors, Door + pony glass (the door in the opening the pony
  leaves, the whole opening up to 36″; picking it fits the curb to the opening). Under them only Door on the (or
  Opening on the) Left / Right and one Glass top AFF for every piece (75″ to start); Door width / Opening width under
  More. With a shower across a pony wall, the pony's glass is the shower's (on with Door + pony glass, at its glass
  top); the partition's card keeps only the cap and says so. With no shower there, the partition keeps its own
  Glass on top (e.g. a pony beside a vanity). `SHOWER_GLASS`/`showerSetup` in `library.ts`, `ponyShower`/`ponyTopOf`
  in `ponyCap.ts`.

- **A pony wall can have a cap and glass on top** (owner: "we can proceed with the options for the capped pony wall
  and glass on top"). In the partition's card: Cap None / Tile / Stone, Glass on top None / Fixed glass with Glass
  top AFF. Typical numbers for now: tile cap ⅜″ thick, flush with the sides; stone cap ¾″, ½″ past the sides and the
  end; ⅜″ glass on the cap's center the pony's whole length, its top starting level with the shower door (curb 3″ +
  72″ = 75″). Drawn on the plan (the stone cap's outline, the glass as a blue line, "stone cap, glass to 75″" under
  "Pony 48″"), the pony's sides (cap band, glass across with "Fixed glass"), its back wall end on, and sections (cut
  or seen); Glass in the heights. `src/plan/ponyCap.ts`.

## Dec 25, 2026

- **A pony wall reads as short everywhere** (owner, screenshots of sections S-2 and S-4 and the plan: "in some views
  the app can recognize a pony wall but in others it doesn't seem to do so ... the sections are showing a full height
  wall but a line at the top of the pony wall"). Sections: past the cut, its side or end covers only up to its height,
  the wall behind showing above it; a back wall runs on behind the pony above it, with no corner line there. Floor
  plan: drawn lighter, "Pony 48″" past its end (P sheets too).

- **A shower's curb can run only part of its front** (owner: "in this current bathroom, the pony wall creates the
  shower entrance as it starts on one wall and extends to the opposite wall leaving a gap for a shower door. the curb
  then becomes the width of the opening like a threshold. so the curb needs to be perhaps its own object or
  adjustable in width when attached to the shower pan"). Kept on the shower, not its own object: "Curb from shower
  left" and "Curb length" in its card (full width to start), "Fit curb to the opening" (finds the pony wall or
  partition standing along the front and takes the gap), "Curb full width". The glass stands on the curb, so it
  moves into the opening; an end wall the pony covers gets no curb past the pan. `curbRun` in `items.ts`,
  `src/plan/curb.ts`.

- **A partition can be a pony wall** (owner, Dec 24: "we need a way to specify the height of the pony wall. right
  now, a partition wall goes all the way up and cuts off the full wall elevation. a partition should show its width
  and height in the elevation of a full wall"; Dec 25: "let's move to pony walls"). Height in the partition's card,
  blank = to the ceiling. Each back wall's elevation shows the whole wall corner to corner: the pony end on at its
  width and height ("Pony 4 1/2″ × 42″"), the other back wall light beside it (edited on its own screen), the
  string under the floor across the whole wall. The pony's sides are drawn only as tall as it is, the tile stopping at
  its top; a section through it stops there too. `ponyOf` in `src/plan/room.ts`, `Wall.height`.

- **The floor plan's MEP dimensions go to the finished wall** (owner, Dec 24: "Plan X and Y is from the two nearest
  walls ... let's use finished face and specify 'to finished wall' on the drawing"; Dec 25: "go ahead with the floor
  plan to finished wall"). With a trade on, a floor or ceiling thing gets X and Y square to the room, to the nearer
  wall each way; lights in a line get one to the wall and the space between each; outlets, switches and wall
  registers go along their wall to the nearest corner, door casing or vanity side; plumbing on a wall is left to the
  wall views. One note under the plan: "MEP dimensions to finished wall". `src/plan/mepPlan.ts`.

## Dec 24, 2026

- **With a trade on, a wall view or detail dimensions only that trade** (owner, screenshot of the vanity zone with
  Plumbing on: "we wanted those views to be specific with their dimensions ... it seems a bit messy"). Heights up
  the left are only the trade's points (short names: Drain, Supply, Valve); the floor runs are the master
  centerlines from their own tape points (nearest corner or door casing, or centered on the tub or shower) and what
  works off each; outlets and switches go to the nearest corner, casing or side of the vanity; no heights beside the
  circles. MEP off and the printed sheets keep the wall's own dimensions. `src/plan/mepDims.ts`.

- **A shower's depth is wall to curb; the curb sits past it** (owner: "that shower pan rectangle if it has a curb,
  should start from the curb to the wall. so the curb should probably get added to the outside of the rectangle.
  that affects where the default rectangle shower places the center for the drain"). The drain is at the pan's
  center; a valve on an end wall centers between the curb and the wall, and its card can put it back there. Saved
  jobs: each curbed shower's depth loses 4″ once, so it stays the same size in the room.
- **Each centerline has its own tape point; a pony wall counts** (owner: "the centerline for all of these isn't
  established from the same point"; "the pony wall should be the point to measure from"). In `docs/mep-dimensions.md`.
- **MEP dimensioning rules written down** (owner's file, moved to `docs/mep-dimensions.md`): what each trade
  dimensions on every drawing. Plan X and Y go to the two nearest walls, "to finished wall", and the drawing says so;
  sections show heights AFF only; no reflected ceiling plan yet; the tub spout like the valve; ceiling lights and
  pendants like recessed lights, several with the space between; registers on the ceiling, floor and wall. The
  centerline tape points are proposed in that file, waiting on the owner.
- **The exhaust fan's box** (owner: "add the exhaust fan box field"): typed in the fan's card (Detailed), drawn to
  size on the plan.
- **Details are their own sheets; the E sheets stay** (owner: "the vanity and shower zone will be their own sheets as
  details. the E sheets show context and are still important"). D-1, D-2… after the E sheets, one per vanity; the
  shower valve wall's detail joins them in step 6.
- **The valve wall gets its own detail, like the vanity zone** (owner: "let's finish up with the shower valve/head
  zone detail"; details-plan step 6). The zone is the tub or shower's width on that wall (on a tub's end wall, its
  depth). Before the valve is placed it shows where the valve, head and spout usually go, marked "not placed yet";
  Edit and + places them. Tapping the valve or head on the wall opens it; the shower itself still opens its tile
  card, which has a "Valve wall detail" button.
- **The vanity builder's own drawing is retired** (step 7, the owner's "leftovers of when the vanity builder had its
  own way of drawing things"): the vanity wall's E sheet is now the same wall drawing as every other wall.
- **The sink's 15″ measures to the nearest thing** (details-plan step 4): the corner, a tub, a shower or another
  vanity. A toilet has its own check; a door or window isn't in the way, so it doesn't count.

- **MEP: each trade an on/off switch, no All** (owner: "I don't remember the reason to show all MEP at once anymore
  ... default is off. button opens with three options ... each trade is an on off switch"). Several trades can be on
  together. The button widens into the three switches (as Apple's Spatialize Stereo control) and stays open until a
  tap outside. Jobs saved with All open with all three on.
- **Dims on the walls the same way** (owner: "most times I just want to see for a second where things are ... leaving
  the menu activated until a tap outside is ideal"): Dims · Level lines · Plumb lines. Plumb lines are new: dashed up
  the wall from the floor string's marks ("perhaps we can add to the mix vertical lines for the dimension string ...
  we can test it"). The zone's separate Lines button is gone.
- **The top row stays above the drawing** (idea 3 of Dec 22, dropped; owner: "the moment you go to build mode that
  space becomes an area where information is displayed ... zooming in and out to glance at a wall height or bulkhead
  condition that is hidden behind the buttons would just be more sizing adjustments").

## Dec 23, 2026

- **Every wall view in the zone's tighter frame** (owner: "yes. proceed with 1 and 2. it works so far"). The frame
  all four wall views share (`elevFrame`) leaves room for two rows of centerline labels, the heights column and the
  two strings right under the floor; the "Left corner" word goes. Still one frame for all four views, so the wall
  doesn't move between them. The floor plan keeps its own.

## Dec 22, 2026

- **No lock to the floor plan on the vanity zone** (owner: "the locked to the plan utility isn't much help. that may
  have been an idea before the undo/redo combo came into the picture"). With Edit on, the vanity and toilet slide
  side to side and type their spot; it's still the floor plan's vanity (a measurement lives in one place), so the
  plan follows. Depth stays on the plan. The plan's clearance checks show on the zone.
- **The old vanity builder screen is retired**: everything it did is on the vanity zone (owner: "so we can start
  removing the vanity drawing builder of old"). Its links open the zone.

- **The vanity zone is where the vanity wall is edited** (owner: "tap the vanity in plan > open vanity viewer >
  unlock viewer > edit > lock or close out (locks automatically)"). The vanity and its own things open their cards
  on the zone, not the vanity builder; locked, a card reads only and says Edit, not Build. Leaving the zone locks it.

- **Details open in a detail mode: Build's layout, locked, with an Edit button** (owner: "a detail mode that is
  maximized and has an identical screen layout to build mode ... maybe there is a button in the detailed view mode
  that you can tap to allow building. the plus sign shows up etc."; "make the button say edit"). No separate Build to
  go into from a detail. "Build" keeps meaning the plan and walls for now; the same layout could replace it app wide
  later. Design rule 14.

- **The vanity zone is a full-size view in the app's Dims style** (owner: "I just want the max sized view of the vanity
  so I can easily see key dimensions ... match the style and color of the rest of the app ... put the named string on
  the left like the rest of the app"). No card under it; Lines (the dashed lines to the heights) on to start.

- **One drawing for every wall; detail drawings carry the dimensions** (owner: "the full elevation will show
  everything that the vanity zone detail will show but will be less cluttered with dimensions. the detailed zoomed in
  vanity zone drawing will be crystal clear with dimensions"). A wall with a vanity is no longer a special mode.
  The vanity zone reaches "to the nearest object ... 24" if no object", and the vanity is edited on its detail ("it
  will be bigger and better for placing objects"). A shower valve wall detail too. Plan: `details-plan.md`.

## Dec 21, 2026

- **MEP on dims everything but the points** (owner: "in elevation with MEP on for plumbing, everything needs to be
  greyed out or dimmed except for the points themselves"). Every wall view, the vanity builder's drawing included.

- **A shower is curb or curbless, with a hinged door + fixed panel, sliding doors or no glass** (owner: "there are 2
  really. sliding double doors and a hinged glass door with an accompanying fixed glass panel"). Chosen in the
  shower's card; the plan shows the door's swing, the walls show the glass. A new shower starts curbed with a hinged
  door; the door hangs off the wall and swings out.

- **Shower and tub trim are drawn on the walls, MEP off and Plumbing on** (owner: "I think they should be visible in
  both plumbing MEP and with MEP off in elevation"). Valve trim, shower head, handheld and tub spout are library
  objects drawn at their plumbing points; with Plumbing on, the points sit over the trim. Before the points are
  placed, a tub or shower shows its trim where they'd start.

- **No house button where Back already goes Home** (owner: "since the home button takes us to the upper level of the
  job home, which is the same destination, do we need both? I think seeing the name is important here"). The job home
  and Settings drop the house; the job's name on the job home goes to two lines before it's cut off. Design rules 11.
- **The job home's Existing · Demo · Design buttons span the plan card** (owner: "until we have framing as a done
  deal, I think the 3 view buttons should span across the bottom of the plan so there isn't empty space").

## Dec 20, 2026

- **A card's icon, status and wall live in the top row** (owner: "it loses valuable screen area just to hold an icon, a
  button to mark the objects status and a button to select which wall"; "this kind of change would rarely happen").
  "[icon] Toilet · Existing ▾"; tap the name to change them; the card opens on its numbers.
- **One Build for the whole app** (owner: "the build tool should be universal and share all characteristics across
  the app. so we should write that down for sure"). The floor plan's Build (top row, cards, messages, crosshair,
  Measure) moves into one shared part that every Build screen uses; the rule is design rule 13, and the same tap
  checks run on every Build screen.
- **Measure aims with the crosshair, and dragging shows its numbers live** (owner: "tightening up the measuring tool
  and showing dimensions while dragging like in the bulkhead tool"). The crosshair is the one way the plan places a
  spot by finger; the top row carries the live numbers.

## Dec 19, 2026

- **What the vanity builder adds shows everywhere it applies** (owner: "anything that is added in vanity builder mode
  should also be viewable in an elevation and section"), drawn from the object library, which now has the builder's
  pedestal sink, light bar, sconce and built-in cabinet.
- **Tap checks on every push** (owner: "spot checking ... is much more work than I had imagined"): each bug found by
  tapping gets a browser tap check in `e2e/`, so it can't come back unnoticed. Safari-only behavior still needs the
  phone.
- **Every card in Build uses the tool row**: its name and Done up top in place of Exit, the card the add card's size,
  the plan and its orange outline above it; leaving Build closes it.
- **No short cards in Build** (changes the entry below): cards open full height; the plan still fits above them
  (owner: "they aren't useful in build mode and a swipe down ... activates the iphone feature that brings the screen
  down").
- **The top row in Build is the tool row.** While a tool is on (placing a thing, drawing a bulkhead), its words and
  buttons sit there in place of the view badge and Exit, and the app's messages show there for a moment instead of
  over the Build bar (owner: "they may address some visual disturbances").
- **Adding uses the tool row too.** The add card's name and Done move into the top row, Exit hides while it's open, so
  Build can't be left with the card up (owner: "if we move done up and hide exit, you can't exit until pressing done").
- **Cards open short in Build and the plan fits above them** (owner: "I can't see the full plan when adding or editing
  objects"). Drag the card up for the rest of its fields. Upright floor plan first.
- **Corners are aimed, not tapped.** Drawing a bulkhead's outline uses a crosshair above the finger with lines out to
  the walls and the distances, set when the finger lifts; walls and corners snap first (owner: "I am also a fan of
  object placement in elevation mode where the x/y axis appears and shows dimensions").

## Dec 18, 2026

- **A tap on the plan goes to the nearest thing, and asks when it's a toss-up.** Not whatever is drawn on top; a
  "Which one?" menu when two are about as near (owner: "the snaps and taps tend to hit the wrong object").
- **Less on the plan.** Clearance zones can be hidden from More (the checks still list them); section cut lines show
  only through the wall at each end, 6″ into the room; the bulkhead label hides with Labels on screen.
- **Bulkheads are solid on elevations.** Nothing shows through one; tile stops at its bottom and carries on past it (no tile on its face). This replaces "items can be
  seen behind it" for elevations (the plan still shows what's under a bulkhead, dashed). A doorway from the side is
  just its opening, the wall's thickness, no slab or trim.
- **Tile builder out of the workflow until it's ready; placeholder tile instead.** Tile around a tub or shower is set
  in a small sheet (how high, which look); the tile builder is behind Settings → Testing → Tile builder (preview),
  off to start, for design and testing (owner: "keep the tile builder out of the workflow of the app but still
  accessible for design and testing").
- **New tile shows in the design, subway to start.** Around a new tub or shower the design draws 3×6 subway tile
  over the wet area, rim to ceiling, until the tile builder lays it out; a tub or shower wall opens on the wall
  itself until its tile layout is set up. The tile builder ships after launch (owner: "I plan to release the tile
  builder after the app has launched but I want to keep it updated as we go").
- **The vanity builder draws from the library too.** Consistency over matching the old vanity tool's drawing
  (owner: "the vanity builder is the one that I use the most and I'd like for that to be consistent"); its numbers
  and checks are unchanged. The faucet is square with 1″ thickness.
- **Library shapes approved, shower changed, applied everywhere.** Shower pan 1″, curb 4″ deep × 3″ tall (owner:
  "for illustrative purposes. perhaps later that is adjustable"). The plan, wall elevations and sections draw their
  fixtures from the library.
- **An object library, drawn from numbers.** One entry per thing with its standard sizes and its top, front and
  side views, drawn from the job's own numbers (not images, so sizes don't stretch). Started with the Library sheet
  (Settings → Objects) to check the shapes; the views move onto it next. Owner: "yes. let's start there."
- **Sections: fixtures as seen, a 4″ ceiling.** Fixtures the cut passes through are drawn as you'd see them (light
  lines), not as cut; the section is for the ceiling and bulkheads (owner: "the section is going to highlight
  bulkhead changes and mainly ceiling conditions"). The ceiling is 4″ thick like the floor.
- **Sections drawn like an architect's.** What the cut passes through is solid black, no hatching; walls stop at
  the ceiling and stand on a 4″ floor; nothing below the floor; the view past the cut in light lines; each cut as
  found and as designed. Straight cuts only (owner: "angled and jogged I won't need"). Written up in `backlog.md`
  (Sections).

## Dec 17, 2026

- **Sections, step 1.** A cut is set off a wall, square to it, straight across the room, kept on that wall; the
  section is its own sheet (S-n) in Drawings, as the design stands, showing what the cut passes through. Owner: "ok
  let's move to sections." Written up in `backlog.md` (Sections, Dec 17), code `src/plan/sections.ts`.
- **Bulkhead outlines.** A bulkhead can be any square-cornered shape, tapped corner by corner like Measure, one
  bottom AFF for all of it (owner: "a custom rectilinear shape would be nice or a connect points like the measuring
  tool to make one solid block ... it would all have a shared height AFF"). Things under a bulkhead stay visible on
  the plan (owner: "no change to the objects being seen through").
- **Bulkheads.** A box along the ceiling, always tied to a wall, measured floor to its bottom; full length and out
  to the far wall, like a tub wall to wall; a plain dashed line on the plan, the ceiling stepping down on the
  walls; every view but Framing; checks for what runs into it and headroom. Owner: "a plain dashed line will work
  for bulkheads on the plan. a line can indicate it elsewhere. no need for coloring"; "include in all except
  framing." Written up in `backlog.md` (Bulkheads, Dec 17), code `src/plan/bulkheads.ts`.
- **Plan / Elevations from the title.** Owner (Dec 16): "another way to get to elevation view mode should be
  by tapping the job name ... shows Plan and Elevation as options." A menu from the title on the plan and the
  walls, staying in the same view. Room for Perspective / Section later; not shown until they exist.
- **The wall screens get the pull-up panel too** (owner: "can we apply this configuration to elevation view
  and build?"). Its top line is the screen's own status line. Off while the vanity's setup questions are up.

## Dec 16, 2026

- **Build gets the same pull-up panel** (owner: "just the sliding card resizer we did for view mode"),
  above the Build bar. Turn stays a viewing tool until the owner tries it.
- **Turn while viewing.** A Turn button at the drawing's bottom right turns the plan 90° on screen; tap
  again to turn it back. Only how it's shown: the job, the sheets and Build keep the plan's own turn
  (Rotate in Build's More is still the one that changes it).
- **Viewing the plan: a panel you pull up.** Owner's answers to the mockup: the panel starts low, a tap
  in it only lights things up (no zoom), Size goes. Upright only; sideways stays side by side. Wall
  screens next.
- **Wall numbers hidden on the phone to start.** Owner: "I don't suppose it will ever be perfect. but I
  think hiding the wall number in build mode and view mode is our best bet to beat clutter." More shows
  them; the sheets always keep them.
- **Wall numbers: smaller, out of the way, and optional on the phone.** Owner: "do you think there is
  any utility in the wall numbers label? should we add that as a hide/unhide?" They key the plan to the
  elevations, checks, demo list and sheets, so the sheets always keep them; on the phone, More → Wall
  numbers hides them. They sit on the overall dimension line (Dims on) or just outside the wall (Dims
  off), so they no longer cover corners or push the PDF's edge out.

## Dec 15, 2026

- **Build gets a bar along the bottom; MEP is a picker with All.** Owner's answers to the button
  review: Undo · Redo · Dims · MEP ▾ · More · + by the thumb, in words; Exit (orange border), Size and
  the view's name at the top of the drawing; Rotate, Labels and Measure in More (the vanity's Lines
  too); sideways, the same in the column, Exit first. MEP: Off · All · Mechanical · Electrical ·
  Plumbing, viewing and Build. The minimize arrows are gone while a better way to size the drawing is
  found.
- **Button layout review started** (comparison page in the backlog). Stopgap for the sideways Build
  column: the way out (View) first, the rest scrolls; Measure is a viewing tool only. The real layout
  waits for the owner's reactions.
- **Door casings.** Owner: "show or hide door casings ... helpful when designing in tight spaces ...
  set a default width for placing doors that can be adjusted in the door object itself." Settings →
  Doors (Show / Hide, width 2 1/4″ to start, kept on the phone and in the backup); each door's sheet has
  Casing width. Shown: drawn on plan, elevations and sheets, and "runs into the door casing" warnings.
- **Measure on the floor plan.** Owner: "say I want to know how long from point A to point B so I can
  decide on a shower pan size." A Measure button after Dims: tap two spots; they snap to corners, wall
  faces and fixture edges; started on a wall face, the line holds square off it. The bar under the
  drawing reads the length, and stud to stud when both ends are on walls. Not saved on the job. Works
  viewing; portrait Build leaves the button out of the row (landscape column has it).

## Dec 14, 2026

- **Tile out = gut to the studs over the tiled area.** Owner: "the tiled wall around a shower is going
  to be gut to the studs if tile is being removed ... only the tiled portion of the shower is getting
  demo'd." Tapping the tile in a wall's Demo view (Build) marks it; the demo lists say "Tile out, gut
  to the studs behind it" with the size and where. A whole-wall gut covers it.
- **Field notes:** the floor is tapped to demo it in Build (Demo view); tile as found around a tub or
  shower goes to the ceiling unless a height is typed; "Start the room over" is a button on the Room
  card, not in a menu.
- **Launch plan: the App Store with bathrooms only, by about Jan 10** (`docs/launch-plan.md`).
  Owner: "I'm wondering if I should launch with just bathrooms so it can at least be on the app store
  and doing its thing while we work on kitchens." Accounts and sync come after launch, as the first
  big update. The store app opens Home Depot, Lowe's and Amazon (their apps when installed) with a
  preferred store setting.
- **Starting heights in My numbers.** Owner: "we'll move to starting heights next." Bath settings →
  My numbers has Electrical (outlet 42″, low wall outlet 16″, bidet 20″, switch 48″, wall light 80″),
  Plumbing (sink drain 19″, supplies 22″, toilet supply 8″, tub valve 28″, shower valve 48″, head 80″)
  and Vanity wall (counter 32″, what the job's Standard preset sets). One number feeds both the floor
  plan's points and the vanity wall: the plan's sink drain and supplies used to start at 18″ and 21″
  while the vanity wall used 19″ and 22″; both now start at 19″ and 22″. A new thing starts at the set
  in use; a wall already laid out keeps its own. Toilet seat and mirror wait (the presets set them).

## Dec 13, 2026

- **Default and My numbers.** Owner: "let's have the app load the defaults and when a user overrides
  the default say for clearance in front of a toilet, that becomes 'my numbers' and they can edit the
  name. default is always default and can be loaded whenever." Bath settings shows "Using: Default"
  until a number changes; then "Using: Default | My numbers" (renamable). Default shows its numbers
  locked and keeps yours for later. Changes on one job stay on that job. The vanity presets are left
  for "styles" later.
- **My numbers, step 1: the floor plan's checks.** Owner: "then 'my numbers' in settings." Bath
  settings lists the floor plan's six clearance checks (toilet side room, toilet / sink / tub /
  shower clear floor, shower smallest size). Each takes your number or can be turned off; the
  standard number and where it comes from (Code · IRC P2705.1) stay shown, with Back to standard.
  Kept on this phone for every job and carried in the backup. Starting heights come next.
- **Back up all jobs.** Owner: "let's do the backup." One file with every job, plus the phone's
  settings (title block, paper, line weights, Bath settings, prices) and the running list, saved
  through the share sheet (Files / iCloud Drive). From the ☰ menu and the bottom of Home. Home shows
  "Back up your jobs" when there are jobs and no backup in a week. Restore from a file takes a backup
  or one job file: new jobs are added, a job already on the phone keeps whichever copy is newer, and
  settings go back only where the phone has none. Sync stays the real fix.
- **A vanity on the plan opens its wall's layout.** Owner: "I can imagine someone placing a vanity
  as a place holder and then opening the vanity builder to work out details." Tapping a vanity on
  the floor plan shows "Lay out the vanity wall · N questions" (opens the vanity tab at the first
  question) until the setup is done, then "Open the vanity layout". It works while viewing too.
  Placing a vanity doesn't open the builder by itself. Links in a viewing sheet are no longer dimmed.
- **Vanity setup under the live drawing.** Owner: "we can move to step 2." The questions sit
  under the wall's drawing (smaller while they're up), and each answer shows on it as it's
  given. Finish setup or Skip the rest brings back the checks, schedule and form.
- **Build shows: an orange outline on the drawing card.** Owner: "sometimes I wonder if I am in
  build mode or just an enlarged screen ... maybe the card's outline is orange." Floor plan
  and all wall views (design rules 3).

- **Vanity setup trimmed to the quick layout.** Owner: "yes. start with trimming the
  questions." Steps: what's on the wall (with what came from the floor plan), vanity and faucet,
  mirror, lights and outlets, cabinet when picked. Not asked any more: the wall, the toilet,
  drain and supply heights, fixture sizes and depths (all still in the full form). The form's
  Presentation section is now Eye height (it only sets the eye mark). Next, in this order:
  questions under the live drawing, then "Lay out the vanity wall" in the plan's vanity sheet.

- **Bidet outlet only with a toilet on the wall.** Owner: "that should only show up if a toilet
  is also being placed on the same wall." Offered in the setup and the form only then; drawn
  only then (12″ right of the toilet centerline to start).
- **What the vanity builder is for.** Owner: "a tool to help get a layout design in quickly by
  answering questions rather than placing objects and adjusting by hand."

- **The vanity setup can be run any time.** Owner: "the user should have the option to place
  items manually aside from the default mirror and light, but also they should have the option
  to go through the builder." A Vanity setup card under the checks; Build and + stay for adding
  by hand. A new vanity on a wall starts with the questions.

- **A new vanity wall starts with the mirror and lights.** Owner: "it should just be mirror
  and lights." The vanity outlet starts off (the old tool had it on). `FIRST_TIME` in
  `src/vanity/bind.ts`; the old tool's starting answers (`DEF`) are unchanged.
- **Picked choices look picked.** Pick one = solid orange; pick many = soft orange with a ✓
  (design rules 12).

## Dec 12, 2026

- **Bath settings; the tile thickness lives there.** Owner: "let's add this to a 'bath
  settings' tab in settings. eventually 'kitchen settings' will also be there ... that way,
  tapping a thickness for tile is gone. if tile to tile is tapped, the app automatically
  applies your setting of tile thickness ... there isn't a way to truly know the thickness
  unless you remove the tile so people probably just use a standard number." Settings has a
  Rooms group: Bath settings (`#/settings/bath`, `settings/bath.ts`, existing tile ½″ at each
  end to start) and Kitchen settings (greyed, later). A wall keeps the thickness it was
  measured with. Replaces the thickness buttons under the wall's length from earlier today.

- **Measured to tile.** Owner: "I keep coming up about an inch to an inch and a half short
  when closing a wall after measuring tile to tile ... tile is usually proud of the drywall."
  Picked the first option: "we can try it and I'll test for ease of use." Under a wall's
  length (Draw the room, and the wall's fields): To tile None / One end / Both ends, and
  the tile at each end (3/8″ to 1″, ½″ to start, the phone remembers the last). The box
  keeps the tape's number; the plan's length adds the tile (`Wall.toTile`, `plan/toTile.ts`).

- **No Next on the number pad.** Owner: "'next' and 'done' in the calculator is
  confusing. I don't think we need next anywhere." The pad has one tall Done.
  (A feet box still hands off to its inches box on "ft" or a fraction.)
- **Typing a number takes away its "default ✓".** Owner: "it is saying that the
  user is inputting their own measurement. whether found in the field or guessed
  they are acknowledging that they are not using the default." Already how it works;
  confirmed.

- **The app is called Plumb.** Owner, picking from eight names drawn as
  icons: "plumb is a good name. 'like plum, with a b'". A trade word with two
  meanings: plumbing, and dead true. Icon: an orange plumb bob over a tile
  grid on the app's dark ink. Name on the home screen, the browser tab, job
  file messages and the calendar reminder. The repo and web address stay
  "takeoff". Not checked against the App Store or trademarks yet.

- **Three kinds of button.** Owner: "checks have been confirmed. lets update
  the buttons." Next step orange (one per screen at most), plain grey, delete
  red outline; text-only buttons gone. Changed: Finish on a fixture's card
  and Place points on the floor plan, the tile's Move it quick fixes and
  Download sheet, Drawings on the job home before the room is drawn, and
  Take it out of the project went plain; Clear ordered, Turn off the reminder,
  Skip to the layout, + add a line went from text to plain buttons; Draw the
  room's Leave sits where Done does.

- **Sheets close the same way.** Owner: "start with making all sheets close
  with the same done in the same spot." Every sheet (floor plan, wall, vanity,
  add grids, parts, punch, notes, the key plan, New job, Project) now closes
  with one plain Done at the right end of its top row. It was orange on the
  floor plan, wall and vanity sheets, orange text on parts, punch and notes,
  and "Close" on the add grids. New job and Project keep the word Cancel in
  that same button: closing them drops what was typed.

- **Projects, built (step 4).** Owner: "we need to find a way to link jobs in
  the same house to each other. like a larger remodel that has a kitchen and
  a bath. perhaps that is called a project." A project is a name and id kept
  on each of its jobs (`Job.project`), so job files carry it and no new
  storage was needed. Put a job in one from its ⋮ on Home or the job home
  (pick a project or name a new one; blank uses the address), take it out
  the same way. Home shows a project as one block with its jobs inside; ⋮ on
  the block: New job in this project, Rename project. The job home shows the
  project's name over the job's and a card with the other jobs in the house.
  A duplicated job stays in its project.

- **Home, built (step 3).** Owner: "the most recent job should be first. but
  they should be clearly delineated from each other ... punch lists and parts
  lists should be tied to jobs but still visible on the home page." Home now:
  New job, an Order today card (every job's and the running list's parts
  marked Order today, with where each is from), the running list, then each
  job on its own card (small plan, name, when it changed, punch list and parts
  counts that open the lists), most recent first and outlined. Import moved
  to the bottom. The top bar says Home. Owner confirmed step 2: "the menu is
  intuitive."

- **The menu, built (step 2).** Owner: "yes on the menu button. left-edge
  would compete you are correct." A ☰ at the end of every top bar opens a
  panel from the left: Home, this job (job home, floor plan and walls,
  drawings, punch list, parts, survey, takeoff), the three most recent other
  jobs, the running list, Settings, light or dark (Match phone / Light /
  Dark), and Account and profile greyed until sync. The dark mode button and
  the Jobs screen's Settings button moved into it. Owner confirmed step 1
  working on the phone the same day.

- **Navigation (answers to the Dec 12 review).**
  - Home is the Jobs list. Owner: "home is now the jobs list. it makes sense
    and we can organize it to make the most sense. the most recent job should
    be first. but they should be clearly delineated from each other."
  - Projects: "we need to find a way to link jobs in the same house to each
    other. like a larger remodel that has a kitchen and a bath. perhaps that is
    called a project."
  - Punch and parts lists stay tied to jobs "but still visible on the home
    page"; add to them from the shortcut button or the job's first screen.
  - The back arrow goes to the screen above, not the last screen: "going back
    multiple times to get to the screen above is annoying."
  - Build stays exit-only for now ("but I do want to test more").
  - A fuller menu for settings, account, profile: owner asked about a swipe
    from the left.
  - Owner checked: the phone's swipe back and forward work like a browser's,
    except in Build: a swipe back leaves Build and goes back one page too far.
  - Menu: a ☰ button, not a left-edge swipe ("left-edge would compete").
  - The bolt stays, lists only: "it is essentially a pen and paper with
    pre-filled mental questions at the ready."
  - Built (step 1): the house goes to Home on every screen; back to the
    screen above, a wall's to the job home (was the floor plan); the job's
    name small over the title; a swipe back in Build leaves Build and stays.
    Next: the ☰ menu, the home page, projects.

- **Existing shows the room as it is.** Owner: "was there a reason in existing
  elevations that items marked for demo appear with a red dashed line
  outline?" There wasn't, for Existing: the status colors were applied in
  every view. Now red dashed (and hatched) only in Demo; Existing draws
  everything in plain lines, as the floor plan's Existing view already did.
  The list under the drawing still says "(comes out)". Also on the existing
  elevation sheets.

## Dec 11, 2026

- **Elevations: the wall's ends are single lines.** Owner: "elevation
  drawings don't show wall thickness. can we adjust the whole app to only show
  a single line as the end of the wall? similar to the floor and ceiling." The
  grey side-wall bands are gone from Existing, Demo, Framing, the vanity wall
  and the existing elevation sheets: the wall is its outline. The Tile tab's
  drawings are the old tool's, unchanged (they never had the bands).
- **Vanity top on the Existing elevation.** Owner, from the field: "the
  vanity in elevation at least still shows the top moving into the wall." The
  Existing view drew its own top (¾″ past each side); it now uses the floor
  plan's overhang and stops at the wall's ends, as the vanity wall does.
- **Tile on the Existing elevations.** Owner: "elevation of existing should
  show tile for a shower automatically. it can be a simple square grid of 4x4
  tiles to illustrate the shower area and have the option to be demo'd in the
  elevation". Every existing tub or shower draws a 4″ grid on its own wall
  (over its length) and on each end wall it runs into at a corner (over its
  depth): from the tub rim (shower: the floor) up to 72″, never past the
  ceiling. **Tile up to AFF** in the tub's or shower's sheet on the wall
  screen. In Demo (Build), tap the tile to mark it coming out; with nothing
  marked it comes out with its fixture. Also on the existing elevation sheets.
  Code: `plan/wetTile.ts`.
- **Vanity top at a corner.** Owner, from the field: "the vanity overhang now
  intrudes into the wall area ... the top now moves into the wall." The top
  stops at the end of its wall: tight to a corner, no overhang on that side.
- **Valve and head wall.** Owner: "when placing plumbing points for the
  shower, you should be able to choose which wall the shower head and valve go
  on. the option to center on the wall should exist." A tub's or shower's sheet
  has **Valve and head on**: Back wall, Left end, Right end (an end shows when
  the fixture runs into that wall at an inside corner). Picking one moves the
  valve, spout, head and handheld together, centered on the fixture there
  (on an end wall, centered on its depth). Every wall point's sheet has
  **Center on wall**. Moving a point to a shorter wall puts it in the middle.
- **Vanity top overhang.** Owner: "let's add the overhang for the vanity. tight
  spaces may need that precision from time to time." Width and depth stay the
  cabinet's (what gets measured); **Top past sides** (½″ to start) and **Top
  past front** (1″ to start) in the vanity's sheet, also on the vanity wall
  (locked, from the plan). The plan draws the top with the cabinet dashed
  under it; the elevation draws the top past the sides. Clearances (toilet
  side room, room in front) now measure to the top's edge. The old tool had
  no overhang: the comparison tests set it to 0.
- **Overhead lighting and switch legs.** Owner: "we need to be able to add
  overhead lighting into the electrical plan and curved lines from the switch
  to the fixture. similar to how electrical plans actually work" (with a
  hand-drawn electrical plan as the example). Three ceiling points in the +
  grid: Ceiling light (circle with four ticks), Recessed light (ring inside),
  Pendant (dot), placed like the exhaust fan (along a wall and out from it). A
  new one starts in the middle of the room, 2′ off any light already there. A
  switch's sheet has **Turns on**: tap the lights, light boxes or fan it runs.
  With Electrical on (and on P-4), a curved dashed line runs from the switch to
  the nearest of them, then fixture to fixture. A new light goes on the room's
  switch by itself when there's only one (existing with existing, new with
  new). Code: `plan/switchLegs.ts`.
- **Line weights: three pens, paper only.** Heavy 0.50 mm (walls cut on the
  plan, drawn as their two faces; a wall's outline in elevation), Medium
  0.30 mm (fixtures, cabinets, doors, windows), Light 0.13 mm (dimensions,
  hidden and dashed lines, studs, leaders, swings). The same on every sheet,
  plans and elevations alike, the same thickness at any scale or paper
  size (elevations used to grow with the scale and printed heavy). Each
  steps through the standard pen sizes, 0.09 to 1.00 mm. "Print a test
  sheet" makes a PDF of the pens and a sample bath. Owner: "the line weight
  visualizer is a good place to start. I think it will grow".

- **Paper and scale built.** Settings › Paper and scale: 8½×11 (to start),
  11×17, 18×24, 24×36; Standard scale or To fit. To fit: the drawing as big
  as the page allows, marked "Not to scale: written dimensions govern", no
  scale bar. The title block keeps its printed size on any paper. The
  Drawings screen can change both for one set (kept while the app is open,
  Settings unchanged). 1½″ and 3″ scales added for big paper. Big paper
  goes into the PDF at a lower dpi (iPhone limit on picture size).

- **Settings, and a title block you set up yourself.** Kept on this phone
  for every job (not in the job file). Four styles: None, Simple (new users
  start here: one line along the bottom), Strip (a column down the right),
  Band (a block across the bottom). Lines in three groups (your company, set
  once; from each job; each sheet), each switched on or off and moved up or
  down; a logo; lines of your own. Date and sheet number always on. A
  smaller block gives the drawing more room, so it can print at a bigger
  scale. Owner: "the title block should be customizable ... some people who
  want a title block and some who do not care for it at all", then "the
  title block builder looks great."
- **Paper size and "to fit" next.** On bigger paper the same style keeps its
  printed size and the drawing grows. "To fit" offered beside a standard
  scale. Owner: "an economical option might be simple 8.5x11 with a 'to fit'
  option ... some may want a scale for sure."

- **Partition from the + grid.** Pick it, tap the wall where it goes; it
  goes tight to a tub or shower end within 12″ and as deep as it (else 30″).
  Its numbers live in its walls' sheets: change them, or take it out. Owner
  (Dec 9): "I think just trying to find the add button and making it go to
  the right place."
- **Vanity, bidet and wall outlets are just outlets.** Listed and described
  like any outlet; "by the vanity" is only a way finder. They stay linked to
  the vanity (default heights, placed beside the mirror). Owner: "there is no
  need to distinguish them from other outlets. those names just act as a way
  finder. they will be whatever type of outlet is chosen."
- **Plain foot mark (').** The app font has no ′; on screen too now, as on
  paper.

## Dec 10, 2026

- **Switches look like switches.** Walls / In the room / MEP (and the wall
  screen's tabs) show the picked one as a dark pill like the views bar, the
  others in full black on a darker track; in dark mode the pill is light.
  No counts on the tabs. Owner: "they don't look clickable ... let's go with
  dark. but no numbers beside the tab. I don't think the numbers say much."
- **Frosted band:** top corners rounded, 15% more see-through (47% instead of
  62%). Owner: "round the top corners of the translucent view bar ... and
  increase the transparency by 15%." Same on the parts and punch lists.
- **Kitchens before the February App Store release**, as a layout and
  planning tool, not shop drawings: standard cabinet sizes as simple boxes
  with doors and drawers, on the plan, elevations and a section, and which
  sizes fit a space. No cut lists. Owner: "this will simply be a layout and
  planning tool. knowing what sizes or combination of sizes will fit in a
  space is what helps." Details in backlog, Kitchens.
- **Done adds what's typed.** On the punch list and parts sheets, Done (or a
  tap outside the sheet) adds the item in the box, then closes; empty, it just
  closes. "Add · keep going" stays for several in a row. Owner: "I am tempted
  to tap “done” after typing the item. but done closes the window and doesn't
  add the item." Drawing notes already save as you type.
- **Color schemes:** Field green and Blueprint blue mocked up; staying with
  orange for now. Owner: "I'll keep those schemes in mind."

- **Views bar: frosted, lower** (owner, Dec 10: "seeing the text scroll behind
  it is ideal. unless it blurs ... similar to how it works in the claude app
  ... the bar has to get bigger to fill the bottom of the screen. I think it
  can move down as a whole as well"). A frosted band across the bottom with
  the page blurred behind it and the rounded bar in it, nearer the home bar.
  The buttons at the bottom of the parts and punch lists ride the same band.
- **Minimize on the wall screens too** (owner, Dec 10: "the elevation view
  needs to have the minimize button that functions just like in plan mode. it
  is also essentially an info screen and build mode takes care of edits").
  Existing, Demo, Framing and Design (vanity, tile, plain) alike; it stays
  small as you go wall to wall and view to view; Build shows it full size.
- **Small drawing: no MEP or Dims** (owner, Dec 10: "when the drawing is
  minimized, the Dims and MEP button serve no purpose ... let's hide those
  when minimized"). Hidden and off while small, plan and walls; they come back
  with the size.
- **Wall finder** (owner, Dec 10: "the line weight is too big. and the numbers
  are clustered together"): thinner lines; each number a small tag on its
  wall, as the plan's; a partition's two sides push apart; its short end gets
  none.
- **The Fresh look for the whole app** (owner, Dec 10: "I want the new look to
  keep going for the rest of the app. so we can start with #5"). Step 1: the
  shared pieces every screen uses (top bar, cards, buttons, fields, chips,
  tabs, sheets, tool buttons, the views bar), so every screen moves at once.
  The mockup's shapes on the app's colors and Barlow, as on Dec 9; the
  mockup's font (Inter) and grey-black are not taken. Screen-by-screen
  touch-ups follow as the owner finds them. `docs/design-rules.md` §6.

## Dec 9, 2026

- **Wall names** (owner, Dec 9: "naming the walls is already something we do
  on the job. most people do say 'shower back wall' or 'window wall'… we
  should go in that direction and keep the number tags too"). The app names a
  wall from what stays or is new on it; the owner's typed name (`Wall.name`,
  in the wall's sheet in Build) always wins, blank goes back to the app's.
  Shown on the readout's Walls rows (name, then what's on it, then the
  length), the wall screen's top bar, the job home's Elevations cards and the
  elevation sheet titles ("Vanity wall · Vanity layout", with "Wall 4 ·" in
  the line under it). The number tags stay on the plan.

- **The vanity outlet is an outlet** (owner, Dec 9: "vanity outlet doesn't
  show in the MEP detailed readout. it should be identical to a normal outlet
  as an object. just called a vanity outlet"). It still lives with the vanity
  wall's settings (placed by the vanity's rules), but reads as an outlet: the
  same Simple / Detailed choices in its sheet ("2-gang GFCI vanity outlet"),
  listed under MEP and in the wall's row under the plan; tapping its row opens
  the wall's vanity tab.

- **MEP points: Simple or Detailed** (owner, Dec 9: "simple just says 'light
  box' or 'outlet'. some may want to use simple nomenclature for existing
  conditions to save time and detailed for specifying in the design"). Per
  point, in its sheet on the floor plan and the wall screens; a new point
  starts the way the last one of its status (existing or new) was set, on
  that phone. The owner's lists, "nothing else for now": outlets 1/2/3 gangs,
  standard/GFCI/AFCI; switches 1/2/3 gangs, toggle/rocker/dimmer/fan timer;
  light boxes round/square, feeds vanity light/sconce/ceiling light;
  supplies 1/2″ or 3/8″, copper/PEX/steel/CPVC; drains 1 1/2″ or 2″; valve
  "just leave as valve"; exhaust fan CFM, duct 4″ or 6″. Kept as
  `props.detailed` / `props.detail` (`src/plan/pointDetail.ts`). The MEP
  readout reads them ("2-gang GFCI outlet").
- **Under the floor plan: a readout, not editors** (owner, Dec 9, from the
  mockups: "the fresh look is pretty slick"). Outside Build, once the room is
  closed: three tiles (Checks, Floor, Ceiling or defaults to confirm), then
  Walls / In the room / MEP. Rows are read only; a tap lights the thing on the
  plan and opens its sheet; Build changes it. Walls: number tag, what's on
  it, length at the end of the line. In the room: one rule for sizes (along
  the wall × out from it; doors the opening; windows wide × tall; toilets the
  rough-in). MEP: each point by trade with where it is, no tally. View
  buttons are words only ("I actually like the text ... better than the
  icons"). The fresh look's shapes on the app's colors and font for now; the
  rest of the app later. `src/plan/readout.ts`.
- **Minimize the plan instead of dragging it away** (owner, Dec 9, after
  trying the drag strip: "I'm missing it more often than I want to. perhaps
  disappearing completely isn't that much help anyway. in reality it would
  be nice to always have a plan to glance at handy when reviewing the other
  info"). A minimize button at the plan's bottom right (outside Build,
  portrait) shrinks it to a small plan that stays pinned, wall numbers only;
  tap again for the size it was. Hiding stays on the size button. Replaces
  the drag strip below.
- **Drag the plan out of the way** (owner, Dec 9: "sometimes I just want the
  plan out of the way to read what is underneath instead of tapping a
  button"). A grab strip under the floor plan's drawing, not the drawing
  itself (it pans and pinches): drag up to put the plan away, down to make it
  bigger; the size buttons stay. Portrait, outside Build only.
- **Partition labels** (owner, Dec 9: "the wall labels are getting pretty
  tight together especially on the partition"): the end gets no number or
  dimension on the plan; the two sides' numbers sit just past the tip; the
  depth is dimensioned once.
- **Add a partition: real walls, not an object** (owner, Dec 9). From the
  screen recording, the tub and shower shared one 11′ wall with a knee wall
  between them. A partition is added from a wall's sheet in Build ("+ Add a
  partition": from the left corner, how far into the room, thickness 4 1/2″
  to start). The wall splits into five real walls: back wall, partition side,
  end, other side, back wall. Owner: "if the shower and tub were reversed, I
  may want to see an elevation of the partition showing the shower head and
  valve. so I don't know if an object is the right answer. but this is a
  common build". So each side gets its own elevation and a tub or shower fits
  wall to wall on either back wall. Things on the wall stay where they are,
  on the back wall under their middle. The end (under 8″, nothing on it) stays
  on the plan but is left out of the Elevations row and the drawing set.
  Replaces the "fit to space" idea. `addPartition`, `minorWall` in
  `src/plan/room.ts`.

## Dec 8, 2026

- **Tub and shower fit wall to wall** (owner: "is it possible to add an auto fit
  feature for tubs and showers? most of the time in existing conditions those
  two will be fit between two walls"). Tap a wall for a tub or shower: if that
  wall has an inside corner at both ends, is a tub's length (48″ to 72″) or a
  shower's (30″ to 72″), and nothing else stands on it (a door, a vanity), the
  tub or shower fills it corner to corner and its length becomes the wall's.
  Otherwise it goes where tapped, as before. The sheet has "Wall to wall" with
  the other snaps, for any time after (a wall length changed, a longer wall).

- **The job home's line under the plan: square footage and the ceiling**
  (owner: "let's just state the square footage. some rooms aren't going to be
  perfect rectangles so putting the length and width don't do much. unless
  you think we could add some other quick key info or get rid of it"). Kept
  the ceiling height, the one key number the plan drawing doesn't show;
  dropped length × width and the fixture list (the drawing shows them).
- **Empty sheets start left out of the set** (focus.md step 6): the plumbing
  and electrical plans while the job has no points of that trade. They read
  "Left out · empty"; a tap puts one back in. Once a point of that trade is
  added, the plan joins the set by itself.

## Dec 7, 2026

- **The floor plan's buttons sit above the drawing, not on it** (owner: "if I
  rotate, the buttons go on top of the plan"). The view badge (in Build) and
  MEP, Dims, Build/Exit, Size, Undo and Rotate are a strip at the top of the
  plan card; the drawing starts under it. In portrait Build on a narrow phone
  the badge shows the view's icon only. Landscape Build keeps the column.

- **Rotate the plan 90°** (owner: "say a user wants to rotate the plan. they
  built it one way from a sketch but realize rotating 90° is easier to
  understand"). One quarter turn clockwise per tap, saved on the room, so
  every view (Existing, Demo, Framing, Design), the job home, the key plans
  and the sheets turn together ("so if it is rotated 90 in build, that saves
  it for everywhere else as well yes?"). Only which way wall 1 runs changes:
  wall numbers, lengths, everything measured along a wall and the
  elevations stay as they are; notes pinned to the plan turn with it. Undo
  turns it back. No mirror flip (it would reverse the walk). Where: the Room
  card's "Rotate 90°" beside Add wall, and the landscape Build column; the
  portrait Build row gets it with step 4's button move.

- **Length and width in one field each** (owner: "we already have the
  infrastructure to allow length and width entry using the app's calculator
  where you can input feet, inches and fractions in one field"). New job and
  the floor plan's start: type 8, ft, 5, 1/2; the length reads back under the
  field. Under 2′ it asks for the ft key (8 alone would be 8″). A picked thing
  goes where its wall was tapped, tight to a corner when it lands within 12″
  of one.

- **Placing something puts you in Build.** The job home never edits ("the home
  screen isn't the best for editing. just given the size of the workspace").
  On an empty job its buttons are a prompt; tapping one opens the floor plan
  full size in Build, you tap the wall, and the thing opens ready to change.
  Done stays in Build; Exit when finished. The Dec 3 rule "Build is building"
  stands. Owner: "I like this idea. so the user can see that they are able to
  add any object and they just need to pick one to get started. I approve!"
  See `focus.md`, fix 3.

- **Job home and New job, from the mock-up comments.** New job asks about the
  room first ("it should ask first about the new room. some may be perfect
  rectangles"), labelled Length and Width ("instead of labeling 'wall 1 (and
  3)' let's just write this as length and width"), button "Build it", and
  "More than four walls: draw by hand". The job home's wall row is titled
  "Elevations"; every wall shows even when empty ("perhaps a placeholder to
  let the user know that there isn't a glitch"). Add-ons stay at the bottom,
  greyed ("I still want to be able to tap and access them for the time
  being"). The job home shows; editing stays in the builders.
- **Pick the thing, then the wall** instead of auto placement by the rules
  (owner: "I'm worried auto placement that checks rules and places or doesn't
  place based on that can get complicated. perhaps the user picks an object
  and then has to select the wall that will hold it."). Written up in
  `focus.md`.

- **Refocus on the basic app** (owner: "I want to pause major new features here
  and start to refine the app more", and "I think having the most basic, easy
  to operate floor plan and elevation drawing app is what people need the
  most."). The basic app is the floor plan and elevations (Existing, Demo,
  Design), MEP points, drawings and the PDF, plus the punch list and parts to
  order ("a good sell and potential revenue directed to home depot or lowe's
  and is simple enough to keep in a basic version"). Tile and niche, vanity
  checks and fixes, takeoff, survey (owner: "I'd like to keep, but not necessarily in the basic app")
  and framing ("isn't fully
  worked out and I think could be better at some point") are add-ons: kept and
  working, fixes only for now. Customer: pros first ("homeowners may be
  interested"). Goal: a demo table at Home Depot or Lowe's. Written up with
  the core path audit and the fix order in `focus.md`; the backlog's top
  section points there. Takeoff too: "I'd also like to keep the takeoff. but
  not for the basic app." The job home gets a redesign around the floor plan
  ("I'm not tied to anything"); a mock-up is being reviewed.

- **A wall tiled part way shows whole in Design** (owner: "if a wall has tile
  say 3' from the corner out to encompass the tub, the rest of the wall doesn't
  show"). Design on a tub or shower end wall whose tile stops short of the far
  end opens the whole wall (what stays plus what's added) with the tile run
  shaded orange; tapping the run opens the tile layout. Walls tiled end to end
  still open the tile drawing. Design rule 1.

- **Design on every wall** (owner: "all walls should show up in design with
  their existing objects if not marked for demo ... it would be nice to tap the
  design button in elevation and add say a medicine cabinet without going
  through the vanity or tile builder"). A wall with no vanity, tub, shower or
  tile layout opens Design as the wall as it stays: what's there and not
  marked for demo shows, read only (changed in Existing, so it's measured in
  one place); + in Build adds new things (status new, not shown in Existing).
  Buttons there start a vanity or tile layout. Design rules 1 and 3.

- **Sconces drag as a pair** (owner: "ok lets do the sconces"): linked to the
  mirror's height to start, Unlink first; either one moves both, up and down
  for the box height, side to side for the gap off the mirror (the same both
  sides, so they stay mirror images). Design rule 7.

- **Design drag, part 2** (owner: "proceed with 1&2"): the vanity and toilet
  drag side to side on Design once unlocked, like Existing; with MEP on, the
  existing light box, sink drain and supplies drag (one trade at a time, as
  MEP shows). Unlock stays on until Lock, so you can close the sheet and
  drag. A thing dragged the way it doesn't go stays put (no creep from a
  wobbly finger), on every wall view. Design rules 3 and 7.

- **Design (vanity wall) drags like the other wall views** (owner, Dec 6:
  "the linked items come unlinked when dragging. if they are linked to start,
  there should be an 'unlink' button to acknowledge that your linked system is
  now unlinked. it should retain the ability to auto center and link with other
  vanity objects"). Linked to start: mirror (on the sink), light bar (on the
  mirror), vanity outlet (beside them), bidet outlet and storage cabinet (from
  the toilet). Unlink in the sheet, then drag; Link again goes back to the
  rule. Dragging snaps to the vanity's centerline, the mirror's and the wall's
  middle within 1″, so centering stays one move away. Design rule 7.

## Dec 6, 2026

- **One direction per drag on the elevations.** The first move picks up and
  down or side to side; drift the other way is ignored; lift to change. "if I
  can't keep my finger straight up and down when adjusting the vertical
  position the object may drift on the x-axis an unnoticeable amount." Chosen
  over a lock button and over a lock that breaks free. (design rules 3)

- **Dragging on the elevations** (asked, not built yet). Wall-hung things
  (outlets, switches, light boxes, mirrors, cabinets, accessories) start
  unlocked and drag in Build. Fixtures tied to the floor plan (vanity, toilet,
  tub, door, window) start locked; after you Unlock (acknowledging it moves
  them on the floor plan too) they drag side to side. "I don't want to
  restrict anyone to moving items only in plan if they need to make
  adjustments in elevation." Door and window heights and widths are typed,
  not dragged, also after Unlock. Design's linked items (mirror centered on
  the sink, light above the mirror) come unlinked when dragged, with an
  Unlink button to acknowledge it; auto-center and relinking stay available.
  (design rules 3 and 7, backlog)
- **An outlet's plate is its box.** Dragging the plate on the elevation moves
  the same point the Electrical plan shows; no need to go into MEP to move it.
  MEP doesn't switch on by itself when you touch something. Plumbing points
  are hidden with MEP off, so they're moved with MEP on Plumbing. "while the
  outlets and switches are determined by eye usually, they do require an
  electrical box. which will need to show in the Electrical plan anyways as a
  point." (design rules 3)

- **Size zooms to the wall in landscape** on the wall views; tap again to go
  back. Chosen over a tighter frame, so the wall still stays put from view to
  view. "yes go ahead with the build" (design rules 1)

## Dec 5, 2026

- **Jump views from Build.** The view name in Build is a menu on the floor
  plan and the walls; you keep building in the view you pick. "being able to
  jump from one to another may be helpful rather than going back to view
  mode." The menu has to fit its buttons. (design rules 3)

- **Design rules are written down and read before every screen change.**
  The owner approved the first set. "I think we need to start keeping app
  design rules written down." (`design-rules.md`)
- **Decisions get a dated log** (this file), filled in after the design
  rules were settled.
- **Subscription tiers: planned, not now.** If the app is sold, it could be
  tiered: basic (floor plans and elevations), then the tile builder (walls,
  niches, floors), then takeoff, then everything. Held until accounts exist
  (Milestone 8). Use the tiers now only as a test: a feature no tier would
  sell is probably extra. Keep each part's code separate so tiers stay cheap
  to add. (backlog, App) Approved as design rule 10.
- **Keep it lean.** Make what exists behave the same before adding more
  features. A new feature has to replace something done today on paper, in
  your head or in another tool. Everything else goes on the "someday" list.
- **Light fixtures**: Existing and Design draw the fixture, Demo and Framing
  just the box. "seeing the whole fixture can be distracting unless it is
  part of the design or existing view." (design rules 5)
- **Defaults need a ✓ to accept.** Guessed numbers show "default"; typing
  a number or tapping its ✓ accepts it. Old jobs count as accepted. "anything
  for that matter that is a default should have a check mark next to it to
  indicate that it needs to be accepted." (backlog 299)
- **Outlets and switches are drawn as the devices** when MEP is off; MEP on
  shows the points. "by default the elevation ... should show outlets and
  switches in their rendered form. not as points." (backlog 290)
- **Build hides the wall arrows.** "build mode is for building one thing at a
  time." (backlog 288)
- **All four elevation views look and work like Design.** Existing gets
  Build. Door and window heights are set on the elevation; width and place
  along the wall stay on the floor plan. "all the views existing, demo,
  framing and design should look and feel the same just like in plan mode."
  (backlog 275)
- **Bigger elevation.** The header above the drawing is gone. The key plan
  moved to the top bar and opens big. The checks show in one line. "the key
  plan should definitely increase in size in order to make a specific wall
  selection when tapped." (backlog 256)
- **No Vanity / Tile sub-header.** Design opens the vanity; Tile is a button
  in its tool row. "the sub header for Vanity and Tile is more confusing than
  it is helpful." (backlog 246)
- **Wall elevations are linked like the plans**: Existing, Demo, Framing,
  Design in the bottom bar. (backlog 225)
- **No Presentation view on the vanity wall.** "presentation can go away
  completely. it is a vestige of an earlier idea." (backlog 229)
- **Vanity elevation**: Dims off to start, heights on the left side, no
  toilet tank-top height. "we can lose that one." (backlog 856)

## Dec 4, 2026

- **Demo only marks what comes out.** There's no + in Demo or Framing. "it is
  only to mark items for removal." (backlog 788)
- **One Build for the plan, the vanity and Tile**, the same in landscape:
  the view name as a header, a full-height button column, + at the bottom.
  "it should be identical in its function and appearance." (backlog 795, 806)
- **MEP replaces Points.** Off by default; each tap moves to the next trade
  (Mechanical, Electrical, Plumbing). With a trade on, everything else is
  drawn light, and only that trade's points can be tapped and dimensioned.
  "I think the default should be off." (backlog 822–855)
- **Later:** dashed lines from lights and fans back to their switch. (backlog
  882)

## Dec 3, 2026

- **Build is building; the rest is viewing.** "let's think of it that way
  moving forward." (backlog 722)
- **Closing the room is never guessed.** There's no "fill in the last two
  walls". To fix a room that won't close, change one wall or take walls off
  and redraw them. Walls aren't dragged. "I think the user would be better
  off deleting the walls one at a time ... and redrawing." (backlog 710, 734)
- **No turn-left or turn-right words when building walls.** (backlog 743)
- **Build hides the wall list and item cards.** (backlog 730)
- **Fewer steps on the job home**: the floor plan is one step, and
  Elevations (vanity, tile) is one step. (backlog 773)
- **Plans favor landscape, elevations favor portrait.** (backlog 782)

## Dec 2, 2026

- **A new job starts by drawing the room full screen.** The drawing keeps the
  direction it was drawn, and its walls are plain lines. "What's in the room
  now?" prompts come after. Studs are assumed to be 2×4: "one can't really
  know until demo anyway. just assume." (backlog 659–702)
- **The vanity doesn't ask who the bathroom is for.** That's set once on
  the job. The old tools' links are off the Jobs screen. (backlog 659)
- **Drawings**: an 8½×11 print option plus a phone view, printing through a
  PDF and the share sheet, a filler title block for now, and separate
  plumbing (P-3) and electrical (P-4) plans. P-1 shows walls, fixtures and
  dimensions only. Item labels come off the sheets; the sheet name says demo
  or new. (backlog 922–991)
- **Notes on drawings work like the punch list**: resolve, then archive.
  (backlog 946)
- **Zoom redraws the drawing** instead of stretching it like a picture.
  (backlog 941)
- **Finish the drawings before other work.** (backlog 959)

## Dec 1, 2026

- **The vanity wall gets Build**, and its builder looks and works like the
  plan's. (backlog 155, 173)
- **Things placed on the plan start locked on the elevation**, with Unlock
  to change them. (backlog 166)
- **The vanity light** can be set by the gap above the mirror or by its
  height AFF. (backlog 161)
- **Wall accessories don't draw on the floor plan**: "it will be cluttered".
  (backlog 179)
- **Centering between two things is a snap, not a rule.** "it is a visual
  thing". (backlog 185)
- **"Tile and niche" is now "Tile".** (backlog 192)
- **Later:** blocking for towel bars, rings, toilet paper holders and robe
  hooks. (backlog 193)
- **Done punch items get sent, then archived** into a master list.
  (backlog 1046)

## Nov 30, 2026

- **Who it's for**: the working owner of a small remodeling outfit first,
  their lead carpenters second. A carpenter should be able to solve a wall or
  print a page alone. It isn't aimed at large general contractors, single-trade
  subs or homeowners. (plan 22–44)
- **The test for a feature**: does it save time, paper or texts on the job
  that day? If it only feeds a report, it doesn't belong. What Contractor
  Foreman already does stays there. (plan 54)
- **Pages for other people** (crew, tile setter, client) are a later project.
  They go out as PDFs by text until accounts exist. (backlog 1068)
- **Parts to order**: a list per job plus a running list, searching Home
  Depot, Lowe's and Amazon. The end-of-day reminder is a calendar alert for
  now. Lists are sent as a text with a dash per item. (backlog 999–1058)
- **A shortcuts button** sits beside dark mode. (backlog 1031)
- **Voice entry** would be hold to talk; Bluetooth laser measures come later.
  (backlog 1111)
- **Names on screen**: "Job Planning Progress", "Existing" ("Existing
  Conditions" on that page only), "Tile Layout and Planning", "Vanity Wall
  Layout", "Drawings". Plan views sit in a bottom bar, with + on the drawing.
  (backlog 568)
- **Build shows which view it's in**, and you leave Build to switch views.
  It guards against accidental edits. (backlog 582)

## Nov 29, 2026

- **Existing, then demo, then design.** New fixtures tie into the points
  that stay. A point within 1″ of where it was counts as "no change" ("it may
  change later after some testing"). (plan 195–226)
- **Demo is mostly a gut to the studs, and the room rarely grows.** A wall
  coming out is drawn dashed and doesn't reshape the room. (backlog 537, 619)
- **Design hides what comes out.** (backlog 630)
- **Plumbing points go in after the fixtures**, all at once. (backlog 549)
- **Mirror and medicine cabinet** can be placed in Existing. (backlog 554)
- **Cards fold to one line**: tap the icon. The Finish buttons stay.
  (backlog 557)
- **The drain's centerline stops at the drain.** (backlog 635)
- **No import from the old tools.** They're kept for comparison only. "I
  don't have any crucial jobs to port over". (legacy-tools)
- **On linked shower walls, the back wall leads.** The end walls change it
  only by a manual override. (backlog 455)
- **Shower plumbing**: the valve and head line up, a handheld is offset 6″,
  and the app asks which wall they go on. (backlog 461)
- **Takeoff**:
  - Boards: Durock 60×36, DensShield 32×60, Other 48×96.
  - Waterproofing: Kerdi pan, curb and band, plus 2 coats of Ardex 8+9, to
    72″ AFF by default, with a warning when set lower.
  - Drywall on every wall that isn't around the tub or shower; ceiling
    drywall is off by default.
  - Prices shown.
  - Framing left off "until I can figure out something reliable".
  - Doors and windows aren't deducted.
  - Hand overrides come later (7d).
  
  (takeoffs.md)

## Nov 28, 2026

- **Tile looks**: Classic and Balanced on every wall; Simple only for a
  niche between studs, as a framing choice, not a style. You pick the style
  first and the niche fits it ("the rule makes the style after all").
  Classic is running bond only. Balanced is stacked or a 1/3 or 1/4 offset.
  Organic's smallest step is 2″. (backlog 353–402)
- **Niche sizes are targets, not limits**, and the sill and head land on
  grout lines. (backlog 358)
- **"Already framed" means between existing studs.** (backlog 364)
- **Prefab niche** with a 1/16″ gap on each side. (backlog 373)
- **After a quick fix**, the niche size and first course stay locked until
  you revert. (backlog 415)

## Nov 27, 2026

- **Slivers**: a quick fix moves the layout line off center by about a
  quarter tile for half bond. (backlog 333)
- **Future**: 3D/AR with three.js and AR Quick Look, not photo-real. An App
  Store version later by wrapping this code with Capacitor, not a rewrite.
  (backlog 485)

## Nov 25, 2026

- **The app has its own number pad**; the phone keyboard stays down.
  (backlog 77)
- **A tap selects an item**; it doesn't open the number pad. (backlog 99)

## Nov 22, 2026 (the plan)

- **Not a drafting program**: no freeform drawing, and things drag only
  along a wall. (plan 18)
- **Not in the first version**: accounts, sync, takeoffs, marketing pages.
  (plan 16)
- **Storage**: on the phone first (IndexedDB), Supabase later. Airtable isn't
  used as storage. (plan 146)
- **Hosted on GitHub Pages** at the owner's domain. (plan 14)

## Standing rules (from the start)

- **A measurement lives in one place.**
- **Match the old tools first**: port as is, then improve. Differences from
  the old tools are bugs unless they're on purpose and written down.
- **Positions along a wall are from its left corner**, as you face it from
  inside the room.
- **No section view at the sink** on the vanity wall (by request).
- **The toilet comes from the floor plan**: there's no "measured from the
  right wall" option.
- **The Tile tab's wall width is stud to stud**, read only, from the floor
  plan.
- **Colors and fonts match the old tools.**
