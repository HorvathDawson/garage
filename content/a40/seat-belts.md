---
title: "Seat belt options"
date: 2026-12-21
status: in-progress
epic: design
kind: log
tags: [safety, seats, frame, cad]
summary: Three ways to mount three-point front belts in a car that never had them, and which donor seats have the belt built in.
---

The A40 never had seat belts, so there's nothing to bolt a three-point belt to. The lap half is easy, because it can go straight to the frame. The shoulder half is the problem. It needs an anchor behind and above the shoulder, and the door pillar is about 100 mm too far forward for that.

I drew three layouts in the body scan with the MR2 seats 50 mm lower and 6 ft people. **I haven't picked one yet.** None of them has been strength checked in this form.

## What it has to hold

I'm designing to the US anchor test, [FMVSS 210](https://www.law.cornell.edu/cfr/text/49/571.210). It pulls 13.3 kN (3,000 lb) on the lap belt and 13.3 kN on the shoulder belt at the same time and holds them for 10 seconds. That's per seat, and both front seats could see it together. Lap belts should run between 30° and 75° from horizontal.

That's too much for old floor sheet metal, so everything ties to the frame:

- Buckles bolt to the legs of the X between the rails.
- The outer lap anchors go on short arms off the rails.
- Anchor bolts are 7/16-20, the size in [FMVSS 209](https://www.law.cornell.edu/cfr/text/49/571.209).

I still have to ask the inspection facility what BC wants to see.

## 1. Seats with the belt built in

![Seats with built-in belts, at an angle and from the side](/garage/assets/projects/a40-austin/blog/seat-belts/belts-in-seats.jpg "The MR2 seat is a stand-in here. All three belt anchors are on the seat, and the seat feet bolt to the frame.")

The belt, reel and buckle are all part of the seat, so there are no tubes and both doorways stay clear. The catch is that the seat feet carry the whole load, including the shoulder pull at the top of the seat back. The feet need to land on the X and the rail arms, not on the floor.

## 2. Tubes in the pillars and along the roof edge

![Tubes up the door pillars and along the roof edge](/garage/assets/projects/a40-austin/blog/seat-belts/belts-pillars-roof.jpg "The shoulder belt hangs from the roof edge behind the driver.")

This keeps the MR2 seats and both doorways. A tube goes up behind the front door pillar, back along the roof edge and down behind the rear door to the rail. The rear leg is tight against a rear passenger's hip, so it needs a better bend, and the roof tube needs padding near heads.

## 3. Hoop behind the front seats

![Hoop behind the front seats with braces to the rear cross tube](/garage/assets/projects/a40-austin/blog/seat-belts/belts-hoop.jpg "The bar clears the seat back by 40 mm.")

This keeps the MR2 seats too, but it can't be a plain hoop. In a beam model of an earlier position, a hoop with no rear braces folded under the belt load. The braces run down the middle so the doors stay clear. The bar still sits right in front of the rear passengers, and the legs take the back edge of the rear doorways.

## Seats with built-in belts

My MR2 seats measure 552 mm wide in the scan, and there's about 560 mm between the centreline and the door pillar at seat height. A donor seat has to be about that wide or narrower. I couldn't find published widths or weights for any of these, so **measure one before buying**.

| Seat | Look, in my view | What I found |
|---|---|---|
| BMW E46 convertible, including M3 | sporty, side bolsters | [BMW's training notes](https://ia800902.us.archive.org/26/items/BMWTechnicalTrainingDocuments/ST403%20Passive%20Safety%20Systems/02a_Multiple%20Restraint%20Systems.pdf) list it. The most common swap. Owners call it [compact but a little wide for a Camaro](https://www.pro-touring.com/threads/98688-Front-Buckets-with-Integrated-Seatbelts), and [heavy because of the motors](https://www.forbbodiesonly.com/moparforum/threads/bmw-e46-convertible-seats-w-integrated-3-point-seat-belts.260587) |
| BMW 8 Series (E31) | sporty, closest to the MR2's era | The first BMW with this seat, from the same notes. Rarer |
| BMW 6 Series convertible (E64) | modern GT | Also in BMW's notes |
| Mercedes SL (R129, R230) | plush, not sporty | Belts built in, but [pricey and bulky](https://grassrootsmotorsports.com/forum/grm/sport-seats-with-integral-3-point-belts/286796/page1/) |
| Saab 9-3 convertible, last generation | plain, some bolster | Named in [one forum thread](https://grassrootsmotorsports.com/forum/grm/seats-with-integrated-seat-belts/142567/page1/) only. Check before buying |
| Chrysler Sebring convertible | plain | [Easy to find](https://classicmotorsports.com/forum/grm/which-donor-car-for-seats-with-integral-belts/138658/page1) and popular with Corvair owners |
| Cadillac CTS | sporty in the CTS-V | One owner said the belt [sat badly across the chest and neck](https://www.pro-touring.com/threads/135893-Convertible-seats-with-integrated-belts) and wouldn't use it again |
| Scheel-Mann Vario F | adjustable bolsters, van seat | The one I found new, [from $2,960](https://scheel-mann.com/pages/integrated-seat-belts) US each |

Not every convertible has them. The Infiniti G37 convertible has its belts [on the body](https://www.thetruthaboutcars.com/2011/06/review-2011-infiniti-g37-convertible-limited-edition/). Ordinary E46 coupe and sedan seats look a lot like the convertible ones too, so check that the belt comes out of the top of the seat back.

If I go this way, the E46 convertible seat is the first one to measure. Things to check on it:

1. Width at the bolsters and at the base.
2. Height from the mounting feet to the cushion. The MR2 seats already sit 50 mm lower than drawn, and one swap needed the riser [lowered about 2 inches](https://www.pro-touring.com/threads/101825-66-Mustang-Seats-with-integrated-seat-belt).
3. Weight.
4. Where the feet land against the X and the rail arms.
5. The side airbags and belt pretensioners. Those are explosive charges, so they need to be dealt with properly before the seat is wired or cut.

## Where I'm leaning

Built-in belts, if a seat fits. It's the least new steel and it keeps the car a usable four-door. If nothing fits or I want to keep the MR2 seats, it's the pillar and roof tubes.
