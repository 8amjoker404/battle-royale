import { award, recordDeath, callsigns } from "./career.js";
import { climate } from "./weather.js";
import { fleet, scenery } from "./objects.js";
import {
  inventory,
  collect,
  consumeItem,
  items,
  damage,
  playerDamage,
} from "./equipment.js";
import { decide } from "./opponents.js";
import { direction, Motion } from "./motion";
import * as T from "three";
import { stage, avatar, canopy, plane, part } from "./models";
import { island } from "./island";
import { footsteps } from "./effects.js";
import { eliminationFX, endCamera } from "./elimination.js";
import { tone, soundscape } from "./audio";
const { sin, cos, hypot, atan2, random, PI } = Math;
const V = T.Vector3;
export async function run(
  canvas,
  radar,
  look,
  input,
  set,
  finish,
  pause,
  status,
  signal,
) {
  const { scene, renderer, cam, dispose, sun } = stage(canvas);
  const events = new AbortController();
  let audio;
  function release() {
    events.abort();
    audio?.stop();
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    dispose();
  }
  async function stageFrame(progress, label) {
    signal.throwIfAborted();
    status([progress, label]);
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
    signal.throwIfAborted();
  }
  try {
    await stageFrame(14, "Building the island");
    const map = island(scene),
      fx = footsteps(scene);
    const climateStep = climate(scene, sun),
      objects = scenery(scene, map),
      garage = fleet(scene, map, objects);
    const log = [];
    let weather = { wet: 0, label: "Clear · Day" },
      fieldUntil = 0,
      recharge = 0;
    const field = new T.Mesh(
      new T.SphereGeometry(1.43, 20, 14),
      new T.MeshBasicMaterial({
        color: 0x53faff,
        transparent: true,
        opacity: 0.21,
        depthWrite: false,
      }),
    );
    field.visible = false;
    scene.add(field);
    await stageFrame(35, "Preparing the squad");

    const ctx = radar.getContext("2d"),
      ship = plane(scene),
      wing = canopy(scene);
    const players = [];
    for (let i = 0; i < 16; i++) {
      if (i && i % 4 === 0) await stageFrame(35 + i * 2, "Rigging characters");

      const model = avatar(
        scene,
        i
          ? { ...look, body: 1, hair: i % 4, female: i % 2, outfit: i % 5 }
          : look,
        !!i,
      );
      const p = model.g.position;
      do {
        p.set(random() * 170 - 85, 0, random() * 170 - 85);
      } while (map.blocked(p.x, p.z));
      p.y = map.height(p.x, p.z);

      const bar = part(scene, "#ff3448", 0, 0, 0, 1, 0.102, 0.06);
      players.push({
        ...model,
        p,

        bar,
        hp: 100,
        armor: 0,
        cool: i ? random() : 0,
        i,
        bag: inventory(),
        stance: "stand",
      });
    }
    const me = players[0],
      p = me.p;
    p.set(0, 91, 106);
    let phase = "flight",
      elapsed = 0,
      time = 0,
      radius = 134,
      yaw = 0,
      pitch = -0.1,
      vy = 0,
      last = performance.now(),
      notice = "",
      until = 0,
      lookTouch,
      mouse = false,
      ended = false,
      outcomeAge = 0,
      outcome = null,
      endStep = null,
      killUntil = 0,
      killedName = "";
    const motion = new Motion();
    let jumpHeight = 0,
      aimUntil = 0,
      hitUntil = 0,
      damageUntil = 0,
      ammo = 30,
      reserve = 90,
      reloadUntil = 0,
      recoil = 0,
      ads = false,
      hitDamage = 0,
      damageDirection = 0,
      victim;
    function bodyHeight(a) {
      return a.i ? 1.2 : 1.2 - 0.44 * motion.crouch - 0.92 * motion.prone;
    }
    function chest(a) {
      return a.p.clone().add(new V(0, bodyHeight(a), 0));
    }
    Object.assign(motion, { crouch: 0, prone: 0, jump: -1, aim: 0 });

    const keys = new Set();
    let lastStep = 0,
      wet = false;
    await stageFrame(71, "Preparing sound");
    audio = soundscape();
    const elimination = eliminationFX(scene, map, players, audio, fx);
    await stageFrame(79, "Compiling lighting and water");
    ship.position.copy(p);
    positionCamera();
    if (renderer.extensions.has("KHR_parallel_shader_compile"))
      await renderer.compileAsync(scene, cam);
    else renderer.compile(scene, cam);
    await stageFrame(94, "Checking the flight path");
    renderer.render(scene, cam);
    await stageFrame(100, "Ready to drop");
    last = performance.now();
    status(null);
    const on = (target, event, fn) =>
      target.addEventListener(event, fn, { signal: events.signal });
    const tell = (s) => {
      notice = s;
      until = time + 1.5;
    };
    on(window, "blur", () => {
      keys.clear();
      mouse = input.fire = false;
      lookTouch = input.axis = null;
      input.pan = input.tilt = 0;
      input.jump = false;
      pause(true);
    });
    on(window, "keydown", (e) => {
      if (input.paused) return;
      if (e.code.startsWith("Arrow")) e.preventDefault();
      keys.add(e.code);
      if (phase === "fight" && !e.repeat) {
        if (e.code === "KeyE") input.drive = true;
        if (e.code === "KeyF") input.field = true;
        if (e.code === "KeyC") input.stance = "crouch";
        if (e.code === "KeyZ") input.stance = "prone";
        if (e.code === "Digit1") input.use = "med";
        if (e.code === "Digit2") input.use = "shield";
        if (e.code === "KeyR") {
          if (ammo < 30 && reserve > 0 && time >= reloadUntil) {
            reloadUntil = time + 1.65;
            tell("Reloading");
          }
        }
      }
      if (e.code === "Space" && !e.repeat) {
        input.jump = true;
        e.preventDefault();
      }
    });
    on(window, "keyup", (e) => keys.delete(e.code));
    on(canvas, "pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button === 2) {
        ads = true;
        e.preventDefault();
        return;
      }
      if (e.pointerType === "mouse") {
        if (phase !== "flight" && document.pointerLockElement !== canvas)
          canvas.requestPointerLock?.()?.catch(() => {});
        mouse = true;
        input.tap = phase === "fight";
      } else {
        canvas.setPointerCapture(e.pointerId);
        if (!lookTouch)
          lookTouch = { id: e.pointerId, x: e.clientX, y: e.clientY };
      }
    });
    function releasePointer(e) {
      if (e.pointerType === "mouse") mouse = false;
      if (e.pointerId === lookTouch?.id) lookTouch = null;
    }
    on(window, "pointerup", releasePointer);
    on(canvas, "contextmenu", (e) => e.preventDefault());
    on(canvas, "mouseup", (e) => { if (e.button === 2) ads = false; });
    on(canvas, "pointercancel", releasePointer);
    on(canvas, "pointermove", (e) => {
      if (input.paused || phase === "flight") return;
      if (e.pointerType === "mouse") {
        if (!mouse && document.pointerLockElement !== canvas) return;
        yaw += e.movementX * 0.004;
        pitch = T.MathUtils.clamp(pitch - e.movementY * 0.003, -0.73, 0.43);
      } else if (lookTouch?.id === e.pointerId) {
        input.pan = (input.pan || 0) + e.clientX - lookTouch.x;
        input.tilt = (input.tilt || 0) + e.clientY - lookTouch.y;
        lookTouch.x = e.clientX;
        lookTouch.y = e.clientY;
      }
    });
    function move(q, x, z, air = false) {
      const free = (a, b) => (air ? hypot(a, b) < 130 : !map.blocked(a, b));
      if (free(q.x + x, q.z)) q.x += x;
      if (free(q.x, q.z + z)) q.z += z;
    }
    function positionCamera() {
      cam.near = phase === "fight" ? 0.045 : Math.max(0.15, p.y * 0.024);
      cam.updateProjectionMatrix();
      if (garage.active) {
        const x = p.x - sin(yaw) * 7,
          z = p.z + cos(yaw) * 7;
        cam.position.set(x, Math.max(p.y + 4.07, map.height(x, z) + 2.5), z);
        cam.lookAt(p.x + sin(yaw) * 3, p.y + 1.35, p.z - cos(yaw) * 3);
      } else if (phase === "flight") {
        cam.position
          .copy(p)
          .add(
            new V(12, 11, 21).multiplyScalar(Math.max(1, 0.96 / cam.aspect)),
          );
        cam.lookAt(p.x, p.y - 3, p.z - 5);
      } else if (phase !== "fight") {
        cam.position
          .copy(p)
          .add(
            new V(-sin(yaw) * 5, 7, cos(yaw) * 5).multiplyScalar(
              Math.max(1, 0.87 / cam.aspect),
            ),
          );
        cam.lookAt(p.x, p.y + 1, p.z);
      } else {
        const pivot = p
          .clone()
          .add(
            new V(
              0,
              1.71 -
                motion.impact * 0.07 -
                motion.crouch * 0.48 -
                motion.prone * 1.16,
              0,
            ),
          );
        const followPitch = pitch + Math.min(0, motion.slope || 0) * 0.55;
        const back = new V(
          -sin(yaw) * cos(followPitch),
          -sin(followPitch),
          cos(yaw) * cos(followPitch),
        );
        const offset = back
          .clone()
          .multiplyScalar(3.65)
          .add(new V(cos(yaw) * 0.74, 0.27, sin(yaw) * 0.74));
        const ray = new T.Ray(pivot, offset.clone().normalize()),
          hit = new V();
        for (const w of map.walls)
          if (ray.intersectBox(w, hit))
            offset.setLength(
              Math.min(
                offset.length(),
                Math.max(0.1, hit.distanceTo(pivot) - 0.25),
              ),
            );
        // Pull the boom in before intervening terrain can cover the avatar.
        for (let i = 1; i <= 14; i++) {
          const t = i / 14;
          if (
            map.height(pivot.x + offset.x * t, pivot.z + offset.z * t) + 0.29 >
            pivot.y + offset.y * t
          ) {
            offset.multiplyScalar(Math.max(0.2, (i - 1) / 14));
            break;
          }
        }
        cam.position.copy(pivot).add(offset);
        cam.position.y = Math.max(
          map.height(cam.position.x, cam.position.z) + 0.35,
          cam.position.y,
        );
        const indoors = map.houses.some(
          (h) => Math.abs(p.x - h.x) < 5 && Math.abs(p.z - h.z) < 4,
        );
        if (indoors) cam.position.y = Math.min(3.68, cam.position.y);
        me.mesh.visible = cam.position.distanceTo(pivot) > 0.86;

        cam.lookAt(cam.position.clone().sub(back));
      }
    }
    const traces = [];
    function shoot(a, end, b) {
      const anim = a === me ? motion : a.brain.motion;
      anim.kick = 1;
      const origin = chest(a);
      if (!map.clear(origin, end)) return;
      const flash = part(scene, "#fff4a3", 0, 0, 0, .09, .09, .38);
      flash.position.copy(origin);
      flash.lookAt(end);
      traces.push({ line: flash, expiry: time + 0.045 });
      const line = part(
        scene,
        a.i ? "#ff7330" : "#53ffff",
        0,
        0,
        0,
        0.044,
        0.044,
        end.distanceTo(origin),
      );
      line.position.lerpVectors(origin, end, 0.5);
      line.lookAt(end);
      traces.push({ line, expiry: time + 0.075 });
      const distance = p.distanceTo(a.p);
      if (distance < 48)
        audio.play(
          "shot",
          a === me ? 0.8 : 0.55 * (1 - distance / 48),
          ((a.p.x - p.x) * cos(yaw) + (a.p.z - p.z) * sin(yaw)) /
            Math.max(1, distance),
        );
      if (!b || b.hp <= 0) return;
      if (b === me && field.visible) {
        tone(480);
        return;
      }
      const armorBefore = b.armor;
      damage(b, a.i ? 9 : playerDamage);
      b.hurt = time;
      b.mesh.material.emissive.setHex(0xff5844);
      b.attacker = a;
      if (a === me) {
        const dealt = a.i ? 9 : playerDamage;
        hitDamage = dealt;
        pitch = T.MathUtils.clamp(pitch - 0.012 - recoil * 0.35, -0.73, 0.43);
        audio.play("hit");
        victim = b;
        hitUntil = time + 1.45;
      }
      if (b === me) {
        tone(150);
        tell("Taking fire");
        damageUntil = time + 0.42;
        const sourceAngle = atan2(a.p.x - me.p.x, a.p.z - me.p.z);
        damageDirection = ((sourceAngle - yaw) * 180 / PI + 540) % 360;
        recoil = Math.min(.12, recoil + .045);
        pitch = T.MathUtils.clamp(pitch + recoil * 0.42, -0.73, 0.43);
      }
      if (armorBefore > 0 && b.armor === 0) tell("Armor broken");
      if (b.hp <= 0) {
        recordDeath(log, b, a, time);
        if (a === me) {
          tone(800);
          tell("Eliminated  +1");
          killUntil = time + 1.8;
          killedName = callsigns[b.i];
        }
      }
    }
    function combat(dt) {
      time += dt;
      if (input.reload) {
        input.reload = false;
        if (ammo < 30 && reserve > 0 && time >= reloadUntil) {
          reloadUntil = time + 1.65;
          tell("Reloading");
        }
      }
      if (input.field) {
        if (!garage.active && time >= recharge) {
          fieldUntil = time + 3;
          recharge = time + 26;
          tone(820);
          tell("Pulse shield active");
        }
        input.field = false;
      }
      field.visible = time < fieldUntil && !garage.active;
      field.position.copy(p);
      field.position.y += 1;
      if (garage.active) {
        input.jump = false;
        input.tap = false;
      }

      cam.fov = T.MathUtils.damp(
        cam.fov,
        58 + Math.max(0, motion.speed - 6) * 1.3,
        7,
        dt,
      );
      radius = Math.max(0, 134 - Math.max(0, time - 12) * 1.53);
      map.zone.scale.set(radius, 1, radius);
      map.ring.scale.setScalar(radius);
      if (input.jump && jumpHeight === 0) {
        if (me.stance !== "stand") me.stance = "stand";
        else {
          vy = 6.6;
          audio.play("jump");
        }
      }
      for (const pad of map.jumpPads || []) {
        if (jumpHeight === 0 && hypot(pad.x - p.x, pad.z - p.z) < 3.8) {
          vy = 11.5;
          pad.pulse = 1;
          tone(520);
          tell("Jump pad");
          break;
        }
      }
      vy -= 18 * dt;
      jumpHeight = Math.max(0, jumpHeight + vy * dt);
      if (!jumpHeight) {
        if (vy < -3) motion.impact = 1;
        vy = 0;
      }
      motion.jump = jumpHeight
        ? T.MathUtils.clamp((6.6 - vy) / 13.2, 0, 1)
        : -1;
      const terrain = map.height(p.x, p.z);
      p.y = terrain + jumpHeight;
      const stride = Math.floor(motion.stride / Math.PI);
      const inWater = terrain < -0.19 && !jumpHeight;
      const landing = motion.impact > 0.99;
      if (
        !garage.active &&
        ((stride !== lastStep && motion.speed > 0.5 && !jumpHeight) ||
          landing ||
          (inWater && !wet))
      ) {
        const inside = map.houses.some(
          (h) => Math.abs(h.x - p.x) < 5 && Math.abs(h.z - p.z) < 4,
        );
        const path = [-64, 0, 64].some(
          (n) => Math.abs(p.x - n) < 4 || Math.abs(p.z - n) < 4,
        );
        const kind = inWater
          ? "splash"
          : landing
            ? "land"
            : inside
              ? "wood"
              : path
                ? "road"
                : "grass";
        audio.play(kind, landing ? 1 : 0.55 + Math.min(0.5, motion.speed / 15));
        if (
          inWater ||
          (!inside && (landing || motion.speed > 6.5 || terrain > 0.15))
        )
          fx.emit(p, inWater, landing ? 1.6 : 1);
      }
      wet = inWater;
      lastStep = stride;
      positionCamera();
      if (input.use) {
        const key = input.use;
        input.use = null;
        tell(
          consumeItem(me, key)
            ? items[key].name + " used"
            : "Cannot use " + items[key].name,
        );
      }
      for (const item of map.loot) {
        if (!item.g.visible) continue;
        item.g.rotation.y = time;
        if (
          hypot(item.x - p.x, item.z - p.z) < 1.95 &&
          map.clear(chest(me), item.g.position) &&
          collect(me.bag, item.key)
        ) {
          item.g.visible = false;
          tell(
            items[item.key].name +
              (items[item.key].limit === 1 ? " equipped" : " collected"),
          );
          tone(660);
        }
      }
      for (const a of players) {
        if (a.hp <= 0) continue;
        const q = a.p;
        const outside = hypot(q.x, q.z) > radius;
        if (outside || !radius) a.hp -= dt * (radius ? 10 : 60);
        if (a.hp <= 0) {
          recordDeath(log, a, null, time);
          continue;
        }
        a.cool -= dt;
        const flinch = Math.max(0, 1 - (time - (a.hurt ?? -1)) * 6);
        a.mesh.material.emissiveIntensity = flinch * 0.72;
        const pose = a.i ? a.brain?.motion : motion;
        if (pose) {
          pose.flinch = flinch;
          pose.kick = Math.max(0, (pose.kick || 0) - dt * 7);
        }
        if (a === me) {
          if (outside) tell("Outside zone");
          if (
            !garage.active &&
            (mouse || input.fire || input.tap) &&
            a.cool <= 0
          ) {
            input.tap = false;
            if (time < reloadUntil) return;
            if (ammo <= 0) {
              if (reserve > 0) {
                reloadUntil = time + 1.65;
                tell("Reloading");
              } else tell("Out of ammo");
              input.tap = false;
              a.cool = 0.235;
              return;
            }
            ammo--;
            a.cool = 0.235;
            aimUntil = time + 0.45;
            recoil = Math.min(.12, recoil + .018);

            const ray = new T.Ray(cam.position, cam.getWorldDirection(new V()));
            let best = 92,
              target;
            for (const b of players) {
              if (b === a || b.hp <= 0) continue;
              const pos = chest(b),
                d = pos.distanceTo(cam.position);
              if (
                d < best &&
                ray.distanceToPoint(pos) < 0.98 + d * 0.023 &&
                map.clear(cam.position, pos)
              ) {
                target = b;
                best = d;
              }
            }
            let cover;
            const point = new V();
            for (const b of objects.barriers) {
              if (!b.hp || !ray.intersectBox(b.box, point)) continue;
              const dist = cam.position.distanceTo(point);
              if (dist < best) {
                cover = b;
                best = dist;
              }
            }
            if (cover) {
              const impact = ray.at(best, new V());
              if (map.clear(chest(a), impact.clone().lerp(chest(a), 0.03))) {
                objects.breakWood(cover, 1);
                tell(cover.hp ? "Cover damaged" : "Cover broken");
                audio.play("wood");
              }
              shoot(a, impact.lerp(chest(a), 0.03), null);
            } else
              shoot(a, target ? chest(target) : ray.at(best, new V()), target);
          }
        } else {
          const brain = decide(a, players, map, radius, time);
          const { target, heading, facing, speed } = brain;
          const oldX = q.x,
            oldZ = q.z;
          a.g.rotation.y +=
            atan2(sin(facing - a.g.rotation.y), cos(facing - a.g.rotation.y)) *
            (1 - Math.exp(-dt * 10));
          const step = dt * speed * (map.height(q.x, q.z) < -0.15 ? 0.62 : 1);
          move(q, sin(heading) * step, cos(heading) * step);
          q.y = map.height(q.x, q.z);
          const anim = brain.motion;
          anim.travel(q.x - oldX, q.z - oldZ, dt, PI - a.g.rotation.y);
          anim.aim = target ? 1 : 0;
          a.pose(time, "fight", Math.min(1, anim.speed / 5), anim);
          if (target?.hp > 0 && q.distanceTo(target.p) < 44 && a.cool <= 0) {
            a.cool = 0.54 + random() * 0.48;
            const profile = a.brain;
            const distance = q.distanceTo(target.p);
            const hitChance = target === me
              ? 0.2 + profile.style * 0.08 + (profile.hunt ? 0.08 : 0)
              : 0.38 + profile.style * 0.07;
            const hit = random() < T.MathUtils.clamp(hitChance - distance * 0.0025, 0.12, 0.72);
            const end = chest(target);
            if (!hit) end.x += 2;
            shoot(a, end, hit ? target : null);
          }
          a.bar.position.copy(q);
          a.bar.position.y += 2.48;
          a.bar.quaternion.copy(cam.quaternion);
          a.bar.scale.x = Math.max(0.04, a.hp / 100) * 1.6;
          a.bar.visible = q.distanceTo(p) < 55;
        }
      }
      for (let i = traces.length - 1; i >= 0; i--)
        if (traces[i].expiry < time) {
          scene.remove(traces[i].line);
          traces.splice(i, 1);
        }
    }
    function drawMap() {
      ctx.fillStyle = "#207eb4";
      ctx.fillRect(0, 0, 210, 210);
      ctx.save();
      ctx.translate(105, 105);
      ctx.scale(0.74, 0.74);
      function circle(x, z, r, color, stroke = false) {
        ctx.beginPath();
        ctx.arc(x, z, r, 0, 2 * PI);
        if (stroke) {
          ctx.strokeStyle = color;
          ctx.lineWidth = 3;
          ctx.stroke();
        } else {
          ctx.fillStyle = color;
          ctx.fill();
        }
      }
      circle(0, 0, 140, "#6ca446");
      ctx.fillStyle = "#36d2ee";
      for (let z = -135; z < 135; z++)
        ctx.fillRect(map.river(z) - 4, z, 8, 1.5);
      ctx.fillStyle = "#e7c391";
      for (const x of [-64, 0, 64]) {
        ctx.fillRect(x - 3, -115, 6, 230);
        ctx.fillRect(-115, x - 3, 230, 6);
      }
      ctx.fillStyle = "#764636";
      for (const h of map.houses) ctx.fillRect(h.x - 5, h.z - 4, 10, 8);
      circle(0, 0, radius, "white", true);
      for (const a of players)
        if (a.hp > 0 && a.i && a.p.distanceTo(p) < 50)
          circle(a.p.x, a.p.z, 4, "#ff3838");
      for (const car of garage.cars)
        circle(car.g.position.x, car.g.position.z, 4.3, "#ffdb35");
      ctx.translate(p.x, p.z);
      ctx.rotate(yaw);
      ctx.fillStyle = "#ffed35";
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(8, 8);
      ctx.lineTo(0, 4);
      ctx.lineTo(-8, 8);
      ctx.fill();
      ctx.restore();
    }
    let previousHud = "",
      lastHud = null,
      nextRadar = 0;
    renderer.setAnimationLoop(() => {
      const now = performance.now(),
        dt = Math.min(0.08, (now - last) / 1000);
      last = now;
      if (input.paused) {
        audio.pause();
        mouse = input.fire = input.tap = false;
        lookTouch = input.axis = null;
        input.pan = input.tilt = 0;
        input.jump = input.brake = input.drive = input.field = false;
        keys.clear();
        return;
      }
      elapsed += dt;
      if (reloadUntil && time >= reloadUntil) {
        const needed = 30 - ammo;
        const loaded = Math.min(needed, reserve);
        ammo += loaded;
        reserve -= loaded;
        reloadUntil = 0;
        tell("Reloaded");
      }
      recoil = Math.max(0, recoil - dt * .18);
      if (ended) {
        elimination(dt);
        outcomeAge += dt;
        endStep?.(outcomeAge);
        renderer.render(scene, cam);
        if (outcomeAge >= 2.25) finish(outcome);
        return;
      }
      map.update(elapsed, dt);
      objects.update(dt);
      const indoors =
        map.houses.some(
          (h) => Math.abs(p.x - h.x) < 5 && Math.abs(p.z - h.z) < 4,
        ) && p.y < 4;
      weather = climateStep(time, dt, p, indoors);
      map.visibility = 1 - weather.wet * 0.22;

      fx.update(dt);
      elimination(dt);
      audio.update(
        phase,
        Math.max(0, 1 - Math.abs(p.x - map.river(p.z)) / 15),
        Math.max(0, p.y - jumpHeight),
        elapsed,
        weather.wet * (indoors ? 0.24 : 1),
        garage.active?.speed,
      );
      yaw += (input.pan || 0) * 0.006;
      pitch = T.MathUtils.clamp(pitch - (input.tilt || 0) * 0.004, -0.73, 0.43);
      input.pan = input.tilt = 0;
      const axis = { ...direction(keys, input.axis) };
      const startX = p.x,
        startZ = p.z;
      if (input.drive && phase === "fight" && !jumpHeight) {
        const was = garage.active;
        const now = garage.toggle(p);
        if (now && was) tell("Exit blocked");
        else if (now || was) {
          motion.vx = motion.vz = motion.speed = 0;
          me.stance = "stand";
          pitch = -0.08;
          tone(now ? 310 : 410);
          if (now) document.exitPointerLock?.();
        }
      }
      input.drive = false;
      if (garage.active) {
        garage.drive(
          dt,
          axis,
          p,
          weather.wet,
          keys.has("Space") || input.brake,
        );
        yaw = garage.active.yaw;
        input.stance = null;
      } else if (phase === "flight") {
        p.z -= dt * 17;
        ship.position.copy(p);
        ship.rotation.z = 0.05 * sin(elapsed);
        if (input.jump || p.z < -90) {
          phase = "fall";
          audio.play("jump");
        }
      } else {
        const air = phase !== "fight";
        if (input.stance && !air && !jumpHeight)
          me.stance = me.stance === input.stance ? "stand" : input.stance;
        input.stance = null;
        for (const key of ["prone", "crouch"])
          motion[key] = T.MathUtils.damp(
            motion[key],
            me.stance === key ? 1 : 0,
            11,
            dt,
          );
        motion.aim = T.MathUtils.damp(
          motion.aim,
          time < aimUntil || mouse || input.fire || input.tap ? 1 : 0,
          16,
          dt,
        );
        const forwardRise =
          map.height(p.x + sin(yaw) * 0.52, p.z - cos(yaw) * 0.52) -
          map.height(p.x - sin(yaw) * 0.52, p.z + cos(yaw) * 0.52);
        motion.slope = T.MathUtils.damp(
          motion.slope || 0,
          air ? 0 : forwardRise,
          10,
          dt,
        );
        const uphill = Math.max(
          0,
          map.height(
            p.x + axis.x * cos(yaw) - axis.z * sin(yaw),
            p.z + axis.x * sin(yaw) + axis.z * cos(yaw),
          ) - map.height(p.x, p.z),
        );
        const pace = (air
          ? 1
          : ((me.stance === "crouch"
              ? 0.48
              : me.stance === "prone"
                ? 0.23
                : me.bag.boots
                  ? 1.14
                  : 1) *
              (map.height(p.x, p.z) < -0.15 ? 0.56 : 1)) /
            (1 + uphill * 0.48)) * (ads ? 0.72 : 1);
        if (me.stance !== "stand") axis.sprint = false;
        const [mx, mz] = motion.step(
          dt,
          yaw,
          { ...axis, x: axis.x * pace, z: axis.z * pace },
          air,
        );

        move(p, mx, mz, air);
        if (!air) motion.travel(p.x - startX, p.z - startZ, dt, yaw);
        if (phase !== "fight") {
          const ground = map.height(p.x, p.z);
          if (p.y < 7) {
            const roof = map.houses.find(
              (h) => Math.abs(h.x - p.x) < 5.5 && Math.abs(h.z - p.z) < 4.5,
            );
            if (roof) p.z = roof.z + (p.z >= roof.z ? 5 : -5);
          }
          p.y = Math.max(ground, p.y - dt * (phase === "fall" ? 18 : 5.8));
          if (p.y < 28 && phase === "fall") {
            phase = "glide";
            audio.play("canopy");
          }
          if (p.y < 6 && map.blocked(p.x, p.z)) {
            const w = map.walls.find(
              (w) =>
                p.x > w.min.x - 0.46 &&
                p.x < w.max.x + 0.46 &&
                p.z > w.min.z - 0.46 &&
                p.z < w.max.z + 0.46,
            );
            if (w)
              p.z =
                p.z < (w.min.z + w.max.z) / 2 ? w.min.z - 0.55 : w.max.z + 0.55;
          }
          if (p.y <= ground) {
            phase = "fight";
            motion.impact = 1;
            pitch = -0.045;
            tone(340);
          }
        }
      }
      me.g.rotation.order = "YXZ";
      me.g.rotation.y = PI - yaw;
      me.g.rotation.x = phase === "fall" ? 1.35 : 0;
      me.g.rotation.z = phase === "glide" ? motion.vx * 0.014 : 0;
      wing.position.copy(p);
      wing.rotation.y = -yaw;
      wing.visible = phase === "glide";
      ship.visible = phase === "flight";
      me.g.visible = !ship.visible && !garage.active;
      me.bar.visible = false;
      if (phase === "fight") combat(dt);
      else positionCamera();
      input.jump = false;
      me.pose(elapsed, phase, Math.min(1, motion.speed / 6), motion);
      wing.rotation.z = me.g.rotation.z;
      for (const a of players) {
        if (phase !== "fight") a.bar.visible = false;
      }
      const kills = log.filter((e) => e.killer === callsigns[0]).length;
      const alive = players.filter((a) => a.hp > 0).length;
      if (me.hp <= 0 || alive === 1) {
        ended = true;
        outcome = award({
          finalEvent:
            log.find((e) => e.victim === callsigns[0]) || log.at(-1),
          history: log,
          rank: me.hp > 0 ? 1 : Math.max(alive + 1, 2),
          kills,
          time: Math.floor(time),
        });
        endStep = endCamera(cam, me, map, me.hp > 0);
        if (lastHud) {
          set({ ...lastHud, hp: 0, dead: me.hp <= 0, alive: me.hp > 0 ? alive : 0 });
        }
        return;
      }
      if (elapsed >= nextRadar) {
        drawMap();
        nextRadar = elapsed + 0.05;
      }
      const hud = {
        feed: log.filter((e) => time - e.time < 6).slice(-4),
        climate: weather.label,
        drive: !!garage.active,
        canDrive: phase === "fight" && !!garage.nearby(p),
        speed: Math.round(Math.abs(garage.active?.speed || 0) * 3.6),
        cooldown: Math.max(0, Math.ceil(recharge - time)),
        protected: field.visible,
        phase,
        alive,
        kills,
        height: phase === "fight" ? 0 : Math.ceil(p.y),
        stance: me.stance,
        bag: { ...me.bag },
        hit:
          time < hitUntil && victim
            ? {
                name: callsigns[victim.i],
                hp: Math.ceil(victim.hp),
                armor: victim.armor,
              }
            : null,
        hp: Math.ceil(me.hp),
        damaged: time < damageUntil,
        damageDirection: time < damageUntil ? damageDirection : null,
        ammo,
        reserve,
        reload: reloadUntil > time ? Math.ceil(reloadUntil - time) : 0,
        aiming: ads || !!mouse || !!input.fire,
        hitDamage: time < hitUntil ? hitDamage : 0,
        outsideZone: hypot(p.x, p.z) > radius,
        armor: me.armor,
        radius: Math.ceil(radius),
        notice: until > time ? notice : "",
        kill: time < killUntil ? killedName : "",
      };
      const snapshot = JSON.stringify(hud);
      if (snapshot !== previousHud) {
        lastHud = hud;
        set(hud);
        previousHud = snapshot;
      }
      sun.target.position.set(p.x, 0, p.z);

      renderer.render(scene, cam);
    });
    return release;
  } catch (error) {
    release();
    throw error;
  }
}
