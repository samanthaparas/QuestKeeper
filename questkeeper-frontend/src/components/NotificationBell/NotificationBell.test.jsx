import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import NotificationBell from "./NotificationBell";
import * as store from "../../utils/notificationStore";
import { installFakeStorage } from "../../test/fakeStorage";

vi.mock("../../utils/notificationStore", () => ({
  listReactionNotices: vi.fn(),
  subscribeToReactions: vi.fn(() => () => {}),
}));

const NOTICES = [
  { key: "b", kind: "message", who: "DM", emoji: "😂", text: "I lick the door", tableId: "t1", createdAt: "2026-12-07T21:00:00Z" },
  { key: "a", kind: "note", who: "Ash", emoji: "❤️", text: "We found the map!", tableId: "t1", createdAt: "2026-12-07T20:00:00Z" },
];

function renderBell() {
  return render(
    <MemoryRouter>
      <NotificationBell userId="me" />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  installFakeStorage();
  vi.clearAllMocks();
  store.listReactionNotices.mockResolvedValue(NOTICES);
});

describe("NotificationBell", () => {
  it("counts new reactions, lists them, and doesn't count them again", async () => {
    const view = renderBell();
    await userEvent.click(await screen.findByRole("button", { name: "Reactions, 2 new" }));

    expect(screen.getByRole("link", { name: /Ash reacted ❤️ to your note/ })).toHaveAttribute("href", "/games/t1");
    expect(screen.getByText(/to your message/)).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("region", { name: "Reactions to you" })).not.toBeInTheDocument();

    view.unmount();
    renderBell();
    expect(await screen.findByRole("button", { name: "Reactions" })).toBeInTheDocument();
  });

  it("stays out of the way when nobody has reacted", async () => {
    store.listReactionNotices.mockResolvedValue([]);
    renderBell();
    await vi.waitFor(() => expect(store.listReactionNotices).toHaveBeenCalled());
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
