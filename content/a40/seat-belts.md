---
title: "Seats and seat belts"
date: 2026-12-21
updated: 2026-12-31
status: in-progress
epic: design
kind: log
tags: [safety, seats, frame, cad]
summary: Where the seats sit, how much room any seat has, and how belts get mounted in a car that never had them.
---

Where the front seats go decides where the belts go, so both are here. The seat position is set. The plan is front seats with the belt built in. The MR2 seats I already have are the fallback.

## Where the seats go

The MR2 seats sit 50 mm lower than in the CAD. This section through the driver's side of the body scan places a 6 ft driver from the footwell. The heel sits on the floor just behind the toe board, and the slide range runs from a cramped to a stretched knee. A 6 ft passenger sits behind on a bench against the rear bulkhead.

![Side section with the seats 50 mm lower, the driver at mid slide and a rear passenger](/garage/assets/projects/a40-austin/blog/scans/a40-seating-section.png "Driver side, seats 50 mm lower, 6 ft driver and 6 ft rear passenger. Faint figures are the slide ends.")

Headroom is measured to the outer roof skin, so the real number is a bit less once the headliner is in. The dashed line is the driver's eye line over the scuttle, and the hood sits just under it. At 100 mm lower the road would disappear for about 13 m ahead, so 50 mm is the compromise. The steering wheel can come down with the seat.

In the back, a 6 ft passenger's knees run into the driver's seat back and their head is into the roof, so rear passengers will just be uncomfortable.

## Room for a seat

The door pillar limits the outside and the gearbox limits the inside. These limits are for any seat, with the hip in the same place as the lowered MR2 seat.

![Seats, gearbox and shifter from above and from the side](/garage/assets/projects/a40-austin/blog/seat-belts/seat-space.png "Blue is the room for any seat. The dashed outline is the MR2 seat.")

| Measure on the seat | Driver | Passenger |
|---|---|---|
| Base, beside the gearbox | 525 mm wide | 435 mm at the front edge, 470 mm behind that |
| Above the gearbox | 535 mm wide | 535 mm wide |
| Mounting feet up to the hip | 230 mm at most | 230 mm at most |

The gearbox sits right of centre, so the passenger side is the tight one. The MR2 seats are 552 mm wide and don't quite fit either limit. The driver's bolster gets to 2 mm from the door pillar, so that seat comes in a little. The passenger's base is 4 mm from the bare gearbox and runs into the new tunnel, so that seat has to move back or out, or be a narrower one. Its mounts don't get welded in until I have the real seat.

