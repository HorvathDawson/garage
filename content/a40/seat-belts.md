---
title: "Seat belt options"
date: 2026-12-21
status: in-progress
epic: design
kind: log
tags: [safety, seats, frame, cad]
summary: Three ways to mount three-point front belts in a car that never had them, donor seats with the belt built in, and the space the seats and shifter have to share.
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

I couldn't find published widths or weights for any of these, so **measure one before buying** and check it against [the space for a seat](#the-space-for-a-seat) below.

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

## The space for a seat

These are for any seat, not only the MR2 ones. They come from the body scan and the gearbox in CAD, with the hip in the same place as the lowered MR2 seat.

![Seats, gearbox and shifter positions from above and from the side](/garage/assets/projects/a40-austin/blog/seat-belts/seat-space.png "Room for any seat, and where each shifter lands for a 6 ft driver.")

| Measure on the seat | Limit |
|---|---|
| Driver's side, base and bolsters | 525 mm wide, or 535 mm above the gearbox |
| Passenger side, base beside the gearbox | 435 mm at the front edge, 470 mm behind that |
| Passenger side, above the gearbox | 535 mm |
| Seat back, 850 to 950 mm above the rail underside | outer edge within 590 mm of the centreline |
| Mounting feet up to the hip, seat loaded | about 190 mm on the MR2 seats, 230 mm at most |
| Rail spacing | anything, because the seat bolts to an adapter on the X and the rail arms |

The door pillar sets the outside and the gearbox sets the inside. The gearbox sits to the right of centre and is widest right where the passenger seat starts, so the passenger side is the tight one.

The MR2 seats don't quite meet this. They're 552 mm wide, and at one point in the slide the bolster is 2 mm from the door pillar, so the driver's needs to come in a little. The passenger's base is 4 mm from the bare gearbox, before there's any tunnel over it. Bolting that seat about 120 mm further back opens it to 34 mm, at the cost of rear legroom. Seats with rails as wide as the E46's would need the same.

On a seat with built-in belts, also check:

1. Weight.
2. Where the feet land against the X and the rail arms.
3. The side airbags and belt pretensioners. Those are explosive charges, so they need to be dealt with properly before the seat is wired or cut.

## The shifter

The gearbox's own lever is too far back, whichever seat I use. With a 6 ft driver at mid slide:

| Shifter | From the bellhousing | Against the hip | Elbow |
|---|---|---|---|
| CD009 as it comes | about 38.5 in | 38 mm behind | 65°, jammed |
| Z32 as it comes | [34.1 in](https://lojkits.com/products/300zx-shortened-shifter-bracket-z32-manual-transmissions-1) | 73 mm ahead | 80°, cramped |
| Z32 with the LOJ bracket, $320 | [31.75 in](https://lojkits.com/products/300zx-shortened-shifter-bracket-z32-manual-transmissions-1) | 134 mm ahead | 90° |
| CD009 with GKTech, $419 | [154 mm forward of stock](https://us.gktech.com/blogs/news/cd009-transmission-shifter-relocation-setup-v2-z33-z34-gearbox-s-chassis) | 116 mm ahead | 85° |
| CD009 with SerialNine, $600 | [29.5 to 33.5 in](https://www.507garage.com/product/serialnine-zero-division-professional-shifter-relocation-system-cd-jk-transmission/) | up to 191 mm ahead | up to 95° |
| CD009 with ASE rear mount, $550 | [28.5 to 31.5 in](https://www.autosportsengineering.com/products/ase-cd009-shifter-relocation-rear-mount) | up to 216 mm ahead | up to 100° |
| CD009 with ASE front mount, $550 | [26 in](https://www.autosportsengineering.com/products/autosports-engineering-cd009-shifter-relocation-front-mount) | 280 mm ahead | 115° |

Prices are US dollars from December 2026. The elbow angles assume a knob about 520 mm above the rail underside. The CD009's stock position is worked back from SerialNine saying theirs is 5 to 9 in shorter.

Around 95° to 120° at the elbow feels natural, so the ASE front mount fits best, then the rear mount set fully forward. Not picked yet. The front mount also leaves the gap between the seats free. If I end up with a Z32 box, the bracket isn't enough on its own, and it would need a lever bent about 80 mm forward or a remote linkage. Any of them needs a rebuilt tunnel, and the shifter hole gets cut after the seat is bolted in.

## Where I'm leaning

Built-in belts, if a seat fits the space above. It's the least new steel and it keeps the car a usable four-door. If nothing fits or I want to keep the MR2 seats, it's the pillar and roof tubes.
