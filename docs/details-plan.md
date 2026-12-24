# Wall drawings and detail drawings: the plan

Written Dec 22, 2026, from the owner's answers on Dec 21–22. Check steps off here as they ship
(and in `backlog.md`).

## Why

The vanity builder came from the old Vanity Wall tool, which was built around one wall: the
wall's width and ceiling, then the vanity, mirror, lights, sconces, toilet, outlets, drain and
supplies, all as answers about that wall. Plumb kept that shape so the numbers matched the old
tool. So today, a wall with a vanity on it becomes a "vanity wall": its Design view is the vanity
builder drawing the whole wall its own way.

Owner, Dec 21: "the 'vanity wall' theoretically could be 100' long with a 24" vanity, 18" mirror
and a light above the mirror. so why does the fact that the vanity is on a particular wall affect
everything even 98' away? is it a vestige of an older mode of the design?" And: "I feel like we
keep running into leftovers of when the vanity builder had its own way of drawing things." The
trim, the shower seen from the side, the valve points and the MEP dimming each had to be added
to the vanity builder's drawing separately.

## What the owner decided

Owner, Dec 22: "perhaps instead we do an additional detail drawing like we plan to do for the
shower but for the 'vanity zone'. so while the elevation of the wall on which the vanity sits
shows the full wall length which may also include a toilet and a shower, a detailed dimensioned
drawing on the zone around the vanity to the left and right will show all key measurements ...
the full elevation will show everything that the vanity zone detail will show but will be less
cluttered with dimensions. the detailed zoomed in vanity zone drawing will be crystal clear with
dimensions and not be so compressed or distracting with other wall elements."

1. **The full wall elevation:** one drawing for every wall (Existing, Demo, Design), whatever is
   on it. It shows everything: vanity, mirror, lights, sconces, toilet, shower, tub, outlets,
   points. It's light on dimensions: overall length, centerlines, heights when Dims is on. No
   wall is a special mode.
