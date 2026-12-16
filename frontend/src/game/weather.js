import * as T from "three";
export function climate(scene, sun) {
  const ambient = scene.children.find((o) => o.isHemisphereLight);
  const positions = new Float32Array(700 * 6);
  for (let n = 0; n < positions.length; n += 6) {
    const x = Math.random() * 32 - 16,
      y = Math.random() * 17,
      z = Math.random() * 32 - 16;
    positions.set([x, y, z, x + 0.09, y - 0.59, z], n);
  }
  const geometry = new T.BufferGeometry(),
    coords = new T.BufferAttribute(positions, 3);
  geometry.setAttribute("position", coords);
  const rain = new T.LineSegments(
    geometry,
    new T.LineBasicMaterial({
      transparent: true,
      color: "#daf4ff",
      depthWrite: false,
    }),
  );
  rain.frustumCulled = false;
  scene.add(rain);
  const daylight = new T.Color(0xfff6df),
    blue = new T.Color("#79ceff"),
    dusk = new T.Color("#ff9770"),
    night = new T.Color("#192454"),
    storm = new T.Color("#647d99"),
    warm = new T.Color("#ffbb76"),
    cold = new T.Color("#92afff");
  const stars = new T.BufferGeometry(),
    points = [];
  for (let i = 0; i < 480; i++) {
    const a = Math.random() * Math.PI * 2,
      r = Math.random() * 180;
    points.push(Math.sin(a) * r, Math.sqrt(180 ** 2 - r * r), Math.cos(a) * r);
  }
  stars.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  const sky = new T.Points(
    stars,
    new T.PointsMaterial({
      size: 0.55,
      transparent: true,
      fog: false,
      depthWrite: false,
    }),
  );
  scene.add(sky);
  const smooth = T.MathUtils.smoothstep;
  return function update(t, dt, p, indoors) {
    const cycle = (t * Math.PI) / 38,
      altitude = Math.cos(cycle);
    const day = smooth(altitude, -0.42, 0.45),
      sunset = 1 - smooth(Math.abs(altitude), 0, 0.46);
    const shower = (t + 1) % 34;
    const wet = smooth(shower, 7, 12) * (1 - smooth(shower, 21, 26));
    scene.background
      .copy(night)
      .lerp(blue, day)
      .lerp(dusk, sunset * 0.85)
      .lerp(storm, wet * 0.69);
    scene.fog.color.copy(scene.background).lerp(blue, day * 0.14);
    scene.fog.density = 0.0042 + 0.006 * wet;
    ambient.color
      .copy(cold)
      .lerp(blue, day)
      .lerp(warm, sunset * 0.53);
    ambient.intensity = 1.1 + day * 0.72;
    sun.position.set(
      p.x + Math.sin(cycle) * 42,
      14 + Math.abs(altitude) * 37,
      p.z + 20,
    );
    sun.color
      .copy(cold)
      .lerp(warm, sunset)
      .lerp(daylight, day * (1 - sunset));
    sun.intensity = (0.95 + day * 1.66) * (1 - 0.56 * wet);
    sky.position.copy(p);
    sky.material.opacity = (1 - day) * (1 - wet);
    rain.visible = wet > 0.01 && !indoors;
    if (rain.visible) {
      rain.position.set(p.x, p.y - 2, p.z);
      rain.material.opacity = wet * 0.55;
      for (let n = 0; n < positions.length; n += 6) {
        positions[n + 1] = (positions[n + 1] + 17 - 19 * dt) % 17;
        positions[n + 4] = positions[n + 1] - 0.59;
      }
      coords.needsUpdate = true;
    }
    return {
      wet,
      label:
        (wet > 0.32 ? "Rain" : "Clear") +
        " · " +
        (sunset > 0.42
          ? Math.sin(cycle) > 0
            ? "Dusk"
            : "Dawn"
          : day > 0.5
            ? "Day"
            : "Night"),
    };
  };
}
