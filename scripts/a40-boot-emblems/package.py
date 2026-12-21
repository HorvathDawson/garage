"""Package the rendered emblems for the Pi and the blog.

  python3 scripts/a40-boot-emblems/package.py [--rotate 90]

- Flying A (60 turntable frames): a Plymouth *script* theme that spins it,
  in scripts/output/a40-dash/plymouth/a40-flying-a/ (frames cropped and
  pre-rotated for the portrait-native panel), plus an animated WebP for the post.
- Classic Austin emblem (one still): a static splash, portrait for Plymouth's
  pix theme and landscape for the post.
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "output" / "a40-dash"
BLOG = HERE.parents[1] / "public" / "assets" / "projects" / "a40-austin" / "blog" / "dash"

SCRIPT = """# A40 Flying A: spins the mascot while the Pi boots. Frames are pre-rotated.
N = {n};
for (i = 0; i < N; i++)
  frame[i] = Image("frame-" + i + ".png");
sprite = Sprite();
sprite.SetX(Window.GetX() + Window.GetWidth() / 2 - frame[0].GetWidth() / 2);
sprite.SetY(Window.GetY() + Window.GetHeight() / 2 - frame[0].GetHeight() / 2);
Window.SetBackgroundTopColor(0, 0, 0);
Window.SetBackgroundBottomColor(0, 0, 0);
tick = 0;
fun refresh_callback ()
{{
  # Plymouth refreshes at 50 Hz: a new frame every {step} ticks = one turn in {secs:.1f} s
  sprite.SetImage(frame[Math.Int(tick / {step})]);
  tick++;
  if (tick >= N * {step}) tick = 0;
}}
Plymouth.SetRefreshFunction(refresh_callback);
"""

THEME = """[Plymouth Theme]
Name=A40 Flying A
Description=Spinning chrome Flying A for the A40 dash
ModuleName=script

[script]
ImageDir=/usr/share/plymouth/themes/a40-flying-a
ScriptFile=/usr/share/plymouth/themes/a40-flying-a/a40-flying-a.script
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--rotate", type=int, default=90, choices=[0, 90, 180, 270])
    ap.add_argument("--step", type=int, default=2, help="50 Hz ticks per frame (2 = 25 fps)")
    args = ap.parse_args()

    frames = [Image.open(p).convert("RGB") for p in sorted((OUT / "flying-a" / "frames").glob("frame-*.png"))]
    stack = np.stack([np.asarray(f) for f in frames]).max(0).max(-1)
    ys, xs = np.nonzero(stack > 6)
    box = (max(xs.min() - 24, 0), max(ys.min() - 24, 0), min(xs.max() + 24, 1920), min(ys.max() + 24, 720))
    theme = OUT / "plymouth" / "a40-flying-a"
    theme.mkdir(parents=True, exist_ok=True)
    for i, f in enumerate(frames):
        c = f.crop(box)
        c = c.rotate(args.rotate, expand=True) if args.rotate else c
        c.quantize(256, dither=Image.Dither.NONE).save(theme / f"frame-{i}.png", optimize=True)   # small initramfs
    (theme / "a40-flying-a.script").write_text(SCRIPT.format(n=len(frames), step=args.step, secs=len(frames) * args.step / 50))
    (theme / "a40-flying-a.plymouth").write_text(THEME)
    print(f"Plymouth theme: {theme} ({len(frames)} frames, crop {box})")

    # blog: animated WebP at half size, same speed as the Pi
    half = [f.crop(box).resize(((box[2] - box[0]) // 2, (box[3] - box[1]) // 2), Image.LANCZOS) for f in frames]
    half[0].save(BLOG / "a40-boot-flying-a.webp", save_all=True, append_images=half[1:],
                 duration=int(1000 * args.step / 50), loop=0, quality=82, method=4)
    print(f"Blog: {BLOG / 'a40-boot-flying-a.webp'}")

    still = Image.open(OUT / "austin" / "frames" / "frame-00.png").convert("RGB")
    still.save(BLOG / "a40-boot-splash-austin.png")
    pi = still.rotate(args.rotate, expand=True) if args.rotate else still
    pi.save(OUT / "a40-boot-splash-portrait-austin.png")
    print(f"Austin splash: {OUT / 'a40-boot-splash-portrait-austin.png'} and {BLOG / 'a40-boot-splash-austin.png'}")


if __name__ == "__main__":
    main()
