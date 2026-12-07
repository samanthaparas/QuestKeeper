import { describe, it, expect, vi, afterEach } from "vitest";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import CharacterSheetPage from "./CharacterSheetPage";
import { RETRY_DELAYS } from "../../hooks/useSrdEquipmentLookup";
import { getCharacter, saveCharacter } from "../../utils/characterStore";
import { dealDamage, listCharacterTables, setCompanionHp } from "../../utils/tableStore";
import { getEquipment, getEquipmentDetails } from "../../utils/api";
import { addCompanion, createCharacterSheet } from "../../utils/characterSheet";
import { installFakeStorage } from "../../test/fakeStorage";
import { writeSheetCache } from "../../utils/sheetCache";

// --- Fakes for everything that would talk to the network ---
vi.mock("../../utils/supabaseClient", () => ({ supabase: {} }));

// jsdom has no <dialog> pop-up support; open and close just flip the flag.
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true;
};
HTMLDialogElement.prototype.close = function close() {
  this.open = false;
};

vi.mock("../../utils/characterStore", () => ({
  getCharacter: vi.fn(),
  saveCharacter: vi.fn().mockResolvedValue({}),
}));

// Combat turns come from Supabase and have their own tests; no fight here.
// No fight unless a test sets one (fakeTurn.value).
const fakeTurn = vi.hoisted(() => ({ value: null }));
vi.mock("../../hooks/useTableTurn", () => ({ useTableTurn: () => fakeTurn.value }));

// The banner's Apply button asks the database how much damage there is; here
// it is always 2.
vi.mock("../../utils/tableStore", async (importOriginal) => ({
  ...(await importOriginal()),
  resolveDamageRequest: vi.fn().mockResolvedValue(2),
  dealDamage: vi.fn().mockResolvedValue(undefined),
  listCharacterTables: vi.fn().mockResolvedValue([]),
  setCompanionHp: vi.fn().mockResolvedValue(undefined),
}));

// The table's handouts and journal have their own tests; stand-ins here.
vi.mock("../../components/TableHandouts/TableHandouts", () => ({
  default: () => <p>Table handouts</p>,
}));
vi.mock("../../components/TableJournal/TableJournal", () => ({
  default: () => <p>Table journal</p>,
}));

// The personal journal's notes live in Supabase; none here.
vi.mock("../../utils/characterJournalStore", () => ({
  listPersonalNotes: vi.fn().mockResolvedValue([]),
  addPersonalNote: vi.fn().mockResolvedValue({}),
  updatePersonalNote: vi.fn().mockResolvedValue(undefined),
  deletePersonalNote: vi.fn().mockResolvedValue(undefined),
  markNoteShared: vi.fn().mockResolvedValue(undefined),
}));

// The player's homebrew: none unless a test puts some in.
const fakeHomebrew = vi.hoisted(() => ({ list: [] }));
vi.mock("../../utils/homebrewCache", () => ({
  loadHomebrew: () => Promise.resolve(fakeHomebrew.list),
}));

vi.mock("../../context/useAuth", () => ({
  useAuth: () => ({ user: { id: "user-1" } }),
}));

vi.mock("../../utils/api", async (importOriginal) => ({
  ...(await importOriginal()),
  getWeapons: vi.fn().mockResolvedValue([]),
  getEquipment: vi.fn().mockResolvedValue([]),
  getEquipmentDetails: vi.fn().mockResolvedValue(null),
  getMagicItems: vi.fn().mockResolvedValue([]),
  // Level-up look-ups: no feats or features in these tests.
  getFeats: vi.fn().mockResolvedValue([]),
  getClassFeatures: vi.fn().mockResolvedValue([]),
  getSubclassFeatures: vi.fn().mockResolvedValue([]),
  getRaceTraits: vi.fn().mockResolvedValue([]),
  getSubraceTraits: vi.fn().mockResolvedValue([]),
}));

function makeSheet(overrides = {}) {
  return createCharacterSheet({
    name: "Test Rogue",
    level: 3,
    ...overrides,
  });
}