2. **Detail drawings:** zoomed in on one part of a wall, floor to ceiling, fully dimensioned.
   - **Vanity zone:** the vanity, sink, faucet, drain and supplies, mirror or medicine cabinet,
     light, sconces, built-in cabinet, outlets near it.
   - **Shower valve wall** (owner, Dec 21: "the shower wall with the valve and head may need its
     own detail drawing"): valve, head, handheld, spout, niche, curb and glass.
3. **How far the vanity zone reaches** (owner, Dec 22: "detail should go to the nearest object
   like you're saying. 24" if no object"): on each side, out to the nearest thing on that side
   (a side wall's corner, the toilet, shower or tub glass or curb, a door's casing, a window), or
   24″ past the vanity if nothing is closer. Something that falls inside shows cut off at the
   zone's edge, with its clearance dimensioned.
4. **The vanity is edited on its detail** (owner, Dec 22: "edit on the detail wall. it will be
   bigger and better for placing objects"). Tap the vanity on the wall: the vanity zone detail
   opens, and Build there is the vanity builder (its fields, drags, + grid, checks, quick fixes).
   The vanity builder becomes the vanity zone detail screen.

What stays: the old tool's numbers, rules, checks, quick fixes and schedule (`src/vanity/solve.ts`
and its recorded fixtures). Only the frame around them changes: the drawing, and what "the wall"
means to the checks.

## Steps

One PR each, testable on the phone.

1. [x] **One drawing for every wall.** (Built Dec 22: the wall screen and the job home's small walls. The vanity
   wall's E sheet keeps the vanity builder's dimensioned drawing until D-1 replaces it in step 5.) The wall screen's Design view draws a vanity wall with the
   same drawing as every other wall (`drawExisting`), the vanity and its group from the object
   library (vanity, faucet, mirror or medicine cabinet, light, sconces, built-in cabinet:
   `vanityExtras`). A vanity wall stops opening on the vanity builder. Tapping the vanity, for now,
   opens the vanity builder as it is today. The job home's small walls use the one drawing too.
2. [x] **The vanity zone.** (Built Dec 22: `plan/vanityZone.ts`, route `#/…/wall/:id/zone`, `screens/zoneTab.ts`;
   "Edit in the vanity builder" there until step 3.) `vanityZone(doc, wall)`: from and to along the wall, by the rule in 3
   above. A detail view of that stretch, floor to ceiling, fully dimensioned: sink centerline to
   each side of the zone and what's there; vanity width, height, top, splash; faucet; drain and
   supplies (AFF and off the centerline); mirror or cabinet bottom, top, width; light and sconce
   heights and the sconces' gap; outlets; clearance to the toilet, shower or tub. Opened by
   tapping the vanity on the wall (view only in this step).
3. **Detail mode: Build's layout, locked, with Edit** (owner, Dec 22: "do you think it would be
   worth it to have a detail mode that is maximized and has an identical screen layout to build
   mode so when you enter it, you can see dimensions clearly, turn them on and off and build from
   there. no need to enter further into build mode. maybe there is a button in the detailed view
   mode that you can tap to allow building. the plus sign shows up etc." Then: "make the button
   say edit"). A detail opens full screen in Build's layout (the view's name top left, the tool bar
   along the bottom), locked: taps show numbers read only, Dims, Lines and MEP work, no + or Undo.
   **Edit** (a lock) unlocks building right there: the +, drags, cards with fields, Undo, Redo.
   Starts locked every time. **Wall** goes back to the whole wall.
   - [x] 3a (Dec 22): the vanity zone in detail mode, built on the wall screen's own Build
     (`renderExistingTab(…, 'design', { zone: true })`): the vanity, points, outlets and things on
     the wall edit there; things added go in the middle of the zone.
   - [x] 3b, first part (Dec 22): the vanity builder's own things (mirror or cabinet, light, sconces,
     built-in cabinet) and the vanity (its height, top, splash, sink, faucet) open their cards right
     on the zone (`vanity/objSheet.ts`, the vanity builder's fields); locked they read only with
     Edit in them. Owner: "tap the vanity in plan > open vanity viewer > unlock viewer > edit > lock
     or close out (locks automatically)".
   - [x] 3b, rest (Dec 22): the vanity slides side to side on the zone with no unlocking and its
     card types From left / From right / Width (depth stays on the plan); the plan's checks on the
     vanity and toilet show while it moves and with the vanity's checks (quick fixes) under the
     zone (`vanity/zoneChecks.ts`); the rough-in schedule (Copy) and All vanity settings there;
     Unlink / Link again and Center between on the cards; the mirror, light, sconces and cabinet
     drag; the setup questions open on a new vanity's zone. The vanity builder screen is gone
     (`#/…/vanity` opens the zone). Owner: "so we can start removing the vanity drawing builder
     of old". Its drawing (`vanity/draw.ts`) stays for the E sheet until D-1 (step 5).
   - [x] 3c (Dec 22), to finish the detail for now:
     - [x] The zone's + adds the vanity's own pieces only: mirror, medicine cabinet, light bar, sconces, vanity
       outlet, wall outlet (owner: "let's add vanity related items only. seeing as the detail view takes up a
       limited wall space, bidet outlet and storage cabinet don't need to be options in the detail"). A light bar
       or sconces, one or the other, as the vanity builder had it.
     - [x] The thing tapped gets its outline ("then just the selected object's outline"), the sconce pair both.
     - [x] The vanity, bidet and wall outlets drawn on the wall drawing (only the vanity builder drew them).
4. [x] **Checks see the zone.** (Built Dec 24: the sink centerline's 15″ measures to the corner, or to a tub, shower
   or another vanity nearer, `plan/sideStops.ts` `sinkSides`; a toilet has its own check, a door or window doesn't
   count. The only check that used the wall's ends.) Checks that used the wall's ends (sink centerline to the side wall,
   space beside the vanity) measure to the nearest thing in the zone instead. The recorded
   fixtures still pass for a wall with nothing else on it.
5. [x] **Detail sheets.** D-1 Vanity zone (one per vanity) in Drawings, its own scale, beside the
   wall's E sheet. (Built Dec 24, after the E sheets; owner: "the vanity and shower zone will be their own sheets as
   details. the E sheets show context and are still important.")
6. [x] **Shower valve wall detail.** The same for the wall with the valve: the zone is the tub or
   shower's width on that wall; valve, head, handheld, spout (AFF, from the corner and off the
   valve's centerline), niche, curb, glass. Opened by tapping the valve or the tub/shower on the
   wall; a D sheet. (Built Dec 24: `plan/valveZone.ts`, route `valve`. The valve, head, handheld and spout with
   their heights and a rough-in table (from left, AFF, off the valve); the usual spots shown until placed, + places
   them. Opened by tapping the valve trim or its tile card's "Valve wall detail". Niche, curb and glass not on it
   yet: on the backlog.)
7. [x] **Clean-up.** The vanity builder's own drawing (`vanity/draw.ts` `drawElevation`) is used only
   for the detail, or not at all once the detail draws from the one drawing; the leftovers listed
   above come out. (Dec 24: gone. The vanity wall's E sheet draws with `drawExisting`; `vanity/draw.ts` keeps only
   `vanityProps`; its styles and unused helpers removed.)

## Still to decide (ask before the step)

- Two vanities on one wall: a zone each (likely), or one zone over both when they're close.
- The detail in landscape: side by side with its card, as the plan does?
- Which dimensions show on the full wall with Dims on, now that the detail carries the full set.
