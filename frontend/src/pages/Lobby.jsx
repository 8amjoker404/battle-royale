import { outfits, level } from "../game/career";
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
  const xp = Number(localStorage.warStartXP || 0),
    rank = level(xp),
    selected = look.outfit || 0;
  const [sound, mute] = useState(localStorage.sound !== "off");
  const [editing, edit] = useState(!localStorage.outfit);
  function update(key, value) {
    change({
      ...look,
      ...(["legs", "body"].includes(key) ? { outfit: 0 } : {}),
      [key]: value,
    });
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
          <Skull /> WAR START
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
      <div className="career">
        <div>
          LEVEL {rank} <output>{xp % 100} / 100 XP</output>
        </div>
        <progress value={xp % 100} max={100} />
        {editing ? (
          <div className="skins">
            {outfits.map((item, i) => (
              <button
                key={item.name}
                disabled={rank < item.level}
                aria-pressed={i === selected}
                onClick={() => update("outfit", i)}
              >
                <b
                  style={{ background: item.trim || palettes[1][look.body] }}
                />
                {item.name}
                {rank < item.level && <output>LV {item.level}</output>}
              </button>
            ))}
          </div>
        ) : (
          <div className="chosen">{outfits[selected].name} skin</div>
        )}
      </div>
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