function renderSheet(sheet) {
  getCharacter.mockResolvedValue(sheet);

  return render(
    <MemoryRouter initialEntries={[`/characters/${sheet.id}`]}>
      <Routes>
        <Route path="/characters/:id" element={<CharacterSheetPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("CharacterSheetPage", () => {
  it("links to the printable version of the sheet", async () => {
    const sheet = makeSheet();
    renderSheet(sheet);
    const link = await screen.findByRole("link", { name: /Print or PDF/ });
    expect(link).toHaveAttribute("href", `/characters/${sheet.id}/print`);
  });

  it("loads the character and shows their name", async () => {
    renderSheet(makeSheet());

    expect(
      await screen.findByRole("heading", { name: "Test Rogue" }),
    ).toBeInTheDocument();
  });

  it("offers to join a table, with this character already picked", async () => {
    const sheet = makeSheet();
    renderSheet(sheet);

    expect(await screen.findByRole("link", { name: "Join a table" })).toHaveAttribute(
      "href",
      `/games?character=${sheet.id}`,
    );
  });

  it("toggles skill proficiency and updates the modifier", async () => {
    const user = userEvent.setup();
    renderSheet(makeSheet());

    const stealthButton = await screen.findByRole("button", {
      name: "Stealth proficiency",
    });
    const row = stealthButton.closest("li");

    expect(stealthButton).toHaveAttribute("aria-pressed", "false");
    expect(within(row).getByText("+0")).toBeInTheDocument();

    await user.click(stealthButton);

    expect(stealthButton).toHaveAttribute("aria-pressed", "true");
    expect(within(row).getByText("+2")).toBeInTheDocument();
  });
});

it("strips leading zeros as you type in a number box", async () => {
  const user = userEvent.setup();
  renderSheet(makeSheet({ gold: 0 }));

  const goldInput = await screen.findByLabelText("Gold");
  await user.clear(goldInput);
  await user.type(goldInput, "025");

  expect(goldInput).toHaveValue(25);
});

it("shows a running total next to Hit Points while temp HP is active", async () => {
  const user = userEvent.setup();
  const sheet = makeSheet();
  sheet.combat.hitPoints = { max: 20, current: 16, temporary: 0 };
  renderSheet(sheet);

  const tempInput = await screen.findByLabelText("Temp");
  await user.clear(tempInput);
  await user.type(tempInput, "5");

  expect(screen.getByText(/\+5 = 21/)).toBeInTheDocument();
});

it("a Long Rest clears temp HP", async () => {
  const user = userEvent.setup();
  const sheet = makeSheet();
  sheet.combat.hitPoints = { max: 20, current: 10, temporary: 7 };
  renderSheet(sheet);

  await user.click(await screen.findByRole("button", { name: "Long Rest" }));

  expect(screen.getByLabelText("Temp")).toHaveValue(0);
  expect(screen.queryByText(/\+7 =/)).not.toBeInTheDocument();
});

it("toggles saving throw proficiency with the dot and updates the save bonus", async () => {
  const user = userEvent.setup();
  renderSheet(makeSheet());

  // Stats are locked until "Edit stats" is tapped.
  await user.click(await screen.findByRole("button", { name: /Edit stats/ }));
  const proficiency = await screen.findByRole("button", { name: "Strength save proficiency" });
  const strengthSave = screen.getByRole("button", { name: /^Roll Strength save/ });
  expect(proficiency).toHaveAttribute("aria-pressed", "false");
  expect(strengthSave).toHaveTextContent("Save +0");

  await user.click(proficiency);

  expect(proficiency).toHaveAttribute("aria-pressed", "true");
  expect(strengthSave).toHaveTextContent("Save +2");
});

it("lets the player retype race, class and background to match a paper sheet", async () => {
  const user = userEvent.setup();
  renderSheet(
    makeSheet({
      race: { id: "human", name: "Human" },
      class: { id: "wizard", name: "Wizard" },
      background: { id: "acolyte", name: "Acolyte" },
    }),
  );

  await user.click(await screen.findByRole("button", { name: /Edit details/ }));

  const classInput = screen.getByLabelText("Class");
  await user.clear(classInput);
  await user.type(classInput, "Artificer");
  const backgroundInput = screen.getByLabelText("Background");
  await user.clear(backgroundInput);
  await user.type(backgroundInput, "Guild Artisan");

  expect(
    screen.getByText(/Level 3 Human Artificer.*Guild Artisan/),
  ).toBeInTheDocument();
});

it("lets a homebrew class choose its own spellcasting ability", async () => {
  const user = userEvent.setup();
  renderSheet(makeSheet({ class: { id: "fighter", name: "Artificer" } }));

  expect(screen.queryByRole("tab", { name: "Spells" })).not.toBeInTheDocument();

  await user.click(await screen.findByRole("button", { name: /Edit details/ }));
  await user.selectOptions(
    screen.getByLabelText("Spellcasting ability"),
    "intelligence",
  );

  expect(screen.getByRole("tab", { name: "Spells" })).toBeInTheDocument();
});

it("adds a bonus to all saves, like a Paladin's Aura of Protection", async () => {
  const user = userEvent.setup();
  renderSheet(makeSheet());

  const saves = await screen.findAllByRole("button", { name: /^Roll \w+ save/ });
  expect(saves[0]).toHaveTextContent("Save +0");
  await user.click(screen.getByRole("button", { name: /Edit stats/ }));

  // The bonus sits in a small "Save bonus" disclosure, closed until opened.
  const toggle = screen.getByRole("button", { name: /^Save bonus/ });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  await user.click(toggle);
  const bonus = screen.getByLabelText("Bonus to all saves");
  await user.clear(bonus);
  await user.type(bonus, "3");

  for (const save of screen.getAllByRole("button", { name: /^Roll \w+ save/ })) {
    expect(save).toHaveTextContent("Save +3");
  }
  // A bonus that isn't 0 shows on the closed disclosure too, so it's never hidden.
  await user.click(screen.getByRole("button", { name: /^All saves \+3/ }));
  expect(screen.getByRole("button", { name: /^All saves \+3/ })).toHaveAttribute("aria-expanded", "false");
});

it("clicking a skill badge steps through proficient and expertise", async () => {
  const user = userEvent.setup();
  renderSheet(makeSheet());

  const badge = await screen.findByRole("button", {
    name: "Stealth proficiency",
  });
  const row = badge.closest("li");

  await user.click(badge);
  expect(badge).toHaveTextContent("P");
  expect(within(row).getByText("+2")).toBeInTheDocument();

  await user.click(badge);
  expect(badge).toHaveTextContent("E");
  expect(within(row).getByText("+4")).toBeInTheDocument();

  await user.click(badge);
  expect(badge).toHaveAttribute("aria-pressed", "false");
  expect(within(row).getByText("+0")).toBeInTheDocument();
});

it("lets a player add a flat bonus to one skill", async () => {
  const user = userEvent.setup();
  renderSheet(makeSheet());

  await user.click(await screen.findByRole("button", { name: "Bonuses" }));
  const bonus = screen.getByLabelText("Perception bonus");
  await user.clear(bonus);
  await user.type(bonus, "2");

  const row = bonus.closest("li");
  // The skill's total is its roll button.
  expect(within(row).getByRole("button", { name: "Roll Perception, +2" })).toHaveTextContent("+2");
});

it("shows the AC with a temporary bonus without changing the base AC", async () => {
  const user = userEvent.setup();
  const sheet = makeSheet();
  sheet.combat.armorClass = 21;
  renderSheet(sheet);

  const bonus = await screen.findByLabelText("Temporary AC bonus");
  await user.clear(bonus);
  await user.type(bonus, "2");

  // The bonus box sits beside AC, and the label shows the total.
  expect(screen.getByText(/= 23/)).toBeInTheDocument();
  expect(screen.getByLabelText("Armor Class")).toHaveValue(21);
  expect(bonus).toHaveClass("character-sheet__ac-bonus--on");
});

it("a Short Rest spends Hit Dice to heal and says what happened", async () => {
  vi.spyOn(Math, "random").mockReturnValue(0.5); // d8 -> 5
  const user = userEvent.setup();
  const sheet = makeSheet();
  sheet.abilityScores.constitution = 14; // +2
  sheet.combat.hitPoints = { max: 30, current: 10, temporary: 0 };
  sheet.combat.hitDice = { total: 3, remaining: 3, die: 8 };
  renderSheet(sheet);

  await user.click(await screen.findByRole("button", { name: "Short Rest" }));
  await user.click(screen.getByRole("button", { name: "Roll 1 Hit Die and rest" }));

  expect(screen.getByRole("status")).toHaveTextContent(
    "Short rest done. Rolled 5 (+2 CON each) and healed 7 HP: 10 → 17. 2 Hit Dice left.",
  );
  // The Hit Dice box at the top follows along.
  expect(screen.getByLabelText("Hit dice left")).toHaveValue(2);
  vi.restoreAllMocks();
});

it("a Long Rest gives back Hit Dice and says so", async () => {
  const user = userEvent.setup();
  const sheet = makeSheet();
  sheet.combat.hitDice = { total: 4, remaining: 0, die: 8 };
  renderSheet(sheet);

  await user.click(await screen.findByRole("button", { name: "Long Rest" }));

  expect(screen.getByRole("status")).toHaveTextContent(
    "Long rest done. HP is back to full, you got 4 Hit Dice back, and spell slots and abilities are refilled.",
  );
});

it("locks granted spells and lets the player lock or unlock any spell", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  const user = userEvent.setup();
  const sheet = makeSheet({ class: { id: "cleric", name: "Cleric" } });
  sheet.spellcasting = {
    type: "prepared",
    cantripsKnown: [
      { index: "thaumaturgy", name: "Thaumaturgy", level: 0, notes: "", components: "", locked: true, grantedBy: "your race (Tiefling)" },
      { index: "light", name: "Light", level: 0, notes: "", components: "" },
    ],
    spellsKnown: [],
  };
  renderSheet(sheet);

  await user.click(await screen.findByRole("tab", { name: /Spells/ }));
  // In play the row shows where the spell came from, and no buttons.
  const thaumaturgy = (await screen.findByText("Thaumaturgy")).closest("li");
  expect(thaumaturgy).toHaveTextContent("From your race (Tiefling)");
  expect(within(screen.getByText("Light").closest("li")).queryByRole("button", { name: "Lock Light" })).toBeNull();

  // Lock, Unlock, Edit and Remove are behind Edit spells.
  await user.click(screen.getByRole("button", { name: "Edit spells" }));
  // Locked: its details can be corrected, but it can't be removed.
  expect(within(thaumaturgy).getByRole("button", { name: "Edit Thaumaturgy" })).toBeInTheDocument();
  expect(within(thaumaturgy).queryByRole("button", { name: /^Remove / })).not.toBeInTheDocument();

  const light = screen.getByText("Light").closest("li");
  await user.click(within(light).getByRole("button", { name: "Lock Light" }));
  expect(screen.getByText("Light").closest("li")).toHaveTextContent("🔒 Locked");

  await user.click(within(screen.getByText("Thaumaturgy").closest("li")).getByRole("button", { name: "Unlock" }));
  expect(within(screen.getByText("Thaumaturgy").closest("li")).getByRole("button", { name: /^Edit/ })).toBeInTheDocument();
  vi.restoreAllMocks();
});

describe("Stats | Skills switch on narrower screens", () => {
  afterEach(() => {
    delete window.matchMedia;
  });

  it("flips the top of the sheet between stats and skills", async () => {
    window.matchMedia = vi.fn((query) => ({
      matches: query.includes("max-width: 1023px"),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const user = userEvent.setup();
    renderSheet(makeSheet());

    const toggle = await screen.findByRole("switch", { name: "Show skills" });
    expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(screen.queryByRole("heading", { name: "Skills" })).not.toBeInTheDocument();

    // A tap anywhere on the pill flips it, not just on a word.
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("heading", { name: "Skills" })).toBeInTheDocument();
    expect(document.querySelector(".character-sheet__vitals")).toHaveClass("character-sheet__vitals--skills");

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(screen.queryByRole("heading", { name: "Skills" })).not.toBeInTheDocument();
  });

  it("keeps skills in the side column with no switch on wide screens", async () => {
    renderSheet(makeSheet());

    expect(await screen.findByRole("heading", { name: "Skills" })).toBeInTheDocument();
    // (Inspiration is a switch too, so look for the Stats | Skills one.)
    expect(screen.queryByRole("switch", { name: "Show skills" })).not.toBeInTheDocument();
  });
});

it("labels each attack value so phones can show it without the header row", async () => {
  const sheet = makeSheet();
  sheet.attacks = [{ index: "a1", name: "Javelin", toHit: 10, damage: "1d6+5", damageType: "Piercing", notes: "" }];
  renderSheet(sheet);

  const row = (await screen.findByText("Javelin")).closest(".character-sheet__attacks-row");
  // Weapon, To hit and Damage share one grid, so they line up.
  expect(row.style.getPropertyValue("--item-columns")).toBe("minmax(0, 44fr) minmax(112px, 16fr) minmax(0, 40fr) auto");
  expect([...row.querySelectorAll(".character-sheet__attacks-cell")].map((cell) => cell.dataset.label)).toEqual([
    "To hit",
    "Damage · Roll after a hit",
  ]);
  // The type sits beside the damage it belongs to.
  expect(row).toHaveTextContent("1d6+5 piercing");
});

it("switches inspiration on and off, since you only hold one", async () => {
  const user = userEvent.setup();
  renderSheet(makeSheet());

  const inspiration = await screen.findByRole("switch", { name: /Inspiration/ });
  expect(inspiration).toHaveAttribute("aria-checked", "false");

  await user.click(inspiration);
  expect(inspiration).toHaveAttribute("aria-checked", "true");

  await user.click(inspiration);
  expect(inspiration).toHaveAttribute("aria-checked", "false");
});

it("treats an older sheet's inspiration count as on", async () => {
  renderSheet(makeSheet({ inspiration: 2 }));
  expect(await screen.findByRole("switch", { name: /Inspiration/ })).toHaveAttribute(
    "aria-checked",
    "true",
  );
});

it("shows the proficiency bonus by the Skills title", async () => {
  renderSheet(makeSheet());
  const heading = await screen.findByRole("heading", { name: "Skills" });
  expect(heading.parentElement).toHaveTextContent("Prof +2");
});

it("keeps Level and a length-limited Subclass in the Edit details pop-up", async () => {
  const user = userEvent.setup();
  renderSheet(makeSheet());

  await user.click(await screen.findByRole("button", { name: /Edit details/ }));
  expect(screen.getByLabelText("Level")).toHaveValue(3);
  expect(screen.getByLabelText("Subclass")).toHaveAttribute("maxLength", "32");
});

it("locks stats until Edit stats is tapped, but keeps current HP editable", async () => {
  const user = userEvent.setup();
  const sheet = makeSheet();
  sheet.combat.armorClass = 15;
  sheet.combat.hitPoints = { current: 11, max: 11, temporary: 0 };
  renderSheet(sheet);

  const armorClass = await screen.findByLabelText("Armor Class");
  expect(armorClass).toHaveAttribute("readonly");
  await user.type(armorClass, "9");
  expect(armorClass).toHaveValue(15);
  expect(screen.getByLabelText("Max HP")).toHaveAttribute("readonly");
  expect(screen.getByRole("button", { name: "Strength save proficiency" })).toBeDisabled();

  // Current HP changes all the time in play, so it's never locked.
  const current = screen.getByLabelText("Current HP");
  expect(current).not.toHaveAttribute("readonly");
  await user.clear(current);
  await user.type(current, "9");
  expect(current).toHaveValue(9);

  await user.click(screen.getByRole("button", { name: /Edit stats/ }));
  expect(armorClass).not.toHaveAttribute("readonly");
  await user.click(screen.getByRole("button", { name: /Done editing/ }));
  expect(armorClass).toHaveAttribute("readonly");
});

it("edits details in a pop-up beside the name, not in the Story tab", async () => {
  const user = userEvent.setup();
  renderSheet(makeSheet());

  await user.click(await screen.findByRole("tab", { name: "Story" }));
  expect(screen.queryByText("Character Details")).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /Edit details/ }));
  expect(screen.getByRole("heading", { name: "Character details" })).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Done" }));
  expect(screen.queryByRole("heading", { name: "Character details" })).not.toBeInTheDocument();
});

describe("click to roll", () => {
  afterEach(() => vi.restoreAllMocks());

  it("rolls a skill with its bonus and shows the result", async () => {
    const user = userEvent.setup();
    // Every d20 lands on 11.
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    renderSheet(makeSheet());

    await user.click(await screen.findByRole("button", { name: "Roll Stealth, +0" }));
    const result = screen.getByRole("region", { name: "Stealth roll" });
    expect(result).toHaveTextContent("11");
    expect(result).toHaveTextContent("d20 11");
    // Not seated at a table, so the roll stays private.
    expect(result).toHaveTextContent("Only you saw this");
  });

  it("keeps a history of rolls on the Rolls tab, reachable from the roll card", async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    renderSheet(makeSheet());

    await user.click(await screen.findByRole("button", { name: "Roll Stealth, +0" }));
    await user.click(screen.getByRole("button", { name: "See my roll history" }));

    expect(screen.getByRole("heading", { name: "Your rolls" })).toBeInTheDocument();
    const items = screen.getAllByRole("listitem");
    expect(items.some((item) => item.textContent.includes("Stealth") && item.textContent.includes("d20 11"))).toBe(true);
  });

  it("rolls with advantage once, then goes back to normal", async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, "random").mockReturnValueOnce(0.1).mockReturnValueOnce(0.9).mockReturnValue(0.5);
    renderSheet(makeSheet());

    await user.click(await screen.findByRole("radio", { name: "Advantage" }));
    await user.click(screen.getByRole("button", { name: /^Roll Strength check/ }));

    const result = screen.getByRole("region", { name: "Strength check roll" });
    // Rolled a 3 and a 19, kept the 19.
    expect(result).toHaveTextContent("19");
    expect(within(result).getByText("3")).toHaveClass("roll-result__die--dropped");
    expect(screen.getByRole("radio", { name: "Normal" })).toHaveAttribute("aria-checked", "true");
  });

  it("offers critical damage after a natural 20 attack", async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const sheet = makeSheet();
    sheet.attacks = [{ index: "a1", name: "Dagger", toHit: 4, damage: "1d4+2", damageType: "Piercing", notes: "" }];
    renderSheet(sheet);

    await user.click(await screen.findByRole("button", { name: "Roll Dagger attack, +4" }));
    expect(screen.getByRole("region", { name: "Dagger attack roll" })).toHaveTextContent("Natural 20!");

    await user.click(screen.getByRole("button", { name: "Roll critical damage" }));
    // Two d4s (both 4) + 2.
    expect(screen.getByRole("region", { name: "Dagger damage (critical) roll" })).toHaveTextContent("10");
  });
});

