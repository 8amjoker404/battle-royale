import { Vector3 } from "three";
import { Motion } from "./motion.js";
import { collect, consumeItem } from "./equipment.js";
const center = new Vector3();
const eye = (p) => new Vector3(p.x, p.y + 1.24, p.z);
export function decide(a, actors, map, radius, time) {
  const p = a.p;
  const brain = (a.brain ??= {
    next: 0,
    motion: new Motion(),
    bias: a.i % 2 ? 1 : -1,
    style: a.i % 3,
    reaction: 0.16 + (a.i % 5) * 0.035,
    hunt: a.i % 4 === 0,
  });
  if (brain.next > time) return brain;
  brain.next = time + brain.reaction + Math.random() * 0.12;
  const range = [48, 61, 39][brain.style] * (map.visibility || 1);
  const coordinate = radius > 60 && actors.filter((o) => o.hp > 0).length > 5;
  const team = (id) => Math.floor((id - 1) / 3);
  const allies = coordinate
    ? actors.filter((o) => o !== a && o.hp > 0 && team(o.i) === team(a.i))
    : [];
  const report = allies.find(
    (o) => o.brain?.reportedUntil > time && o.brain?.target?.hp > 0,
  )?.brain;

  let foe,
    score = Infinity;
  for (const other of actors) {
    if (other === a || other.hp <= 0 || allies.includes(other)) continue;
    const d = p.distanceTo(other.p);
    if (
      d >
      range *
        (other.stance === "prone" ? 0.52 : other.stance === "crouch" ? 0.8 : 1)
    )
      continue;
    const cost =
      d -
      (other === report?.target ? 11 : 0) +
      other.hp * 0.06 -
      (other === a.attacker ? 8 : 0);
    if (cost < score && map.clear(eye(p), eye(other.p))) {
      score = cost;
      foe = other;
    }
  }
  brain.target = foe;
  if (foe) {
    brain.reportedUntil = time + 1.8;
    brain.last = foe.p.clone();
    brain.forget = time + 3.5;
  }
  const safe = Math.hypot(p.x, p.z) < radius - 10;
  const hurt = a.hp < 45;
  let goal,
    style = "patrol";
  if (!safe) {
    goal = center;
    style = "zone";
  } else if (foe && hurt) {
    let best = Infinity;
    for (const h of map.houses) {
      const dx = h.x - foe.p.x,
        dz = h.z - foe.p.z;
      const cover = new Vector3(
        h.x + Math.sign(dx) * 6,
        0,
        h.z + Math.sign(dz) * 3,
      );
      const d = cover.distanceTo(p);
      if (
        d < best &&
        d < 28 &&
        !map.blocked(cover.x, cover.z) &&
        Math.hypot(cover.x, cover.z) < radius - 4 &&
        !map.clear(eye(foe.p), eye(cover))
      ) {
        best = d;
        goal = cover;
        style = "cover";
      }
    }
  }
  if (!goal && !foe && report && report.last.distanceTo(p) < 55) {
    goal = report.last.clone();
    goal.x += (brain.style - 1) * 7;
    style = "support";
  }
  if (!goal && !foe) {
    if (a.hp < 70) consumeItem(a, "med");
    if (a.armor < 25) consumeItem(a, "shield");
    let near = 24;
    for (const item of map.loot) {
      if (!item.g.visible || a.bag[item.key]) continue;
      const d = Math.hypot(item.x - p.x, item.z - p.z);
      if (d < 1.6) {
        if (collect(a.bag, item.key)) item.g.visible = false;
      } else if (d < near && Math.hypot(item.x, item.z) < radius - 5) {
        goal = item;
        near = d;
        style = "loot";
      }
    }
  }
  if (!goal && foe) {
    goal = foe.p;
    style = "engage";
  }
  if (!goal && time < brain.forget) {
    goal = brain.last;
    style = "pursue";
  }
  if (!goal) {
    if (!brain.waypoint || time > brain.change) {
      const pool = map.houses.filter((h) => Math.hypot(h.x, h.z) < radius - 6);
      brain.waypoint = pool[Math.floor(Math.random() * pool.length)] || center;
      brain.change = time + 7;
    }
    goal = brain.waypoint;
  }
  let angle = Math.atan2(goal.x - p.x, goal.z - p.z);
  brain.facing = foe ? Math.atan2(foe.p.x - p.x, foe.p.z - p.z) : angle;
  if (style === "engage" && report?.target === foe && brain.style !== 1) {
    angle += (brain.style - 1) * 0.93;
  } else if (style === "engage") {
    const d = foe.p.distanceTo(p),
      preferred = [12, 27, 19][brain.style];
    if (d < preferred + 6)
      angle += brain.bias * (d < preferred - 4 ? 2.42 : 1.48);
    if (Math.random() < 0.09) brain.bias *= -1;
  }
  // Probe alternative headings before walking into a wall.
  brain.speed = style === "zone" || style === "cover" ? 6.2 : 4.1;
  for (const turn of [0, 0.72, -0.72, 1.48, -1.48, 2.35, -2.35, Math.PI]) {
    const test = angle + turn * brain.bias;
    if (!map.blocked(p.x + Math.sin(test) * 1.5, p.z + Math.cos(test) * 1.5)) {
      brain.heading = test;
      return brain;
    }
  }
  brain.heading = angle;
  brain.speed = 0;
  return brain;
}
