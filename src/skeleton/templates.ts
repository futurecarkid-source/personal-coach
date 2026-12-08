// Plantillas parametrizadas de movimiento (autoría K). Cada una devuelve un PoseScript.
// Las variantes del catálogo salen de cambiar parámetros (profundidad, ancho, pausa, lado, recorrido).
import type { Vec3 } from './math';
import type { BallKey, PoseKey, PoseScript } from './pose';

/** Marcador resuelto al compilar: el pie va a la posición del balón en ese instante (+ desplazamiento). */
const ballRef = (ox: number, oy: number, oz: number): Vec3 => ['ball', ox, oy, oz] as unknown as Vec3;

const stand = (spread = 0.09): { legL: { footTo: Vec3 }; legR: { footTo: Vec3 } } => ({
  legL: { footTo: [spread, 0, 0] }, legR: { footTo: [-spread, 0, 0] },
});

export function jumpingJack(): PoseScript {
  const arms = (abd: number, elbow = 8) => ({ armL: { abductDeg: abd, elbowDeg: elbow }, armR: { abductDeg: abd, elbowDeg: elbow } });
  return {
    id: 'tpl_jumping_jack', loop: true, rootMode: 'inPlace', durationMs: 1100, camera: 'front', trail: 'handR',
    keys: [
      { t: 0, pose: { ...stand(0.08), ...arms(10) }, phase: { labelEs: 'Cierra' } },
      { t: 0.22, pose: { legL: { footTo: [0.2, 0.07, 0] }, legR: { footTo: [-0.2, 0.07, 0] }, ...arms(95) }, root: { lift: 0.09 }, airborne: true },
      { t: 0.5, pose: { legL: { footTo: [0.34, 0, 0] }, legR: { footTo: [-0.34, 0, 0] }, ...arms(168, 12) }, root: { drop: 0.04 }, phase: { labelEs: 'Abre' } },
      { t: 0.72, pose: { legL: { footTo: [0.2, 0.07, 0] }, legR: { footTo: [-0.2, 0.07, 0] }, ...arms(95) }, root: { lift: 0.09 }, airborne: true },
      { t: 1, pose: { ...stand(0.08), ...arms(10) }, phase: { labelEs: 'Cierra' } },
    ],
  };
}

export function squat(o: { depth?: number; pauseAtBottom?: boolean } = {}): PoseScript {
  const d = o.depth ?? 0.42;
  const bottom: PoseKey = {
    t: 0.5, pose: { ...stand(0.11), trunk: { flexDeg: 36 }, armL: { flexDeg: 85, elbowDeg: 4 }, armR: { flexDeg: 85, elbowDeg: 4 }, head: { flexDeg: -12 } },
    root: { drop: d, shift: [0, -0.17] }, phase: { labelEs: 'Abajo', cueEs: 'Rodillas siguen la línea de los pies' },
  };
  return {
    id: 'tpl_squat', loop: true, rootMode: 'inPlace', durationMs: 3400, camera: 'side', trail: 'hips',
    keys: [
      { t: 0, pose: { ...stand(0.11), armL: { flexDeg: 5 }, armR: { flexDeg: 5 } }, phase: { labelEs: 'Arriba' } },
      bottom,
      { ...bottom, t: o.pauseAtBottom ? 0.6 : 0.52 },
      { t: 1, pose: { ...stand(0.11), armL: { flexDeg: 5 }, armR: { flexDeg: 5 } }, phase: { labelEs: 'Sube' } },
    ],
  };
}