describe("spell slot and resource trackers", () => {
  it("spends a spell slot with −, and + gives it back", async () => {
    const user = userEvent.setup();
    const sheet = makeSheet({ class: { id: "wizard", name: "Wizard", spellcastingType: "prepared", spellcastingAbility: "intelligence" } });
    sheet.spellcasting = {
      type: "prepared",
      cantripsKnown: [],
      spellsKnown: [],
      spellSlots: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((level) => ({ level, max: level === 1 ? 4 : 0, current: level === 1 ? 4 : 0 })),
    };
    renderSheet(sheet);

    await user.click(await screen.findByRole("tab", { name: "Spells" }));
    expect(screen.getByRole("group", { name: "Level 1: 4 of 4 spell slots remaining" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Spend one level 1 spell slot" }));
    expect(screen.getByRole("group", { name: "Level 1: 3 of 4 spell slots remaining" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Restore one level 1 spell slot" }));
    expect(screen.getByRole("group", { name: "Level 1: 4 of 4 spell slots remaining" })).toBeInTheDocument();
  });

  it("uses − / + for every pool, keeping a big pool's typed box as its count", async () => {
    const user = userEvent.setup();
    const sheet = makeSheet();
    sheet.resources = [
      { id: "r1", name: "Channel Divinity", max: 2, current: 2, resetOn: "short", notes: "" },
      { id: "r2", name: "Lay on Hands", max: 75, current: 60, resetOn: "long", notes: "" },
    ];
    renderSheet(sheet);

    await user.click(await screen.findByRole("tab", { name: "Resources" }));
    expect(screen.getByRole("group", { name: "Channel Divinity: 2 of 2 uses remaining" })).toBeInTheDocument();
    expect(screen.getByLabelText("Lay on Hands uses remaining")).toHaveValue(60);
    // Quiet recovery words from the resource's own setting, in their column.
    const channel = screen.getByRole("group", { name: /^Channel Divinity:/ }).closest("li");
    expect(within(channel).getByText("Short rest")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Spend one use from Lay on Hands" }));
    expect(screen.getByLabelText("Lay on Hands uses remaining")).toHaveValue(59);
  });
});

describe("an item's charges, the same on Inventory and Resources", () => {
  it("spends from Inventory with one save per press, and Resources shows the same count", async () => {
    installFakeStorage();
    saveCharacter.mockClear();
    const user = userEvent.setup();
    const sheet = makeSheet();
    sheet.equipment = [{ index: "staff", name: "Staff of Flowers", quantity: 1 }];
    sheet.resources = [
      { id: "c1", name: "Staff of Flowers", max: 10, current: 10, resetOn: "dawn", regain: "1d6+4", itemIndex: "staff", notes: "" },
    ];
    renderSheet(sheet);

    await user.click(await screen.findByRole("tab", { name: "Inventory" }));
    expect(screen.getByRole("group", { name: "Staff of Flowers: 10 of 10 charges remaining" })).toBeInTheDocument();
    expect(screen.getByText("Recovers at dawn · +1d6+4")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Restore one charge to Staff of Flowers" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Spend one charge from Staff of Flowers" }));
    await user.click(screen.getByRole("button", { name: "Spend one charge from Staff of Flowers" }));
    expect(screen.getByRole("group", { name: "Staff of Flowers: 8 of 10 charges remaining" })).toBeInTheDocument();
    await waitFor(() => expect(saveCharacter.mock.calls.at(-1)[0].resources[0].current).toBe(8));

    await user.click(screen.getByRole("tab", { name: "Resources" }));
    expect(screen.getByRole("group", { name: "Staff of Flowers: 8 of 10 charges remaining" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Restore one charge to Staff of Flowers" }));
    await user.click(screen.getByRole("tab", { name: "Inventory" }));
    expect(screen.getByRole("group", { name: "Staff of Flowers: 9 of 10 charges remaining" })).toBeInTheDocument();
  });
});

describe("Resources: the Recovery column", () => {
  it("shows View item for an item's charges, From only when the names differ, and Depleted outside the tracker", async () => {
    installFakeStorage();
    const user = userEvent.setup();
    const sheet = makeSheet();
    sheet.equipment = [
      { index: "staff", name: "Staff of Flowers", quantity: 1 },
      { index: "wand", name: "Wand of Magic Missiles", quantity: 1 },
    ];
    sheet.resources = [
      { id: "c1", name: "Staff of Flowers", max: 10, current: 7, resetOn: "dawn", regain: "1d6+4", itemIndex: "staff", notes: "" },
      { id: "c2", name: "Missile charges", max: 7, current: 0, resetOn: "dawn", regain: "1d6+1", itemIndex: "wand", notes: "" },
      { id: "r1", name: "Second Wind", max: 1, current: 1, resetOn: "short", notes: "" },
    ];
    renderSheet(sheet);
    await user.click(await screen.findByRole("tab", { name: "Resources" }));

    const rowOf = (name) => screen.getByRole("group", { name: new RegExp(`^${name}:`) }).closest("li");
    // Same name: no extra source line, just View item.
    expect(within(rowOf("Staff of Flowers")).queryByText(/^From /)).toBeNull();
    expect(within(rowOf("Staff of Flowers")).getByText("Dawn · +1d6+4")).toBeInTheDocument();
    // Different name: says where the charges come from.
    expect(within(rowOf("Missile charges")).getByText("From Wand of Magic Missiles")).toBeInTheDocument();
    // Depleted is in the Recovery column, not inside the tracker.
    const tracker = screen.getByRole("group", { name: "Missile charges: 0 of 7 charges remaining" });
    expect(within(tracker).queryByText("Depleted")).toBeNull();
    expect(within(rowOf("Missile charges")).getByText("Depleted")).toBeInTheDocument();
    // Nothing extra for a resource with no item and nothing special.
    expect(within(rowOf("Second Wind")).queryByRole("button", { name: /View/ })).toBeNull();
    expect(within(rowOf("Second Wind")).queryByText("Depleted")).toBeNull();

    // View item opens the Inventory tab at that item.
    await user.click(screen.getByRole("button", { name: "View Staff of Flowers in inventory" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Manage Staff of Flowers" })).toHaveFocus());
    expect(screen.getByRole("tab", { name: "Inventory" })).toHaveAttribute("aria-selected", "true");
  });
});

describe("conditions on the sheet", () => {
  it("marks a condition, and the roll bar offers disadvantage for it", async () => {
    const user = userEvent.setup();
    renderSheet(makeSheet());

    await user.click(await screen.findByRole("button", { name: "+ Condition" }));
    await user.click(screen.getByRole("button", { name: /^Poisoned/ }));

    expect(screen.getByText(/Poisoned: disadvantage on attack rolls and ability checks\./)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Use Disadvantage" }));
    expect(screen.getByRole("radio", { name: "Disadvantage" })).toHaveAttribute("aria-checked", "true");
  });
});

describe("death saves and concentration", () => {
  afterEach(() => vi.restoreAllMocks());

  it("takes a death save from real dice: type the d20 number and it counts", async () => {
    const user = userEvent.setup();
    const sheet = makeSheet();
    sheet.combat.hitPoints = { max: 20, current: 0, temporary: 0 };
    renderSheet(sheet);

    const panel = await screen.findByRole("region", { name: "Death saves" });
    await user.click(screen.getByRole("radio", { name: "I roll real dice" }));
    await user.click(within(panel).getByRole("button", { name: "Roll death save" }));

    // The app asks for the number instead of rolling.
    expect(within(panel).queryByText(/Rolled/)).not.toBeInTheDocument();
    await user.type(screen.getByLabelText(/Type the number on your d20/), "6");
    await user.click(screen.getByRole("button", { name: "Use my roll" }));

    expect(within(panel).getByText("Rolled 6: a failure.")).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "Failures 1" })).toHaveAttribute("aria-pressed", "true");
  });

  it("shows death saves at 0 HP, rolls one, and clears them once healed", async () => {
    const user = userEvent.setup();
    const sheet = makeSheet();
    sheet.combat.hitPoints = { max: 20, current: 0, temporary: 0 };
    renderSheet(sheet);

    const panel = await screen.findByRole("region", { name: "Death saves" });
    vi.spyOn(Math, "random").mockReturnValue(0.7); // d20 -> 15
    await user.click(within(panel).getByRole("button", { name: "Roll death save" }));
    expect(within(panel).getByText("Rolled 15: a success.")).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "Successes 1" })).toHaveAttribute("aria-pressed", "true");

    const hp = screen.getByLabelText("Current HP");
    await user.clear(hp);
    await user.type(hp, "5");
    expect(screen.queryByRole("region", { name: "Death saves" })).not.toBeInTheDocument();

    await user.clear(hp);
    const again = await screen.findByRole("region", { name: "Death saves" });
    expect(within(again).getByRole("button", { name: "Successes 1" })).toHaveAttribute("aria-pressed", "false");
  });

  it("takes damage and heals from the ± Damage / Heal box, doing the math", async () => {
    const user = userEvent.setup();
    const sheet = makeSheet();
    sheet.combat.hitPoints = { max: 60, current: 50, temporary: 5 };
    renderSheet(sheet);

    await user.click(await screen.findByRole("button", { name: "± Damage / Heal" }));
    await user.type(screen.getByLabelText("How much?"), "25{Enter}");
    expect(screen.getByText("Applied 25 damage: 5 from temporary HP and 20 from HP.")).toBeInTheDocument();
    expect(screen.getByLabelText("Current HP")).toHaveValue(30);
    expect(screen.getByLabelText("Temporary HP")).toHaveValue(0);

    await user.click(screen.getByRole("button", { name: "± Damage / Heal" }));
    await user.type(screen.getByLabelText("How much?"), "40");
    await user.click(screen.getByRole("button", { name: "Heal" }));
    expect(screen.getByText("Healed 30 HP. You're at full HP.")).toBeInTheDocument();
    expect(screen.getByLabelText("Current HP")).toHaveValue(60);
  });

  it("is stable after three successes", async () => {
    const sheet = makeSheet();
    sheet.combat.hitPoints = { max: 20, current: 0, temporary: 0 };
    sheet.deathSaves = { successes: 3, failures: 1 };
    renderSheet(sheet);

    expect(await screen.findByText(/^Stable\./)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Roll death save" })).not.toBeInTheDocument();
  });

  it("tracks concentration and asks for a CON save after damage", async () => {
    const user = userEvent.setup();
    const sheet = makeSheet();
    sheet.combat.hitPoints = { max: 30, current: 30, temporary: 0 };
    renderSheet(sheet);

    await user.click(await screen.findByRole("button", { name: "+ Concentrating" }));
    await user.type(screen.getByLabelText("Spell you're concentrating on"), "Bless");
    await user.click(screen.getByRole("button", { name: "Start" }));
    expect(screen.getByText(/: Bless/)).toBeInTheDocument();

    const hp = screen.getByLabelText("Current HP");
    await user.tripleClick(hp);
    await user.keyboard("6");
    expect(screen.getByRole("status")).toHaveTextContent("Make a CON save, DC 12, to keep Bless.");

    vi.spyOn(Math, "random").mockReturnValue(0); // d20 -> 1, a failure
    await user.click(screen.getByRole("button", { name: /Roll CON save/ }));
    expect(screen.queryByText(/: Bless/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "+ Concentrating" })).toBeInTheDocument();
  });
});

describe("condition timers on the sheet", () => {
  afterEach(() => {
    fakeTurn.value = null;
  });

  // A three-person fight in turn order: a monster, then this character, then
  // another monster. `current` is whose turn it is ("a", "me" or "b").
  function fightWith({ round, current }) {
    const combatants = [
      { id: "a", name: "Goblin", kind: "monster", initiative: 20, created_at: "1" },
      { id: "me", name: "Test", kind: "player", initiative: 15, created_at: "2" },
      { id: "b", name: "Ogre", kind: "monster", initiative: 10, created_at: "3" },
    ];
    return {
      table: { id: "t1", name: "Test night", round, current_combatant_id: current },
      tableName: "Test night",
      activeTables: [],
      switchTable: () => {},
      endTurn: () => {},
      round,
      combatants,
      now: null,
      next: null,
      upcoming: [],
      myCombatant: combatants[1],
      isMyTurn: current === "me",
      latestEvent: null,
      damageRequests: [],
      refresh: () => {},
    };
  }

  it("takes a round off timed conditions when your own turn ends, and says when one wears off", async () => {
    const sheet = makeSheet();
    sheet.conditions = [{ key: "poisoned", rounds: 1 }, { key: "frightened", rounds: 3 }];
    // One of this character's turns had already been counted; the turn has now
    // moved past it again (round 2, on the last monster).
    sheet.roundSeen = { tableId: "t1", turns: 1 };
    fakeTurn.value = fightWith({ round: 2, current: "b" });
    renderSheet(sheet);

    expect(await screen.findByText("⏱ Poisoned has ended (the rounds ran out).")).toBeInTheDocument();
    expect(screen.getByText("⏱ 2 rounds")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove Poisoned" })).not.toBeInTheDocument();
  });

  it("doesn't count a round until your own turn has ended", async () => {
    const sheet = makeSheet();
    sheet.conditions = [{ key: "frightened", rounds: 3 }];
    sheet.roundSeen = { tableId: "t1", turns: 1 };
    // Round 2, but the first monster is still up: this character hasn't had
    // (or finished) its turn this round, so nothing is counted.
    fakeTurn.value = fightWith({ round: 2, current: "a" });
    renderSheet(sheet);

    expect(await screen.findByText("⏱ 3 rounds")).toBeInTheDocument();
  });

  it("doesn't count down when a new fight starts back at round 1", async () => {
    const sheet = makeSheet();
    sheet.conditions = [{ key: "frightened", rounds: 3 }];
    sheet.roundSeen = { tableId: "t1", turns: 6 };
    fakeTurn.value = fightWith({ round: 1, current: "a" });
    renderSheet(sheet);

    expect(await screen.findByText("⏱ 3 rounds")).toBeInTheDocument();
  });

  it("ends a timed concentration spell at the end of your own turn, not at the end of the round", async () => {
    const sheet = makeSheet();
    sheet.concentration = { spell: "Bless", rounds: 2 };
    sheet.roundSeen = { tableId: "t1", turns: 1 };

    // Two rounds on, the first monster is up and this character's turn hasn't
    // come around yet: one of the two rounds is used, so Bless is still going.
    fakeTurn.value = fightWith({ round: 3, current: "a" });
    const { unmount } = renderSheet(sheet);
    expect(await screen.findByText("⏱ 1 round")).toBeInTheDocument();
    unmount();

    // Once this character's turn has ended, it runs out.
    fakeTurn.value = fightWith({ round: 3, current: "b" });
    renderSheet(sheet);
    expect(await screen.findByText("⏱ Bless has ended (the rounds ran out).")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "+ Concentrating" })).toBeInTheDocument();
  });

  it("gives concentration a 10-round timer with ⏱", async () => {
    const user = userEvent.setup();
    const sheet = makeSheet();
    sheet.concentration = { spell: "Bless" };
    renderSheet(sheet);

    await user.click(await screen.findByRole("button", { name: "Set how many rounds Bless lasts" }));
    expect(screen.getByText("⏱ 10 rounds")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "One less round of Bless" }));
    expect(screen.getByText("⏱ 9 rounds")).toBeInTheDocument();
  });
});

it("shows the Hit Dice left over the total, and a Short Rest lowers what's left", async () => {
  const user = userEvent.setup();
  const sheet = makeSheet();
  sheet.combat.hitPoints = { max: 20, current: 10, temporary: 0 };
  sheet.combat.hitDice = { total: 3, die: 8, remaining: 3 };
  renderSheet(sheet);

  const left = await screen.findByLabelText("Hit dice left");
  expect(left).toHaveValue(3);
  expect(screen.getByLabelText("Hit dice total")).toHaveValue(3);

  await user.clear(left);
  await user.type(left, "9");
  expect(left).toHaveValue(3); // can't be more than the total
});

describe("damage from the DM at 0 HP", () => {
  afterEach(() => {
    fakeTurn.value = null;
  });

  it("counts as a failed death save, and says so", async () => {
    const sheet = makeSheet();
    sheet.combat.hitPoints = { max: 20, current: 0, temporary: 0 };
    sheet.deathSaves = { successes: 1, failures: 0 };
    fakeTurn.value = {
      table: { id: "t1", name: "Test night", round: 1 },
      tableName: "Test night",
      activeTables: [],
      switchTable: () => {},
      endTurn: () => {},
      round: 1,
      combatants: [],
      now: null,
      next: null,
      upcoming: [],
      myCombatant: null,
      isMyTurn: false,
      latestEvent: null,
      damageRequests: [{ id: "r1", source: "Goblin", amount: 2 }],
      refresh: () => {},
    };
    renderSheet(sheet);

    await userEvent.click(await screen.findByRole("button", { name: "Apply 2 damage" }));

    expect(await screen.findByText(/already at 0 HP, so that's a failed death save/)).toBeInTheDocument();
    expect(screen.getByText("Taking damage at 0 HP counts as a failed death save.")).toBeInTheDocument();
  });
});

describe("help on the sheet", () => {
  afterEach(() => {
    delete window.matchMedia;
  });

  it("keeps the explanations out of the middle, behind a Help button on smaller screens", async () => {
    const user = userEvent.setup();
    renderSheet(makeSheet());

    const help = await screen.findByRole("button", { name: "? Help" });
    expect(help).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("What do these boxes mean?")).not.toBeInTheDocument();

    await user.click(help);
    expect(help).toHaveAttribute("aria-expanded", "true");
    const panel = screen.getByRole("region", { name: "Help with the sheet" });
    expect(within(panel).getByText("What do these boxes mean?")).toBeInTheDocument();
    expect(within(panel).getByText("New to dice? What does this mean?")).toBeInTheDocument();
    expect(within(panel).getByText(/20-sided die/)).toBeInTheDocument();

    await user.click(help);
    expect(screen.queryByRole("region", { name: "Help with the sheet" })).not.toBeInTheDocument();
  });

  it("puts both explanations in the side panel on wide screens, with no Help button", async () => {
    window.matchMedia = vi.fn((query) => ({
      matches: query.includes("min-width: 1300px"),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    renderSheet(makeSheet());

    const side = await screen.findByRole("complementary", { name: "Portrait and quick controls" });
    expect(within(side).getByText("What do these boxes mean?")).toBeInTheDocument();
    expect(within(side).getByText("New to dice? What does this mean?")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "? Help" })).not.toBeInTheDocument();
  });

  it("shows the setup choices still to make as a count on the Features tab", async () => {
    const sheet = makeSheet();
    sheet.languages = "Common\nChoose 1 more (Half-Elf)";
    renderSheet(sheet);

    expect(await screen.findByRole("tab", { name: "Features (1 choice left)" })).toBeInTheDocument();
  });
});

describe("The Journal tab", () => {
  afterEach(() => {
    listCharacterTables.mockResolvedValue([]);
    window.localStorage?.clear?.();
  });

  it("is the character's own private journal when there's no table", async () => {
    const user = userEvent.setup();
    renderSheet(makeSheet());

    await user.click(await screen.findByRole("tab", { name: "Journal" }));

    expect(screen.getByRole("heading", { name: "My journal" })).toBeInTheDocument();
    expect(screen.getByText(/Only you can read them/)).toBeInTheDocument();
    // One tab, no switch, nothing about tables.
    expect(screen.queryByRole("tab", { name: "Journal & Handouts" })).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Which journal" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Bring notes into/ })).not.toBeInTheDocument();
  });

  it("at a table, is one tab with a switch between the table's journal and my private notes", async () => {
    listCharacterTables.mockResolvedValue([{ id: "t1", name: "Friday Game", session_number: 2 }]);
    const user = userEvent.setup();
    renderSheet(makeSheet());

    await user.click(await screen.findByRole("tab", { name: "Journal & Handouts" }));
    // There is only one journal tab, not two.
    expect(screen.queryByRole("tab", { name: "My Journal" })).not.toBeInTheDocument();

    // It opens on the table's journal and handouts.
    expect(screen.getByText("Table handouts")).toBeInTheDocument();
    expect(screen.getByText("Table journal")).toBeInTheDocument();

    const switcher = screen.getByRole("group", { name: "Which journal" });
    await user.click(within(switcher).getByRole("button", { name: "My private notes" }));
    expect(screen.getByRole("heading", { name: "My journal" })).toBeInTheDocument();
    expect(screen.queryByText("Table journal")).not.toBeInTheDocument();

    await user.click(within(switcher).getByRole("button", { name: /journal & handouts/ }));
    expect(screen.getByText("Table journal")).toBeInTheDocument();
  });
});

describe("armor look-up when the rules server is slow", () => {
  afterEach(() => {
    vi.useRealTimers();
    getEquipment.mockResolvedValue([]);
    getEquipmentDetails.mockResolvedValue(null);
  });

  it("tries again on its own, so worn armor isn't lost for good", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    // The server is asleep at first, then wakes up.
    let asleep = true;
    getEquipment.mockImplementation(async () => {
      if (asleep) throw new Error("waking up");
      return [{ index: "leather-armor", name: "Leather Armor" }];
    });
    getEquipmentDetails.mockResolvedValue({ index: "leather-armor", name: "Leather Armor", armor_category: "Light", armor_class: { base: 11, dex_bonus: true } });
    const sheet = makeSheet();
    sheet.equipment = [{ index: "i1", name: "Leather Armor", quantity: 1 }];
    renderSheet(sheet);

    await screen.findByRole("tab", { name: "Inventory" });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(screen.getByRole("tab", { name: "Inventory" }));
    // Its controls are under Manage. Not recognised as armor yet...
    await user.click(screen.getByRole("button", { name: "Manage Leather Armor" }));
    expect(screen.queryByRole("button", { name: "Wear Leather Armor" })).not.toBeInTheDocument();

    // ...but once the server is awake, the next retry finds it and Wear appears
    // (Manage stays open on the same item).
    asleep = false;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(RETRY_DELAYS[0] + 100);
    });
    expect(await screen.findByRole("button", { name: "Wear Leather Armor" })).toBeInTheDocument();
  });
});


describe("level-up keeps the sheet's own numbers current", () => {
  afterEach(() => {
    getEquipment.mockResolvedValue([]);
    getEquipmentDetails.mockResolvedValue(null);
  });

  it("raises an auto AC when an Ability Score Improvement raises Dexterity", async () => {
    const user = userEvent.setup();
    getEquipment.mockResolvedValue([{ index: "leather-armor", name: "Leather Armor" }]);
    getEquipmentDetails.mockResolvedValue({
      index: "leather-armor",
      name: "Leather Armor",
      armor_category: "Light",
      armor_class: { base: 11, dex_bonus: true },
    });
    const sheet = makeSheet();
    sheet.class = { id: "fighter", name: "Fighter", hitDie: 10 };
    sheet.abilityScores = { ...sheet.abilityScores, dexterity: 16 };
    sheet.acMode = "auto";
    sheet.combat.armorClass = 14;
    sheet.initiativeMode = "auto";
    sheet.combat.initiative = 3;
    sheet.combat.initiativeBonus = 0;
    sheet.equipment = [{ index: "i1", name: "Leather Armor", quantity: 1, equipped: true }];
    renderSheet(sheet);
    expect(await screen.findByLabelText("Armor Class")).toHaveValue(14);

    await user.click(screen.getByRole("button", { name: "Level Up" }));
    await user.click(await screen.findByRole("button", { name: /Take Average/ }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(await screen.findByRole("button", { name: "+2 to One Ability" }));
    await user.selectOptions(screen.getByRole("combobox"), "dexterity");
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(await screen.findByRole("button", { name: /Confirm & Finish/ }));
    await user.click(await screen.findByRole("button", { name: "Continue" }));

    // Leather armor: 11 + DEX modifier, now +4.
    expect(await screen.findByLabelText("Armor Class")).toHaveValue(15);
    // Initiative follows the new Dexterity too (+3 -> +4).
    expect(screen.getByRole("spinbutton", { name: "Initiative" })).toHaveValue(4);
  });
});

describe("out-of-date numbers and optional class features", () => {
  afterEach(() => {
    getEquipment.mockResolvedValue([]);
    getEquipmentDetails.mockResolvedValue(null);
    vi.restoreAllMocks();
  });

  // Pippa's sheet as it was saved: levelled to 6 before AC and attacks
  // followed level-ups, with Archery.
  function stalePippa() {
    getEquipment.mockResolvedValue([
      { index: "leather-armor", name: "Leather Armor" },
      { index: "longbow", name: "Longbow" },
    ]);
    getEquipmentDetails.mockImplementation((index) =>
      Promise.resolve(
        index === "leather-armor"
          ? { index, name: "Leather Armor", armor_category: "Light", armor_class: { base: 11, dex_bonus: true } }
          : {
              index,
              name: "Longbow",
              weapon_category: "Martial",
              weapon_range: "Ranged",
              damage: { damage_dice: "1d8", damage_type: { name: "Piercing" } },
              properties: [],
            },
      ),
    );
    const sheet = makeSheet({ level: 6 });
    sheet.class = { id: "ranger", name: "Ranger", hitDie: 10 };
    sheet.abilityScores = { ...sheet.abilityScores, dexterity: 18 };
    sheet.acMode = "auto";
    sheet.combat.armorClass = 14;
    sheet.proficiencies = [{ index: "p1", name: "Martial Weapons" }];
    sheet.features = [{ index: "f1", name: "Fighting Style: Archery", description: "" }];
    sheet.equipment = [
      { index: "i1", name: "Leather Armor", quantity: 1, equipped: true },
      { index: "i2", name: "Longbow", quantity: 1 },
    ];
    sheet.attacks = [{ index: "a1", name: "Longbow", toHit: 5, damage: "1d8+3", damageType: "Piercing", notes: "" }];
    return sheet;
  }

  it("offers to update stale AC and attack numbers, and changes them only when asked", async () => {
    const user = userEvent.setup();
    renderSheet(stalePippa());

    const notice = await screen.findByText("3 numbers are out of date");
    const box = notice.closest("[role='status']");
    expect(within(box).getByText(/AC 14 → 15/)).toBeInTheDocument();
    expect(within(box).getByText("Longbow: +5 / 1d8+3 → +9 / 1d8+4")).toBeInTheDocument();
    expect(screen.getByLabelText("Armor Class")).toHaveValue(14);

    await user.click(within(box).getByRole("button", { name: "Update" }));
    expect(screen.getByLabelText("Armor Class")).toHaveValue(15);
    expect(screen.queryByText(/out of date/)).not.toBeInTheDocument();
  });

  it("keeps the player's numbers when they say so", async () => {
    const user = userEvent.setup();
    renderSheet(stalePippa());
    const box = (await screen.findByText("3 numbers are out of date")).closest("[role='status']");
    await user.click(within(box).getByRole("button", { name: "Keep mine" }));
    expect(screen.queryByText(/out of date/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Armor Class")).toHaveValue(14);
  });

  it("switches a Ranger to Favored Foe only after the player confirms", async () => {
    const user = userEvent.setup();
    const sheet = makeSheet({ level: 6 });
    sheet.class = { id: "ranger", name: "Ranger", hitDie: 10 };
    sheet.features = [
      { index: "f1", name: "Favored Enemy (1 type)", description: "" },
      { index: "f2", name: "Favored Enemy (2 types)", description: "" },
    ];
    renderSheet(sheet);
    await user.click(await screen.findByRole("tab", { name: /Features/ }));

    // Folded to one line until tapped.
    const panel = screen.getByText(/Optional class features \(Tasha's\)/).closest("details");
    expect(panel.open).toBe(false);
    expect(screen.getByText(/not using any/)).toBeInTheDocument();
    await user.click(screen.getByText(/Optional class features \(Tasha's\)/));
    expect(panel.open).toBe(true);

    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false);
    await user.click(screen.getByRole("button", { name: "Use Favored Foe" }));
    expect(confirm.mock.calls[0][0]).toContain("Comes off: Favored Enemy (1 type), Favored Enemy (2 types)");
    expect(screen.getByText("Favored Enemy (1 type)")).toBeInTheDocument();

    confirm.mockReturnValueOnce(true);
    await user.click(screen.getByRole("button", { name: "Use Favored Foe" }));
    expect(screen.queryByText("Favored Enemy (1 type)")).not.toBeInTheDocument();
    // Its row in the list (the panel's heading says it too).
    expect(document.querySelector(".character-sheet__resource-name")?.textContent).toBe("Favored Foe");
    // At level 6 the extra damage is a d6.
    expect(screen.getByText("Extra damage: 1d6 · Needs concentration; once per turn")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Stop using Favored Foe" })).toBeInTheDocument();
    expect(screen.getByText(/Optional class features \(Tasha's\) · 1 in use/)).toBeInTheDocument();
  });
});

describe("homebrew subclass bonus spells on an existing character", () => {
  afterEach(() => {
    fakeHomebrew.list = [];
  });

  it("offers to add the ones already passed, and adds them once outside spells known", async () => {
    const user = userEvent.setup();
    fakeHomebrew.list = [
      {
        id: "fw1",
        category: "subclass",
        name: "Fey Wanderer",
        data: {
          parentClass: "ranger",
          features: [],
          spells: [
            { name: "Charm Person", level: 3, spellLevel: 1 },
            { name: "Misty Step", level: 5, spellLevel: 2 },
            { name: "Dispel Magic", level: 9, spellLevel: 3 },
          ],
        },
      },
    ];
    const sheet = makeSheet({ level: 6 });
    sheet.class = { id: "ranger", name: "Ranger", hitDie: 10, subclass: { id: "hb_fw1", name: "Fey Wanderer" } };
    sheet.spellcasting = {
      type: "known",
      cantripsKnown: [],
      spellsKnown: [{ index: "g", name: "Goodberry", level: 1, notes: "", components: "" }],
    };
    renderSheet(sheet);

    const box = (await screen.findByText("Fey Wanderer spells to sort out")).closest("[role='status']");
    expect(within(box).getByText("Not on your sheet yet: Charm Person, Misty Step")).toBeInTheDocument();
    await user.click(within(box).getByRole("button", { name: "Add them" }));
    expect(screen.queryByText("Fey Wanderer spells to sort out")).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Spells" }));
    expect(screen.getAllByText("Charm Person")).toHaveLength(1);
    expect(screen.getAllByText(/From Fey Wanderer/)).toHaveLength(2);
  });
});

describe("Roving's speed on a sheet switched on before the fix", () => {
  it("offers Speed 30 → 35 and changes it only on Update", async () => {
    const user = userEvent.setup();
    const sheet = makeSheet({ level: 6 });
    sheet.class = { id: "ranger", name: "Ranger", hitDie: 10 };
    sheet.optionalFeatures = { deftExplorer: true };
    sheet.speed = 35; // where the old version put it
    sheet.combat.speed = 30;
    sheet.features = [{ index: "r", name: "Deft Explorer: Roving", description: "" }];
    renderSheet(sheet);

    const box = (await screen.findByText("1 number is out of date")).closest("[role='status']");
    expect(within(box).getByText("Speed 30 → 35 ft (from Deft Explorer: Roving)")).toBeInTheDocument();
    expect(screen.getByLabelText("Speed")).toHaveValue(30);
    await user.click(within(box).getByRole("button", { name: "Update" }));
    expect(screen.getByLabelText("Speed")).toHaveValue(35);
    expect(screen.queryByText(/out of date/)).not.toBeInTheDocument();
  });
});

describe("compact Spells tab", () => {
  it("shows spellcasting numbers on one line, slots as chips, and Max/Hide only while editing", async () => {
    const user = userEvent.setup();
    const sheet = makeSheet({ class: { id: "wizard", name: "Wizard", spellcastingType: "prepared", spellcastingAbility: "intelligence" } });
    sheet.spellcasting = {
      type: "prepared",
      cantripsKnown: [],
      spellsKnown: [],
      spellSlots: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((level) => ({
        level,
        max: level === 1 ? 4 : level === 2 ? 2 : 0,
        current: level === 1 ? 3 : level === 2 ? 2 : 0,
      })),
    };
    renderSheet(sheet);
    await user.click(await screen.findByRole("tab", { name: "Spells" }));

    expect(screen.getByText("Save DC")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Spell attack/ })).toBeInTheDocument();
    // "1st − 3 / 4 +": the count is short, the screen reader label is full.
    const slotOne = screen.getByRole("group", { name: "Level 1: 3 of 4 spell slots remaining" });
    expect(slotOne).toHaveTextContent("3 / 4");
    expect(screen.queryByText("Max")).toBeNull();
    expect(screen.queryByRole("button", { name: /Hide level/ })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Edit slots" }));
    expect(screen.getAllByText("Max").length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Hide level 2 slots" }));
    expect(screen.queryByRole("group", { name: /Level 2 spell slots/ })).toBeNull();
    // Hidden levels can be brought back while editing.
    await user.click(screen.getByRole("button", { name: "+ Level 2" }));
    expect(screen.getByRole("group", { name: "Level 2: 2 of 2 spell slots remaining" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("button", { name: "+ Level 2" })).toBeNull();
  });
});

describe("calm spell list", () => {
  it("sorts by level then A to Z, with the level first and no buttons until Edit spells", async () => {
    const user = userEvent.setup();
    const sheet = makeSheet({ class: { id: "ranger", name: "Ranger", spellcastingType: "known", spellcastingAbility: "wisdom" } });
    sheet.spellcasting = {
      type: "known",
      cantripsKnown: [{ index: "c", name: "Druidcraft", level: 0, notes: "", components: "V, S" }],
      spellsKnown: [
        { index: "s", name: "Silence", level: 2, notes: "", components: "V, S" },
        { index: "g", name: "Goodberry", level: 1, notes: "", components: "V, S, M" },
        { index: "a", name: "absorb Elements", level: 1, notes: "", components: "S" },
        { index: "cp", name: "Charm Person", level: 1, notes: "", components: "", locked: true, grantedBy: "Fey Wanderer" },
      ],
    };
    renderSheet(sheet);
    await user.click(await screen.findByRole("tab", { name: "Spells" }));

    const rows = [...document.querySelectorAll(".character-sheet__resource-list li")].filter((row) =>
      row.querySelector(".character-sheet__spell-level-pill"),
    );
    expect(rows.map((row) => row.querySelector(".character-sheet__spell-level-pill").textContent)).toEqual([
      "Cantrip",
      "Lv 1",
      "Lv 1",
      "Lv 1",
      "Lv 2",
    ]);
    // Each name starts with its heart (tap to pin it to the top), a drawing
    // with no text; older hearts were the ♡ character, left out here.
    expect(rows.map((row) => row.querySelector(".character-sheet__resource-name").textContent.replace(/^[♡♥]/, ""))).toEqual([
      "Druidcraft",
      "absorb Elements",
      "Charm Person",
      "Goodberry",
      "Silence",
    ]);
    // Calm in play: a source tag, components as text, no buttons.
    expect(rows[2]).toHaveTextContent("From Fey Wanderer");
    expect(screen.queryByRole("button", { name: /^Lock / })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Edit Goodberry/ })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Edit spells" }));
    expect(screen.getByRole("button", { name: "Lock Goodberry" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit Goodberry" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("button", { name: "Edit Goodberry" })).toBeNull();
  });
});

describe("Edit buttons on the other lists", () => {
  it("keeps pencils and trash hidden on Resources and Features lists until their Edit is tapped", async () => {
    const user = userEvent.setup();
    const sheet = makeSheet();
    sheet.resources = [{ id: "r1", name: "Favored Foe", max: 3, current: 3, resetOn: "long", notes: "" }];
    sheet.features = [{ index: "f1", name: "Darkvision", description: "" }];
    sheet.feats = [{ index: "ft1", name: "Alert" }];
    sheet.proficiencies = [{ index: "p1", name: "Light Armor" }];
    renderSheet(sheet);

    await user.click(await screen.findByRole("tab", { name: "Resources" }));
    expect(screen.queryByRole("button", { name: "Edit Favored Foe" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Edit resources" }));
    expect(screen.getByRole("button", { name: "Edit Favored Foe" })).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Features/ }));
    for (const [label, item] of [
      ["Edit features", "Darkvision"],
      ["Edit feats", "Alert"],
      ["Edit proficiencies", "Light Armor"],
    ]) {
      expect(screen.queryByRole("button", { name: `Remove ${item}` })).toBeNull();
      await user.click(screen.getByRole("button", { name: label }));
      expect(screen.getByRole("button", { name: `Remove ${item}` })).toBeInTheDocument();
    }
  });
});

describe("roll bar during level-up", () => {
  it("steps aside while levelling up and comes back on the sheet", async () => {
    const user = userEvent.setup();
    renderSheet(makeSheet());
    expect(await screen.findByText(/Tap a number to roll it/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Level Up" }));
    expect(screen.queryByText(/Tap a number to roll it/)).toBeNull();

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(await screen.findByText(/Tap a number to roll it/)).toBeInTheDocument();
  });
});

describe("editing in place", () => {
  it("opens a feature's edit form in its own row, with Save and Cancel right there", async () => {
    const user = userEvent.setup();
    const sheet = makeSheet();
    sheet.features = [
      { index: "f1", name: "Darkvision", description: "See in the dark." },
      { index: "f2", name: "Beguiling Twist", description: "Old text." },
    ];
    renderSheet(sheet);
    await user.click(await screen.findByRole("tab", { name: /Features/ }));
    await user.click(screen.getByRole("button", { name: "Edit features" }));
    await user.click(screen.getByRole("button", { name: "Edit Beguiling Twist" }));

    // The form is where the row was (Darkvision is still a normal row above).
    const form = document.querySelector(".character-sheet__inline-edit");
    expect(form).toBeInTheDocument();
    expect(within(form).getByDisplayValue("Beguiling Twist")).toBeInTheDocument();
    expect(form.previousElementSibling).toHaveTextContent("Darkvision");
    // Nothing to scroll up for: no Save Changes up by Add Feature.
    expect(screen.getAllByRole("button", { name: "Save Changes" })).toHaveLength(1);

    const description = within(form).getByDisplayValue("Old text.");
    await user.clear(description);
    await user.type(description, "New text.");
    await user.click(within(form).getByRole("button", { name: "Save Changes" }));
    expect(document.querySelector(".character-sheet__inline-edit")).toBeNull();
    expect(screen.getByText("Beguiling Twist")).toBeInTheDocument();

    // Cancel leaves it unchanged.
    await user.click(screen.getByRole("button", { name: "Edit Darkvision" }));
    await user.click(within(document.querySelector(".character-sheet__inline-edit")).getByRole("button", { name: "Cancel" }));
    expect(document.querySelector(".character-sheet__inline-edit")).toBeNull();
  });
});

describe("Initiative on an older sheet", () => {
  it("offers Initiative +3 -> +5 for a stale number and changes it only on Update", async () => {
    const user = userEvent.setup();
    const sheet = makeSheet({ level: 8 });
    sheet.abilityScores = { ...sheet.abilityScores, dexterity: 20 };
    sheet.combat.initiative = 3;
    renderSheet(sheet);

    const box = (await screen.findByText(/out of date/)).closest("[role='status']");
    expect(within(box).getByText("Initiative +3 → +5 (from your Dexterity)")).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: "Initiative" })).toHaveValue(3);
    await user.click(within(box).getByRole("button", { name: "Update" }));
    expect(screen.getByRole("spinbutton", { name: "Initiative" })).toHaveValue(5);
    expect(screen.queryByText(/out of date/)).not.toBeInTheDocument();
  });
});

describe("Primal Awareness free casts on an older sheet", () => {
  it("offers to split the shared pool, keeping a used cast used", async () => {
    const user = userEvent.setup();
    const sheet = makeSheet({ level: 9 });
    sheet.class = { id: "ranger", name: "Ranger", hitDie: 10 };
    sheet.optionalFeatures = { primalAwareness: true };
    sheet.spellcasting = {
      type: "known",
      cantripsKnown: [],
      spellsKnown: ["Speak with Animals", "Beast Sense", "Speak with Plants"].map((name, i) => ({
        index: `pa${i}`,
        name,
        level: i + 1,
        notes: "",
        components: "V, S",
        locked: true,
        grantedBy: "Primal Awareness",
        acquiredAtLevel: [3, 5, 9][i],
      })),
    };
    sheet.resources = [{ id: "pool", name: "Primal Awareness free casts", max: 3, current: 2, resetOn: "long", notes: "" }];
    renderSheet(sheet);

    const box = (await screen.findByText(/out of date/)).closest("[role='status']");
    expect(box).toHaveTextContent(
      "Primal Awareness free casts 2/3 → one free cast each: Speak with Animals, Beast Sense, Speak with Plants (Speak with Animals will show as used; tap a pip to move it)",
    );
    await user.click(within(box).getByRole("button", { name: "Update" }));

    await user.click(screen.getByRole("tab", { name: "Resources" }));
    expect(screen.getByRole("group", { name: "Speak with Animals (free cast): 0 of 1 use remaining" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Beast Sense (free cast): 1 of 1 use remaining" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Speak with Plants (free cast): 1 of 1 use remaining" })).toBeInTheDocument();
    expect(screen.queryByText("Primal Awareness free casts")).toBeNull();
  });
});

describe("Deft Explorer: Tireless on the sheet", () => {
  function tirelessRanger() {
    const sheet = makeSheet({ level: 10 });
    sheet.class = { id: "ranger", name: "Ranger", hitDie: 10 };
    sheet.abilityScores = { ...sheet.abilityScores, wisdom: 14 }; // +2
    sheet.combat.hitPoints = { max: 82, current: 82, temporary: 3 };
    sheet.features = [{ index: "t", name: "Deft Explorer: Tireless", description: "" }];
    return sheet;
  }

  it("rolls 1d8 + Wisdom and lets the player use it as temporary HP or keep theirs", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5); // d8 -> 5, +2 = 7
    const user = userEvent.setup();
    renderSheet(tirelessRanger());
    await user.click(await screen.findByRole("tab", { name: /Features/ }));
    await user.click(screen.getByRole("button", { name: "Roll Tireless temporary HP, 1d8+2" }));

    const offer = (await screen.findByText("Tireless: 7 temporary HP")).closest("[role='status']");
    expect(offer).toHaveTextContent("Temporary HP doesn't stack, so choose one. You have 3 now.");
    await user.click(within(offer).getByRole("button", { name: "Use 7" }));
    expect(screen.getByLabelText("Temporary HP")).toHaveValue(7);
    // Regular and max HP stay as they were.
    expect(screen.getByLabelText("Current HP")).toHaveValue(82);
    expect(screen.getByLabelText("Max HP")).toHaveValue(82);
    expect(screen.queryByText(/Tireless: 7 temporary HP/)).toBeNull();
    vi.restoreAllMocks();
  });

  it("can keep the temporary HP the character already has", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const user = userEvent.setup();
    renderSheet(tirelessRanger());
    await user.click(await screen.findByRole("tab", { name: /Features/ }));
    await user.click(screen.getByRole("button", { name: "Roll Tireless temporary HP, 1d8+2" }));
    await user.click(await screen.findByRole("button", { name: "Keep 3" }));
    expect(screen.getByLabelText("Temporary HP")).toHaveValue(3);
    vi.restoreAllMocks();
  });

  it("says when a short rest takes a level of exhaustion off", async () => {
    const user = userEvent.setup();
    const sheet = tirelessRanger();
    sheet.conditions = [{ key: "exhaustion", level: 2 }];
    sheet.combat.hitDice = { total: 10, remaining: 0, die: 10 };
    renderSheet(sheet);
    await user.click(await screen.findByRole("button", { name: "Short Rest" }));
    await user.click(screen.getByRole("button", { name: "Rest without spending" }));
    expect(await screen.findByText(/Tireless: exhaustion 2 → 1\./)).toBeInTheDocument();
  });
});

describe("red dot for a new optional class feature", () => {
  it("shows on the Features tab and options line, and goes once the options are opened", async () => {
    const user = userEvent.setup();
    const sheet = makeSheet({ level: 10 });
    sheet.class = { id: "ranger", name: "Ranger", hitDie: 10 };
    sheet.optionalFeatures = { favoredFoe: true, deftExplorer: true, primalAwareness: true };
    sheet.features = [{ index: "h", name: "Hide in Plain Sight", description: "" }];
    renderSheet(sheet);

    const tab = await screen.findByRole("tab", { name: /^Features \(.*something new\)$/ });
    await user.click(tab);
    expect(screen.getByRole("img", { name: "1 new to look at" })).toBeInTheDocument();

    // Open the options and leave Nature's Veil off: the dots still go.
    await user.click(screen.getByText(/Optional class features \(Tasha's\)/));
    expect(screen.queryByRole("img", { name: /new to look at/ })).toBeNull();
    expect(screen.getByRole("tab", { name: /^Features/ }).getAttribute("aria-label") ?? "").not.toMatch(/something new/);
    // Hide in Plain Sight is still there; nothing was switched.
    expect(screen.getByText("Hide in Plain Sight")).toBeInTheDocument();
  });
});

describe("sort and show on the sheet's lists", () => {
  const rowNames = (list) =>
    within(list)
      .getAllByRole("listitem")
      .map((row) => row.textContent);

  it("sorts spells by school with headings, shows only concentration spells, and remembers the choice", async () => {
    installFakeStorage();
    const user = userEvent.setup();
    const sheet = makeSheet({ class: { id: "ranger", name: "Ranger", spellcastingType: "known", spellcastingAbility: "wisdom" } });
    sheet.spellcasting = {
      type: "known",
      cantripsKnown: [],
      spellsKnown: [
        { index: "s", name: "Silence", level: 2, components: "V, S", school: "Illusion", duration: "Up to 10 minutes", concentration: true, ritual: true, castingTime: "1 action" },
        { index: "h", name: "Hunter's Mark", level: 1, components: "V", school: "Divination", duration: "Up to 1 hour", concentration: true, castingTime: "1 bonus action" },
        { index: "g", name: "Goodberry", level: 1, components: "V, S, M", school: "Transmutation", duration: "Instantaneous", castingTime: "1 action" },
      ],
      spellSlots: [],
    };
    const { unmount } = renderSheet(sheet);
    await user.click(await screen.findByRole("tab", { name: "Spells" }));
    const list = () => screen.getByRole("heading", { name: "Spells", level: 2 }).closest("section").querySelector("ul");

    // The default: by level, then A to Z.
    // Each row starts with the level, then the components, then the name.
    // (The favourite heart before the name is a drawing, so it adds no text.)
    expect(rowNames(list())[0]).toMatch(/^Lv 1V, S, MGoodberry/);
    expect(screen.getAllByText("Conc", { selector: "span" })).toHaveLength(2);
    expect(screen.getByText("Ritual", { selector: "span" })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Sort Spells"), "school");
    expect(rowNames(list()).filter((row) => !row.startsWith("Lv"))).toEqual(["Divination", "Illusion", "Transmutation"]);

    await user.selectOptions(screen.getByLabelText("Sort Spells"), "duration");
    expect(rowNames(list()).filter((row) => !row.startsWith("Lv"))).toEqual(["Instantaneous", "10 minutes", "1 hour"]);

    await user.selectOptions(screen.getByLabelText("Show Spells"), "concentration");
    expect(screen.queryByText("Goodberry")).toBeNull();
    expect(screen.getByText("2 of 3")).toBeInTheDocument();

    // Still sorted by duration and filtered after coming back.
    unmount();
    renderSheet(sheet);
    await user.click(await screen.findByRole("tab", { name: "Spells" }));
    expect(screen.getByLabelText("Sort Spells")).toHaveValue("duration");
    expect(screen.getByLabelText("Show Spells")).toHaveValue("concentration");
  });

  it("groups resources by the rest that refills them, and shows only used-up ones", async () => {
    installFakeStorage();
    const user = userEvent.setup();
    const sheet = makeSheet();
    sheet.resources = [
      { id: "r1", name: "Favored Foe", max: 4, current: 0, resetOn: "long", notes: "" },
      { id: "r2", name: "Second Wind", max: 1, current: 1, resetOn: "short", notes: "" },
      { id: "r3", name: "Beast Sense (free cast)", max: 1, current: 1, resetOn: "long", freeCastFor: "Beast Sense", notes: "" },
    ];
    renderSheet(sheet);
    await user.click(await screen.findByRole("tab", { name: "Resources" }));
    const list = () => screen.getByRole("heading", { name: "Resources" }).closest("section").querySelector("ul");

    await user.selectOptions(screen.getByLabelText("Sort Resources"), "rest");
    const rows = rowNames(list());
    expect(rows[0]).toBe("Short rest");
    expect(rows[1]).toContain("Second Wind");
    expect(rows[2]).toBe("Long rest");
    expect(rows[3]).toContain("Beast Sense (free cast)");
    expect(rows[4]).toContain("Favored Foe");

    await user.selectOptions(screen.getByLabelText("Sort Resources"), "max");
    expect(rowNames(list())[0]).toContain("Favored Foe");

    await user.selectOptions(screen.getByLabelText("Show Resources"), "spent");
    expect(rowNames(list())).toHaveLength(1);
    await user.selectOptions(screen.getByLabelText("Show Resources"), "free");
    expect(rowNames(list())[0]).toContain("Beast Sense");
  });

  it("adds a spell's school, duration, concentration and ritual from the form", async () => {
    installFakeStorage();
    const user = userEvent.setup();
    const sheet = makeSheet({ class: { id: "ranger", name: "Ranger", spellcastingType: "known", spellcastingAbility: "wisdom" } });
    sheet.spellcasting = { type: "known", cantripsKnown: [], spellsKnown: [], spellSlots: [] };
    renderSheet(sheet);
    await user.click(await screen.findByRole("tab", { name: "Spells" }));
    await user.click(screen.getByRole("button", { name: "Add Spell" }));
    await user.type(screen.getByPlaceholderText("Spell name (e.g. Bless)"), "Beast Sense");
    await user.selectOptions(screen.getByDisplayValue("School"), "Divination");
    await user.type(screen.getByPlaceholderText("Duration (e.g. 1 hour)"), "Up to 1 hour");
    await user.click(screen.getByRole("checkbox", { name: "Concentration" }));
    await user.click(screen.getByRole("checkbox", { name: "Ritual" }));
    await user.click(screen.getAllByRole("button", { name: "Add Spell" }).at(-1));
    expect(screen.getByText("Beast Sense")).toBeInTheDocument();
    expect(screen.getByText("Conc", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("Ritual", { selector: "span" })).toBeInTheDocument();
  });
});

describe("Elemental Weapon on the sheet", () => {
  // A made-up level 11 Ranger (never Pippa's real sheet).
  function makeRanger() {
    const sheet = makeSheet({
      class: { id: "ranger", name: "Ranger", spellcastingType: "known", spellcastingAbility: "wisdom" },
    });
    sheet.level = 11;
    sheet.attacks = [
      { index: "a1", name: "The Darling Deceiver", baseWeapon: "Dagger", toHit: 9, damage: "1d4+5", damageType: "Piercing", notes: "" },
    ];
    sheet.spellcasting = {
      type: "known",
      cantripsKnown: [],
      spellsKnown: [{ index: "ew", name: "Elemental Weapon", level: 3, components: "V, S" }],
      spellSlots: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((level) => ({
        level,
        max: level <= 3 ? 3 : 0,
        current: level <= 3 ? 3 : 0,
      })),
    };
    return sheet;
  }
  const attackRow = () => screen.getByText("The Darling Deceiver").closest(".character-sheet__attacks-row");
  const lastSaved = () => saveCharacter.mock.calls.at(-1)[0];

  it("is cast from the Spells tab, enchants the weapon on Actions, and ends with concentration", async () => {
    installFakeStorage();
    saveCharacter.mockClear();
    const user = userEvent.setup();
    renderSheet(makeRanger());

    await user.click(await screen.findByRole("tab", { name: "Spells" }));
    await user.click(screen.getByRole("button", { name: "Cast Elemental Weapon" }));
    await user.selectOptions(screen.getByLabelText("Damage type"), "Fire");
    expect(screen.getByText(/\+10 to hit/).closest("p")).toHaveTextContent("+9 → +10 to hit · 1d4+5 piercing + 1d4 fire");
    await user.click(screen.getByRole("button", { name: "Cast Elemental Weapon (level 3 slot)" }));

    // The slot is spent and concentration is on it.
    expect(screen.getByRole("group", { name: "Level 3: 2 of 3 spell slots remaining" })).toBeInTheDocument();
    expect(screen.getByText(/Concentrating/).closest(".concentration__badge")).toHaveTextContent("Elemental Weapon");
    expect(
      screen.getAllByRole("status").some((el) => /Elemental Weapon \(fire\) on The Darling Deceiver/.test(el.textContent)),
    ).toBe(true);

    // Actions: +10, the weapon's damage, and a separate 1d4 fire.
    await user.click(screen.getByRole("tab", { name: "Actions" }));
    expect(attackRow()).toHaveTextContent("✨ +10");
    expect(attackRow()).toHaveTextContent("1d4+5 piercing +1d4 fire");

    // Saved with the effect, and with the weapon's own numbers unchanged.
    await vi.waitFor(() => expect(lastSaved().activeEffects).toHaveLength(1), { timeout: 2000 });
    expect(lastSaved().attacks[0]).toMatchObject({ toHit: 9, damage: "1d4+5" });
    expect(lastSaved().concentration).toEqual({ spell: "Elemental Weapon", effectId: lastSaved().activeEffects[0].id });

    // Dropping concentration ends it: back to +9 and plain damage.
    await user.click(screen.getByRole("button", { name: "Stop concentrating on Elemental Weapon" }));
    expect(attackRow()).toHaveTextContent("+9");
    expect(attackRow()).not.toHaveTextContent("fire");
    await vi.waitFor(() => expect(lastSaved().activeEffects).toEqual([]), { timeout: 2000 });
  });

  it("is still there after a reload, and a long rest ends it", async () => {
    installFakeStorage();
    const user = userEvent.setup();
    const sheet = makeRanger();
    sheet.activeEffects = [
      { id: "e1", key: "elementalWeapon", spell: "Elemental Weapon", slotLevel: 3, attackIndex: "a1", attackName: "The Darling Deceiver", damageType: "Cold", concentration: true },
    ];
    sheet.concentration = { spell: "Elemental Weapon", effectId: "e1" };
    renderSheet(sheet);

    await user.click(await screen.findByRole("tab", { name: "Actions" }));
    expect(attackRow()).toHaveTextContent("✨ +10");
    expect(attackRow()).toHaveTextContent("1d4 cold");

    await user.click(screen.getByRole("button", { name: "Long Rest" }));
    expect(screen.getByText(/Elemental Weapon ended\./)).toBeInTheDocument();
    expect(attackRow()).toHaveTextContent("+9");
    expect(document.querySelector(".concentration__badge")).toBeNull();
  });

  it("ends from the weapon's own End button", async () => {
    installFakeStorage();
    const user = userEvent.setup();
    const sheet = makeRanger();
    sheet.activeEffects = [
      { id: "e1", key: "elementalWeapon", spell: "Elemental Weapon", slotLevel: 5, attackIndex: "a1", attackName: "The Darling Deceiver", damageType: "Thunder", concentration: true },
    ];
    sheet.concentration = { spell: "Elemental Weapon", effectId: "e1" };
    renderSheet(sheet);

    await user.click(await screen.findByRole("tab", { name: "Actions" }));
    expect(attackRow()).toHaveTextContent("✨ +11");
    expect(attackRow()).toHaveTextContent("2d4 thunder");
    await user.click(screen.getByRole("button", { name: "End Elemental Weapon" }));
    expect(attackRow()).toHaveTextContent("+9");
    expect(document.querySelector(".concentration__badge")).toBeNull();
  });

  it("sends the fire damage separately when attacking a monster at the table", async () => {
    installFakeStorage();
    vi.spyOn(Math, "random").mockReturnValue(0.5); // every d4 -> 3
    const user = userEvent.setup();
    const me = { id: "me", name: "Test", kind: "player", initiative: 15, attack_state: "hit", attack_crit: false };
    fakeTurn.value = {
      table: { id: "t1", name: "Test night", round: 1, current_combatant_id: "me" },
      tableName: "Test night",
      activeTables: [],
      switchTable: () => {},
      endTurn: () => {},
      round: 1,
      combatants: [{ id: "g", name: "Goblin", kind: "monster", status: "healthy" }, me],
      now: null,
      next: null,
      upcoming: [],
      myCombatant: me,
      isMyTurn: true,
      latestEvent: null,
      damageRequests: [],
      refresh: () => {},
    };
    const sheet = makeRanger();
    sheet.activeEffects = [
      { id: "e1", key: "elementalWeapon", spell: "Elemental Weapon", slotLevel: 3, attackIndex: "a1", attackName: "The Darling Deceiver", damageType: "Fire", concentration: true },
    ];
    sheet.concentration = { spell: "Elemental Weapon", effectId: "e1" };
    renderSheet(sheet);

    await user.click(await screen.findByRole("tab", { name: "Actions" }));
    await user.click(screen.getByRole("button", { name: "Attack" }));
    const panel = screen.getByRole("region", { name: "Attack with The Darling Deceiver" });
    expect(within(panel).getByText("+10 to hit")).toBeInTheDocument();
    await user.click(within(panel).getByRole("button", { name: "Roll damage" }));
    await user.click(within(panel).getByRole("button", { name: "Deal 11 damage" }));
    expect(dealDamage).toHaveBeenCalledWith("t1", 11, [
      { amount: 8, type: "piercing", source: "The Darling Deceiver" },
      { amount: 3, type: "fire", source: "Elemental Weapon" },
    ]);
    fakeTurn.value = null;
    vi.restoreAllMocks();
  });

  it("puts the spell's components in a slot before its name, and Cast on the far right", async () => {
    installFakeStorage();
    const user = userEvent.setup();
    renderSheet(makeRanger());
    await user.click(await screen.findByRole("tab", { name: "Spells" }));
    const row = screen.getByText("Elemental Weapon").closest("li");
    const slot = row.querySelector(".character-sheet__spell-components--slot");
    expect(slot).toHaveTextContent("V, S");
    // Level pill, then components, then the name.
    expect(row.querySelector(".character-sheet__spell-level-pill").nextElementSibling).toBe(slot);
    const cast = within(row).getByRole("button", { name: "Cast Elemental Weapon" });
    expect(cast).toHaveTextContent("✨ Cast");
    await user.click(cast);
    expect(cast).toHaveTextContent("Close");
    expect(cast).toHaveAttribute("aria-expanded", "true");
  });
});

describe("CharacterSheetPage on a weak signal", () => {
  function renderAt(sheetId) {
    return render(
      <MemoryRouter initialEntries={[`/characters/${sheetId}`]}>
        <Routes>
          <Route path="/characters/:id" element={<CharacterSheetPage />} />
        </Routes>
      </MemoryRouter>,
    );
  }

  it("shows a player's character to their DM as a note, not an editable sheet", async () => {
    installFakeStorage();
    saveCharacter.mockClear();
    const sheet = { ...makeSheet({ name: "Pippa" }), ownerId: "player-1" };
    getCharacter.mockResolvedValue(sheet);
    renderAt(sheet.id);

    expect(await screen.findByRole("heading", { name: "Pippa belongs to another player" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to your DM tables" })).toHaveAttribute("href", "/dm");
    expect(screen.queryByLabelText("Gold")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Level Up/ })).not.toBeInTheDocument();
    expect(saveCharacter).not.toHaveBeenCalled();
  });

  it("opens your own character as usual", async () => {
    installFakeStorage();
    const sheet = { ...makeSheet({ name: "Mine" }), ownerId: "user-1" };
    getCharacter.mockResolvedValue(sheet);
    renderAt(sheet.id);
    expect(await screen.findByRole("heading", { name: "Mine" })).toBeInTheDocument();
    expect(screen.getByLabelText("Gold")).toBeInTheDocument();
  });

  it("says so, instead of loading forever, when the sheet can't be reached and there's no copy", async () => {
    installFakeStorage();
    getCharacter.mockRejectedValue(new Error("Failed to fetch"));
    renderAt("nope");

    expect(await screen.findByRole("heading", { name: "Can't reach QuestKeeper right now" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("opens the copy kept on this device when the server can't be reached", async () => {
    installFakeStorage();
    const sheet = makeSheet({ name: "Offline Pippa" });
    writeSheetCache(sheet.id, { sheet, synced: true, baseUpdatedAt: "t0" });
    getCharacter.mockRejectedValue(new Error("Failed to fetch"));
    renderAt(sheet.id);

    expect(await screen.findByRole("heading", { name: "Offline Pippa" })).toBeInTheDocument();
    expect(screen.getByText(/Can't reach QuestKeeper right now, so this is the copy saved on this device/)).toBeInTheDocument();
  });

  it("keeps changes and says so when a save can't get through", async () => {
    installFakeStorage();
    const user = userEvent.setup();
    const sheet = makeSheet({ name: "Saving Pippa", gold: 0 });
    getCharacter.mockResolvedValue(sheet);
    saveCharacter.mockRejectedValueOnce(new Error("Failed to fetch")).mockResolvedValue({});
    renderAt(sheet.id);

    const gold = await screen.findByLabelText("Gold");
    await user.clear(gold);
    await user.type(gold, "25");

    expect(await screen.findByText(/Not saved yet\. Your changes are kept on this device/, {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try now" })).toBeInTheDocument();

    // And "Try now" gets it through.
    await user.click(screen.getByRole("button", { name: "Try now" }));
    await vi.waitFor(() => expect(screen.queryByText(/Not saved yet/)).not.toBeInTheDocument());
  });

  it("when another device saved first, shows the newer sheet and asks which to keep, and Keep my changes saves on top of it", async () => {
    installFakeStorage();
    const user = userEvent.setup();
    const mine = { ...makeSheet({ name: "Two Devices", gold: 0 }), updatedAt: "t1" };
    const newer = { ...mine, gold: 7, updatedAt: "t2" };
    getCharacter.mockReset().mockResolvedValueOnce(mine).mockResolvedValue(newer);
    saveCharacter.mockReset().mockRejectedValueOnce(Object.assign(new Error("changed"), { code: "version_conflict" })).mockResolvedValue({ updatedAt: "t3" });
    renderAt(mine.id);

    const gold = await screen.findByLabelText("Gold");
    await user.clear(gold);
    await user.type(gold, "25");

    // The newer version is shown, and nothing was overwritten.
    expect(await screen.findByText(/changed on another device while your edits were waiting/, {}, { timeout: 3000 })).toBeInTheDocument();
    await vi.waitFor(() => expect(screen.getByLabelText("Gold")).toHaveValue(7), { timeout: 4000 });
    expect(saveCharacter).toHaveBeenCalledTimes(1);
    expect(saveCharacter.mock.calls[0][1]).toEqual({ baseUpdatedAt: "t1" });

    // Keep my changes: saved over the newer version, from the newer base.
    await user.click(screen.getByRole("button", { name: "Keep my changes" }));
    await vi.waitFor(() => expect(saveCharacter).toHaveBeenCalledTimes(2), { timeout: 3000 });
    expect(saveCharacter.mock.calls[1][0].gold).toBe(25);
    expect(saveCharacter.mock.calls[1][1]).toEqual({ baseUpdatedAt: "t2" });
  });

  it("brings an idle sheet up to date when you come back to the tab after changing it elsewhere", async () => {
    installFakeStorage();
    const mine = { ...makeSheet({ name: "Stale Tab", gold: 1 }), updatedAt: "t1" };
    const newer = { ...mine, gold: 40, updatedAt: "t2" };
    getCharacter.mockReset().mockResolvedValueOnce(mine).mockResolvedValue(newer);
    saveCharacter.mockReset().mockResolvedValue({});
    renderAt(mine.id);

    expect(await screen.findByLabelText("Gold")).toHaveValue(1);
    document.dispatchEvent(new Event("visibilitychange"));

    await vi.waitFor(() => expect(screen.getByLabelText("Gold")).toHaveValue(40), { timeout: 4000 });
    expect(screen.getByText("Updated with changes you made on another device.")).toBeInTheDocument();
    expect(saveCharacter).not.toHaveBeenCalled();
  });

  it("brings back changes from a visit that ended before they saved", async () => {
    installFakeStorage();
    const server = makeSheet({ name: "Recovered Pippa", gold: 5 });
    writeSheetCache(server.id, { sheet: { ...server, gold: 99 }, synced: false, baseUpdatedAt: server.updatedAt });
    getCharacter.mockResolvedValue(server);
    renderAt(server.id);

    expect(await screen.findByLabelText("Gold")).toHaveValue(99);
    expect(screen.getByText(/Changes from last time hadn't saved/)).toBeInTheDocument();
  });
});

describe("the open tab is part of the address", () => {
  function SheetAt({ url, sheet }) {
    getCharacter.mockResolvedValue(sheet);
    return (
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path="/characters/:id" element={<CharacterSheetPage />} />
        </Routes>
      </MemoryRouter>
    );
  }

  it("opens on the tab named in the address, so a reload keeps it", async () => {
    const sheet = makeSheet();
    render(<SheetAt url={`/characters/${sheet.id}?tab=inventory`} sheet={sheet} />);
    expect(await screen.findByRole("tab", { name: /Inventory/, selected: true })).toBeInTheDocument();
  });

  it("falls back to Actions for a tab this character doesn't have", async () => {
    const sheet = makeSheet();
    render(<SheetAt url={`/characters/${sheet.id}?tab=not-a-tab`} sheet={sheet} />);
    expect(await screen.findByRole("tab", { name: /Actions/, selected: true })).toBeInTheDocument();
  });
});

describe("Companions on the Actions tab", () => {
  const companionsSaved = () => (saveCharacter.mock.calls.at(-1)?.[0]?.companions ?? []).length;

  it("cancelling Add companion saves nothing; adding saves exactly one card", async () => {
    const user = userEvent.setup();
    saveCharacter.mockClear();
    renderSheet(makeSheet());

    const companions = await screen.findByRole("region", { name: /Companions/ });
    expect(within(companions).getByText(/can have its own card here/)).toBeInTheDocument();

    await user.click(within(companions).getByRole("button", { name: "+ Add companion" }));
    await user.click(screen.getByRole("button", { name: /Pet, mount/ }));
    await user.type(within(screen.getByRole("form", { name: "Add a pet, mount or familiar" })).getByLabelText("Name"), "Victory");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(saveCharacter).not.toHaveBeenCalled();
    expect(screen.queryByRole("region", { name: "Victory, your companion" })).toBeNull();

    await user.click(within(companions).getByRole("button", { name: "+ Add companion" }));
    await user.click(screen.getByRole("button", { name: /Pet, mount/ }));
    const form = screen.getByRole("form", { name: "Add a pet, mount or familiar" });
    await user.type(within(form).getByLabelText("Name"), "Victory");
    await user.type(within(form).getByLabelText("Max HP"), "11");
    await user.click(within(form).getByRole("button", { name: "Add companion" }));

    expect(await screen.findByRole("region", { name: "Victory, your companion" })).toBeInTheDocument();
    await waitFor(() => expect(companionsSaved()).toBe(1));
    expect(screen.getByLabelText("Victory's current HP")).toHaveValue(11);
  });

  it("offers a Jump to companions link by the attacks once there's a companion", async () => {
    const sheet = makeSheet();
    sheet.attacks = [{ index: "a1", name: "Javelin", toHit: 5, damage: "1d6+3", damageType: "Piercing", notes: "" }];
    sheet.companions = [{ id: "c1", name: "Victory", hitPoints: { current: 11, max: 11 }, attacks: [] }];
    const user = userEvent.setup();
    renderSheet(sheet);
    await user.click(await screen.findByRole("button", { name: "Jump to companions" }));
    expect(screen.getByRole("heading", { name: "Companions" })).toHaveFocus();
  });
});

describe("companion HP in a fight", () => {
  afterEach(() => {
    fakeTurn.value = null;
  });

  // This character is fighting, with its companion Ash brought in; the DM's
  // screen has Ash at `hp`.
  function fightWithAsh(hp) {
    const me = { id: "me", name: "Test", kind: "player", initiative: 15, created_at: "1" };
    const ash = { id: "ash", name: "Ash", kind: "ally", initiative: 15, owner_id: "u1", follows_id: "me", companion_hp: hp, companion_max_hp: 20 };
    return {
      table: { id: "t1", name: "Test night", round: 1, current_combatant_id: "me" },
      tableName: "Test night",
      activeTables: [],
      switchTable: () => {},
      endTurn: () => {},
      round: 1,
      combatants: [me, ash],
      now: null,
      next: null,
      upcoming: [],
      myCombatant: me,
      myCompanions: [ash],
      isMyTurn: true,
      latestEvent: null,
      damageRequests: [],
      refresh: () => {},
    };
  }

  function sheetWithAsh() {
    return addCompanion(makeSheet(), { name: "Ash", hitPoints: { current: 20, max: 20 } });
  }

  it("shows damage the DM dealt the companion on its card, and saves it", async () => {
    installFakeStorage();
    saveCharacter.mockClear();
    const user = userEvent.setup();
    fakeTurn.value = fightWithAsh(7);
    renderSheet(sheetWithAsh());

    await user.click(await screen.findByRole("tab", { name: "Actions" }));
    expect(screen.getByLabelText("Ash's current HP")).toHaveValue(7);
    await waitFor(() => expect(saveCharacter.mock.calls.at(-1)[0].companionCreature.hitPoints).toEqual({ current: 7, max: 20 }));
  });

  it("sends HP the player types on the card to the DM's screen", async () => {
    const user = userEvent.setup();
    setCompanionHp.mockClear();
    fakeTurn.value = fightWithAsh(20);
    renderSheet(sheetWithAsh());

    await user.click(await screen.findByRole("tab", { name: "Actions" }));
    const hp = screen.getByLabelText("Ash's current HP");
    await user.tripleClick(hp);
    await user.keyboard("15");
    expect(hp).toHaveValue(15);
    await waitFor(() => expect(setCompanionHp).toHaveBeenCalledWith("ash", 15), { timeout: 2000 });
    // Only the finished number goes out, not the "1" on the way to it.
    expect(setCompanionHp).toHaveBeenCalledTimes(1);
  });
});

describe("the Damage / Heal box and health bar", () => {
  it("closes when you click somewhere else, or press Escape", async () => {
    const user = userEvent.setup();
    renderSheet(makeSheet());

    const button = await screen.findByRole("button", { name: "± Damage / Heal" });
    await user.click(button);
    await user.type(screen.getByLabelText("How much?"), "5");
    expect(screen.getByLabelText("How much?")).toBeInTheDocument();
    await user.click(document.body);
    expect(screen.queryByLabelText("How much?")).not.toBeInTheDocument();

    await user.click(button);
    await user.keyboard("{Escape}");
    expect(screen.queryByLabelText("How much?")).not.toBeInTheDocument();
  });

  it.each([
    [20, "var(--qk-moss)"],
    [15, "var(--qk-moss)"],
    [10, "var(--qk-warning)"],
    [4, "var(--qk-danger)"],
  ])("colours the bar for %i of 20 hit points", async (current, color) => {
    const sheet = makeSheet();
    sheet.combat.hitPoints = { max: 20, current, temporary: 0 };
    const { container } = renderSheet(sheet);

    await screen.findByLabelText("Current HP");
    expect(container.querySelector(".character-sheet__hp-bar > span").style.backgroundColor).toBe(color);
  });
});

