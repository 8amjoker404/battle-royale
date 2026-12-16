import * as T from "three";
import clips from "./capture.json" with { type: "json" };
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function joint(parent, name, x = 0, y = 0, z = 0) {
  const bone = new T.Bone();
  bone.name = name;
  bone.position.set(x, y, z);
  parent.add(bone);
  return bone;
}
// Bind the separate outfit pieces in rest space, retaining one draw call per actor.
export function bindBody(root) {
  root.updateMatrixWorld(true);
  const bones = [],
    pieces = [];
  root.traverse((o) => {
    if (o.isBone) bones.push(o);
    if (o.isMesh) pieces.push(o);
  });
  const buffers = pieces.map((o) => {
    const geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
    if (!geo.index)
      geo.setIndex(
        Array.from({ length: geo.attributes.position.count }, (_, i) => i),
      );
    const n = geo.attributes.position.count,
      colors = new Float32Array(n * 3),
      ids = new Uint16Array(n * 4),
      weights = new Float32Array(n * 4);
    const index = bones.indexOf(o.parent);
    if (index < 0) throw Error("Unbound avatar part");
    for (let i = 0; i < n; i++) {
      o.material.color.toArray(colors, i * 3);
      ids[i * 4] = index;
      weights[i * 4] = 1;
    }
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    geo.setAttribute("skinIndex", new T.BufferAttribute(ids, 4));
    geo.setAttribute("skinWeight", new T.BufferAttribute(weights, 4));
    o.removeFromParent();
    return geo;
  });
  const mesh = new T.SkinnedMesh(
    mergeGeometries(buffers),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 }),
  );
  // Dither in screen space to dissolve the skinned surface without transparent sorting.
  const fade=mesh.material.userData.fade={value:0}
  mesh.material.onBeforeCompile=shader=>{
    shader.uniforms.departure=fade
    shader.fragmentShader='uniform float departure;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(departure>0.){
        vec2 cell=floor(gl_FragCoord.xy/3.);
        float threshold=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
        if(threshold<departure)discard;
        outgoingLight+=vec3(1.,.51,.12)*(1.-smoothstep(0.,.21,threshold-departure));
      }
      #include <opaque_fragment>
    `)
  }
  root.add(mesh);
  mesh.bind(new T.Skeleton(bones));
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}
const mix = T.MathUtils.lerp;
// CMU 07_01 and 09_01 use different stride lengths. Align the same footfall.
function sample(data, start, count, phase, k) {
  const i = phase * count;
  return mix(
    data[start + Math.floor(i)][k],
    data[start + ((Math.floor(i) + 1) % count)][k],
    i % 1,
  );
}
export function animate(
  { hips, torso, head, blaster, limbs, eyes, mouth, glow },
  t,
  mode,
  speed = 0,
  motion,
) {
  const fight = mode === "fight",
    stride = motion?.stride ?? t * 9,
    side = motion?.side ?? 0,
    forward = motion?.forward ?? 1;
  const phase = (((stride / (Math.PI * 2)) % 1) + 1) % 1;
  const run = T.MathUtils.smoothstep(motion?.speed ?? speed * 6, 2.7, 6.5);
  const wave = Math.sin(stride) * speed;
  const crouch = motion?.crouch || 0,
    prone = motion?.prone || 0,
    impact = motion?.impact || 0;
  const jump = motion?.jump ?? -1;
  const weight = jump < 0 ? 0 : Math.min(1, jump * 7, (1 - jump) * 7);
  const gait = (k) =>
    mix(
      sample(clips.walk, 26, 134, phase, k),
      sample(clips.run, 39, 91, phase, k),
      run,
    );
  const angle = (k, rest) =>
    mix(
      mix(rest, gait(k), speed),
      clips.jump[Math.round(121 + Math.max(0, jump) * 67)][k],
      weight,
    );
  const drop = crouch * 0.39 + impact * 0.115;
  hips.position.y = mix(
    0.93 - drop + speed * (gait(0) - mix(16.7, 18.1, run)) * 0.055,
    0.245,
    prone,
  );
  hips.rotation.x = prone * 1.5;
  hips.rotation.y = wave * 0.08;
  torso.position.y = 0.01 + Math.sin(t * 3) * 0.012;
  torso.rotation.x =
    (fight
      ? (motion?.slope || 0) * 0.25 +
        0.05 +
        speed * 0.1 * forward +
        impact * 0.17 +
        crouch * 0.26
      : 0) *
    (1 - prone);
  torso.rotation.y = -wave * 0.18;
  torso.rotation.z = side * speed * 0.15;
  head.rotation.x = -torso.rotation.x * 0.75 - prone * 1.12;
  const kick = motion?.kick || 0,
    flinch = motion?.flinch || 0;
  const blink = Math.max(0, 1 - Math.abs((t % 3.65) - 1.8) * 11);
  for (const { eye, pupil, brow, s } of eyes) {
    eye.scale.y = Math.max(0.045, 1 - blink - flinch * 0.72);
    pupil.position.x = 0.016 * Math.sin(t * 1.27);
    brow.rotation.z = s * (0.13 + (motion?.aim || 0) * 0.17 + flinch * 0.25);
    brow.position.y =
      0.109 + 0.012 * Math.sin(t * 2 + s * 0.25) + flinch * 0.027;
  }
  head.rotation.y = 0.098 * Math.sin(t * 1.15) * (1 - speed);
  head.rotation.x += flinch * 0.2;
  mouth.scale.y = 1 + flinch * 2.4 + speed * (1 + Math.sin(t * 6)) * 0.67;
  mouth.rotation.z = 0.09 * Math.sin(t * 1.9);
  torso.rotation.x -= kick * 0.09 + flinch * 0.16;
  glow.visible = kick > 0.38;
  blaster.visible = fight;
  const carry = Math.max(motion?.aim ?? (fight ? 1 : 0), prone, crouch * 0.4);
  blaster.position.set(0.237, 0.31, mix(-0.31, 0.38, carry));
  blaster.rotation.x = (1 - carry) * 1.55 - prone * 1.46;
  if (prone > 0.5) blaster.position.set(0.24, 0.87, 0.02);
  blaster.rotation.x -= kick * 0.16;
  for (const { leg, knee, ankle, arm, elbow, hand, s } of limbs) {
    const k = s === 1 ? 1 : 5;
    const bend = angle(k + 1, 0.06);
    const swing = angle(k, 0);
    leg.rotation.x = mix(
      swing +
        (forward - 1) * (swing + bend * 0.46) * speed -
        crouch * 1.06 -
        impact * 0.5,
      0.12 + wave * s * 0.33,
      prone,
    );
    leg.rotation.z =
      s * (0.052 + crouch * 0.14) - wave * s * side * 0.56 + prone * s * 0.16;
    knee.rotation.x = mix(
      bend + crouch * 2.02 + impact * 0.98,
      0.2 + Math.max(0, wave * s) * 0.61,
      prone,
    );
    ankle.rotation.x = -(leg.rotation.x + knee.rotation.x) * 0.83;
    const pump = Math.sin(stride + 0.56) * s * speed;
    const breath = Math.sin(t * 2.6 + s * 0.54);
    const shoulder = angle(k + 2, 0.22 + breath * 0.055) - torso.rotation.x;
    arm.rotation.x = mix(shoulder + 0.07 * pump, s > 0 ? -0.53 : -0.94, carry);
    elbow.rotation.x = mix(
      Math.min(-0.43, angle(k + 3, -0.64 + breath * 0.09)),
      -1.25 + s * 0.17,
      carry,
    );
    arm.rotation.z = s * (0.18 + 0.065 * speed + 0.09 * carry);
    arm.rotation.y = s * (0.08 - 0.24 * carry);
    elbow.rotation.z = -s * (0.16 + carry * (s < 0 ? 0.86 : 0.34));
    elbow.rotation.x -= kick * 0.22;
    hand.rotation.x = 0.17 + breath * 0.09 + pump * 0.22 - carry * 0.21;
    hand.rotation.y = s * (0.21 + 0.31 * carry);
    hand.rotation.z = -s * (0.13 + pump * 0.16);
    if (mode === "fall" || mode === "glide") {
      arm.rotation.x = mode === "glide" ? -2.72 : 0;
      elbow.rotation.x = -0.34;
      arm.rotation.z = s * (mode === "fall" ? 1.42 : 0.5);
    }
    arm.rotation.x = mix(arm.rotation.x, -2.26 + wave * s * 0.4, prone);
    elbow.rotation.x = mix(elbow.rotation.x, -1.22, prone);
  }
}