export function reverseLunge(): PoseScript {
  const base = { armL: { flexDeg: 6 }, armR: { flexDeg: 6 } };
  return {
    id: 'tpl_reverse_lunge', loop: true, rootMode: 'inPlace', durationMs: 4200, camera: 'side', trail: 'hips',
    keys: [
      { t: 0, pose: { ...stand(), ...base }, phase: { labelEs: 'De pie' } },
      { t: 0.14, pose: { legL: { footTo: [0.09, 0, 0] }, legR: { footTo: [-0.09, 0.2, -0.45], footPitchDeg: -25 }, trunk: { flexDeg: 3 }, ...base }, root: { drop: 0.03, shift: [0, -0.04] } },
      { t: 0.28, pose: { legL: { footTo: [0.09, 0, 0] }, legR: { footTo: [-0.09, 0.105, -0.78], footPitchDeg: -55 }, trunk: { flexDeg: 6 }, ...base }, root: { drop: 0.1, shift: [0, -0.1] } },
      { t: 0.5, pose: { legL: { footTo: [0.09, 0, 0] }, legR: { footTo: [-0.09, 0.105, -0.78], footPitchDeg: -55 }, trunk: { flexDeg: 6 }, ...base }, root: { drop: 0.4, shift: [0, -0.33] }, phase: { labelEs: 'Abajo', cueEs: 'Torso erguido' } },
      { t: 0.72, pose: { legL: { footTo: [0.09, 0, 0] }, legR: { footTo: [-0.09, 0.105, -0.78], footPitchDeg: -55 }, trunk: { flexDeg: 6 }, ...base }, root: { drop: 0.1, shift: [0, -0.1] } },
      { t: 0.86, pose: { legL: { footTo: [0.09, 0, 0] }, legR: { footTo: [-0.09, 0.2, -0.4], footPitchDeg: -25 }, trunk: { flexDeg: 3 }, ...base }, root: { drop: 0.03, shift: [0, -0.04] } },
      { t: 1, pose: { ...stand(), ...base }, phase: { labelEs: 'Sube' } },
    ],
  };
}

export function plankFront(): PoseScript {
  const pole: Vec3 = [0, -1, -0.4];
  const key = (t: number, tilt: number): PoseKey => ({
    t, pose: {
      pelvis: { tiltDeg: tilt }, head: { flexDeg: -62 },
      legL: { footTo: [0.09, 0.11, -1.46], footPitchDeg: -68, pole: [0, 1, 0] }, legR: { footTo: [-0.09, 0.11, -1.46], footPitchDeg: -68, pole: [0, 1, 0] },
      armL: { reachTo: [0.12, 0.03, 0.11], pole }, armR: { reachTo: [-0.12, 0.03, 0.11], pole },
    },
    root: { drop: 0.95 - 0.27, shift: [0, -0.6] },
  });
  return { id: 'tpl_plank_front', loop: true, rootMode: 'inPlace', durationMs: 3000, camera: 'side', trail: 'head', keys: [key(0, 83), key(0.5, 84.2), key(1, 83)] };
}

