import MatchEvents from "../components/MatchEvents";
import Loader from "../components/Loader";
import Loadout from "../components/Loadout";
import TouchControls from "../components/TouchControls";
import { useEffect, useRef, useState } from "react";
import { Pause, Users, Skull, Heart, Shield, Plane } from "lucide-react";

import "./Match.css";
export default function Match({ look, paused, pause, finish }) {
  const [loading, status] = useState([4, "Preparing flight"]);
  const [story, showStory] = useState(true);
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
    controls.current.paused = paused || story;
    if (paused || story) document.exitPointerLock?.();
  }, [paused, story]);
  useEffect(() => {
    if (loading !== null || !story) return;
    const timer = window.setTimeout(() => showStory(false), 3200);
    return () => window.clearTimeout(timer);
  }, [loading, story]);
  useEffect(() => {
    const abort = new AbortController();
    let release;
    import("../game/run")
      .then(async ({ run }) => {
        if (abort.signal.aborted) return;
        release = await run(
          canvas.current,
          radar.current,
          look,
          controls.current,
          set,
          finish,
          pause,
          status,
          abort.signal,
        );
        if (abort.signal.aborted) release?.();
      })
      .catch((error) => {
        if (!abort.signal.aborted) {
          console.error(error);
          status([-1, "Unable to prepare match"]);
        }
      });
    return () => {
      abort.abort();
      release?.();
    };
  }, [look, finish, pause]);
  const c = () => controls.current;
  return (
    <div className="match">
      <canvas ref={canvas} aria-label="Sunset Cay 3D" />
      <canvas ref={radar} className="radar" width="210" height="210" />
      {loading === null && story && (
        <div className="pre-story" role="status" aria-label="Match story">
          <div className="story-wind" />
          <div className="story-copy">
            <small>Sunset Cay</small>
            <strong>16 operators</strong>
            <span>One island. One winner.</span>
          </div>
          <div className="story-drop">Deployment in progress</div>
          <button
            className="story-skip"
            onClick={() => showStory(false)}
            type="button"
          >
            Skip
          </button>
        </div>
      )}
      {hud.dead && (
        <div className="death-overlay" role="status">
          <span>ELIMINATED</span>
          <small>Spectating the match</small>
        </div>
      )}
      {loading?.[0] === -1 ? (
        <article>
          <h2>Match unavailable</h2>
          <button onClick={() => location.reload()}>Retry</button>
        </article>
      ) : loading ? (
        <Loader status={loading} />
      ) : (
        <>
          <div className="stats">
            <Users />
            {hud.alive}
            <Skull />
            {hud.kills}
          </div>
          <button
            className="pause"
            aria-label="Pause"
            onClick={() => pause(true)}
          >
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
              <div className={hud.hitDamage ? "aim hit" : hud.aiming ? "aim aiming" : "aim"}><i /><i /><i /><i /></div>
              {hud.hitDamage > 0 && <div className="damage-number">−{hud.hitDamage}</div>}
              {hud.damageDirection !== null && hud.damageDirection !== undefined && (
                <div className="damage-direction" style={{ "--angle": `${hud.damageDirection}deg` }}><span /></div>
              )}
              {hud.outsideZone && <div className="zone-warning">Return to the zone</div>}
              <div className="weapon-status">
                <strong>{hud.reload ? `Reloading ${hud.reload}s` : `${hud.ammo ?? 30} / ${hud.reserve ?? 90}`}</strong>
                <span>AR-14 · R Reload</span>
              </div>
              {hud.kill && (
                <div className="kill-flash" role="status">
                  <span>Eliminated</span>
                  <strong>{hud.kill}</strong>
                </div>
              )}
              <MatchEvents hud={hud} getControls={c} />
              {!hud.drive && (
                <>
                  <Loadout hud={hud} getControls={c} />
                </>
              )}
              <div className={hud.damaged ? "vitals damaged" : hud.hp <= 25 ? "vitals critical" : "vitals"}>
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
            <TouchControls
              getControls={c}
              fighting={hud.phase === "fight" && !hud.drive}
            />
          )}
          <div className="guide">
            {hud.drive
              ? "WASD / ARROWS    •    SPACE BRAKE    •    E EXIT"
              : hud.phase === "flight"
                ? "SPACE  /  JUMP"
                : hud.phase === "fight"
                  ? "C  CROUCH    •    Z  PRONE    •    1  HEAL    •    2  SHIELD"
                  : "WASD OR ARROWS  /  STEER"}
          </div>
        </>
      )}
    </div>
  );
}
