import { readFileSync, writeFileSync } from "node:fs";
import { AnimationMixer, Vector3 } from "three";
import { BVHLoader } from "three/addons/loaders/BVHLoader.js";
const clips = {};
for (const [name, id] of Object.entries({
  walk: "07_01",
  run: "09_01",
  jump: "16_01",
})) {
  const { skeleton, clip } = new BVHLoader().parse(
    readFileSync((process.argv[2] || "/tmp") + "/" + id + ".bvh", "utf8"),
  );
  const root = skeleton.bones[0],
    mixer = new AnimationMixer(root);
  mixer.clipAction(clip).play();
  const pos = (k) => skeleton.getBoneByName(k).getWorldPosition(new Vector3());
  const data = [];
  for (let i = 0; i < clip.duration * 120; i++) {
    mixer.setTime(i / 120);
    root.updateMatrixWorld(true);
    const right = pos("LeftArm").sub(pos("RightArm"));
    right.y = 0;
    right.normalize();
    const front = right.clone().cross(new Vector3(0, 1, 0));
    const angle = (a, b) => {
      const v = pos(b).sub(pos(a));
      return Math.atan2(-v.dot(front), -v.y);
    };
    const row = [pos("Hips").y];
    for (const s of ["Left", "Right"]) {
      const leg = angle(s + "UpLeg", s + "Leg"),
        arm = angle(s + "Arm", s + "ForeArm");
      const local = (v) => Math.atan2(Math.sin(v), Math.cos(v));
      row.push(
        leg,
        local(angle(s + "Leg", s + "Foot") - leg),
        arm,
        local(angle(s + "ForeArm", s + "Hand") - arm),
      );
    }
    data.push(row.map((n) => +n.toFixed(3)));
  }
  console.log(
    name,
    data.length,
    data
      .filter((_, i) => i % 20 === 0)
      .map((r) => r.slice(0, 5).join(" "))
      .join("\n"),
  );
  clips[name] = data;
}
writeFileSync("src/game/capture.json", JSON.stringify(clips));
