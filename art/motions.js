// Registro único de animaciones (balón + cuerpo) y utilidades para la web.
import { MOTIONS as BALL } from './motions_ball.js';
import { MOTIONS as BODY } from './motions_body.js';
import { MOTION_IDS } from './motion_ids.js';
export const MOTIONS = Object.freeze({ ...BALL, ...BODY });
export const missingMotions = () => Object.keys(MOTION_IDS).filter((k) => !Object.hasOwn(MOTIONS, k));
export { samplePose, mirrorMotion, mirrorPose, solveGround } from './rig.js';
export { renderFigure, renderMotionFrame } from './figure.js';
