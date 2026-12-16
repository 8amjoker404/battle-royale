import { useRef, useEffect } from "react";
import { stage, avatar, part, tube } from "../game/models";
export default function Preview({ look }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current,
      { renderer, scene, cam, dispose } = stage(el);
    const model = avatar(scene, look);
    for (const [y, r, c] of [
      [-0.13, 2.18, "#192764"],
      [-0.08, 2.15, "#4ee7ff"],
      [-0.04, 2.04, "#4976cd"],
      [-0.015, 1.43, "#3255ad"],
    ])
      part(scene, c, 0, y, 0, r, 0.08, r, tube);
    cam.fov = 35;
    cam.updateProjectionMatrix();
    let turn = -0.31;
    el.onpointerdown = (e) => el.setPointerCapture(e.pointerId);
    el.onpointermove = (e) => {
      if (el.hasPointerCapture(e.pointerId)) turn += e.movementX * 0.015;
    };
    renderer.setAnimationLoop((ms) => {
      cam.position.set(0, 1.49, Math.max(4.75, 2.18 / cam.aspect));
      cam.lookAt(0, 1.01, 0);
      model.g.rotation.y = turn + Math.sin(ms * 0.0009) * 0.1;
      model.pose(ms / 1000, "idle");
      renderer.render(scene, cam);
    });
    return dispose;
  }, [look]);
  return (
    <canvas
      className="preview"
      aria-label="Drag to rotate your character"
      ref={ref}
    />
  );
}
