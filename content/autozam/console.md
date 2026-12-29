---
title: "New console: the plan"
date: 2026-12-29
status: in-progress
category: mod
kind: log
mileage_km:
cost:
parts: []
service: []
tags: [interior, console, gauges, 3d-scan, cad, 3d-print, carbon]
summary: The dash console is scanned and rebuilt in CAD. Next is a version with three gauges, test printed first and made in composite later.
---

The console is the part of the dash around the instruments and the radio. Mine is cracked, and I want three gauges in it. So the plan is to scan it, rebuild it in CAD, add the gauges, print one to check the fit, and then make the real one in fibreglass and carbon.

This post is the plan and the design so far. The details can still change, and the composite work will get its own post once it starts.

## Scan to CAD

The scan has the cracks in it, and holes where the tracking markers sat. The rebuilt one is clean surfaces with the cracks and marker holes gone. Switch between the two and drag to turn it.

<figure class="wide">
  <div class="model-view" data-variants="/garage/assets/garage/autozam/console/original/" role="img" aria-label="The original AZ-1 console in 3D: the raw scan, and the rebuilt CAD model."></div>
  <figcaption>The original console: the scan, and the CAD model rebuilt from it.</figcaption>
</figure>

90% of the scan is within half a millimetre of the new model. The outline matters most, because that's what has to meet the dash.

The stripes below are a check on the surface. They work like the reflection of a striped wall: where the surface is smooth they flow, and where there's a dent or a hard join they kink. Glossy carbon would show every one of those.

<figure class="wide">
  <img src="/garage/assets/garage/autozam/console/rebuilt-zebra.webp" alt="The rebuilt original console from the front in plain grey, and the same view covered in black and white zebra stripes that flow over the top and around the instrument hood." />
  <figcaption>The rebuilt original, plain and with zebra stripes.</figcaption>
</figure>

## What changes

- Three 52 mm gauges, sized around AEM's X-Series, go where the hazard button and switches were. They're turned towards the driver.
- The hazard button moves to beside the radio.
- The single-DIN radio stays ([cabin](./cabin)).
- The outline stays the same as the original's, so it still fits the dash.
- Every surface has to let go of a mould, because that's how the final one gets made.

## The gauge options

Holding three gauges in that space without it looking bolted on took a few goes. These are the main ones, all on the same console.

<figure class="wide">
  <div class="model-view" data-variants="/garage/assets/garage/autozam/console/gauges/" role="img" aria-label="The new console in 3D with five gauge layouts to choose from: D1 wide, D1 tall, D2, D3 and C2."></div>
  <figcaption>Pick a layout. The gauges, radio and hazard button are black stand-ins.</figcaption>
</figure>

| Option | What it is |
|---|---|
| D1 wide | Three low round pods that spread softly into the console |
| D1 tall | The same pods, deeper, with a brow over each gauge |
| D2 | All three sunk into one pill-shaped recess, to match the instrument hood |
| D3 | Set back under a small hood of their own, like the factory one |
| C2 | One flat gauge face, no pods |

**D1 wide is the one I'm printing first.** The renders below use a mocked-up dash, so take the surroundings as approximate.

<figure class="wide">
  <img src="/garage/assets/garage/autozam/console/d1-wide-driver.webp" alt="Render from the driver's seat of D1 wide: three round gauges in low pods to the left of the steering wheel, the radio under them and a red hazard button beside it." />
  <figcaption>D1 wide from the driver's seat.</figcaption>
</figure>

<figure class="pair">
  <img src="/garage/assets/garage/autozam/console/d1-tall-driver.webp" alt="Render of D1 tall: the same three round pods, standing further out with a brow over each gauge." />
  <img src="/garage/assets/garage/autozam/console/d2-driver.webp" alt="Render of D2 in carbon: three gauges sunk into one rounded recess above the radio." />
  <figcaption>D1 tall, and D2.</figcaption>
</figure>

<figure class="wide">
  <img src="/garage/assets/garage/autozam/console/d3-driver.webp" alt="Render of D3 in carbon: three gauges set back under a small hood beside the instrument hood." />
  <figcaption>D3, with the gauges under their own hood.</figcaption>
</figure>

## The plan

1. **Test print.** Print D1 wide in two pieces, bolt them together and try it in the car. It hasn't been printed yet.
2. **Scan the back.** The dash clips are on the back, and the first scan only got the front. The new console needs somewhere to put them.
3. **Fix the fit**, then lock the shape.
4. **Print a plug and make a mould from it.**
5. **Make one in fibreglass first**, then the carbon one.

<figure class="wide">
  <img src="/garage/assets/garage/autozam/console/print-pieces.webp" alt="D1 wide split into a grey left piece and an orange right piece, seen from the front and from behind, and each piece standing on the printer bed." />
  <figcaption>The test print: two pieces, joined with bolts through tabs on the back.</figcaption>
</figure>

<figure class="pair">
  <img src="/garage/assets/garage/autozam/console/plug.webp" alt="Render of the plug: the console's shape in cream with the openings filled in and a wide flange all the way around." />
  <img src="/garage/assets/garage/autozam/console/mould.webp" alt="Render of the mould taken off the plug, in blue, with the same flange." />
  <figcaption>The idea for later: a printed plug with the openings closed and a flange around it, and the mould taken off it.</figcaption>
</figure>

For the carbon one, I want the carbon to carry on over the front of the pods, with the holes cut to suit the gauges, so there's no separate trim ring.

<figure class="wide">
  <img src="/garage/assets/garage/autozam/console/carbon-gauges.webp" alt="Close-up render of the three gauges in the carbon console, with the weave carrying on around each gauge." />
  <figcaption>What I'm aiming for in carbon. This is a render.</figcaption>
</figure>

> [!open] Still to sort out
> - How the dash clips attach to the back
> - How thick the original is, which the scan doesn't show
> - Whether there's room behind the dash for the gauges and the radio
