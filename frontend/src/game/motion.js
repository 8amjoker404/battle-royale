export function direction(keys, axis) {
  if (axis) return axis;
  const down = (code, arrow) => Number(keys.has(code) || keys.has(arrow));
  const x = down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft");
  const z = down("KeyS", "ArrowDown") - down("KeyW", "ArrowUp");
  const n = Math.max(1, Math.hypot(x, z));
  return {
    x: x / n,
    z: z / n,
    sprint: keys.has("ShiftLeft") || keys.has("ShiftRight"),
  };
}

export class Motion {
  vx = 0;
  vz = 0;
  stride = 0;
  speed = 0;
  side = 0;
  forward = 0;
  impact = 0;
  step(dt, yaw, { x, z, sprint }, air) {
    const speed = air ? 13 : sprint ? 10 : 6;
    const blend = 1 - Math.exp(-dt * (air ? 7 : x || z ? 13 : 21));
    this.vx +=
      ((x * Math.cos(yaw) - z * Math.sin(yaw)) * speed - this.vx) * blend;
    this.vz +=
      ((x * Math.sin(yaw) + z * Math.cos(yaw)) * speed - this.vz) * blend;
    this.impact *= Math.exp(-dt * 12);
    return [this.vx * dt, this.vz * dt];
  }
  travel(dx, dz, dt, yaw) {
    const dist = Math.hypot(dx, dz);
    const blend = 1 - Math.exp(-dt * 18);
    const speed = dist / Math.max(0.001, dt);
    this.speed += (speed - this.speed) * blend;
    this.stride += (dist * 2 * Math.PI) / (2.6 + 0.14 * speed);
    const n = Math.max(0.001, dist);
    this.side +=
      ((dx * Math.cos(yaw) + dz * Math.sin(yaw)) / n - this.side) * blend;
    this.forward +=
      ((dx * Math.sin(yaw) - dz * Math.cos(yaw)) / n - this.forward) * blend;
  }
}
