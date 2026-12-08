import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import TabFind from "./TabFind";
import EditableItemList from "../EditableItemList/EditableItemList";
import RollHistory from "../RollHistory/RollHistory";

const ITEMS = [
  { id: "1", name: "Healing Potion" },
  { id: "2", name: "Rope" },
];

function renderList(label = "Find an item by name") {
  return render(
    <TabFind label={label}>
      <EditableItemList
        title="Inventory"
        items={ITEMS}
        getItemId={(item) => item.id}
        fields={[{ key: "name", label: "Name" }]}
        addButtonLabel="Add item"
        emptyText="Nothing yet."
        onAdd={vi.fn()}
        onUpdate={vi.fn()}
        onRemove={vi.fn()}
      />
    </TabFind>,
  );
}

const type = (text) => fireEvent.change(screen.getByRole("searchbox"), { target: { value: text } });

describe("TabFind", () => {
  it("narrows a list by name, whatever the capitals", () => {
    renderList();
    type(" potion ");
    expect(screen.getByText("Healing Potion")).toBeInTheDocument();
    expect(screen.queryByText("Rope")).not.toBeInTheDocument();
    type("");
    expect(screen.getByText("Rope")).toBeInTheDocument();
  });

  it("says so when nothing on the list matches", () => {
    renderList();
    type("dragon");
    expect(screen.getByText(/No match for “dragon” in Inventory/)).toBeInTheDocument();
  });

  it("has no box on a tab with nothing to search", () => {
    renderList(null);
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    expect(screen.getByText("Rope")).toBeInTheDocument();
  });

  it("narrows the roll history too", () => {
    const roll = (id, label) => ({ id, label, at: Date.now(), kind: "check", total: 10, detail: "d20" });
    render(
      <TabFind label="Find a roll by name">
        <RollHistory history={[roll(1, "Stealth check"), roll(2, "Longbow attack")]} onClear={vi.fn()} />
      </TabFind>,
    );
    type("long");
    expect(screen.getByText("Longbow attack")).toBeInTheDocument();
    expect(screen.queryByText("Stealth check")).not.toBeInTheDocument();
  });
});
