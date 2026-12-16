import { current, hillside } from "./effects.js";
import * as T from "three";
export const river = (z) => 32 + 2 * Math.sin(z * 0.065);
const smooth = T.MathUtils.smoothstep;
export const bridge = (z) =>
  Math.abs(z - Math.round(z / 64) * 64) < 4 && Math.abs(z) < 70;
function elevation(x, z) {
  const bank = Math.abs(x - river(z));
  if (bank < 6)
    return (
      -0.52 *
      (1 - smooth(bank, 3, 6)) *
      smooth(Math.abs(z - Math.round(z / 64) * 64), 3.9, 6)
    );
  const a = Math.abs(x),
    b = Math.abs(z);
  const hill = (cx, cz, r, h) =>
    h * (1 - smooth(Math.hypot(a - cx, b - cz), 0, r));
  const coastal = hill(102, 36, 14, 8) + hill(37, 101, 13, 7);
  return (
    coastal * smooth(bank, 6, 13) +
    (x < 0 ? hill(32, 32, 12, 6) + hill(32, 94, 10, 4) : 0) +
    hill(94, 94, 9, 4)
  );
}
const n = 220,
  size = 282,
  step = size / n;
const heights = new Float32Array((n + 1) ** 2);
for (let j = 0; j <= n; j++)
  for (let i = 0; i <= n; i++) {
    const x = i * step - size / 2,
      z = j * step - size / 2;
    heights[j * (n + 1) + i] = Math.hypot(x, z) > 139 ? -5 : elevation(x, z);
  }
// PlaneGeometry splits each square along the diagonal from bottom left to top right.
export function height(x, z) {
  const u = T.MathUtils.clamp((x + 141) / step, 0, n - 0.00001),
    v = T.MathUtils.clamp((z + 141) / step, 0, n - 0.00001);
  const i = Math.floor(u),
    j = Math.floor(v),
    dx = u - i,
    dz = v - j,
    k = j * (n + 1) + i;
  const a = heights[k],
    b = heights[k + 1],
    c = heights[k + n + 1],
    d = heights[k + n + 2];
  return dx + dz <= 1
    ? a + (b - a) * dx + (c - a) * dz
    : d + (c - d) * (1 - dx) + (b - d) * (1 - dz);
}
export function surface(scene, rnd) {
  const geo = new T.PlaneGeometry(size, size, n, n).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position,
    colors = [],
    color = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      h = heights[i];
    pos.setY(i, h);
    if (i === 0) geo.name = "Sunset terrain";
    color.set(
      Math.abs(x - river(z)) < 6 ? "#e9ca82" : h > 4 ? "#a3b14a" : "#85bf51",
    );
    color.multiplyScalar(
      0.91 + 0.09 * Math.sin(x * 0.26) * Math.cos(z * 0.22) + rnd() * 0.12,
    );
    colors.push(...color.toArray());
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const data = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < data.length; i += 4) {
    const v = 190 + rnd() * 65;
    data.set([v, v, v, 255], i);
  }
  const tex = new T.DataTexture(data, 128, 128);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(52, 52);
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipMapLinearFilter;
  tex.needsUpdate = true;
  const ground = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, map: tex }),
  );
  ground.receiveShadow = true;
  scene.add(ground);
  const strip = [],
    indices = [],
    columns = 14;
  for (let i = 0; i <= 540; i++) {
    const z = i / 2 - 135;
    for (let j = 0; j <= columns; j++) {
      strip.push(river(z) + (j / columns - 0.5) * 9.6, -0.19, z);
      const k = i * (columns + 1) + j;
      if (i && j)
        indices.push(
          k - columns - 2,
          k - 1,
          k - columns - 1,
          k - columns - 1,
          k - 1,
          k,
        );
    }
  }
  const stream = new T.BufferGeometry();
  stream.setAttribute("position", new T.Float32BufferAttribute(strip, 3));
  stream.setIndex(indices);
  const flow = current(scene, stream);
  let seed = 92;
  const wind = hillside(
    scene,
    height,
    () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  );
  return (t) => {
    flow(t);
    wind(t);
  };
}
