import * as T from "three";
export const river = (z) => 32 + 2 * Math.sin(z * 0.065);
const smooth = T.MathUtils.smoothstep;
export const bridge = (z) =>
  Math.abs(z - Math.round(z / 64) * 64) < 4 && Math.abs(z) < 70;
export function height(x, z) {
  const bank = Math.abs(x - river(z));
  if (bank < 6) return bridge(z) ? 0 : -0.52 * (1 - smooth(bank, 3, 6));
  const a = Math.abs(x),
    b = Math.abs(z);
  const hill = (cx, cz, r, h) =>
    h * (1 - smooth(Math.hypot(a - cx, b - cz), 0, r));
  const coastal = hill(102, 36, 14, 8) + hill(37, 101, 13, 7);
  return (
    coastal +
    (x < 0 ? hill(32, 32, 12, 6) + hill(32, 94, 10, 4) : 0) +
    hill(94, 94, 9, 4)
  );
}
export function surface(scene, rnd) {
  const geo = new T.PlaneGeometry(282, 282, 220, 220).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position,
    colors = [],
    color = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      h = height(x, z);
    pos.setY(i, Math.hypot(x, z) > 139 ? -5 : h);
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
    indices = [];
  for (let i = 0; i <= 270; i++) {
    const z = i - 135;
    for (const s of [-1, 1]) strip.push(river(z) + s * 4.5, -0.19, z);
    const n = 2 * i;
    if (i) indices.push(n - 2, n, n - 1, n - 1, n, n + 1);
  }
  const stream = new T.BufferGeometry();
  stream.setAttribute("position", new T.Float32BufferAttribute(strip, 3));
  stream.setIndex(indices);
  stream.computeVertexNormals();
  const water = new T.Mesh(
    stream,
    new T.MeshStandardMaterial({
      color: "#26bdde",
      roughness: 0.28,
      side: T.DoubleSide,
    }),
  );
  water.receiveShadow = true;
  scene.add(water);
}
