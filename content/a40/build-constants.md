---
title: "Build constants"
date: 2026-02-15
status: in-progress
epic: design
kind: reference
tags: [reference, constants, geometry, mass]
summary: Every headline number for the build in one place, generated from one file.
---

The headline numbers for the build, in one place. Other posts use these. If a post disagrees with this page, the post is out of date.

Status: locked = committed, drives other dimensions. working = best current estimate, will change with measurement. target = design intent. measure = waiting on a measurement of the donor or the car. open = not decided.

The tables are generated from [`content/a40/constants.yaml`](https://github.com/HorvathDawson/garage/blob/main/content/a40/constants.yaml), the same file the other posts, the plots and the roadmap read their numbers from. To change a number, change it there.

## Vehicle

{{table:vehicle}}

## Track, wheels, tyres

{{table:wheels}}

## Suspension

{{table:suspension}}

## Drivetrain

{{table:drivetrain}}

---

## Weights from the car model

Until the car goes on scales, the weights come from a parts list: [content/a40/hardpoint/mass.json](https://github.com/HorvathDawson/garage/blob/main/content/a40/hardpoint/mass.json). Every item has a weight and a position in the same frame as the hardpoints, and Hardpoint adds them up into corner weights, the CG and the unsprung weight, then runs the analysis with them. When something gets weighed, I change its line and rebuild.

Where the numbers come from:

- **CAD volume times steel or iron** for parts I have in the model: suspension brackets, crossmembers, Miata knuckles, NB front rotors and calipers, arms, exhaust manifold. The position is each part's centroid.
- **Body scan, piece by piece.** The scan splits into the main shell, the front clip, the scuttle and the MR2 seats. Each sheet-metal piece is its surface area at 0.9 mm steel. The doors aren't in the scan, so each one is a whole-door estimate: skin, frame, glass, regulator, hinges and card. Glass, bumpers, carpet, headliner, wiring and the rear bench are separate lines. This is still the biggest guess, and it moves the CG height the most.
- **Driver** ({{driver_mass}}): a 6 ft man in the driver seat (seats 50 mm lower than the CAD), heel on the footwell floor just behind the toe board in the body scan, knee at 125°. That puts the H-point about 1350 mm behind the front axle, and the seat slides about 75 mm between a 115° and a 135° knee. The body's CG comes from segment weights in that posture: about 50 mm ahead of the H-point and 210 mm above it.
- **Rails**: the length in the cut plan times the weight of 2 × 3 in tube with a 3/16 in wall.
- **Cooling model** for the radiator, fan, intercooler and pipes: Mishimoto MMRAD-CIV-92 Civic half rad, SPAL 12 in puller, CX Racing IC0045-30 behind the grille. None of them has a published weight, so those are estimates.
- **Fuel**: a flat tank of about 42 L (the final drawing holds 41) in the old spare tyre space, full ({{fuel_mass}}), plus the tank, its mounts and the board over it.
- **Published weights** for bought parts: SR20DET about 450 lb with its gearbox (HybridZ forum owners), split into the engine, the turbo and the manifold at their CAD positions (drawn with a T28, to be redone for the EFR 6258), with the engine raised 20 mm. CD009 134 lb with the adapter bellhousing and shifter (MotoIQ's FD RX-7 build). I couldn't find a published RX-8 diff weight, so it's 30 kg until I weigh mine.
- **Exhaust** along the 3 in downpipe route, plus a mid pipe and a muffler under the floor. The muffler is a Borla 40359, but its weight and position here are still guesses.
- **Driveshaft, coil-overs, wheels and tyres** from their sizes: a 1 m steel tube with yokes, Bilstein B6 bodies with springs and sleeves, steel wheels and {{tyre_size}} tyres.

The result: {{hp_mass_total}} with me and fuel, {{hp_mass_front_pct}} on the front, CG {{hp_mass_cg}} off the ground. Per corner that's {{hp_corner_lf}} left front, {{hp_corner_rf}} right front, {{hp_corner_lr}} left rear and {{hp_corner_rr}} right rear. Of that, {{hp_unsprung_front}} front and {{hp_unsprung_rear}} rear moves with the wheel, which leaves {{hp_sprung_front}} sprung per front corner and {{hp_sprung_rear}} per rear corner ({{hp_sprung_total}} in all). Half of each arm, coil-over and half-shaft counts as unsprung. The full list, with where each number came from, is in the file.
