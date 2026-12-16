import {
  HeartPulse,
  ShieldPlus,
  Footprints,
  Backpack,
  ChevronsDown,
  Minus,
} from "lucide-react";
import { items } from "../game/equipment.js";
const icons = {
  med: HeartPulse,
  shield: ShieldPlus,
  boots: Footprints,
  pack: Backpack,
};
export default function Loadout({ hud, getControls }) {
  return (
    <>
      <div className="loadout">
        {Object.entries(items).map(([key, item], i) => {
          const Icon = icons[key],
            count = hud.bag[key];
          return (
            <button
              key={key}
              className={count ? "equipped" : ""}
              disabled={!count || i > 1}
              aria-label={item.name}
              title={item.name}
              style={{ "--item": item.color }}
              onClick={() => (getControls().use = key)}
            >
              <Icon />
              {i < 2 ? (
                <>
                  {count}
                  <sub>{i + 1}</sub>
                </>
              ) : null}
            </button>
          );
        })}
      </div>
      <div className="stances">
        {["crouch", "prone"].map((name, i) => (
          <button
            key={name}
            aria-label={name}
            aria-pressed={name === hud.stance}
            onClick={() => (getControls().stance = name)}
          >
            {i ? <Minus /> : <ChevronsDown />}
            {name}
          </button>
        ))}
      </div>
      {hud.hit && (
        <div className="impact">
          {hud.hit.hp > 0 ? (
            <>
              {hud.hit.name} · {hud.hit.hp} HP{" "}
              {hud.hit.armor > 0 ? " + " + hud.hit.armor + " shield" : ""}
              <meter max="100" value={hud.hit.hp} />
            </>
          ) : (
            "Eliminated"
          )}
        </div>
      )}
    </>
  );
}
