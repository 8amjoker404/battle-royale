import Loadout from "../components/Loadout";
import TouchControls from "../components/TouchControls";
import { useEffect, useRef, useState } from "react";
import { Pause, Users, Skull, Heart, Shield, Plane } from "lucide-react";
import { run } from "../game/run";
import "./Match.css";
export default function Match({ look, paused, pause, finish }) {
  const canvas = useRef(),
    radar = useRef(),
    controls = useRef({}),
    [hud, set] = useState({
      phase: "flight",
      alive: 16,
      kills: 0,
      hp: 100,
      armor: 0,
    });
  useEffect(() => {
    controls.current.paused = paused;
    if (paused) document.exitPointerLock?.();
  }, [paused]);
  useEffect(
    () =>
      run(
        canvas.current,
        radar.current,
        look,
        controls.current,
        set,
        finish,
        pause,
      ),
    [look, finish, pause],
  );
  const c = () => controls.current;
  return (
    <div className="match">
      <canvas ref={canvas} aria-label="Sunset Cay 3D" />
      <canvas ref={radar} className="radar" width="210" height="210" />
      <div className="stats">
        <Users />
        {hud.alive}
        <Skull />
        {hud.kills}
      </div>
      <button className="pause" aria-label="Pause" onClick={() => pause(true)}>
        <Pause />
      </button>
      <div className="phase">
        {hud.phase === "fight"
          ? hud.notice || "Zone • " + hud.radius + " m"
          : hud.phase + " • " + hud.height + " m"}
      </div>
      {hud.phase === "flight" ? (
        <button className="jump primary" onClick={() => (c().jump = true)}>
          <Plane />
          Jump
        </button>
      ) : hud.phase === "fight" ? (
        <>
          <Loadout hud={hud} getControls={c} />
          <div className="aim">+</div>
          <div className="vitals">
            <Shield />
            <meter max="50" value={hud.armor} />
            {hud.armor}
            <Heart />
            <meter max="100" value={hud.hp} />
            {hud.hp}
          </div>
        </>
      ) : null}
      {!paused && hud.phase !== "flight" && (
        <TouchControls getControls={c} fighting={hud.phase === "fight"} />
      )}
      <div className="guide">
        {hud.phase === "flight"
          ? "SPACE  /  JUMP"
          : hud.phase === "fight"
            ? "C  CROUCH    •    Z  PRONE    •    1  HEAL    •    2  SHIELD"
            : "WASD OR ARROWS  /  STEER"}
      </div>
    </div>
  );
}
