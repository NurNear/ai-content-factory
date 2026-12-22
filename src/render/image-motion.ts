import { fail } from "../errors.js";
import { motionSchema, type MotionEffect } from "../story/schema.js";

export interface ImageMotionInput {
  readonly motion: MotionEffect;
  readonly width: number;
  readonly height: number;
  readonly fps: number;
  readonly frameCount: number;
  readonly focalX?: number;
  readonly focalY?: number;
}

function clampFocal(value: number | undefined): number {
  const raw = value ?? 0.5;
  if (!Number.isFinite(raw) || raw < 0 || raw > 1) {
    fail("INVALID_MOTION_FOCAL", 10);
  }
  return Math.min(0.9, Math.max(0.1, raw));
}

export function imageMotionFilter(input: ImageMotionInput): string {
  const motion = motionSchema.safeParse(input.motion);
  if (!motion.success) fail("INVALID_MOTION_EFFECT", 10);
  const { width, height, fps, frameCount } = input;
  if (
    !Number.isInteger(width) ||
    width <= 0 ||
    !Number.isInteger(height) ||
    height <= 0 ||
    !Number.isInteger(fps) ||
    fps <= 0 ||
    !Number.isInteger(frameCount) ||
    frameCount <= 0
  ) {
    fail("INVALID_MOTION_DIMENSIONS", 10);
  }
  const fx = clampFocal(input.focalX).toFixed(3);
  const fy = clampFocal(input.focalY).toFixed(3);
  const denom = Math.max(1, frameCount - 1);

  let zoomExpr: string;
  switch (motion.data) {
    case "STATIC":
      zoomExpr = `z=1:x=0:y=0`;
      break;
    case "SLOW_ZOOM_IN":
      zoomExpr = `z='1+0.08*on/${denom}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`;
      break;
    case "SLOW_ZOOM_OUT":
      zoomExpr = `z='1.08-0.08*on/${denom}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`;
      break;
    case "PAN_LEFT":
      zoomExpr = `z='1.08':x='(iw-iw/zoom)*(1-on/${denom})':y='(ih-ih/zoom)/2'`;
      break;
    case "PAN_RIGHT":
      zoomExpr = `z='1.08':x='(iw-iw/zoom)*(on/${denom})':y='(ih-ih/zoom)/2'`;
      break;
    case "PAN_UP":
      zoomExpr = `z='1.08':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)*(1-on/${denom})'`;
      break;
    case "PAN_DOWN":
      zoomExpr = `z='1.08':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)*(on/${denom})'`;
      break;
    case "KEN_BURNS":
      zoomExpr = `z='1+0.08*on/${denom}':x='(iw-iw/zoom)*(0.35+0.30*on/${denom})':y='(ih-ih/zoom)*(0.45+0.10*on/${denom})'`;
      break;
  }

  return (
    `scale=${width}:${height}:force_original_aspect_ratio=increase:flags=lanczos,` +
    `crop=${width}:${height}:(iw-${width})*${fx}:(ih-${height})*${fy},` +
    `zoompan=${zoomExpr}:d=${frameCount}:s=${width}x${height}:fps=${fps},` +
    `setsar=1,settb=1/${fps},format=yuv420p`
  );
}
