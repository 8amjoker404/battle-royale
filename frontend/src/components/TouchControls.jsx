import { useRef } from "react";
import { ChevronsUp, Crosshair, ArrowUpFromLine, RotateCw } from "lucide-react";

export default function TouchControls({ getControls, fighting }) {
  const base = useRef(),
    drag = useRef(null),
    aim = useRef(null);
  function press(e) {
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    el.classList.add("pressed");
    el.animate(
      [
        { boxShadow: "0 0 0 0 #ffe874bb" },
        { boxShadow: "0 0 0 17px #ffe87400" },
      ],
      { duration: 280 },
    );
  }
  function begin(e) {
    if (drag.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pad = base.current;
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      r: pad.offsetWidth * 0.35,
    };
    pad.style.left = e.clientX + "px";
    pad.style.top = e.clientY + "px";
    pad.classList.add("active");
  }
  function steer(e) {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    const x = e.clientX - d.x,
      z = e.clientY - d.y,
      len = Math.hypot(x, z);
    const magnitude = Math.min(1, Math.max(0, (len - 4) / (d.r - 4)));
    const sprint = len > d.r * 1.35;
    const scale = magnitude / Math.max(1, len);
    getControls().axis = { x: x * scale, z: z * scale, sprint };
    const pad = base.current;
    pad.classList.toggle("sprinting", sprint && fighting);
    pad.style.setProperty("--x", x * scale * d.r + "px");
    pad.style.setProperty("--z", z * scale * d.r + "px");
  }
  function release(e) {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    getControls().axis = null;
    base.current.removeAttribute("style");
    base.current.className = "stick";
  }
  function look(e) {
    if (aim.current?.id !== e.pointerId) return;
    const c = getControls();
    c.pan = (c.pan || 0) + e.clientX - aim.current.x;
    c.tilt = (c.tilt || 0) + e.clientY - aim.current.y;
    aim.current.x = e.clientX;
    aim.current.y = e.clientY;
  }
  return (
    <div className="touch">
      <div
        className="movePad"
        onPointerDown={begin}
        onPointerMove={steer}
        onLostPointerCapture={release}
      >
        <div ref={base} className="stick">
          <ChevronsUp />
          <div />
        </div>
      </div>
      {fighting && (
        <>
          <button
            className="hop"
            aria-label="Hop"
            onPointerDown={(e) => {
              press(e);
              getControls().jump = true;
            }}
            onLostPointerCapture={(e) =>
              e.currentTarget.classList.remove("pressed")
            }
          >
            <ArrowUpFromLine />
          </button>
          <button
            className="reload"
            aria-label="Reload"
            onPointerDown={(e) => {
              press(e);
              getControls().reload = true;
            }}
            onLostPointerCapture={(e) => e.currentTarget.classList.remove("pressed")}
          >
            <RotateCw />
          </button>
          <button
            className="fire"
            aria-label="Fire"
            onPointerDown={(e) => {
              if (aim.current) return;
              press(e);
              aim.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
              getControls().fire = getControls().tap = true;
            }}
            onPointerMove={look}
            onLostPointerCapture={(e) => {
              if (aim.current?.id === e.pointerId) {
                e.currentTarget.classList.remove("pressed");
                aim.current = null;
                getControls().fire = false;
              }
            }}
          >
            <Crosshair />
          </button>
        </>
      )}
    </div>
  );
}
