# MEP dimensioning rules

The owner's rules for what gets dimensioned when a trade is switched on (Mechanical, Electrical, Plumbing), on the
plan, the wall views, sections and details. Written by the owner Dec 24 ("the idea is that when one of these modes is
selected in plan, elevation, section, detail etc the corresponding objects are dimensioned for ease of locating"),
moved here from the repo's top folder the same day. The owner's wording is kept; answers from Dec 24 are under
**Owner, Dec 24**. Read before any work on MEP dimensions.

## Everywhere

- **Plan X and Y** = to the two nearest walls, **to finished wall**, and the drawing says "to finished wall". (Owner:
  "Plan X and Y is from the two nearest walls ... let's use finished face and specify 'to finished wall' on the
  drawing.")
- **A pony wall counts**, built or not (owner, Dec 24: "the pony wall should be the point to measure from. the builder
  will have to establish where it goes and pull a measurement from that theoretical point. it establishes a vanity
  zone or a shower zone and should be thought of as such").
- **Sections show heights AFF only.** The plan and the wall views carry the locations.
- **No reflected ceiling plan yet.** Ceiling things (fans, registers, lights) are dimensioned on the floor plan with
  their trade on. (Owner: "given that we can turn on electrical and see the lighting, I don't think we need it yet.")
- Several trades can be on at once; each draws its own.

## Centerlines and where the tape goes (owner, Dec 24)

> "a few objects typically establish a centerline from which other objects get their location. that is the vanity and
> the shower drain in the case of shower valves and shower heads/tub spouts usually. toilet flange centerline can help
> establish grab bars, towel bars etc. so those centerlines guide most objects in a bathroom. but finding the
> centerline is the challenge. so it needs a strong reference point. that is usually established by a corner nearby,
> door casing, or the center between 2 objects ... in a zoomed in vanity detail if the corner that establishes the
> vanity centerline isn't visible, we need to know 'CL from left corner' etc. ... these are practical places someone
> would put a tape measure to establish the centerline."

**Agreed Dec 24** (owner: "that centerline setup works"), with this made plain: **each centerline has its own tape
point; they don't share one.** Owner: "if a vanity and shower valve are on the same wall, the vanity center may be
found by measuring off the door casing off to the left. but because the shower will occupy its own zone it will
probably find its centerline from right corner of the of the shower itself. or more than likely the distance between
the edge of the curb on the left and the finished surface of the tiled wall to the right."

1. **Master centerlines.** Three things set one: the **vanity** (the sink's ℄; a double vanity, each sink plus the
   vanity's), the **toilet** (the flange's ℄), the **tub or shower** (the drain's ℄, which the valve normally sits on).
2. **Each master centerline gets one tape point**, the place you hook the tape: a **corner** (finished wall), the
   **edge of a door casing**, or **centered between** two things (two walls, a wall and a tub). It's dimensioned from
   there once: "℄ sink 30″ from left corner".
3. **Everything else on that fixture is dimensioned off its master centerline**, not off the corner: the sink's drain
   and supplies, the mirror, sconces, light; the toilet's supply, grab bars, towel bars; the valve's head, handheld,
   spout.
4. **When the tape point is off the drawing** (a detail zoomed in past it), the centerline's label says it in words:
   "℄ sink 30″ from left corner", "℄ toilet 18″ from door casing", "℄ sink centered between walls". Today the zone
   says "℄ cabinet 14 1/2″" without saying from what; that's the fix.
5. **Which tape point**, to start: the nearest corner, a pony wall's included. A door casing counts when it's nearer.
   A shower's valve: centered between the inside of the curb and the tiled wall ("℄ valve centered between curb and
   wall"); on its own back wall, centered on the shower. The fixture's card gets "℄ measured from: Left corner / Right
   corner / Door casing / Centered between" to change it.
6. **The shower's depth is wall to curb** (owner, Dec 24: "that shower pan rectangle if it has a curb, should start
   from the curb to the wall. so the curb should probably get added to the outside of the rectangle"). Built Dec 24:
   the curb is drawn past the rectangle, the drain sits at the pan's center, and the valve's card has "Center between
   the curb and the wall" (on an end wall) or "Center on the shower" (on its own wall).

## Mechanical

Dimension the locations of:

1. Ceiling registers and returns for HVAC
   - Plan X and Y locations for the center of the object
2. Kitchen and Bath exhaust fans
   - Plan X and Y locations for the center of the object. If rough-in is known and input, dimension the box shape and
     locate it on the ceiling
   - Built Dec 24: the box size in the fan's card (Detailed: box along the wall, box out from the wall), drawn to size
     on the plan. Its dimensions come with the rest.
3. Floor and wall registers (owner, Dec 24: "yes. include dimensions for all 3")
   - Floor: plan X and Y. Wall: centerline and height AFF in elevation. (The app has floor registers only; ceiling
     and wall ones get added.)

## Plumbing

Dimension the locations of:

1. Toilet flange
   - Center line in elevation. X and Y locations in plan
2. Shower or tub drain
   - Center line in elevation. X and Y locations in plan
3. Toilet supply line
   - Center line and height AFF in elevation
4. Vanity waste line
   - Center line and height AFF in elevation
5. Vanity sink supply lines
   - Height AFF and distance apart in elevation
6. Shower head
   - Center line and height AFF in elevation
7. Shower valve
   - Center line and height AFF in elevation
8. Handheld shower head
   - Center line and height AFF in elevation
9. Wall mounted vanity faucet
   - Center line and height AFF in elevation
10. Tub spout (owner, Dec 24: "dimension tub spout like the valve")
    - Center line and height AFF in elevation

## Electrical

Dimension the location of:

1. Outlets
   - Center line and height AFF in elevation. Show location in plan by using distance along wall to nearest corner,
     door casing or side of vanity body
2. Switches
   - Center line and height AFF in elevation. Show location in plan by using distance along wall to nearest corner,
     door casing or side of vanity body
3. Recessed ceiling lights
   - Plan X and Y locations for the center of the object.
   - Several: the space between them dimensioned too (owner, Dec 24).
4. Sconces
   - Distance from vanity centerline and height AFF in elevation. Distance between each sconce.
5. Vanity Light
   - Center line and height AFF in elevation
6. Ceiling lights and pendants (owner, Dec 24: "just like recessed lights")
   - Plan X and Y locations for the center of the object; several, the space between.

## Built (Dec 24)

Wall views and details (the vanity zone, the valve wall), with Dims on and a trade switched on: `src/plan/mepDims.ts`.
Plumbing: ℄ sink, ℄ toilet, ℄ valve (or drain) each from its tape point, the drain and supplies, toilet supply, head,
handheld and spout off them. Electrical: outlets and switches to the nearest corner, door casing or vanity side;
vanity light and sconces off the sink's ℄; heights AFF. Mechanical: wall registers to the nearest corner or casing.
A detail zoomed past a tape point writes it in the label ("℄ sink 35″ from left corner").

Floor plan (Dec 25), with a trade on: X and Y to the nearer finished wall each way for the flange, drains, fan,
registers and overhead lights; lights in a line, the space between; outlets, switches and wall registers along the
wall to the nearest corner, door casing or vanity side; "MEP dimensions to finished wall" under the plan
(`src/plan/mepPlan.ts`). Not yet: ceiling and wall registers as their own points, the fan box's own size dimensions,
the "℄ measured from" choice in a card.

## At the things (Dec 30)

Owner, Dec 30: "right now they are part of the dimensions string at the bottom. but they aren't helpful there. closer
to what is being measured would be more useful. and with non MEP items being greyed out, I don't think it would be
too busy." Three ways were mocked up (today, at the thing, tags); the owner picked **at the thing**: "whatever we do
here is to simplify dimensioning of the MEP elements. make their locations the focus ... the tags can be turned on and
off if someone wants to read about what it is."

Built on the wall views and the vanity and valve details, with Dims and a trade on:
- Each point's spot off its master centerline is dimensioned **at the point's height**, just above it (the supplies:
  4″ and 4″ each side of the sink's ℄ at 22″).
- Each master centerline's run from its tape point sits **6″ above its highest thing**.
- Each point's **height AFF runs up from the floor beside it**; a pair at one height (the supplies) gets one, and
  things on one line (a valve, head and spout) share one run with each height written.
- Outlets and switches: to the nearest corner, door casing or vanity side, at their own height.
- Nothing up the left, nothing under the floor. **Tags** (the MEP button's fourth switch on a wall) write each thing's
  name beside it, a pair as one ("Supplies"); off to start, kept on the phone.
- The plan (X and Y already at the point) and sections (heights only) are unchanged. The sheets keep the full set.

## Tags say it in words (Dec 31)

Owner, Dec 31, from mockup C: "the tags should be a way to view a complete statement about what is being dimensioned
in detail ... I am ok with it covering other parts of the drawing. some people may only be viewing this on a phone ...
the statements are something a foreman or lead would say if asked 'where is the drain going to be?'" Their examples:
"drain is 19″ AFF and 2″ left of vanity CL", "supply lines are 22″ AFF and 8″ apart", "shower valve is 46″ AFF and
centered between the curb and wall". The owner left the wording to us, to critique.

Built: with Tags on, a box by each thing, what and how high on the first line, where along the wall on the second:
- Drain / hot / cold supply / light box: "Drain is 19″ AFF" "and on the sink ℄" (or "and 2″ left of the sink ℄").
- The supplies as a pair: "Supply lines are 22″ AFF" "and 8″ apart, centered on the sink ℄".
- Toilet supply: "Toilet supply is 8″ AFF" "and 6″ left of the toilet ℄".
- The toilet's centerline and flange in one box (owner, Dec 31: "they essentially say the same thing and no one is
  looking at the flange in elevation"): "Toilet centerline is 40″ from the right corner" "and 12″ off the wall".
- Valve: "Tub valve is 28″ AFF" "and centered on the tub" (or "… from the left corner"); head, handheld, spout off
  the valve's ℄. A floor drain: "… is in the floor".
- Outlets and switches: "Outlet is 42″ AFF" "and 6″ from the vanity side".
- Sconces as a pair, vanity light, wall faucet spout.
- Each centerline: "Sink ℄ is 35″" "from the left corner", hung under the top.
Boxes go to the first clear spot around their thing and keep off the other points. On a detail they may run past the cutoff to the
drawing's edge; past that their words wrap (Dec 31). A valve wall has no separate "Valve ℄" box: the valve's own says
where it is.

## Still open

- Bidet and the vanity's own outlets: likely as the toilet supply and outlets.
