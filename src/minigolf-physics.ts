import { Vector3 } from 'three';

export const ballRadius = .028;
export const cupRadius = .105;

export function puttVelocity(from: Vector3, to: Vector3, ball: Vector3, delta: number) {
  const stroke = to.clone().sub(from);
  const length = stroke.length();
  if (delta <= 0 || length < .001 || length > .42) return;
  const along = Math.max(0, Math.min(1, ball.clone().sub(from).dot(stroke) / (length * length)));
  const contact = from.clone().addScaledVector(stroke, along).sub(ball);
  if (Math.abs(contact.y) > .066 || Math.hypot(contact.x, contact.z) > .104) return;
  stroke.y = 0;
  const speed = stroke.length() / delta;
  if (speed < .22) return;
  return stroke.setLength(Math.min(5, speed * 1.18));
}

export function canHole(distance: number, speed: number) {
  return distance <= cupRadius - ballRadius * .55 && speed < 1.85;
}
