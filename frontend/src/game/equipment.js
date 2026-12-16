export const items = {
  med: { name: "Med kit", color: "#3af59e", limit: 4 },
  shield: { name: "Shield", color: "#43cfff", limit: 3 },
  boots: { name: "Trail boots", color: "#ffb12e", limit: 1 },
  pack: { name: "Field pack", color: "#cc82ff", limit: 1 },
};
export function inventory() {
  return { med: 0, shield: 0, boots: 0, pack: 0 };
}
export function collect(bag, key) {
  const limit = items[key].limit + (bag.pack && items[key].limit > 1 ? 2 : 0);
  if (bag[key] >= limit) return false;
  bag[key]++;
  return true;
}
export function consumeItem(player, key) {
  if (!player.bag[key] || player.hp <= 0) return false;
  if (key === "med" && player.hp < 100)
    player.hp = Math.min(100, player.hp + 40);
  else if (key === "shield" && player.armor < 50)
    player.armor = Math.min(50, player.armor + 25);
  else return false;
  player.bag[key]--;
  return true;
}
export function damage(player, amount) {
  const absorbed = Math.min(player.armor, amount);
  player.armor -= absorbed;
  player.hp = Math.max(0, player.hp - amount + absorbed);
}
export const playerDamage = 14;
