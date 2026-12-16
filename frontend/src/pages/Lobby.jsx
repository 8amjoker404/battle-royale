import {
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  Shirt,
  MapPin,
  Check,
  Skull,
  Volume2,
  VolumeX,
  CircleHelp,
  Rotate3D,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import Preview from "../components/Preview";
import { palettes } from "../game/models";
import { tone } from "../game/audio";
export default function Lobby({ look, change, start, help }) {
  const [sound, mute] = useState(localStorage.sound !== "off");
  const [editing, edit] = useState(!localStorage.outfit);
  function update(key, value) {
    change({ ...look, [key]: value });
    tone(385);
  }
  function save() {
    localStorage.outfit = JSON.stringify(look);
    edit(false);
    tone(550);
  }
  return (
    <div className="lobby">
      <header>
        <strong>
          <Skull /> OUTLAW
        </strong>
        <nav>
          <button aria-label="How to play" onClick={help}>
            <CircleHelp />
          </button>
          <button
            aria-label="Toggle sound"
            onClick={() => {
              localStorage.sound = sound ? "off" : "on";
              mute(!sound);
              tone(620);
            }}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
        </nav>
      </header>
      <Preview look={look} />
      <section>
        <small>
          <i /> {editing ? "OPERATOR SETUP" : "SOLO MODE"}
        </small>
        <h1>
          {editing ? "CREATE" : "BATTLE"}
          <br />
          <em>{editing ? "YOUR LOOK" : "ROYALE"}</em>
        </h1>
        {editing ? (
          <>
            <div className="gender">
              {["Male", "Female"].map((n, i) => (
                <button
                  key={n}
                  aria-pressed={look.female === !!i}
                  onClick={() => update("female", !!i)}
                >
                  {n}
                </button>
              ))}
            </div>
            {["hair", "body", "legs"].map((key, i) => (
              <div className="row" key={key}>
                <button
                  aria-label={"Previous " + key}
                  onClick={() => update(key, (look[key] + 3) % 4)}
                >
                  <ChevronLeft />
                </button>
                <b style={{ background: palettes[i][look[key]] }} />
                {key}
                <button
                  aria-label={"Next " + key}
                  onClick={() => update(key, (look[key] + 1) % 4)}
                >
                  <ChevronRight />
                </button>
              </div>
            ))}
          </>
        ) : (
          <button className="custom" onClick={() => edit(true)}>
            <Shirt />
            Customize
          </button>
        )}
      </section>
      <aside>
        {editing ? (
          <div className="hint">
            <Rotate3D />
            Drag to rotate
          </div>
        ) : (
          <div className="map">
            <MapPin />
            Sunset Cay <UserRound /> 16
          </div>
        )}
        <button className="primary" onClick={editing ? save : start}>
          {editing ? "Continue" : "Play"}
          {editing ? <Check /> : <ChevronsRight />}
        </button>
      </aside>
    </div>
  );
}