/** Trote con balón en slalom entre conos (camina por 'path'; la cámara sigue). */
export function dribbleSlalom(): PoseScript {
  const STEP = 1.4, A = 0.5; // avance por ciclo y amplitud lateral
  const N = 16;
  const ball: BallKey[] = [];
  const keys: PoseKey[] = [];
  const hz = (t: number) => STEP * 2 * t;
  const hx = (t: number) => A * Math.sin(2 * Math.PI * t);
  const swing = (u: number, z0: number, z1: number, lift = 0.3): [number, number] => [z0 + (z1 - z0) * u, 4 * lift * u * (1 - u)];
  for (let i = 0; i <= N; i++) {
    const t = i / N, c = (t * 2) % 1; // fase de ciclo de zancada (2 ciclos por bucle)
    const h0 = hz(t);
    // pie L: apoyo c∈[0,.5] a +0.35 de la cadera de c=0; vuela c∈[.5,1]
    const baseZ = hz(Math.floor(t * 2) / 2);
    const lStance = baseZ + 0.35, rStance = baseZ + STEP / 2 + 0.35;
    const L = c <= 0.5 ? ([lStance, 0] as [number, number]) : swing((c - 0.5) / 0.5, lStance, lStance + STEP);
    const R = c < 0.5 ? swing(c / 0.5, rStance - STEP, rStance) : ([rStance, 0] as [number, number]);
    const x = hx(t);
    const phaseArm = c < 0.5 ? 1 : -1; // L pie adelante/pisando => brazo R adelante
    const bob = 0.03 * Math.cos(2 * Math.PI * c * 2) - 0.015;
    keys.push({
      t, ease: 'linear',
      pose: {
        trunk: { flexDeg: 9, rotDeg: 8 * phaseArm * Math.cos(Math.PI * c * 2 + Math.PI / 2) },
        legL: { footTo: [x + 0.09, Math.max(0, L[1]) + (L[1] > 0.02 ? 0.02 : 0), L[0]], footPitchDeg: L[1] > 0.02 ? -25 : 0, pole: [0.05, 0, 1] },
        legR: { footTo: [x - 0.09, Math.max(0, R[1]) + (R[1] > 0.02 ? 0.02 : 0), R[0]], footPitchDeg: R[1] > 0.02 ? -25 : 0, pole: [-0.05, 0, 1] },
        armL: { flexDeg: -38 * phaseArm * Math.cos(Math.PI * c * 2 - Math.PI * 0) , elbowDeg: 85 },
        armR: { flexDeg: 38 * phaseArm * Math.cos(Math.PI * c * 2 - Math.PI * 0), elbowDeg: 85 },
      },
      root: { drop: 0.08 + bob, shift: [x, h0], rotYDeg: 14 * Math.cos(2 * Math.PI * t) },
      ...(i === 0 ? { phase: { labelEs: 'Balón cerca del pie' } } : {}),
    });
    const bz = h0 + 0.62 + 0.26 * Math.sin(2 * Math.PI * t * 4);
    ball.push({ t, pos: [hx(Math.min(t + 0.04, 1.04)), 0.11, bz], ease: 'linear' });
  }
  const props = [0.7, 2.1, 3.5, 4.9].map((z) => ({ type: 'cone' as const, pos: [0, 0, z] as Vec3 }));
  return { id: 'tpl_dribble_slalom', loop: true, rootMode: 'path', durationMs: 2600, camera: 'threeQuarter', keys, ball, props };
}

export function wallPass(): PoseScript {
  const W = 3.0;
  const arms = { armL: { abductDeg: 38, flexDeg: 18, elbowDeg: 20 }, armR: { abductDeg: 30, flexDeg: -12, elbowDeg: 20 } };
  const sup = { footTo: [0.1, 0, 0.1] as Vec3 };
  const ball: BallKey[] = [
    { t: 0, pos: [-0.04, 0.11, 0.42], ease: 'linear' },
    { t: 0.3, pos: [-0.04, 0.11, 0.42], ease: 'linear' },
    { t: 0.56, pos: [-0.04, 0.13, W - 0.1], ease: 'easeOut' },
    { t: 0.86, pos: [-0.04, 0.11, 0.55], ease: 'easeOut' },
    { t: 1, pos: [-0.04, 0.11, 0.42], ease: 'easeInOut' },
  ];
  return {
    id: 'tpl_wall_pass', loop: true, rootMode: 'inPlace', durationMs: 2800, camera: 'side', ball,
    props: [{ type: 'wall', pos: [0, 0, W], size: [3, 2.4, 0.1] }],
    keys: [
      { t: 0, pose: { legL: sup, legR: { footTo: [-0.1, 0, 0] }, trunk: { flexDeg: 8 }, ...arms }, phase: { labelEs: 'Listo' } },
      { t: 0.18, pose: { legL: sup, legR: { footTo: [-0.1, 0.2, -0.42], footPitchDeg: -15 }, trunk: { flexDeg: 6, rotDeg: -8 }, ...arms }, phase: { labelEs: 'Arma la pierna' } },
      { t: 0.3, pose: { legL: sup, legR: { footTo: ballRef(0, 0, -0.14) }, trunk: { flexDeg: 10, rotDeg: 4 }, ...arms }, phase: { labelEs: 'Golpea con el interior' } },
      { t: 0.42, pose: { legL: sup, legR: { footTo: [-0.1, 0.12, 0.72], footPitchDeg: 5 }, trunk: { flexDeg: 12 }, ...arms } },
      { t: 0.62, pose: { legL: sup, legR: { footTo: [-0.1, 0, 0.1] }, trunk: { flexDeg: 8 }, ...arms } },
      { t: 1, pose: { legL: sup, legR: { footTo: [-0.1, 0, 0] }, trunk: { flexDeg: 8 }, ...arms } },
    ],
  };
}
