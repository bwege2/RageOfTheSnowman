// Stick arms: crooked branches with knots and bark streaks, and a twig hand that is a permanent C-grip around the
// local Y axis (toy figure style): it reads as an angry fist when empty and holds any handle that runs through it.
import * as THREE from 'three';
import { blob, facet, lathe, limb, merge, paint, tint, tr, type Col, type G } from './geo.ts';

export interface HandOpts { fingers?: number; kind?: 'twig' | 'diamond' | 'none'; wild?: boolean }
export interface ArmOpts { upper: number; fore: number; thick?: number; color?: Col; hand?: HandOpts; seed?: number; side: 1 | -1; leaf?: boolean }

function bark(g: G, color: Col, seed: number): G {
  paint(g, color, { rough: 0.86 });
  const dark = new THREE.Color(color).multiplyScalar(0.48), light = new THREE.Color(color).lerp(new THREE.Color(0xc9a479), 0.45);
  return tint(g, (x, y, z, c, i) => {
    // streaks run along the branch, plus a few pale scars
    const a = Math.atan2(z, x), s = Math.sin(a * 5 + y * 23 + seed) * 0.5 + 0.5, n = Math.sin(y * 170 + a * 3 + seed * 2.1 + i * 0.01);
    c.lerp(dark, s * 0.55);
    if (n > 0.86) c.lerp(light, 0.55);
  });
}

function upperGeo(o: ArmOpts): G {
  const L = o.upper, t = o.thick ?? 1, s = o.seed ?? 1, z = o.side;
  const main = limb([[0, -0.04, 0], [0.011, L * 0.3, 0.006 * z], [-0.008, L * 0.66, -0.005 * z], [0, L + 0.004, 0]], [0.04 * t, 0.034 * t, 0.032 * t, 0.03 * t], { radial: 8, steps: 9, knots: 3, seed: s, caps: true });
  // a broken-off side branch
  const stub = limb([[0.008, L * 0.42, 0.004 * z], [0.04, L * 0.56, 0.03 * z], [0.052, L * 0.66, 0.046 * z]], [0.02 * t, 0.014 * t, 0.011 * t], { radial: 6, steps: 4 });
  const cut = paint(tr(new THREE.CircleGeometry(0.011 * t, 6), 0.0535, L * 0.672, 0.0478 * z, -55, 0, -30), 0xd9b98a, { rough: 0.7 });
  return merge([bark(merge([main, stub]), o.color ?? 0x5a3a22, s), cut]);
}

function foreGeo(o: ArmOpts): G {
  const L = o.fore, t = o.thick ?? 1, s = (o.seed ?? 1) + 11, z = o.side;
  const main = limb([[0, 0, 0], [-0.009, L * 0.35, -0.005 * z], [0.007, L * 0.7, 0.004 * z], [0, L + 0.004, 0]], [0.033 * t, 0.029 * t, 0.026 * t, 0.025 * t], { radial: 8, steps: 8, knots: 2, seed: s });
  const elbow = tr(blob(0.041 * t, 2, 0.14, s), 0, 0, 0, 0, 0, 0, 1, 0.9, 1);
  const parts: G[] = [bark(merge([main, elbow]), o.color ?? 0x5a3a22, s)];
  if (o.leaf) {
    // one stubborn leaf from last autumn
    const sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.bezierCurveTo(0.03, 0.012, 0.036, 0.05, 0, 0.085); sh.bezierCurveTo(-0.034, 0.05, -0.03, 0.012, 0, 0);
    const leaf = new THREE.ShapeGeometry(sh, 5);
    const back = leaf.clone(); back.index!.array.reverse(); back.computeVertexNormals();
    const lg = paint(tr(merge([leaf, back]), -0.02, L * 0.42, -0.02 * z, 20, 40, 65), 0xc8651b, { rough: 0.75 });
    tint(lg, (_x, y, _z, c) => { c.lerp(new THREE.Color(0x6e3410), Math.min(1, Math.abs(y - L * 0.45) * 12)); });
    parts.push(lg, paint(limb([[-0.006, L * 0.4, -0.006 * z], [-0.022, L * 0.425, -0.022 * z]], [0.004, 0.003], { radial: 4, steps: 2 }), 0x4a2f1c, { rough: 0.9 }));
  }
  return merge(parts);
}

/** fingers wrap around the Y axis, the palm knot sits behind the handle (-X) */
function handGeo(o: ArmOpts): G {
  const h = o.hand ?? {}, t = Math.max(o.thick ?? 1, 0.9), s = (o.seed ?? 1) + 23, z = o.side;
  if (h.kind === 'none') return paint(tr(blob(0.03, 1), -0.02, 0, 0), o.color ?? 0x5a3a22);
  if (h.kind === 'diamond') {
    // brilliant cut: table, crown, girdle, pavilion. Never sells.
    const gem = facet(lathe([[0, 0.085], [0.05, 0.085], [0.088, 0.048], [0.088, 0.038], [0, -0.07]], 8));
    const g = paint(tr(gem, -0.012, 0.012, 0, 0, 22, 0, 1.3), 0x8fe9ff, { rough: 0.06, metal: 0.35, glow: 0.45 });
    tint(g, (_x, y, _z, c, i) => { c.lerp(new THREE.Color(0xffffff), ((i * 37) % 5) / 9); if (y < 0) c.lerp(new THREE.Color(0x3aa0ff), 0.35); });
    return g;
  }
  const n = h.fingers ?? 3, rc = 0.052, parts: G[] = [];
  parts.push(tr(blob(0.036 * t, 2, 0.16, s), -0.03, 0.012, 0, 0, 0, 0, 0.9, 1.25, 1.05));
  const finger = (y: number, dir: 1 | -1, a0: number, a1: number, r: number, rise: number, flare = 0): G => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 5; i++) {
      const u = i / 5, a = (a0 + (a1 - a0) * u) * Math.PI / 180, rr = rc + flare * u * u;
      pts.push([Math.cos(a) * rr, y + rise * u + (i === 2 ? 0.004 : 0), Math.sin(a) * rr * dir * z]);
    }
    return limb(pts, [r * 1.1, r * 1.15, r, r * 1.05, r * 0.85, r * 0.5], { radial: 6, steps: 10, knots: 1, seed: s + y * 100 });
  };
  for (let i = 0; i < n; i++) {
    const y = -0.006 + (i / Math.max(n - 1, 1)) * (n > 3 ? 0.1 : 0.068);
    const wild = h.wild && i % 3 === 1;
    parts.push(finger(y, 1, 168, wild ? 70 : 22 - i * 9, (0.0155 - i * 0.001) * t, wild ? 0.05 : 0.008, wild ? 0.05 : 0));
  }
  parts.push(finger(-0.018, -1, 172, 62, 0.0165 * t, -0.006)); // thumb, the other way round
  if (h.wild) parts.push(finger(0.05, -1, 150, 40, 0.009 * t, 0.06, 0.06), limb([[0.03, 0.06, 0.04 * z], [0.06, 0.09, 0.05 * z], [0.07, 0.13, 0.03 * z]], [0.008, 0.006, 0.003], { radial: 5, steps: 4 }));
  return bark(merge(parts), o.color ?? 0x5a3a22, s);
}

export interface ArmGeos { upper: G; fore: G; hand: G }
export function armGeos(o: ArmOpts): ArmGeos {
  return { upper: upperGeo(o), fore: foreGeo(o), hand: handGeo(o) };
}
