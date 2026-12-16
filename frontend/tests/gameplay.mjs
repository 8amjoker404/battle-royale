import assert from "node:assert/strict";
import * as T from "three";
import {
  inventory,
  collect,
  consumeItem,
  damage,
  playerDamage,
} from "../src/game/equipment.js";
import { island } from "../src/game/island.js";
import { avatar } from "../src/game/models.js";
const actor = { hp: 100, armor: 0, bag: inventory() };
for (const expected of [86, 72, 58, 44, 30, 16, 2, 0]) {
  damage(actor, playerDamage);
  assert.equal(actor.hp, expected);
}
actor.hp = 62;
assert(collect(actor.bag, "med"));
assert(consumeItem(actor, "med"));
assert.equal(actor.hp, 100);
assert.equal(actor.bag.med, 0);
collect(actor.bag, "shield");
consumeItem(actor, "shield");
damage(actor, 14);
assert.equal(actor.hp, 100);
assert.equal(actor.armor, 11);
damage(actor, 14);
assert.equal(actor.hp, 97);
assert.equal(actor.armor, 0);
for (let i = 0; i < 4; i++) assert(collect(actor.bag, "med"));
assert(!collect(actor.bag, "med"));
assert(collect(actor.bag, "pack"));
assert(collect(actor.bag, "med"));
const scene = new T.Scene(),
  map = island(scene);
for (const { x, z } of map.houses) {
  for (let dz = -6; dz <= 6; dz += 0.25) {
    assert(!map.blocked(x, z + dz));
    assert(
      Math.abs(map.height(x, z + dz)) < 0.1,
      "flat doorway " + x + " " + z,
    );
  }
  assert(map.blocked(x + 4.85, z));
  assert(!map.clear(new T.Vector3(x, 1, z), new T.Vector3(x + 7, 1, z)));
  assert(map.clear(new T.Vector3(x, 1, z), new T.Vector3(x, 1, z + 6)));
}
assert(map.height(-32, 32) > 4);
assert(map.height(map.river(36), 36) < 0);
assert.equal(map.height(map.river(64), 64), 0);
for (const female of [true, false]) {
  const model = avatar(scene, { female, hair: 0, body: 0, legs: 0 });
  assert.equal(model.mesh.skeleton.bones.length, 23);
  for (const [prone, crouch] of [
    [0, 0],
    [1, 0],
    [0, 1],
  ]) {
    model.pose(3, "fight", 0, { prone, crouch });
    model.g.updateMatrixWorld(true);
    model.mesh.computeBoundingBox();
    const { min, max } = model.mesh.boundingBox;
    console.log({ prone, crouch, top: max.y, bottom: min.y });
    assert(max.y < (prone ? 1 : crouch ? 2 : 2.5));
  }
}
