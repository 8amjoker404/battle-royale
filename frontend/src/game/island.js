import * as T from "three";
import { part, group, tree, cone, tube, rock, ball, batch } from "./models";
export function island(scene) {
  scene.background = new T.Color("#79ceff");
  scene.fog = new T.FogExp2("#bfedff", 0.0042);
  const land = group(scene),
    walls = [],
    loot = [];
  let seed = 57;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  part(land, "#21abc9", 0, -3, 0, 950, 1, 950);
  part(land, "#ffcf82", 0, -2, 0, 299, 3, 299, tube);
  part(land, "#81be48", 0, -1, 0, 282, 2, 282, tube);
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
    part(p, ["#ffe6b0", "#f4ae59", "#f2eddf"][i % 3], 0, 2, 0, 10, 4, 8);
    for (const s of [-1, 1]) {
      part(p, roof, 0, 4.69, 2.2 * s, 11, 0.44, 5).rotation.x = s * 0.32;
      part(p, "#693e35", 0, 1.28, s * 4.02, 1.48, 2.56, 0.12);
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
    walls.push(
      new T.Box3(
        new T.Vector3(x - 5, 0, z - 4.2),
        new T.Vector3(x + 5, 5.7, z + 4.2),
      ),
    );
  }
  function supply(x, z, heal) {
    const g = group(scene, x, 0.8, z),
      color = heal ? "#22ff92" : "#23dfff";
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
    loot.push({ x, z, g, heal });
  }
  let count = 0;
  for (const a of [-64, 0, 64])
    for (const b of [-64, 0, 64])
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          const x = a + s * (12 + rnd() * 10),
            z = b + t * (12 + rnd() * 10);
          house(x, z, count++);
          supply(x, z - t * 6, s === t);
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
    tree(land, x, z, 0.68 + rnd() * 1.2);
  }
  for (let i = 0; i < 1200; i++) {
    const x = rnd() * 260 - 130,
      z = rnd() * 260 - 130;
    if (Math.hypot(x, z) < 133)
      part(
        land,
        i % 2 ? "#b9d96b" : "#72ac40",
        x,
        0,
        z,
        0.19 + rnd(),
        0.15,
        0.53,
        rock,
      );
  }
  // Coastal landmarks visible from the flight path.
  for (const [x, z] of [
    [-36, 34],
    [36, -34],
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
    supply(x, z, false);
  }
  for (const x of [-33, 0, 33]) {
    const turbine = group(land, x, 0, -109);
    part(turbine, "#fffaf0", 0, 10, 0, 1.42, 20, 1.42, tube);
    part(turbine, "#fd642d", 0, 20, 1, 2.4, 2.4, 2.4, ball);
    for (let i = 0; i < 3; i++) {
      const pivot = group(turbine, 0, 20, 1);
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
    return !walls.some(
      (w) => ray.intersectBox(w, hit) && p.distanceTo(hit) < p.distanceTo(q),
    );
  }
  return { walls, blocked, clear, loot, zone, ring };
}
