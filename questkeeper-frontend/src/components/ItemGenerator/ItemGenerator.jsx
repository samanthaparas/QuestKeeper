// The DM's item generator, on the Prep tab: ten magic items suited to the
// party's level, each with what it's good for, what it does and a quantity.
// "Give it" puts the item in a player's gift box and messages them about it;
// "Just tell them" only sends the message. Players never see the list.
import { useEffect, useState } from "react";
import Button from "../Button/Button";
import { getMagicItemCatalog, getMagicItemCatalogEntry } from "../../utils/api";
import { dmGiveItem, listGiftReceivers } from "../../utils/giftStore";
import { describeItem, itemForInventory, itemMessage, rollItemList, shortSummary } from "../../utils/itemIdeas";
import { USES } from "../../utils/magicItemFilters";
import { sendMessage, startConversation } from "../../utils/messageStore";
import "./ItemGenerator.css";

const roundedAverage = (levels) =>
  levels.length === 0 ? 3 : Math.round(levels.reduce((sum, level) => sum + level, 0) / levels.length);

// One item on the list, with its own quantity, receiver and send buttons.
function ItemCard({ pick, tableId, players }) {
  const { item, rarity } = pick;
  const [detail, setDetail] = useState(null); // null: loading; false: couldn't
  const [quantity, setQuantity] = useState("1");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let current = true;
    getMagicItemCatalogEntry(item.index)
      .then((entry) => current && setDetail(entry))
      .catch(() => current && setDetail(false));
    return () => {
      current = false;
    };
  }, [item.index]);

  const { name, text } = describeItem(item, rarity, detail);
  const player = players.find((person) => person.userId === to) ?? (players.length === 1 ? players[0] : null);
  const ready = Boolean(player) && detail && !busy;

  async function send(give) {
    const details = { item, rarity, name, text, quantity: Math.max(1, Math.floor(Number(quantity) || 1)) };
    setBusy(true);
    setStatus("");
    let given = false;
    try {
      if (give) {
        await dmGiveItem(tableId, player.userId, itemForInventory(details));
        given = true;
      }
      const conversation = await startConversation(tableId, { userIds: [player.userId] });
      await sendMessage(conversation, { body: itemMessage({ ...details, given: give }) });
      setStatus(give ? `Given to ${player.name}, with a message.` : `Sent to ${player.name}.`);
    } catch (failure) {
      setStatus(
        given
          ? `Given to ${player.name}, but the message didn't send.`
          : (failure?.message ?? "That didn't work. Try again in a moment."),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="item-generator__card">
      <h4 className="item-generator__name">{name}</h4>
      <p className="item-generator__meta">
        {rarity} · {item.type}
        {item.attunement ? " · needs attunement" : ""}
        {item.consumable ? " · used up" : ""}
      </p>
      <p className="item-generator__good">
        <strong>Good for:</strong> {(item.usefulFor ?? []).join(", ")}
      </p>
      {detail === null && <p className="item-generator__meta">Loading what it does...</p>}
      {detail === false && <p className="item-generator__meta">Couldn&apos;t load its description.</p>}
      {text && (
        <>
          <p className="item-generator__summary">{shortSummary(text)}</p>
          <details className="item-generator__full">
            <summary>Full description</summary>
            <p>{text}</p>
          </details>
        </>
      )}
      <div className="item-generator__send">
        <label>
          Quantity
          <input
            type="number"
            min="1"
            max="99"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
        </label>
        {players.length > 0 && (
          <>
            <label>
              Send to
              <select value={player?.userId ?? ""} onChange={(event) => setTo(event.target.value)}>
                <option value="">Pick a player</option>
                {players.map((person) => (
                  <option key={person.userId} value={person.userId}>
                    {person.name}
                  </option>
                ))}
              </select>
            </label>
            <Button type="button" disabled={!ready} onClick={() => send(true)}>
              Give it
            </Button>
            <Button type="button" variant="secondary" disabled={!ready} onClick={() => send(false)}>
              Just tell them
            </Button>
          </>
        )}
      </div>
      <p className="item-generator__status" role="status">
        {status}
      </p>
    </li>
  );
}

function ItemGenerator({ tableId, userId, levels = [] }) {
  const [catalog, setCatalog] = useState(null);
  const [players, setPlayers] = useState([]);
  const [level, setLevel] = useState(() => roundedAverage(levels));
  const [use, setUse] = useState("");
  const [consumablesOnly, setConsumablesOnly] = useState(false);
  const [list, setList] = useState(null);
  const [error, setError] = useState("");

  // Opening the panel looks up who is seated, so newcomers are on the list.
  function handleToggle(event) {
    if (!event.currentTarget.open) return;
    listGiftReceivers(tableId, userId)
      .then(setPlayers)
      .catch(() => setPlayers([]));
  }

  async function make() {
    setError("");
    try {
      const items = catalog ?? (await getMagicItemCatalog());
      setCatalog(items);
      // The number makes a fresh set of cards, even for an item rolled before.
      setList((previous) => ({
        number: (previous?.number ?? 0) + 1,
        picks: rollItemList({ level, catalog: items, use, consumablesOnly }),
      }));
    } catch {
      setError("Couldn't load the magic item list. Try again in a moment.");
    }
  }

  return (
    <details className="item-generator" onToggle={handleToggle}>
      <summary className="item-generator__title">Item generator</summary>
      <p className="item-generator__meta">
        Ten magic items that suit your party&apos;s level. Players only see what you send them.
      </p>
      <div className="item-generator__setup">
        <label>
          Party level
          <input
            type="number"
            min="1"
            max="20"
            value={level}
            onChange={(event) => setLevel(Math.max(1, Math.min(20, Number(event.target.value) || 1)))}
          />
        </label>
        <label>
          Good for
          <select value={use} onChange={(event) => setUse(event.target.value)}>
            <option value="">Anything</option>
            {USES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="item-generator__check">
          <input
            type="checkbox"
            checked={consumablesOnly}
            onChange={(event) => setConsumablesOnly(event.target.checked)}
          />
          One-use items only
        </label>
        <Button type="button" onClick={make}>
          {list ? "Make a new list" : "Make a list of 10"}
        </Button>
      </div>
      {error && (
        <p className="item-generator__error" role="alert">
          {error}
        </p>
      )}
      {list && players.length === 0 && (
        <p className="item-generator__meta">Once players join your table, you can send items to them here.</p>
      )}
      {list?.picks.length === 0 && <p className="item-generator__meta">Nothing fits that. Try a wider choice.</p>}
      {list && list.picks.length > 0 && (
        <ol className="item-generator__list">
          {list.picks.map((pick) => (
            <ItemCard key={`${list.number}-${pick.item.index}`} pick={pick} tableId={tableId} players={players} />
          ))}
        </ol>
      )}
    </details>
  );
}

export default ItemGenerator;
