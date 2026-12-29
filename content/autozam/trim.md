---
title: "Making new trim strips"
date: 2026-12-29
status: in-progress
category: repair
kind: log
mileage_km:
cost:
parts: []
service: []
tags: [trim, 3d-scan, cad, 3d-print]
summary: The old strips are bowed and one clip has lost a prong. Scanned, redrawn straight for both sides, and next up for a test print.
---

The AZ-1's trim strips have bent with age, and one of the clips on the long one is missing a prong. I had one long strip and one short strip to work from, so I scanned both and redrew them. The new ones are straight, and there's a left and a right of each.

## The long strip

It's 488 mm long and held on by a row of snap-in clips. The scan is of the back, where the clips are. Use the buttons to switch between the scan, the new model and the pair, and drag to turn it.

<figure class="wide">
  <div class="model-view" data-variants="/garage/assets/garage/autozam/trim/long/" role="img" aria-label="The long trim strip in 3D, clips up: the scan of the back, the rebuilt model, and the left and right versions together."></div>
  <figcaption>The long strip, clips up. The holes in the scan are where the scanner's tracking markers were.</figcaption>
</figure>

## The short strip

The short one is 168 mm long, with two clips and a lip that turns up at one end.

<figure class="wide">
  <div class="model-view" data-variants="/garage/assets/garage/autozam/trim/short/" role="img" aria-label="The short trim strip in 3D, clips up: the scan of the back, the rebuilt model, and the left and right versions together."></div>
  <figcaption>The short strip. It had about 2.4 mm of bow in it, and the long one 1.8 mm. The new ones have none.</figcaption>
</figure>

To check the new model, the scan was straightened the same way and laid over it. Across the flat of both strips, 95% of the scan is within about 0.12 mm.

<figure class="wide">
  <img src="/garage/assets/garage/autozam/trim/short-match.webp" alt="The straightened scan of the short strip coloured by its distance from the new model: almost all dark purple, meaning close to zero, with a small yellow patch at the middle of one edge and lighter spots on the clips." />
  <figcaption>The short strip's scan, coloured by how far it is from the new model. Dark is a match, yellow is half a millimetre out.</figcaption>
</figure>

## Printing them

The short strip prints in one piece. The long one doesn't fit on my printer's bed, so it's split in two. A key drops into the back to line the halves up, and there's a shallow groove along the seam on the front to weld with filament, then fill, sand and paint.

<figure class="wide">
  <img src="/garage/assets/garage/autozam/trim/print-joint.webp" alt="Four views of the split long strip: the two halves apart with an orange key above them, the key sitting in the back across the seam, the groove along the seam on the front, and all the pieces laid out on one printer bed." />
  <figcaption>The joint in the long strip, and one side's set laid out on a single plate.</figcaption>
</figure>

## What's next

1. Print a set in PLA and try it in the car. Nothing has been printed yet.
2. Fix whatever doesn't fit.
3. Print the real ones in polycarbonate, then weld, fill and paint them.

> [!measure] Before the final print
> The front faces weren't scanned, so the 2.5 mm thickness comes from the short strip's end lip. Measure the long strip.
