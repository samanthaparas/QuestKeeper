// The DM's item generator: picking a list of magic items that suit the party's
// level, and writing one up for a player. Only the open-licensed catalog is
// used, so every item comes with its real description.
import { rollItem } from "./loot";

export const LIST_SIZE = 10;
// The longest message the database accepts.
const MESSAGE_MAX = 2000;
// Keeps a gift well inside the database's size limit.
const DESCRIPTION_MAX = 6000;

// Up to ten different items. use: "Healing", "Defense"... or "" for anything.
export function rollItemList({ level, catalog, use = "", consumablesOnly = false, random = Math.random }) {
  let pool = use ? catalog.filter((item) => (item.usefulFor ?? []).includes(use)) : catalog;
  const picks = [];
  while (picks.length < LIST_SIZE) {
    const pick = rollItem({ level, catalog: pool, consumablesOnly, random });
    if (!pick) break;
    picks.push(pick);
    pool = pool.filter((item) => item.index !== pick.item.index);
  }
  return picks;
}

// The catalog's text has markdown in it; messages and sheets show plain text.
function plain(text) {
  return String(text ?? "")
    .replace(/\*\*|^#+\s*/gm, "")
    .replace(/(^|\W)_([^_\n]+)_(?=\W|$)/g, "$1$2")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// The name and text to show for a rolled item. Items sold in versions (+1, +2,
// +3) use the version matching the rolled rarity.
export function describeItem(item, rarity, detail) {
  const version = detail?.versionDetails?.find((entry) => entry.rarity === rarity);
  return {
    name: version?.name ?? item.name,
    text: plain(version?.desc ?? detail?.desc ?? detail?.versionDetails?.[0]?.desc),
  };
}

// The first sentence or two: what it does, at a glance.
export function shortSummary(text) {
  const first = text.split("\n").find((line) => line.trim()) ?? "";
  const sentences = first.match(/[^.!?]+[.!?]+/g);
  const summary = (sentences ? sentences.slice(0, 2).join("") : first).trim();
  return summary.length > 220 ? `${summary.slice(0, 217).trim()}...` : summary;
}

const cut = (text, max) => (text.length > max ? `${text.slice(0, max - 3).trim()}...` : text);

// The message a player gets. given: it's also waiting in their gift box.
export function itemMessage({ item, rarity, name, text, quantity, given }) {
  const head = `${given ? "You've received" : "An item for you to look at"}: ${
    quantity > 1 ? `${quantity} × ` : ""
  }${name} (${rarity}${item.attunement ? ", needs attunement" : ""})\nGood for: ${(item.usefulFor ?? []).join(", ")}`;
  const foot = given ? "\n\nTake it from the top of your Inventory tab." : "";
  return `${head}\n\n${cut(text, MESSAGE_MAX - head.length - foot.length - 2)}${foot}`;
}

// What lands in the player's Inventory, using the sheet's own fields.
export function itemForInventory({ item, rarity, name, text, quantity }) {
  return {
    name,
    quantity,
    description: cut(text, DESCRIPTION_MAX),
    ...(item.consumable ? { category: "consumables" } : {}),
    isMagic: true,
    rarity: rarity === "Very Rare" ? "Very rare" : rarity,
    itemType: item.type === "Wondrous Item" ? "Wondrous item" : item.type,
    ...(item.attunement ? { requiresAttunement: true } : {}),
  };
}
