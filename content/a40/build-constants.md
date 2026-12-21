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

- **CAD volume times steel or iron** for parts I have in the model: ladder frame, carrier brackets, Miata knuckles, NB front rotors and calipers, arms. The position is each part's centroid.
- **Body shell** from the scan's surface area at 0.9 mm sheet, seats included, plus a lump for glass, trim and lights at the body centroid. This is the biggest guess and moves the CG height the most.
- **Published weights** for bought parts: SR20DET about 450 lb with its gearbox (HybridZ forum owners), CD009 134 lb with the adapter bellhousing and shifter (MotoIQ's FD RX-7 build). I couldn't find a published RX-8 diff weight, so it's 30 kg until I weigh mine.
- **Steel wheels and {{tyre_size}} tyres** at 7.5 kg and 9.5 kg each, typical for the size.
- **Guessed positions** for the battery, radiator, driver ({{driver_mass}}) and full fuel cell.

The result: {{hp_mass_total}} with me and fuel, {{hp_mass_front_pct}} on the front, CG {{hp_mass_cg}} off the ground, and {{hp_unsprung_front}} front / {{hp_unsprung_rear}} rear unsprung per corner. Half of each arm, coil-over and half-shaft counts as unsprung.
