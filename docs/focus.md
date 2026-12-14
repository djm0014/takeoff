# Focus: the basic app first (Dec 7, 2026)

**Now (Dec 14): the App Store launch, bathrooms only. The week-by-week plan is `docs/launch-plan.md`.**

Owner, Dec 7: "I want to pause major new features here and start to refine the
app more. ... the tile builder is an excellent tool and will need more testing.
but it may be best served as an add-on feature outside of basic floor plan and
elevation." And: "the idea of setting up a table at a Home Depot or a Lowe's to
demonstrate how quickly and easily one can build a floor plan is very
exciting."

Owner, same day: "I think having the most basic, easy to operate floor plan and
elevation drawing app is what people need the most. a punch list and parts
ordering is a good sell and potential revenue directed to home depot or lowe's
and is simple enough to keep in a basic version. I think pros will most likely
be the customer. homeowners may be interested. I think demo can stay. framing
isn't fully worked out and I think could be better at some point."

## The app in one sentence

Walk into a bathroom, and in a few minutes have a floor plan and wall
elevations on your phone, with a punch list and a parts list, ready to print or
send.

**Customer:** remodeling pros first. Homeowners maybe later.

## What's in the basic app (core)

| In the basic app | Why |
|---|---|
| New job, draw the room (square room or drawn) | The thing the demo shows |
| Doors, windows, tub, shower, toilet, vanity | What every bathroom has |
| Wall elevations: Existing and Design | "Floor plan and elevation drawing app" |
| Demo (what comes out) | Owner: "demo can stay" |
| MEP points (plumbing, electrical, mechanical) | Already on the plan and walls |
| Drawings and the PDF | What a pro hands off |
| Punch list | Owner: "a good sell" |
| Parts to order (store links) | Owner: "potential revenue directed to home depot or lowe's" |

## Add-ons (kept, parked, not in the basic path)

These stay in the app and keep working. No new work on them until the core
path is smooth, except fixes for things that break.

- **Tile and niche** (Tile Layout and Planning). Needs more field testing.
- **Vanity checks and quick fixes** (the vanity drawing itself stays core).
- **Takeoff.** Owner, Dec 7: "I'd also like to keep the takeoff. but not for
  the basic app."
- **Survey.** Owner, Dec 7: "the survey was an idea from the beginning that
  I'd like to keep, but not necessarily in the basic app."
- **Framing.** Owner: "isn't fully worked out and I think could be better at
  some point."
- Pages for other people, voice entry.

## Later

Accounts and sync (Milestone 8), subscription tiers (basic / + tile /
+ takeoff / all, see backlog), App Store version, custom domain, 3D and AR.

## Core path audit (Dec 7, 2026)

iPhone 13 size in Chromium, a new job from the jobs screen to the drawings, a
5′ × 8′ room with a door, tub, toilet and vanity. Taps counted by a script; no
real-phone timing.

**27 taps** from New job to the drawings list (20 to a plan with four things in
it). The room itself took 7 taps: good. What slows it down or would look bad at
a demo table, in the order you hit it:

1. **The job's name is asked in the browser's plain pop-up box.** On an iPhone
   that's the system box; it looks unfinished.
2. **The job home leads with Survey** ("Continue: Survey"). The floor plan is
   step 2, split into three parts. For the basic app the floor plan should be
   one tap from New job.
3. **The floor plan start has a paragraph to read** before the two lengths.
   "Draw the room" is below the fold.
4. **First spots fail the checks.** The tub went into the door's corner ("The
   tub blocks the door on wall 1") and the toilet went 11″ from the tub (15″
   minimum). A first try shows three red checks. This is the biggest one for a
   demo.
5. **A fixture just added opens as "Viewing. Tap Build to change it."** You
   just put it there and have to tap Build to move it.
6. **After the first two, the "What's in the room now?" buttons are gone and
   + is hidden until Build.** Each fixture after that is Build, +, pick.
7. **The MEP and Dims buttons sit on wall 2's number and its top dimension.**
   Tapping wall 2's number turned MEP on instead.
8. **No plain way into a wall's elevation from the job home.** The Elevations
   step lists only the vanity and tile parts, and says "Add a vanity, tub or
   shower in Design," which is out of date now that every wall has a Design.
   From the plan it's tap the wall number, then "Open the elevation."
9. **The elevation opens with "No changes from the design on this wall yet"**
   before anything is designed. Reads oddly.
10. **Drawings: 9 sheets for a room with no points.** The plumbing and
    electrical plans are in the set with nothing on them. The scale reads
    "½″ = 1′  -0″" with a gap.

