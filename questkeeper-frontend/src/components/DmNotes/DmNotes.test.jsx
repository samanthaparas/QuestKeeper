import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import DmNotes from "./DmNotes";
import { installFakeStorage } from "../../test/fakeStorage";
import { listDmNotes, listMyWriting, saveDmNote, setDmNotePinned } from "../../utils/dmNotesStore";

vi.mock("../../utils/dmNotesStore", () => ({
  NOTE_TITLE_MAX: 120,
  NOTE_BODY_MAX: 20000,
  NOTE_CATEGORIES: [
    { key: "npcs", label: "NPCs" },
    { key: "places", label: "Places" },
    { key: "other", label: "Other" },
  ],
  listDmNotes: vi.fn(),
  listMyWriting: vi.fn(),
  saveDmNote: vi.fn(),
  setDmNotePinned: vi.fn(),
  deleteDmNote: vi.fn(),
}));

const note = (id, category, title, body, pinned = false) => ({
  id,
  category,
  title,
  body,
  pinned,
  updated_at: "2026-12-01T10:00:00Z",
});

beforeEach(() => {
  vi.clearAllMocks();
  installFakeStorage();
  listDmNotes.mockResolvedValue([
    note("1", "npcs", "Mira the innkeeper", "Owes the thieves money."),
    note("2", "places", "Sunken chapel", "Flooded crypt.", true),
  ]);
  saveDmNote.mockResolvedValue();
  setDmNotePinned.mockResolvedValue();
  listMyWriting.mockResolvedValue({
    failed: [],
    journal: [{ id: "j1", body: "The bridge collapsed.", session_number: 3, created_at: "2026-10-01T10:00:00Z" }],
    recaps: [],
    handouts: [{ id: "h1", title: "Wanted poster", body: "50 gold for the fox.", created_at: "2026-11-01T10:00:00Z" }],
    messages: [{ id: "m1", body: "You smell smoke.", created_at: "2026-09-01T10:00:00Z" }],
  });
});

const search = (text) => fireEvent.change(screen.getByRole("searchbox"), { target: { value: text } });

describe("DmNotes", () => {
  it("files notes under their category, with pinned ones first", async () => {
    render(<DmNotes tableId="t1" userId="dm" />);
    await screen.findByText("Mira the innkeeper");
    expect(screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual([
      "📌 Pinned",
      "NPCs",
    ]);
  });

  it("searches titles and the words inside", async () => {
    render(<DmNotes tableId="t1" userId="dm" />);
    await screen.findByText("Mira the innkeeper");
    search("thieves");
    expect(screen.getByText("Mira the innkeeper")).toBeInTheDocument();
    expect(screen.queryByText("Sunken chapel")).not.toBeInTheDocument();
  });

  it("saves a new note", async () => {
    render(<DmNotes tableId="t1" userId="dm" />);
    fireEvent.click(screen.getByRole("button", { name: "+ New note" }));
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "The fox" } });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    await waitFor(() =>
      expect(saveDmNote).toHaveBeenCalledWith("t1", { id: null, category: "other", title: "The fox", body: "" }),
    );
  });

  it("keeps a half-written note when the tab is left and reopened", () => {
    const first = render(<DmNotes tableId="t1" userId="dm" />);
    fireEvent.click(screen.getByRole("button", { name: "+ New note" }));
    fireEvent.change(screen.getByLabelText("Note"), { target: { value: "Half an idea" } });
    first.unmount();
    render(<DmNotes tableId="t1" userId="dm" />);
    expect(screen.getByLabelText("Note")).toHaveValue("Half an idea");
  });

  it("looks through everything the DM has written, newest first", async () => {
    render(<DmNotes tableId="t1" userId="dm" />);
    fireEvent.click(screen.getByRole("button", { name: "Everything I've written" }));
    await screen.findByText("5 things, newest first");
    expect(listMyWriting).toHaveBeenCalledWith("t1", "dm");
    search("smoke");
    expect(screen.getByText("You smell smoke.")).toBeInTheDocument();
    expect(screen.queryByText("The bridge collapsed.")).not.toBeInTheDocument();
  });
});