The shifter goes between the seats. The CD009's own lever would end up behind my hip, so I'm using the [ASE front mount relocation kit](https://www.autosportsengineering.com/products/autosports-engineering-cd009-shifter-relocation-front-mount). The kit is already on the gearbox in my scan, where the lever stands 680 mm behind the bellhousing face. That's about 260 mm ahead of my hip and 26 mm right of the centreline.

## What the belts have to hold

The A40 never had seat belts, so there's nothing to bolt a three-point belt to. The lap half is easy, because it can go straight to the frame. The shoulder half needs an anchor behind and above the shoulder, and the door pillar is about 100 mm too far forward for that.

I'm designing to the US anchor test, [FMVSS 210](https://www.law.cornell.edu/cfr/text/49/571.210). It pulls 13.3 kN (3,000 lb) on the lap belt and 13.3 kN on the shoulder belt at the same time and holds them for 10 seconds. That's per seat, and both front seats could see it together. Lap belts should run between 30° and 75° from horizontal.

That's too much for old floor sheet metal, so everything ties to the frame:

- The front seats bolt to the gearbox crossmember and to stubs off the rails.
- The rear belts bolt to the rear suspension brackets and cross tube.
- Belt anchor bolts are 7/16-20, the size in [FMVSS 209](https://www.law.cornell.edu/cfr/text/49/571.209).

The BC rules I found are in [registering a custom-frame car in BC](./bc-inspection).

I ran the belt loads through the computer model of the whole frame. All four belts at once hold about 1.3 times the test load, the front pair about 1.6 and the rear pair about 1.2. It's a calculation, not a pull test, and I still want someone qualified to check the anchors before I trust them.

## How the front belts mount

![Seats with built-in belts, at an angle and from the side](/garage/assets/projects/a40-austin/blog/seat-belts/belts-in-seats.jpg "The MR2 seat is a stand-in here, and the frame is an older version. All three belt anchors are on the seat, and the seat feet bolt to the frame.")

**Seats with the belt built in** are the plan. The belt, reel and buckle are all part of the seat, so there are no tubes and both doorways stay clear. The catch is that the seat feet carry the whole load, including the shoulder pull at the top of the seat back, so they land on the crossmember and the rails, not on the floor.

The other way I'd consider is a seat with a shoulder guide on it and the reel down at the floor, tied to the frame beside the seat.

I also drew tubes up the door pillars and along the roof edge, and a hoop behind the front seats. Both keep the MR2 seats, but the roof tube sits near heads and the hoop sits right in front of the rear passengers.

## Bolting through the floor

The body sits on rubber mounts, 15 to 45 mm above the steel the seats bolt to, so the bolts can't just clamp the floor. Each one goes into a solid 1 in steel bar that's welded to the frame and stands up through a bigger hole in the floor. The bolt pulls the seat foot, a wide washer and the bar together, so the floor carries none of the belt load. A rubber ring squashed between the washer and the floor keeps water out.

![One front seat bolt, put together and taken apart](/garage/assets/projects/a40-austin/blog/seat-belts/seat-bolt.webp "Outer front bolt on the left seat, sizes in mm. The green sheet is the car's floor.")

The seats use M12 bolts and the belts use 7/16-20.

## Seats with built-in belts

I couldn't find published widths or weights for any of these, so **measure one before buying** and check it against [the room for a seat](#room-for-a-seat).

| Seat | Look, in my view | What I found |
|---|---|---|
| BMW E46 convertible, including M3 | sporty, side bolsters | [BMW's training notes](https://ia800902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST403%20Passive%20Safety%20Systems/02a_Multiple%20Restraint%20Systems.pdf) list it. The most common swap. Owners call it [compact but a little wide for a Camaro](https://www.pro-touring.com/threads/98688-Front-Buckets-with-Integrated-Seatbelts), and [heavy because of the motors](https://www.forbbodiesonly.com/moparforum/threads/bmw-e46-convertible-seats-w-integrated-3-point-seat-belts.260587). One owner measured [18 in between the rails](https://forum.ih8mud.com/threads/installing-bmw-e46-front-seats.855274/) (457 mm) |
| BMW 8 Series (E31) | sporty, closest to the MR2's era | The first BMW with this seat, from the same notes. Rarer |
| BMW 6 Series convertible (E64) | modern GT | Also in BMW's notes |
| Mercedes SL (R129, R230) | plush, not sporty | Belts built in, but [pricey and bulky](https://grassrootsmotorsports.com/forum/grm/sport-seats-with-integral-3-point-belts/286796/page1/) |
| Saab 9-3 convertible, last generation | plain, some bolster | Named in [one forum thread](https://grassrootsmotorsports.com/forum/grm/seats-with-integrated-seat-belts/142567/page1/) only. Check before buying |
| Chrysler Sebring convertible | plain | [Easy to find](https://classicmotorsports.com/forum/grm/which-donor-car-for-seats-with-integral-belts/138658/page1) and popular with Corvair owners |
| Cadillac CTS | sporty in the CTS-V | One owner said the belt [sat badly across the chest and neck](https://www.pro-touring.com/threads/135893-Convertible-seats-with-integrated-belts) and wouldn't use it again |
| Scheel-Mann Vario F | adjustable bolsters, van seat | The one I found new, [from $2,960](https://scheel-mann.com/pages/integrated-seat-belts) US each |

Not every convertible has them. The Infiniti G37 convertible has its belts [on the body](https://www.thetruthaboutcars.com/2011/06/review-2011-infiniti-g37-convertible-limited-edition/). Ordinary E46 coupe and sedan seats look a lot like the convertible ones too, so check that the belt comes out of the top of the seat back.

The E46 convertible seat is the first one to measure. Besides the size, I need to check its weight, where its feet land against the crossmember and the rails, and the side airbags and belt pretensioners. Those are explosive charges, so they need to be dealt with properly before the seat is wired or cut.

## If no seat fits

Built-in belts are the least new steel and keep the car a usable four-door. If nothing fits the room above, it's back to the MR2 seats with one of the other mounts.