Not checked: the PDF on a real iPhone (share sheet), real-phone speed, the
keyboard and touch quirks Chromium doesn't show.

## Core path: fix in this order

One PR each, field-tested between.

1. **New job and the job home** (mock-up reviewed Dec 7, owner's comments
   below): New job asks about the room first ("some may be perfect
   rectangles"): Length, Width, **Build it**, or "More than four walls: draw
   by hand"; the name optional, in the app's own field. The job home leads
   with the plan drawing (Existing / Demo / Design), then **Elevations**, a
   row of every wall, even empty ones ("it can read empty or something like
   that for now"), then Drawings · PDF, the punch list and parts with their
   counts, and **Add-ons** at the bottom: Survey, Tile layout, Takeoff,
   Framing, greyed but still tappable ("I still want to be able to tap and
   access them for the time being"). The job home only shows; tapping the
   plan or a wall opens its builder. **Built Dec 7.**
2. **Pick the thing, then the wall** (owner, Dec 7: "I'm worried auto
   placement that checks rules and places or doesn't place based on that can
   get complicated. perhaps the user picks an object and then has to select
   the wall that will hold it."): tap Tub, the walls light up with their
   numbers, tap the wall; it lands on that wall and opens to slide or type
   numbers. Replaces "first spots that pass the checks." **Built Dec 7**,
   with 3 and with Length and Width in one field each (owner: "can we do that
   on the home page along with the rest of step 2").
3. **Placing something puts you in Build** (owner approved Dec 7: "so the
   user can see that they are able to add any object and they just need to
   pick one to get started"). The job home never edits; on an empty job it
   shows the "What's in the room now?" buttons. Tap one: the floor plan opens
   full size in Build, walls lit, "Tub: tap the wall it's on"; tap the wall,
   it lands with its sheet open, ready to change. Done keeps you in Build with
   the + there for the next one; Exit when finished. Anything added inside the
   floor plan opens ready to change too. "Build is building" stands: you're in
   Build because you chose to add something. The buttons leave the job home
   once something is placed. **Built Dec 7.**
4. **Buttons off the drawing**: MEP, Dims and Build not over wall 2 (already
   on the backlog: "Dims and Build buttons over the top dimension string").
   Owner, Dec 7, after rotating: "if I rotate, the buttons go on top of the
   plan". **Built Dec 7**: the view badge and tools sit in a strip above the
   drawing, not on it; Rotate joins the portrait Build row.
5. **The wall screen's wording**: "No changes from the design on this wall
   yet" only once there's a design. **Built Dec 7**: before a design the
   line says what's on the wall ("1 thing on this wall", "Nothing on this
   wall yet"); after, "No changes on this wall in the design".
6. **Drawings**: sheets with nothing on them left out of the set to start;
   the scale's stray gap. **Built Dec 8**: the plumbing and electrical plans
   start left out while the job has no points of that trade ("Left out ·
   empty", tap to put back in); paper text uses plain ' and " (the drawing
   font has no ′ and the stand-in left the gap). Also the job home's line
   under the plan cut to square footage and the ceiling (owner, Dec 8).
7. **Drawing the room, revisited** (owner, Dec 2: "I tried it on the fly today
   and struggled to get something quickly and had to edit a lot.").
8. **Field fixes on the core** from the backlog: door and window snaps, door
   jamb minimum from a corner, crowded dimensions on short walls, undo and redo
   in the edit sheet.

Then time it with a stopwatch on the phone: New job to a PDF of a 5′ × 8′
bath. Goal for the demo table: under 2 minutes.

## The demo table

- **A sample job** that opens ready to show, and a **one-tap reset** so the
  next person starts clean.
- **An iPad** (bigger screen for people watching) plus the owner's phone.
- **Works offline.** The app already does; check it in airplane mode before
  the day.
- **A QR code** to the site so people can try it on their own phone. Their
  jobs stay on their phone until accounts exist (Milestone 8).
- **Rehearse with 5 to 10 remodelers first**: hand them the phone, say
  nothing, watch where they stall. Each stall goes on this list.
- **The store**: ask the Pro desk manager for permission and a time; Pro desk
  mornings are when the pros are there.
- Parts list links already go to Home Depot and Lowe's searches. A store
  partnership or affiliate links are a later conversation.

## What this changes in the backlog

The backlog's top section now points here. Its sections below keep the
history and the owner's words. New field notes still go in the backlog, dated;
if a note is on the core path it also goes in the list above.
