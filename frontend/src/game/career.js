export const callsigns = [
  "You",
  "Nova",
  "Atlas",
  "Kite",
  "Echo",
  "Juno",
  "Vega",
  "Flint",
  "Drift",
  "Iris",
  "Bolt",
  "Orion",
  "Rift",
  "Cobalt",
  "Ash",
  "Comet",
  "Lynx",
];
export const outfits = [
  { name: "Classic", level: 1 },
  {
    name: "Circuit",
    level: 1,
    base: "#152851",
    trim: "#48ffda",
    legs: "#17233b",
  },
  {
    name: "Solar",
    level: 2,
    base: "#a42f28",
    trim: "#ffcc32",
    legs: "#371e38",
  },
  {
    name: "Frost",
    level: 3,
    base: "#b4dbff",
    trim: "#3066ff",
    legs: "#182e55",
  },
  {
    name: "Eclipse",
    level: 5,
    base: "#30195b",
    trim: "#f56cff",
    legs: "#171329",
  },
];
export function level(xp) {
  return 1 + Math.floor(xp / 100);
}
export function award(result) {
  const gained =
    25 +
    result.kills * 20 +
    (result.rank === 1 ? 75 : result.rank <= 5 ? 25 : 0);
  const total = Number(localStorage.warStartXP || 0) + gained;
  localStorage.warStartXP = total;
  return { ...result, gained, total };
}
export function recordDeath(log, victim, source, time) {
  if (victim.eliminated) return;
  victim.eliminated = true;
  victim.hp = 0;
  victim.bar.visible=false;victim.fatalSource=source
  const entry = {
    id: log.length,
    killer: source ? callsigns[source.i] : "Storm",
    victim: callsigns[victim.i],
    time,
  };
  log.push(entry);
  return entry;
}
