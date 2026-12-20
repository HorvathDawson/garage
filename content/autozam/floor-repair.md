---
title: "Floor pan repair: scanned, pressed and welded in"
date: 2026-11-24
status: complete
category: repair
kind: log
mileage_km:
cost:
parts: [1.1 mm sheet steel, PLA]
service: []
tags: [rust, floor, fabrication, 3d-scan, 3d-print, press, tig]
---

The floor beside the tunnel had rusted through. Nobody sells this panel for an AZ-1, and the floor isn't flat: a raised rib runs along it and swings around in an S, and there are pressed drain-plug bosses either side. A flat patch with the rib faked by hand would have looked like a patch. Instead, I scanned the floor, modelled a two-piece die from the scan, 3D printed it, and pressed a new panel from 1.1 mm steel that matches the original.

<figure>
  <img src="/garage/assets/garage/autozam/floor-repair/before.jpg" alt="The AZ-1 floor beside the tunnel with the seats out: bare metal around the S-shaped rib, rust pitting and holes rusted through along it, and three round drain plugs to the left." />
  <figcaption>Before. The rust is worst along the rib, where water sits. The round plugs to the left are the floor's drain bosses.</figcaption>
</figure>

## Scanning the floor

The first step was a 3D scan of the floor in the car with an Einstar 2 scanner, so the new panel would follow the real shape rather than a drawing. The scan covers the damaged section and enough good floor around it to line the die up with the surfaces it has to meet. Drag the model to turn it.

<figure class="wide">
  <div class="model-view" data-stl="/garage/assets/garage/autozam/floor-repair/floor-scan.stl" role="img" aria-label="3D scan of the floor section: the S-shaped rib, the tunnel edge and the drain bosses."></div>
  <figcaption>The floor scan (STL, reduced for the web). <a href="/garage/assets/garage/autozam/floor-repair/floor-scan.stl" download>Download the STL</a>.</figcaption>
</figure>

## The clamshell die

From the scan I modelled a clamshell die: an upper and a lower half whose faces are the panel's top and bottom surfaces, 1.1 mm apart for the sheet. Two pins through both halves keep them lined up while they close, and flat aluminium plates above and below spread the press's load over the whole die.

Both halves are printed in PLA at just 10% infill. That sounds far too weak for a press, but with the aluminium plates spreading the load the dies held their shape and formed the panel cleanly.

<figure class="wide">
  <div class="model-view" data-press="/garage/assets/garage/autozam/floor-repair/press/" role="img" aria-label="Animation: a flat steel blank slides between the white upper die and black lower die in a hydraulic press, the ram closes the dies and the blank takes the floor's shape, then the press opens and the pressed part comes out and is trimmed to the finished floor patch."></div>
  <figcaption>The pressing, animated from the real die and patch models (the press frame is a stand-in). Drag to look around. Downloads: <a href="/garage/assets/garage/autozam/floor-repair/press/die-top.stl" download>upper die</a>, <a href="/garage/assets/garage/autozam/floor-repair/press/die-bottom.stl" download>lower die</a>, <a href="/garage/assets/garage/autozam/floor-repair/press/floor-patch.stl" download>floor patch</a> (STL).</figcaption>
</figure>

## Pressing the panel

A flat blank goes between the halves and the press closes them. The rib and the step form in one press, so both sides of the panel come out the same shape as the floor they are replacing.

<figure class="pair">
  <img src="/garage/assets/garage/autozam/floor-repair/press.jpg" alt="The die stack in a shop press: aluminium plate, white upper die, the steel blank, black lower die and a thick aluminium base plate, with the ram on top." />
  <img src="/garage/assets/garage/autozam/floor-repair/stamped-on-die.jpg" alt="The pressed steel panel on the bench with the white die half still sitting in it and the two alignment pins standing up." />
  <figcaption>In the press, from the top: plate, upper die, blank, lower die, base plate. Then out of the press, with the upper die still sitting in the panel and the alignment pins through both.</figcaption>
</figure>

<figure class="wide">
  <img src="/garage/assets/garage/autozam/floor-repair/new-vs-old.jpg" alt="The pressed steel panel on the bench with the S-shaped rib formed in it, the trim line drawn in marker, and the white upper die half behind it showing its printed layer lines." />
  <figcaption>The pressed panel with its trim line marked, and the upper die half behind it. The rib, its bend and the small boss all came out of one press.</figcaption>
</figure>

## Fitting and welding

I cut the rusted section out, trimmed the new panel to fill the hole with a butt joint, and held it level with the floor with butt-weld clamps. The old section beside it shows how close the pressing came to the original.

<figure class="wide">
  <img src="/garage/assets/garage/autozam/floor-repair/fitted-with-old.jpg" alt="The new panel clamped into the floor, its rib lining up with the car's, with the rusted section that was cut out laid in front of it for comparison." />
  <figcaption>The new panel clamped in place, with the rusted piece it replaces laid in front of it.</figcaption>
</figure>

It was TIG welded in, in short runs moved around the seam to keep the heat, and the warping, down. A second, smaller patch went in between the drain bosses, where the floor had also rusted through.

<figure class="pair">
  <img src="/garage/assets/garage/autozam/floor-repair/welded.jpg" alt="The new panel welded into the floor, the rib running continuously from old metal into new." />
  <img src="/garage/assets/garage/autozam/floor-repair/welded-drain-patch.jpg" alt="A rectangular patch welded into the floor between two drain bosses." />
  <figcaption>Welded in: the pressed panel, with the rib running straight on from the original floor, and the smaller patch between the drain bosses.</figcaption>
</figure>
