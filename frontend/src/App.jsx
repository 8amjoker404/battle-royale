import { useState, useEffect } from "react";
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
  const playing = screen === "game";
  useEffect(() => {
    function key(e) {
      if (e.key === "Escape") pause((v) => (playing ? !v : false));
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [playing]);
  function start() {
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
        <Match {...{ look, paused, pause }} finish={set} />
      ) : (
        <article>
          <small>#{screen.rank} / 16</small>
          <h2>{screen.rank === 1 ? "Victory" : "Eliminated"}</h2>
          <p>
            {screen.kills} kills · {screen.time}s survived
          </p>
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
            Jump with Space. Steer with WASD. Your glider opens automatically.
          </p>
          <p>
            Click to capture the mouse and look around. Click to fire, Shift to
            sprint and Space to hop. Collect glowing supplies and stay inside
            the safe zone.
          </p>
          <p>
            Touch controls — drag left to move, drag right to look and hold Fire
            to shoot.
          </p>
          <button className="primary" onClick={() => pause(false)}>
            {playing ? "Resume" : "Got it"}
          </button>
          {playing && <button onClick={leave}>Leave match</button>}
        </article>
      )}
    </main>
  );
}
