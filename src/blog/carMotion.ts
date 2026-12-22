/* ============================================================
   How the A40's suspension and steering move (carStage.ts)
   ------------------------------------------------------------
   content/a40/car3d-motion.json has each link's position every
   10 mm of wheel travel, solved from the hardpoints. Steering is
   worked out here: the knuckle turns about its two ball joints and
   the rack slides so that the tie rod keeps its length.
   ============================================================ */

import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three';
import motion from '../../content/a40/car3d-motion.json';

type Links = Record<string, number[]>;
interface Motion {
  poses: { w: number; F: Links; R: Links }[];
  /** Lower and upper ball joint, inner and outer tie rod joint (left side, ride height). */
  steer: Record<'KP0' | 'KP1' | 'TI' | 'TO', number[]>;
}
const { poses, steer } = motion as unknown as Motion;

const v = (a: number[]) => new Vector3(a[0], a[1], a[2]);
const [lower, upper, inner, outer] = [v(steer.KP0), v(steer.KP1), v(steer.TI), v(steer.TO)];
const axis = upper.clone().sub(lower).normalize();
const rod2 = inner.distanceToSquared(outer);

/** A link's movement at `mm` of wheel travel. */
function travelled(link: string, mm: number): Matrix4 {
  const [axle, name] = link.split('.') as ['F' | 'R', string];
  const at = MathUtils.clamp((mm - poses[0].w) / 10, 0, poses.length - 1);
  const i = Math.min(Math.floor(at), poses.length - 2);
  const [a, b] = [poses[i][axle][name], poses[i + 1][axle][name]];
  const m = a.map((x, n) => x + (b[n] - x) * (at - i));
  return new Matrix4().set(m[0], m[3], m[6], m[9], m[1], m[4], m[7], m[10], m[2], m[5], m[8], m[11], 0, 0, 0, 1);
}

/** The knuckle turned by `degrees` about its ball joints. */
const turned = (degrees: number) =>
  new Matrix4().makeTranslation(lower.x, lower.y, lower.z)
    .multiply(new Matrix4().makeRotationAxis(axis, MathUtils.degToRad(degrees)))
    .multiply(new Matrix4().makeTranslation(-lower.x, -lower.y, -lower.z));

/** How far the inner joint slides sideways with the knuckle turned by `degrees`. */
function slide(degrees: number): number {
  const p = outer.clone().applyMatrix4(turned(degrees));
  return p.x - Math.sqrt(rod2 - (p.y - inner.y) ** 2 - (p.z - inner.z) ** 2) - inner.x;
}

/** The right wheel's angle when the left is at `left`: the rack moves both, by Ackermann not equally. */
function rightAngle(left: number): number {
  if (!left) return 0;
  const want = -slide(left);
  let [lo, hi] = [-50, 50];
  const rising = slide(1) > slide(0);
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if ((slide(mid) > want) === rising) hi = mid; else lo = mid;
  }
  // The right side is drawn as a mirror image, so its angle has the opposite sign.
  return (lo + hi) / 2;
}

function tieRod(degrees: number): Matrix4 {
  const from = inner.clone().setX(inner.x + slide(degrees));
  const to = outer.clone().applyMatrix4(turned(degrees));
  const turn = new Quaternion().setFromUnitVectors(outer.clone().sub(inner).normalize(), to.sub(from).normalize());
  return new Matrix4().makeTranslation(from.x, from.y, from.z)
    .multiply(new Matrix4().makeRotationFromQuaternion(turn))
    .multiply(new Matrix4().makeTranslation(-inner.x, -inner.y, -inner.z));
}

/** Where each moving part goes for this much travel (mm) and steering (degrees, left positive). Travel and steering are never both set. */
export function motionAt(travel: number, steering: number): (moves: string, right: boolean) => Matrix4 {
  const cache = new Map<string, Matrix4>();
  const angles = [steering, steering ? rightAngle(steering) : 0];
  return (moves, right) => {
    const key = `${moves}${right && steering}`;
    let m = cache.get(key);
    if (!m) {
      const degrees = angles[Number(right)];
      if (moves === 'rack') m = new Matrix4().makeTranslation(steering ? slide(steering) : 0, 0, 0);
      else if (moves === 'tie') m = tieRod(degrees);
      else if (moves === 'F.up' && steering) m = turned(degrees);
      else m = travelled(moves, travel);
      cache.set(key, m);
    }
    return m;
  };
}
