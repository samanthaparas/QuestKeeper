import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ItemGenerator from "./ItemGenerator";
import { getMagicItemCatalog, getMagicItemCatalogEntry } from "../../utils/api";
import { dmGiveItem, listGiftReceivers } from "../../utils/giftStore";
import { sendMessage, startConversation } from "../../utils/messageStore";
import { itemMessage, rollItemList } from "../../utils/itemIdeas";

vi.mock("../../utils/api", () => ({ getMagicItemCatalog: vi.fn(), getMagicItemCatalogEntry: vi.fn() }));
vi.mock("../../utils/giftStore", () => ({ dmGiveItem: vi.fn(), listGiftReceivers: vi.fn() }));
vi.mock("../../utils/messageStore", () => ({ sendMessage: vi.fn(), startConversation: vi.fn() }));

const item = (number) => ({
  index: `mi_${number}`,
  name: `Item ${number}`,
  type: "Potion",
  rarities: ["Common"],
  usefulFor: ["Healing"],
  consumable: true,
});

beforeEach(() => {
  vi.clearAllMocks();
  getMagicItemCatalog.mockResolvedValue([item(1)]);
  getMagicItemCatalogEntry.mockResolvedValue({ desc: "You regain **2d4 + 2** hit points." });
  listGiftReceivers.mockResolvedValue([{ userId: "p1", name: "Rowan" }]);
  startConversation.mockResolvedValue("c1");
  sendMessage.mockResolvedValue();
  dmGiveItem.mockResolvedValue("g1");
});

async function makeList() {
  const view = render(<ItemGenerator tableId="t1" userId="dm" levels={[3]} />);
  const panel = view.container.querySelector("details");
  panel.open = true;
  fireEvent(panel, new Event("toggle"));
  fireEvent.click(screen.getByRole("button", { name: "Make a list of 10" }));
  await screen.findByRole("heading", { name: "Item 1" });
  await waitFor(() => expect(screen.getByRole("button", { name: "Give it" })).toBeEnabled());
}

describe("ItemGenerator", () => {
  it("gives an item to a player and tells them about it", async () => {
    await makeList();
    fireEvent.change(screen.getByLabelText("Quantity"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "Give it" }));
    await screen.findByText("Given to Rowan, with a message.");
    expect(dmGiveItem).toHaveBeenCalledWith(
      "t1",
      "p1",
      expect.objectContaining({ name: "Item 1", quantity: 2, description: "You regain 2d4 + 2 hit points." }),
    );
    expect(startConversation).toHaveBeenCalledWith("t1", { userIds: ["p1"] });
    expect(sendMessage.mock.calls[0][1].body).toContain("You've received: 2 × Item 1 (Common)");
  });

  it("can only tell a player, without giving anything", async () => {
    await makeList();
    fireEvent.click(screen.getByRole("button", { name: "Just tell them" }));
    await screen.findByText("Sent to Rowan.");
    expect(dmGiveItem).not.toHaveBeenCalled();
  });

  it("lists ten different items", () => {
    const catalog = Array.from({ length: 30 }, (_, number) => item(number));
    const picks = rollItemList({ level: 3, catalog });
    expect(new Set(picks.map((pick) => pick.item.index)).size).toBe(10);
  });

  it("keeps a long description inside the message limit", () => {
    const body = itemMessage({
      item: item(1),
      rarity: "Common",
      name: "Item 1",
      text: "word ".repeat(1000),
      quantity: 1,
      given: true,
    });
    expect(body.length).toBeLessThanOrEqual(2000);
    expect(body).toContain("Inventory tab");
  });
});
