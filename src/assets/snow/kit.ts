// What a costume may ask for (CostumeSpec) and what it gets to build with (Kit). snowman.ts implements the kit.
import type * as THREE from 'three';
import type { BuildCtx, RigDims, Segment } from '../contracts.ts';
import type { HandOpts } from './arms.ts';
import type { ShellBuilder, SnowBall } from './ball.ts';
import type { FaceStyle } from './face.ts';
import type { Col, G } from './geo.ts';

export type Seg = Segment | 'upperL' | 'upperR' | 'foreL' | 'foreR' | 'handL' | 'handR';

export interface CostumeSpec {
  /** proportions: radii and arm lengths; heights and shoulders are derived */
  dims?: Partial<Pick<RigDims, 'baseR' | 'midR' | 'headR' | 'upperArm' | 'foreArm'>>;
  /** radial scale of a ball per axis (x forward, y up, z sideways) */
  stretch?: Partial<Record<Segment, [number, number, number]>>;
  /** shoulder joint: height above the centre of the mid ball and distance from its axis, as fractions of midR */
  shoulder?: [number, number];
  face?: FaceStyle;
  handL?: HandOpts; handR?: HandOpts;
  armThick?: number; armColor?: Col;
  /** number of coal buttons (default 3) */
  buttons?: number;
  snow?: { gloss?: number; color?: Col; dirt?: number; lumps?: number };
  scarf?: boolean;
  leaf?: boolean;
}

export interface AddOpts { map?: THREE.Texture | null; shadow?: boolean; double?: boolean }

export interface Kit {
  ctx: BuildCtx;
  /** dimensions at full mass */
  dims: Readonly<RigDims>;
  rnd: () => number;
  ball: Record<Segment, SnowBall>;
  /** the rig-driven groups (base rolls!) */
  body: { root: THREE.Group; base: THREE.Object3D; mid: THREE.Object3D; head: THREE.Object3D };
  /** Static geometry on a segment, in the local space of that segment (balls: origin = centre). One mesh per call. */
  add(seg: Seg, g: G | G[], o?: AddOpts): THREE.Mesh;
  /** Geometry with the snow material (muscles made of snow ...). */
  addSnow(seg: Seg, g: G | G[]): THREE.Mesh;
  /** Cloth and hair that follow the surface of a ball, dents included. One builder per ball, finished by the kit. */
  shell(seg: Segment): ShellBuilder;
  /** 512 px canvas atlas for labels; shells and add({ map }) can use it. Keep the top-left corner white. */
  atlas(draw: (g: CanvasRenderingContext2D) => void): THREE.Texture;
  onUpdate(fn: (dt: number, time: number) => void): void;
}

export interface CostumeDef { spec: CostumeSpec; build?(k: Kit): void }
