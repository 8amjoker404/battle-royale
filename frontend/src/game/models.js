import { outfits } from "./career.js";
import { joint, bindBody, animate } from "./rig.js";
import * as T from "three";
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(0.5, 16, 12),
  rock = new T.DodecahedronGeometry(0.5),
  tube = new T.CylinderGeometry(0.5, 0.5, 1, 12),
  cone = new T.ConeGeometry(0.5, 1, 9);
const mats = new Map();
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
export function part(g, color, x, y, z, w, h, d, geometry = cube) {
  if (!mats.has(color))
    mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.83 }));
  const m = new T.Mesh(geometry, mats.get(color));
  g.add(m);
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  return m;
}
// Batch scenery by primitive so hundreds of trees cost only a few draw calls.
export function batch(g) {
  g.updateWorldMatrix(true, true);
  const inv = g.matrixWorld.clone().invert(),
    sets = new Map();
  g.traverse((o) => {
    if (o.isMesh) {
      if (!sets.has(o.geometry)) sets.set(o.geometry, []);
      sets.get(o.geometry).push(o);
    }
  });
  g.clear();
  sets.forEach((items, geo) => {
    const mesh = new T.InstancedMesh(
      geo,
      new T.MeshStandardMaterial(),
      items.length,
    );
    items.forEach((o, i) => {
      mesh.setMatrixAt(i, inv.clone().multiply(o.matrixWorld));
      mesh.setColorAt(i, o.material.color);
    });
    g.add(mesh);
  });
}
export function stage(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(58, 1, 0.035, 650);
  scene.add(new T.HemisphereLight(0xfffaff, 0xffd6cc, 1.95));
  const sun = new T.DirectionalLight(0xfff6df, 2.15);
  sun.position.set(6, 10, 4);
  scene.add(sun);
  if (!canvas.classList.contains("preview")) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, {
      left: -29,
      right: 29,
      top: 29,
      bottom: -29,
      near: 0.5,
      far: 110,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 0.048;
    sun.shadow.bias = -0.00035;
    scene.add(sun.target);
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  return {
    scene,
    cam,
    renderer,
    sun,
    dispose() {
      window.removeEventListener("resize", resize);
      renderer.setAnimationLoop(null);
      scene.traverse((o) => {
        if (o.isSkinnedMesh) o.skeleton.dispose();
        if (o.material?.map) o.material.map.dispose();
        if (o.isInstancedMesh) o.dispose();
        o.geometry?.dispose();
        o.material?.dispose();
      });
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
export const palettes = [
  ["#392440", "#fa4280", "#613cff", "#f88823"],
  ["#ff5929", "#00bba9", "#6444ee", "#ef3677"],
  ["#202845", "#396da4", "#385545", "#723994"],
];
export function avatar(
  parent,
  { female, hair, body, legs, outfit = 0 },
  bot = false,
) {
  const kit = outfits[outfit] || outfits[0];
  const g = group(parent),
    skin = "#c97951",
    dark = "#191a34",
    white = "#fff6de",
    j = bot ? "#dc2640" : kit.base || palettes[1][body],
    pant = kit.legs || palettes[2][legs],
    locks = palettes[0][hair];
  const hips = joint(g, "hips", 0, 0.93),
    torso = joint(hips, "spine", 0, 0.01),
    neck = joint(torso, "neck", 0, 0.62),
    head = joint(neck, "head", 0, 0.22);
  part(hips, pant, 0, 0, 0, 0.53, 0.33, 0.39, ball);
  part(torso, j, 0, 0.32, 0, female ? 0.53 : 0.64, 0.78, 0.41, ball);
  part(torso, dark, 0, 0.06, 0, 0.51, 0.1, 0.4, tube);
  part(torso, white, 0, 0.34, 0.195, 0.037, 0.49, 0.03);
  part(torso, skin, 0, 0.6, 0, 0.21, 0.26, 0.2, tube);
  part(torso, j, 0, 0.56, -0.08, 0.64, 0.24, 0.57, ball);
  part(torso, dark, 0, 0.3, -0.216, 0.39, 0.46, 0.18);
  part(torso, dark, 0, 0.34, -0.43, 0.72, 0.82, 0.34, ball);
  part(torso, kit.trim || j, 0, 0.41, -0.58, 0.58, 0.11, 0.12, tube);
  part(torso, "#f4df6a", 0, 0.36, -0.61, 0.17, 0.19, 0.055);
  part(torso, j, 0, 0.28, -0.32, 0.31, 0.24, 0.05);
  part(torso, white, 0, 0.28, -0.35, 0.2, 0.045, 0.02);
  const trim = kit.trim || white;
  for (const s of [-1, 1]) {
    part(torso, dark, s * 0.162, 0.366, 0.15, 0.066, 0.42, 0.099).rotation.z =
      -s * 0.16;
    part(torso, trim, s * 0.17, 0.37, 0.207, 0.067, 0.052, 0.021);
    part(torso, dark, s * 0.162, 0.155, 0.163, 0.142, 0.14, 0.106);
    part(torso, trim, s * 0.162, 0.165, 0.222, 0.09, 0.024, 0.022);
    part(hips, dark, s * 0.25, 0.017, 0, 0.113, 0.13, 0.22);
  }
  if (kit.trim) {
    part(torso, trim, 0, 0.5, -0.316, 0.32, 0.077, 0.043);
    part(torso, trim, 0, 0.58, 0.06, 0.565, 0.137, 0.42, ball);
    part(head, trim, 0, 0.165, 0, 0.675, 0.081, 0.585, tube);
  }
  part(head, skin, 0, -0.044, 0.267, 0.056, 0.062, 0.059, ball);
  part(head, skin, 0, 0.025, 0, 0.62, 0.65, 0.56, ball);
  part(head, "#27324a", 0, 0.245, -0.01, 0.69, 0.24, 0.62, tube);
  part(head, kit.trim || "#f4df6a", 0, 0.245, 0.34, 0.58, 0.055, 0.11, tube);
  part(head, locks, 0, 0.13, -0.066, 0.67, 0.61, 0.59, ball);
  if (female) {
    for (const side of [-1, 1]) {
      part(head, locks, side * 0.316, 0.293, -0.116, 0.321, 0.35, 0.329, ball);
      part(head, locks, side * 0.271, 0.047, 0.085, 0.103, 0.445, 0.14, ball);
      part(
        head,
        "#ffdf33",
        side * 0.312,
        -0.055,
        0.036,
        0.062,
        0.081,
        0.058,
        ball,
      );
    }
  }
  if (female)
    part(head, locks, 0, 0.26, 0.079, 0.635, 0.298, 0.389, ball).rotation.z =
      0.19;
  else
    for (let i = -2; i <= 2; i++) {
      const tuft = part(
        head,
        locks,
        i * 0.112,
        0.309 - Math.abs(i) * 0.033,
        0.117,
        0.236,
        0.295,
        0.324,
        rock,
      );
      tuft.rotation.z = -0.64;
      tuft.rotation.x = i * 0.28;
    }
  const mouth = joint(head, "mouth", 0, -0.111, 0.252);
  part(mouth, dark, 0, 0, 0, 0.11, 0.022, 0.026, ball);
  const eyes = [];

  const limbs = [];
  for (const s of [-1, 1]) {
    part(head, skin, s * 0.3, 0, 0, 0.108, 0.14, 0.08, ball);
    const eye = joint(head, "eye" + s, s * 0.121, 0.02, 0.25);
    const pupil = joint(eye, "pupil" + s, 0, 0, 0.029);
    const brow = joint(head, "brow" + s, s * 0.127, 0.106, 0.251);
    eyes.push({ eye, pupil, brow, s });
    part(eye, white, 0, 0, 0, 0.14, 0.13, 0.055, ball);
    part(pupil, "#593943", 0, 0, 0, 0.092, 0.116, 0.024, ball);
    part(pupil, dark, 0, 0, 0.012, 0.066, 0.093, 0.018, ball);
    part(pupil, white, -0.013, 0.028, 0.025, 0.027, 0.028, 0.009, ball);
    part(brow, locks, 0, 0, 0, 0.16, 0.035, 0.043, ball);
    part(head, dark, s * 0.305, 0.026, -0.013, 0.075, 0.177, 0.154, ball);
    part(head, trim, s * 0.342, 0.025, -0.013, 0.022, 0.097, 0.094, ball);
    const leg = joint(hips, "thigh" + s, s * 0.144),
      arm = joint(torso, "arm" + s, s * (female ? 0.286 : 0.335), 0.47);
    part(leg, pant, 0, -0.24, 0, 0.27, 0.62, 0.32, ball);
    const knee = joint(leg, "shin" + s, 0, -0.44);
    part(knee, pant, 0, -0.145, 0.01, 0.207, 0.43, 0.225, tube);
    part(knee, dark, 0, -0.03, 0.101, 0.19, 0.191, 0.082);
    part(knee, j, 0, -0.28, 0.01, 0.219, 0.055, 0.23, tube);
    const ankle = joint(knee, "foot" + s, 0, -0.36);
    part(ankle, white, 0, -0.063, 0.057, 0.26, 0.105, 0.395);
    part(ankle, dark, 0, 0, 0.06, 0.253, 0.208, 0.399, ball);
    part(ankle, j, 0, 0.026, 0.169, 0.17, 0.055, 0.12);
    part(arm, j, 0, -0.133, 0, 0.252, 0.4, 0.29, ball);
    part(arm, trim, 0, -0.224, 0, 0.235, 0.063, 0.253, tube);
    const elbow = joint(arm, "forearm" + s, 0, -0.294),
      hand = joint(elbow, "hand" + s, 0, -0.281);
    part(elbow, skin, 0, -0.112, 0.032, 0.172, 0.42, 0.19, ball);
    part(hand, dark, 0, -0.015, 0.026, 0.164, 0.205, 0.19, ball);
    part(hand, j, 0, 0.07, 0.016, 0.174, 0.057, 0.184, tube);
    part(hand, dark, -s * 0.074, -0.012, 0.086, 0.09, 0.125, 0.09, ball);
    for (let finger = 0; finger < 3; finger++)
      part(
        hand,
        dark,
        0,
        -0.087,
        finger * 0.052 - 0.02,
        0.14,
        0.082,
        0.064,
        ball,
      );
    arm.rotation.z = s * 0.131;
    limbs.push({ leg, knee, ankle, arm, elbow, hand, s });
  }
  const mesh = bindBody(g);
  const blaster = group(torso, 0.237, 0.31, 0.38);
  part(blaster, dark, 0, 0, 0.14, 0.14, 0.165, 0.66);
  part(blaster, "#32dbff", 0, 0.05, 0.17, 0.15, 0.052, 0.44);
  part(blaster, dark, 0, 0, 0.54, 0.08, 0.085, 0.25);
  blaster.visible = false;
  const glow = part(blaster, "#9effff", 0, 0, 0.71, 0.21, 0.21, 0.29, ball);
  glow.material = new T.MeshBasicMaterial({ color: "#9dffff" });
  const rig = { hips, torso, head, limbs, blaster, eyes, mouth, glow };
  return { g, mesh, rig, pose: (...args) => animate(rig, ...args) };
}
export function plane(parent) {
  const g = group(parent),
    orange = "#ff7220",
    navy = "#293757";
  part(g, orange, 0, 0, 0, 4, 4, 18, ball);
  part(g, navy, 0, 0.72, -5.9, 3.22, 2.05, 4, ball);
  part(g, "#fff4d6", 0, 0.1, 0, 4.09, 1.28, 17.6, ball);
  for (const s of [-1, 1]) {
    part(g, orange, s * 5.3, 0.1, 0, 11, 0.51, 3.16).rotation.y = -s * 0.16;
    part(g, navy, s * 10, 0.13, 0.78, 1.31, 0.54, 3.17);
    part(g, navy, s * 4, -0.39, -0.96, 1.83, 1.8, 4.2, ball);
    part(g, orange, s * 4, -0.4, -2.53, 1.6, 1.6, 1, ball);
    part(g, navy, s * 2, 1.15, 7, 5, 0.27, 1.78);
  }
  part(g, orange, 0, 1.74, 7, 0.45, 4, 2.49).rotation.x = 0.34;
  batch(g);
  return g;
}
export function canopy(parent) {
  const g = group(parent);
  for (let i = -4; i <= 4; i++) {
    const y = 4.4 - i * i * 0.055;
    part(
      g,
      i % 2 ? "#fc5535" : "#ffca39",
      i * 0.66,
      y,
      0,
      0.97,
      0.59,
      2.95,
      ball,
    ).rotation.z = -i * 0.14;
    if (Math.abs(i) === 3)
      part(
        g,
        "#21223b",
        i * 0.66 * 0.61,
        2.88,
        0,
        0.036,
        2.61,
        0.036,
      ).rotation.z = -i * 0.215;
  }
  batch(g);
  return g;
}
export function tree(g, x, z, size) {
  const p = group(g, x, 0, z);
  p.scale.setScalar(size);
  part(p, "#734032", 0, 1, 0, 0.43, 2, 0.43, tube);
  if (x > 0) {
    for (let i = 0; i < 3; i++)
      part(
        p,
        ["#146451", "#198462", "#43ae61"][i],
        0,
        2 + i * 0.85,
        0,
        3 - i * 0.6,
        2.68,
        3 - i * 0.6,
        cone,
      );
  } else {
    part(p, "#218758", 0, 2.53, 0, 3.5, 3, 3.5, rock);
    part(p, "#72bd45", -0.5, 3.16, 0.1, 2.7, 2.6, 2.7, rock);
  }
  part(p, "#55943a", 0, 0.018, 0, 3.47, 0.02, 2.71, tube);
}
export { tube, rock, ball, cone };
