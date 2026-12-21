"""Package the rendered emblems for the Pi and the blog.

  python3 scripts/a40-boot-emblems/package.py [--rotate 90]

In the car the screen sits behind the printed Plus panel, so a splash only
shows through the big centre opening (about 560 x 590 px of the 1920 x 720
screen, centred). Both emblems are scaled to fit FIT, inside that opening.

- Flying A (60 turntable frames): a Plymouth *script* theme that spins it,
  in scripts/output/a40-dash/plymouth/a40-flying-a/ (frames pre-rotated for
  the portrait-native panel), plus an animated WebP for the post and the
  simulator's boot.
- Classic Austin emblem (one still): a static splash, portrait for Plymouth's
  pix theme, and a cropped copy for the post and the simulator.
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "output" / "a40-dash"
FIT = (500, 540)       # px: fits the Plus panel's centre opening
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
    ap.add_argument("--step", type=int, default=1, help="50 Hz ticks per frame (1 = 50 fps)")
    args = ap.parse_args()

    frames = [Image.open(p).convert("RGB") for p in sorted((OUT / "flying-a" / "frames").glob("frame-*.png"))]
    stack = np.stack([np.asarray(f).max(-1) for f in frames]).max(0)        # frames are supersampled
    ys, xs = np.nonzero(stack > 6)
    W, H = frames[0].size
    box = (max(xs.min() - 16, 0), max(ys.min() - 16, 0), min(xs.max() + 16, W), min(ys.max() + 16, H))
    k = min(FIT[0] / (box[2] - box[0]), FIT[1] / (box[3] - box[1]))
    size = (round((box[2] - box[0]) * k), round((box[3] - box[1]) * k))
    fit = [f.crop(box).resize(size, Image.LANCZOS) for f in frames]
    theme = OUT / "plymouth" / "a40-flying-a"
    theme.mkdir(parents=True, exist_ok=True)
    for old in theme.glob("frame-*.png"):
        old.unlink()
    for i, c in enumerate(fit):
        c = c.rotate(args.rotate, expand=True) if args.rotate else c
        c.quantize(256, dither=Image.Dither.NONE).save(theme / f"frame-{i}.png", optimize=True)   # small initramfs
    (theme / "a40-flying-a.script").write_text(SCRIPT.format(n=len(frames), step=args.step, secs=len(frames) * args.step / 50))
    (theme / "a40-flying-a.plymouth").write_text(THEME)
    print(f"Plymouth theme: {theme} ({len(frames)} frames, {size[0]}x{size[1]})")
    # post + simulator: the same frames as an animated WebP, same speed as the Pi
    fit[0].save(BLOG / "a40-boot-flying-a.webp", save_all=True, append_images=fit[1:],
                duration=int(1000 * args.step / 50), loop=0, quality=92, method=4)
    print(f"Blog: {BLOG / 'a40-boot-flying-a.webp'}")

    still = Image.open(OUT / "austin" / "frames" / "frame-000.png").convert("RGB")
    ys, xs = np.nonzero(np.asarray(still).max(-1) > 6)
    c = still.crop((xs.min() - 16, ys.min() - 16, xs.max() + 17, ys.max() + 17))
    c.thumbnail(FIT, Image.LANCZOS)
    c.save(BLOG / "a40-boot-splash-austin.png")
    screen = Image.new("RGB", (1920, 720))
    screen.paste(c, ((1920 - c.width) // 2, (720 - c.height) // 2))
    pi = screen.rotate(args.rotate, expand=True) if args.rotate else screen
    pi.save(OUT / "a40-boot-splash-portrait-austin.png")
    print(f"Austin splash: {OUT / 'a40-boot-splash-portrait-austin.png'} and {BLOG / 'a40-boot-splash-austin.png'}")


if __name__ == "__main__":
    main()
