import { height, river, surface } from "./terrain.js";
import { items } from "./equipment.js";
import * as T from "three";
import { part, group, tree, cone, tube, rock, ball, batch } from "./models.js";
export function island(scene) {
  scene.background = new T.Color("#79ceff");
  scene.fog = new T.FogExp2("#bfedff", 0.0042);
  const land = group(scene),
    walls = [],
    loot = [],
    houses = [];
  let seed = 57;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  part(land, "#21abc9", 0, -3, 0, 950, 1, 950);
  part(land, "#ffcf82", 0, -2, 0, 299, 3, 299, tube);
  const weather = surface(scene, rnd),
    rotors = [];
  for (const z of [-64, 0, 64]) {
    for (const side of [-1, 1])
      part(land, "#f3d09b", river(z), 0.14, z + side * 3.9, 15, 0.25, 0.17);
    for (let x = -7; x <= 7; x++)
      part(land, "#996746", river(z) + x, 0.04, z, 0.97, 0.06, 7.7);
  }
  for (let i = 0; i < 33; i++) {
    const a = i * 2.4,
      r = 200 + rnd() * 62;
    part(
      land,
      "#5798af",
      r * Math.sin(a),
      0,
      r * Math.cos(a),
      65,
      28 + rnd() * 85,
      66,
      cone,
    );
    const clouds = group(
      land,
      140 * Math.sin(a),
      70 + rnd() * 55,
      140 * Math.cos(a),
    );
    for (let j = -1; j < 2; j++)
      part(clouds, "#ffffff", j * 9, 0, 0, 24, 9 + rnd() * 10, 15, ball);
  }
  for (const n of [-64, 0, 64]) {
    part(land, "#987f68", n, 0.01, 0, 8, 0.02, n ? 212 : 260);
    part(land, "#987f68", 0, 0.014, n, n ? 212 : 260, 0.02, 8);
    for (let k = -96; k < 100; k += 8) {
      part(land, "#ffe0aa", n, 0.035, k, 0.2, 0.02, 3);
      part(land, "#ffe0aa", k, 0.035, n, 3, 0.02, 0.2);
    }
  }
  function house(x, z, i) {
    const p = group(land, x, 0, z),
      roof = ["#c74733", "#2c6286", "#d77426"][i % 3];
    const paint = ["#ffe6b0", "#f4ae59", "#f2eddf"][i % 3];
    houses.push({ x, z });
    function wall(dx, dz, w, d) {
      part(p, paint, dx, 2, dz, w, 4, d);
      walls.push(
        new T.Box3(
          new T.Vector3(x + dx - w / 2, 0, z + dz - d / 2),
          new T.Vector3(x + dx + w / 2, 4, z + dz + d / 2),
        ),
      );
    }
    for (let plank = -4; plank < 4; plank++)
      part(
        p,
        plank % 2 ? "#c89366" : "#deb082",
        0,
        0.012,
        plank + 0.5,
        10,
        0.035,
        0.99,
      );
    part(p, "#447c91", 0, 0.045, 0, 3, 0.025, 4);
    part(p, "#f7d682", 0, 3.83, 0, 1.4, 0.2, 1.4);
    for (const side of [-1, 1]) {
      wall(side * 4.86, 0, 0.28, 8);
      part(p, "#634337", side * 4.64, 0.24, 0, 0.16, 0.45, 7.5);
      part(p, "#544361", side * 4.62, 2.2, 0, 0.18, 1.75, 3.7);
      part(p, "#63bad9", side * 4.5, 2.2, 0, 0.1, 1.55, 3.5);
      part(p, "#fff7d5", side * 4.42, 2.2, 0, 0.1, 1.65, 0.11);
      for (const s of [-1, 1]) {
        part(p, "#553e3a", side * 3.2, 2, s * 3.65, 2.32, 2.2, 0.13);
        part(p, "#6ea6b9", side * 3.2, 2, s * 3.56, 2.09, 1.97, 0.1);
        part(p, "#fff7d5", side * 3.2, 2, s * 3.48, 0.11, 2, 0.09);
      }
      for (const edge of [-1, 1]) wall(side * 3.1, edge * 3.86, 3.8, 0.28);
    }
    for (const s of [-1, 1]) {
      part(p, roof, 0, 4.69, 2.2 * s, 11, 0.44, 5).rotation.x = s * 0.32;
      part(p, paint, 0, 3.48, s * 3.86, 2.4, 1.04, 0.28);
      for (const edge of [-1, 1])
        part(p, "#75423a", edge * 1.2, 1.5, s * 3.87, 0.14, 3, 0.39);
      for (const a of [-3, 3]) {
        part(p, "#fffbea", a, 2, s * 4.06, 2.22, 2.11, 0.13);
        part(p, "#325271", a, 2, s * 4.15, 1.89, 1.76, 0.1);
        part(p, "#a0edff", a, 2.41, s * 4.24, 1.8, 0.73, 0.1);
      }
      for (const t of [-2, 2])
        part(p, "#345574", s * 5.02, 2, t, 0.1, 1.72, 1.9);
    }
    part(p, roof, 0, 4.31, 0, 10, 1, 4);
    part(p, "#955048", 3.5, 5, 1, 1, 2.7, 1);
    supply(x, z, ["med", "boots", "pack", "shield"][i % 4]);
  }
  function supply(x, z, key) {
    const heal = key === "med";
    const g = group(scene, x, height(x, z) + 0.65, z),
      color = items[key].color;
    part(g, color, 0, 0, 0, 0.94, 0.77, 0.76);
    for (const s of [-1, 1]) {
      part(g, "#ffffff", 0, 0, s * 0.39, 0.57, 0.15, 0.03);
      if (heal) part(g, "#ffffff", 0, 0, s * 0.39, 0.15, 0.57, 0.03);
    }
    const beam = part(g, color, 0, 1, 0, 1, 4, 1, tube);
    beam.material = new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
    });
    loot.push({ x, z, g, key });
  }
  let count = 0;
  for (const a of [-64, 0, 64])
    for (const b of [-64, 0, 64])
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          const x = a + s * (12 + rnd() * 10),
            z = b + t * (12 + rnd() * 10);
          house(x, z, count++);
          supply(x, z - t * 6, s === t ? "med" : "shield");
        }
  for (let i = 0; i < 420; i++) {
    const x = rnd() * 264 - 132,
      z = rnd() * 264 - 132;
    if (
      Math.hypot(x, z) > 130 ||
      Math.abs(x - Math.round(x / 64) * 64) < 6 ||
      Math.abs(z - Math.round(z / 64) * 64) < 6 ||
      walls.some(
        (w) =>
          x > w.min.x - 3 &&
          x < w.max.x + 3 &&
          z > w.min.z - 3 &&
          z < w.max.z + 3,
      )
    )
      continue;
    if (Math.abs(x - river(z)) > 6)
      tree(group(land, 0, height(x, z)), x, z, 0.68 + rnd() * 1.2);
  }
  for (let i = 0; i < 1200; i++) {
    const x = rnd() * 260 - 130,
      z = rnd() * 260 - 130;
    if (Math.hypot(x, z) < 133)
      part(
        land,
        i % 2 ? "#b9d96b" : "#72ac40",
        x,
        height(x, z),
        z,
        0.19 + rnd(),
        0.15,
        0.53,
        rock,
      );
  }
  const jumpPads = [];
  for (const [x, z] of [[-32, -32], [32, 32], [-32, 64]]) {
    const y = height(x, z);
    const pad = group(land, x, y + 0.08, z);
    part(pad, "#18384d", 0, 0, 0, 5.2, 0.14, 5.2, tube);
    part(pad, "#55efff", 0, 0.13, 0, 4.45, 0.08, 4.45, tube);
    part(pad, "#ffdf43", 0, 0.19, 0, 2.15, 0.09, 2.15, tube);
    pad.children.forEach((mesh) => { mesh.material = mesh.material.clone(); });
    jumpPads.push({ x, z, g: pad, pulse: 0 });
  }

  // Coastal landmarks visible from the flight path.
  for (const [x, z] of [
    [-53, 34],
    [49, -34],
    [-95, -16],
  ]) {
    const tower = group(land, x, 0, z);
    for (const a of [-2, 2])
      for (const b of [-2, 2]) part(tower, "#444860", a, 6, b, 0.49, 12, 0.49);
    part(tower, "#fff7d3", 0, 12, 0, 7, 5, 7, tube);
    part(tower, "#fb5031", 0, 12, 0, 7.1, 2, 7.1, tube);
    part(tower, "#36648c", 0, 15.7, 0, 8, 3, 8, cone);
    for (const a of [-2, 2])
      for (const b of [-2, 2])
        walls.push(
          new T.Box3(
            new T.Vector3(x + a - 0.3, 0, z + b - 0.3),
            new T.Vector3(x + a + 0.3, 10, z + b + 0.3),
          ),
        );
    supply(x, z, "shield");
  }
  for (const x of [-33, 0, 33]) {
    const turbine = group(land, x, 0, -109);
    part(turbine, "#fffaf0", 0, 10, 0, 1.42, 20, 1.42, tube);
    part(turbine, "#fd642d", 0, 20, 1, 2.4, 2.4, 2.4, ball);
    for (let i = 0; i < 3; i++) {
      const pivot = group(scene, x, 20, 1 - 109);
      rotors.push(pivot);
      pivot.rotation.z = (i * 2 * Math.PI) / 3 + x;
      part(pivot, "#ffffff", 0, 5, 0, 0.81, 10, 0.51);
      part(pivot, "#ff6331", 0, 9, 0, 0.83, 1, 0.53);
    }
    walls.push(
      new T.Box3(
        new T.Vector3(x - 0.72, 0, -109.72),
        new T.Vector3(x + 0.72, 20, -108.28),
      ),
    );
  }
  batch(land);
  for (const mesh of land.children) {
    mesh.receiveShadow = true;
    mesh.castShadow = mesh.geometry !== ball;
  }
  for (let z = -94; z <= 94; z += 24)
    supply(3, z, (z + 94) % 48 ? "med" : "shield");
  supply(-3, 89, "boots");
  supply(-3, 65, "pack");
  const zone = new T.Mesh(
    new T.CylinderGeometry(1, 1, 45, 96, 1, true),
    new T.MeshBasicMaterial({
      color: 0x6460ff,
      transparent: true,
      opacity: 0.34,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  zone.position.y = 22;
  scene.add(zone);
  const ring = new T.Mesh(
    new T.RingGeometry(0.985, 1, 96),
    new T.MeshBasicMaterial({ color: 0xb0faff, side: T.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  scene.add(ring);
  function blocked(x, z) {
    return (
      Math.hypot(x, z) > 134 ||
      walls.some(
        (w) =>
          x > w.min.x - 0.46 &&
          x < w.max.x + 0.46 &&
          z > w.min.z - 0.46 &&
          z < w.max.z + 0.46,
      )
    );
  }
  function clear(p, q) {
    const ray = new T.Ray(p, new T.Vector3().subVectors(q, p).normalize()),
      hit = new T.Vector3();
    const steps = Math.ceil(p.distanceTo(q) / 2);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (
        height(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t) >
        p.y + (q.y - p.y) * t
      )
        return false;
    }
    return !walls.some(
      (w) => ray.intersectBox(w, hit) && p.distanceTo(hit) < p.distanceTo(q),
    );
  }
  return {
    walls,
    blocked,
    clear,
    loot,
    zone,
    ring,
    houses,
    jumpPads,
    river,
    height,
    update(t, dt) {
      weather(t);
      for (const blade of rotors) blade.rotation.z -= dt * 0.94;
    },
  };
}
