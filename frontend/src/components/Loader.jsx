import { Plane, Skull } from "lucide-react";
export default function Loader({ status }) {
  const [progress, label] = status;
  return (
    <div className="deploy" role="status">
      <strong>
        <Skull />
        WAR START
      </strong>
      <div className="flightPath">
        <Plane size={55} />
      </div>
      <div className="loadPanel">
        <small>SOLO BATTLE ROYALE</small>
        <h2>Sunset Cay</h2>
        <div className="loadLabel">
          {label}
          <output>{progress}%</output>
        </div>
        <progress aria-label="Match preparation" max="100" value={progress} />
        <p>
          Travel faster on the bridges. Wade through the shallows to make a
          splash.
        </p>
      </div>
    </div>
  );
}
