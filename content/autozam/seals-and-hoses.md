---
title: "Rubber seals and hoses"
date: 2026-12-21
status: in-progress
category: repair
kind: log
mileage_km:
cost:
parts: []
service: []
tags: [rubber, hoses, weatherstrip, moulding, 3d-print]
summary: The old hoses are out. Some will need moulding. The door and window rubbers are next.
---

Thirty years in, most of the rubber on this car is hard and cracked.

## Hoses

The old hoses are off and not replaced yet. Some are plain straight runs that I can buy by the metre. The shaped ones, with tight bends and odd ends, aren't sold anymore, so I'll make them.

The plan is the same idea as the floor patch: scan or measure the old hose, model its centreline and its ends, and print a mould. For coolant and boost hoses that means silicone:

- print a two-piece mould around a core that's the hose's bore, with a gap for the wall
- pour high-temperature platinum-cure silicone in, or wrap the core with silicone sheet and reinforcement fabric and cure it in the mould
- for anything that sees boost, wrap at least two plies of reinforcement into the wall

For fuel and oil lines I'm not making anything. Those get bought hose rated for the job.

## Door and window rubbers

The gullwing door seals, the window seals and the rest of the weatherstrip need replacing. Nobody makes a reproduction set for the AZ-1. Owners in Japan have been asking Mazda to bring parts back: the AZ-1 30th anniversary meeting collected a list of wanted parts for Mazda, and a Nagano restoration shop showed a prototype polycarbonate windscreen in 2024. Nothing for the rubber yet.

Where to look, in order:

1. **New old stock from Mazda.** The AZ-1 parts catalogue is on Amayama (model PG6SA, front door section), which gives the part numbers and shows whether each one can still be ordered. Megazip and Partsouq take the same numbers. The Suzuki Cara is the same car with Suzuki part numbers, so check those too, because one maker may still have stock when the other doesn't.
2. **Used, from Japan.** Yahoo Auctions Japan has AZ-1 door parts and seals listed most of the time. Buy through a proxy service. Used rubber is only worth it if it's still soft.
3. **Universal rubber, cut to fit.** Two AZ-1 owners in Japan wrote up doing this. For the window channel, one owner used plain glass gasket sold by the metre at a home centre (about 200 yen a metre), trimmed one side with a knife against a steel rule so it sat deeper in the groove, glued it with cyanoacrylate, and kept the original moulded corners so the joins look factory. For the door edge, another used EVA sponge tape. Steele Rubber and Lauren Engineering in the US sell universal extruded profiles: cut a short piece of the old seal, match its section in their catalogue, and order by the metre.
4. **Mould the corners myself.** The straight runs can be universal profile. The moulded corners and ends are where universal rubber looks wrong, and they're small enough to cast in a printed mould like the hoses.

My plan is a mix of 3 and 4: universal profile on the straight runs, original or moulded corners. Before I order anything, I'll look up the part numbers, in case Mazda or Suzuki still have any of them.

## Making the rubbers myself

The long straight runs aren't worth moulding. A printer bed is too short, and an extruded profile from a catalogue will be better rubber than anything I can cast. What I'll make are the corners, the ends and the short shaped pieces, and then join them to bought profile.

**1. Take the old seal off in one piece if I can.** Even hard and cracked, it shows the section, the length and where the corners are. Label each piece with where it came from and photograph it on the car first.

**2. Scan.**

- The seal itself: clean it, put a light coat of scanning spray on it, and scan each corner and end with the Einstar. For the straight sections a scan isn't needed: cut a thin slice, put it on a flatbed scanner next to a ruler, and trace the section in CAD.
- The car: scan the flange or channel the seal sits on, with the door in place if I can. That gives me the path the seal has to follow, and how much it gets squashed when the door shuts. It's better than copying an old seal that has already shrunk and taken a set.

**3. Model the part.** Sweep the traced section along the path from the car scan. Where it meets the bought profile, leave a straight stub about 20 mm long with exactly the profile's section, so the join is a butt joint on a straight line.

**4. Model the mould.**

- Two halves split along the seal's widest line, three if the section has an undercut.
- Locating pins, and a few millimetres of flat around the cavity so the halves clamp tight.
- A pour hole at the lowest point and vents at every high point, so air can get out.
- For a hollow bulb, a core. A printed core in one piece is fine for a corner: the cured rubber stretches enough to peel off it. For a longer piece, use a greased metal rod.

**5. Print it.** Resin gives a smooth enough surface to use straight off the printer. PLA needs sanding and a coat of sealer, otherwise the layer lines show in the rubber. Either way, put a coat of clear on before using it with platinum silicone, since some printer resins stop it curing. Test a small pour first.

**6. Pick the rubber.**

- **Platinum-cure silicone**, Shore 30A or so, with black pigment. It handles sun, ozone and heat for years. Use it for anything that's held by a clip or a channel, or glued to the car with silicone adhesive. Glues for normal rubber don't stick to it.
- **Castable urethane rubber**, also about Shore 30–40A and pigmented black. It doesn't last as long in the sun, but cyanoacrylate glues it well to EPDM profile. Use it for corners that have to join a bought profile.

**7. Cast.** Mix by weight, take the air out under vacuum (or cure it in a pressure pot), pour slowly into the low hole until it comes out of every vent, and clamp it. Leave it the full cure time before opening the mould.

**8. Join and fit.** Trim the flash with a sharp blade. Glue urethane corners to EPDM profile with cyanoacrylate and a polyolefin primer on the EPDM side. Fit the seal dry first, shut the door, and look for where it isn't touching. Then glue it in with weatherstrip adhesive (silicone adhesive for silicone parts), and run a hose over the door to check for leaks.

The same scan, model and print steps make the hose moulds above. The only difference is the material: high-temperature silicone with reinforcement fabric in the wall.

The seals go on after paint.
