import { CarFront, ShieldCheck, Skull } from "lucide-react";
export default function MatchEvents({ hud, getControls }) {
  return (
    <>
      <div className="climate">{hud.climate}</div>
      <div className="feed" role="log" aria-label="Eliminations">
        {hud.feed?.map((e) => (
          <div key={e.id} className={e.killer === "You" ? "mine" : ""}>
            {e.killer}
            <Skull size={16} aria-label="eliminated" />
            {e.victim}
          </div>
        ))}
      </div>
      {hud.canDrive && (
        <button className="enter" onClick={() => (getControls().drive = true)}>
          <CarFront />
          {hud.drive ? "Exit" : "Drive"} · E
        </button>
      )}
      {hud.drive ? (
        <>
          <div className="speed">{hud.speed} km/h</div>
          <button
            className="brake"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              getControls().brake = true;
            }}
            onLostPointerCapture={() => (getControls().brake = false)}
          >
            Brake
          </button>
        </>
      ) : (
        <button
          className="pulse"
          aria-label="Pulse shield"
          disabled={hud.cooldown > 0}
          onClick={() => (getControls().field = true)}
        >
          <ShieldCheck size={18} />
          {hud.protected ? "ON" : hud.cooldown ? hud.cooldown + "s" : "F"}
        </button>
      )}
    </>
  );
}
