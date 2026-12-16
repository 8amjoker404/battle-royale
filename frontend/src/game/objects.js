import * as T from "three";
import { part, group, batch, tube } from "./models.js";
const { sin, cos, hypot } = Math;
export function scenery(scene, map) {
  const barriers = [],
    debris = [];
  for (const row of [-64, 0, 64])
    for (const sign of [-1, 1])
      for (const offset of [-36, 23, 45]) {
        const x = row + sign * 5,
          z = offset;
        if (map.blocked(x, z)) continue;
        const y = map.height(x, z),
          g = group(scene, x, y, z);
        for (const side of [-1, 1])
          part(g, "#734123", side * 1.28, 0.88, 0, 0.21, 1.76, 0.35);
        for (let i = 0; i < 4; i++)
          part(
            g,
            i === 2 ? "#ef9c35" : "#b9632d",
            0,
            0.24 + i * 0.38,
            0,
            3,
            0.34,
            0.24,
          );
        const box = new T.Box3(
          new T.Vector3(x - 1.5, y, z - 0.2),
          new T.Vector3(x + 1.5, y + 1.72, z + 0.2),
        );
        const block = { g, box, hp: 3 };
        barriers.push(block);
        map.walls.push(box);
      }
  function breakWood(block, amount) {
    if (!block.hp) return;
    block.hp = Math.max(0, block.hp - amount);
    if (block.hp) {
      block.g.children[block.hp + 1].rotation.z = 0.09;
      return;
    }
    map.walls.splice(map.walls.indexOf(block.box), 1);
    for (const child of block.g.children) {
      child.scale.x *= 0.51;
      debris.push({
        child,
        life: 1,
        v: new T.Vector3(
          Math.random() * 5 - 2.5,
          2 + Math.random() * 3,
          Math.random() * 6 - 3,
        ),
      });
    }
  }
  function update(dt) {
    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i];
      d.life -= dt;
      d.v.y -= 14 * dt;
      d.child.position.addScaledVector(d.v, dt);
      d.child.rotation.x += dt * 5;
      d.child.rotation.z += dt * d.v.x;
      if (d.life <= 0) {
        d.child.visible = false;
        debris.splice(i, 1);
      }
    }
  }
  return { barriers, breakWood, update };
}
function buggy(scene, x, z, color) {
  const g = group(scene, x, 0, z),
    body = group(g),
    wheels = [];
  const ink = "#182333";
  part(body, ink, 0, 0.58, 0, 2.08, 0.48, 3.55);
  part(body, color, 0, 0.9, 0, 2.16, 0.35, 3.6);
  part(body, color, 0, 1.15, -1.22, 2.18, 0.28, 1.2);
  part(body, ink, 0, 1.22, 0.43, 1.6, 0.74, 0.27);
  part(body, "#476985", 0, 1.55, -0.69, 1.87, 0.76, 0.09).rotation.x = -0.3;
  part(body, color, 0, 2.02, 0.12, 2.14, 0.16, 1.92);
  for (const s of [-1, 1]) {
    part(body, "#ff3547", s * 0.79, 0.94, 1.82, 0.44, 0.19, 0.07);
    part(body, "#ffffd6", s * 0.79, 0.95, -1.82, 0.41, 0.18, 0.06);
    for (const end of [-1, 1]) {
      part(
        body,
        ink,
        s * 0.95,
        1.54,
        end * 0.8 + 0.1,
        0.1,
        0.96,
        0.12,
      ).rotation.x = end * 0.19;
      const pivot = group(g, s * 1.07, 0.49, end * 1.17),
        hub = group(pivot);
      part(hub, ink, 0, 0, 0, 1, 0.46, 1, tube).rotation.z = Math.PI / 2;
      part(hub, "#bccde1", s * 0.24, 0, 0, 0.59, 0.08, 0.59, tube).rotation.z =
        Math.PI / 2;
      part(hub, color, s * 0.29, 0, 0, 0.04, 0.46, 0.115);
      batch(hub);
      wheels.push({ pivot, hub, front: end < 0 });
    }
  }
  batch(body);
  body.children.forEach((m) => (m.castShadow = true));
  return { g, wheels, body, speed: 0, steer: 0, yaw: 0 };
}
export function fleet(scene, map, objects) {
  const cars = [
    [0, 92],
    [0, 46],
    [0, -37],
    [64, 28],
    [-64, -46],
    [-64, 64],
    [64, -65],
    [0, 5],
  ].map(([x, z], i) => buggy(scene, x, z, i % 2 ? "#19d2ab" : "#ffab19"));
  function park(c) {
    const p = c.g.position;
    const width = Math.abs(cos(c.yaw)) * 1.08 + Math.abs(sin(c.yaw)) * 1.68;
    const depth = Math.abs(sin(c.yaw)) * 1.08 + Math.abs(cos(c.yaw)) * 1.68;
    c.bounds = new T.Box3(
      new T.Vector3(p.x - width, p.y, p.z - depth),
      new T.Vector3(p.x + width, p.y + 1.98, p.z + depth),
    );
    map.walls.push(c.bounds);
  }
  cars.forEach(park);
  let car = null;
  function nearby(p) {
    return cars.find((c) => c.g.position.distanceTo(p) < 4.6);
  }
  function toggle(p) {
    if (!car) {
      car = nearby(p) || null;
      if (car) {
        map.walls.splice(map.walls.indexOf(car.bounds), 1);
        p.copy(car.g.position);
      }
    } else {
      for (const s of [1, -1]) {
        const x = p.x + s * cos(car.yaw) * 3.35,
          z = p.z + s * sin(car.yaw) * 3.35;
        if (map.blocked(x, z)) continue;
        p.set(x, map.height(x, z), z);
        park(car);
        car.speed = 0;
        car = null;
        break;
      }
    }
    return car;
  }
  function drive(dt, axis, p, wet, braking) {
    const c = car;
    if (!c) return;
    const damp = T.MathUtils.damp;
    const grip = 1 - 0.28 * wet;
    const n = Math.ceil(dt / 0.016);
    for (let i = 0; i < n; i++) {
      const h = dt / n;
      c.steer = damp(c.steer, axis.x, 8 * grip, h);
      const throttle = braking ? 0 : -axis.z,
        water = p.y < -0.15;
      const slowing = braking || throttle * c.speed < 0;
      c.speed += throttle * h * (slowing ? 24 : 13) * grip;
      c.speed *= Math.exp(
        -h * (braking ? 5 : water ? 1.8 : throttle ? 0.46 : 1.12),
      );
      c.speed = T.MathUtils.clamp(c.speed, -10, 24);
      c.yaw +=
        ((c.steer * c.speed * h * 0.19) / (1 + Math.abs(c.speed) * 0.07)) *
        grip;
      const dx = sin(c.yaw),
        dz = -cos(c.yaw),
        x = p.x + dx * c.speed * h,
        z = p.z + dz * c.speed * h;
      if (Math.abs(c.speed) > 6)
        for (const b of objects.barriers) {
          if (
            b.hp &&
            b.box.distanceToPoint(new T.Vector3(x, p.y + 0.8, z)) < 2.45
          ) {
            objects.breakWood(b, 3);
            c.speed *= 0.72;
          }
        }
      let blocked =
        hypot(x, z) > 131 ||
        cars.some(
          (o) => o !== c && hypot(o.g.position.x - x, o.g.position.z - z) < 3.2,
        );
      for (const end of [-1, 0, 1])
        for (const side of [-1, 1]) {
          if (
            map.blocked(
              x + dx * end * 1.55 - dz * side * 0.89,
              z + dz * end * 1.55 + dx * side * 0.89,
            )
          )
            blocked = true;
        }
      if (blocked) {
        c.speed *= -0.21;
        break;
      }
      const y = map.height(x, z);
      c.speed -= Math.sign(c.speed) * (y - p.y) * 0.7;
      p.set(x, y, z);
    }
    c.g.position.copy(p);
    const dx = sin(c.yaw),
      dz = -cos(c.yaw);
    const grade =
      (map.height(p.x + dx, p.z + dz) - map.height(p.x - dx, p.z - dz)) / 2;
    c.g.rotation.set(Math.atan(grade), -c.yaw, 0, "YXZ");
    c.body.rotation.z = damp(
      c.body.rotation.z,
      c.steer * c.speed * 0.005,
      7,
      dt,
    );
    for (const w of c.wheels) {
      w.hub.rotation.x -= c.speed * dt * 2;
      if (w.front) w.pivot.rotation.y = -c.steer * 0.45;
    }
  }
  return {
    cars,
    nearby,
    toggle,
    drive,
    get active() {
      return car;
    },
  };
}
