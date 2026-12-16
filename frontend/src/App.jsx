import { level } from "./game/career";
import { useState, useEffect } from "react";
import { RotateCw, Maximize } from "lucide-react";
import Lobby from "./pages/Lobby";
import Match from "./pages/Match";
import { tone } from "./game/audio";
import "./App.css";
export default function App() {
  const [look, change] = useState(
    () =>
      JSON.parse(localStorage.outfit || "null") || {
        female: false,
        hair: 2,
        body: 0,
        legs: 0,
      },
  );
  const [screen, set] = useState("home"),
    [paused, pause] = useState(false);
  const [portrait, rotate] = useState(
    () => matchMedia("(pointer: coarse) and (orientation: portrait)").matches,
  );
  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);

    function restoreLobby(event) {
      if (event.persisted) set("home");
      window.scrollTo(0, 0);
    }
    window.addEventListener("pageshow", restoreLobby);
    return () => window.removeEventListener("pageshow", restoreLobby);
  }, []);
  useEffect(() => {
    const media = matchMedia("(pointer: coarse) and (orientation: portrait)");
    const update = () => rotate(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  async function landscape() {
    try {
      if (!document.fullscreenElement)
        await document.documentElement.requestFullscreen?.();
      await window.screen.orientation?.lock?.("landscape");
    } catch {
      /* The rotation prompt remains available on browsers without orientation lock. */
    }
  }
  const playing = screen === "game";
  useEffect(() => {
    function key(e) {
      if (e.key === "Escape") pause((v) => (playing ? !v : false));
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [playing]);
  function start() {
    if (matchMedia("(pointer: coarse)").matches) landscape();
    tone(470);
    set("game");
  }
  function leave() {
    set("home");
    pause(false);
  }
  return (
    <main>
      {screen === "home" ? (
        <Lobby
          look={look}
          change={change}
          start={start}
          help={() => pause(true)}
        />
      ) : playing ? (
        <Match
          look={look}
          paused={paused || portrait}
          pause={pause}
          finish={set}
        />
      ) : (
        <article>
          <small>#{screen.rank} / 16</small>
          <h2>{screen.rank === 1 ? "Victory" : "Eliminated"}</h2>
          <p>
            {screen.kills} kills · {screen.time}s survived
          </p>
          <div className="summary">
            {screen.finalEvent && (
              <div>
                {screen.finalEvent.killer} eliminated {screen.finalEvent.victim}
              </div>
            )}
            <em>
              +{screen.gained} XP · Level {level(screen.total)}
            </em>
            {screen.history.length > 1 && (
              <details>
                <summary>Match log</summary>
                {screen.history.map((e) => (
                  <div key={e.id}>
                    {Math.floor(e.time)}s · {e.killer} eliminated {e.victim}
                  </div>
                ))}
              </details>
            )}
          </div>
          <button className="primary" onClick={start}>
            Play again
          </button>
          <button onClick={leave}>Back to lobby</button>
        </article>
      )}
      {paused && (
        <article role="dialog">
          <h2>{playing ? "Paused" : "How to play"}</h2>
          <p>
            Jump with Space. Steer with WASD or arrows. Your glider opens
            automatically.
          </p>
          <p>
            Click to capture the mouse and look around. Click to fire, Shift to
            sprint and Space to hop. C to crouch, Z to go prone. Use 1 for med
            kits and 2 for shields. Collect glowing supplies and stay inside the
            safe zone.
          </p>
          <p>
            Drag the left stick farther to sprint. Swipe right-side space to
            look, drag Fire to aim while shooting, and tap the up arrow to hop.
          </p>
          <p>
            F activates a three-second shield. Press E by a yellow map marker to
            drive. Steer with movement controls, brake with Space and exit with
            E. Mobile players can tap Drive or Exit.
          </p>
          <button className="primary" onClick={() => pause(false)}>
            {playing ? "Resume" : "Got it"}
          </button>
          {playing && <button onClick={leave}>Leave match</button>}
        </article>
      )}
      {portrait && (
        <article
          className="rotate"
          role="dialog"
          aria-label="Rotate your device"
        >
          <RotateCw size={58} />
          <h2>Turn your phone</h2>
          <p>
            Rotate to landscape{" "}
            {playing ? "to resume the match" : "to play War Start"}.
          </p>
          {document.fullscreenEnabled && (
            <button onClick={landscape}>
              <Maximize />
              Full screen
            </button>
          )}
        </article>
      )}
    </main>
  );
}
