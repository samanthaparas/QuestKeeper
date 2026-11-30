import { describe, it, expect } from "vitest";
import {
  NEW_ENCOUNTER_MESSAGE,
  activeReminders,
  eventTone,
  getDmPrepSteps,
  getPlayerTableTip,
  hasActiveNudge,
  isHousekeepingMessage,
  latestGameEvent,
  nudgeMessage,
} from "./tableGuidance";

const player = (name, initiative = null) => ({
  kind: "player",
  name,
  initiative,
});
const monster = (name, initiative = null) => ({
  kind: "monster",
  name,
  initiative,
});

function summary(steps) {
  return steps.map(
    (step) =>
      `${step.id}:${step.done ? "done" : "todo"}${step.current ? "*" : ""}`,
  );
}

describe("getDmPrepSteps", () => {
  it("starts with sharing the join code on an empty table", () => {
    const steps = getDmPrepSteps({ combatants: [] });

    expect(summary(steps)).toEqual([
      "invite:todo*",
      "monsters:todo",
      "initiative:todo",
      "start:todo",
    ]);
    expect(steps[0].detail).toMatch(/Join a table/);
  });

  it("ticks off joined players and added monsters", () => {
    const steps = getDmPrepSteps({
      combatants: [player("Billie"), player("Rowan"), monster("Goblin 1")],
    });

    expect(summary(steps)).toEqual([
      "invite:done",
      "monsters:done",
      "initiative:todo*",
      "start:todo",
    ]);
    expect(steps[0].detail).toBe(
      "2 players have joined. More can join any time.",
    );
  });

  it("names who still needs to roll initiative, shortening long lists", () => {
    const steps = getDmPrepSteps({
      combatants: [
        player("Billie", 15),
        monster("Goblin 1"),
        monster("Goblin 2"),
        monster("Goblin 3"),
        monster("Goblin 4"),
        monster("Goblin 5"),
      ],
    });

    expect(steps[2].detail).toBe(
      "Still waiting on Goblin 1, Goblin 2, Goblin 3 and 2 more.",
    );
  });

  it("points at Start combat once everyone has rolled", () => {
    const steps = getDmPrepSteps({
      combatants: [player("Billie", 15), monster("Goblin", 9)],
    });

    expect(summary(steps)).toEqual([
      "invite:done",
      "monsters:done",
      "initiative:done",
      "start:todo*",
    ]);
  });

  it("marks everything done once combat is running", () => {
    const steps = getDmPrepSteps({
      combatants: [player("Billie", 15), monster("Goblin", 9)],
      combatActive: true,
    });

    expect(steps.every((step) => step.done && !step.current)).toBe(true);
  });
});

describe("getPlayerTableTip", () => {
  it("says nothing before the player has a row or an initiative", () => {
    expect(getPlayerTableTip({ me: undefined })).toBeNull();
    expect(getPlayerTableTip({ me: player("Billie") })).toBeNull();
  });

  it("reassures a player who has rolled and is waiting for the fight", () => {
    expect(getPlayerTableTip({ me: player("Billie", 12) })).toMatch(
      /You're ready/,
    );
  });

  it("explains where to attack on the player's turn", () => {
    expect(
      getPlayerTableTip({
        me: player("Billie", 12),
        combatActive: true,
        isMyTurn: true,
      }),
    ).toMatch(/open the Actions tab and tap Attack/);
  });

  it("explains the sheet banner while waiting for a turn", () => {
    expect(
      getPlayerTableTip({ me: player("Billie", 12), combatActive: true }),
    ).toMatch(/banner on your character sheet/);
  });
});

describe("hasActiveNudge", () => {
  const nudge = { message: nudgeMessage("Billie") };
  const reset = { message: NEW_ENCOUNTER_MESSAGE };
  const other = {
    message: "Billie attacks Kobold with Dagger (rolled 15). That hits!",
  };

  it("finds a nudge for that player", () => {
    expect(hasActiveNudge([other, nudge], "Billie")).toBe(true);
    expect(hasActiveNudge([nudge], "Rowan")).toBe(false);
  });

  it("ignores nudges from before the last new encounter", () => {
    expect(hasActiveNudge([reset, nudge], "Billie")).toBe(false);
    expect(hasActiveNudge([nudge, reset], "Billie")).toBe(true);
  });

  it("handles no events", () => {
    expect(hasActiveNudge(undefined, "Billie")).toBe(false);
  });
});

describe("latestGameEvent", () => {
  const attack = {
    id: "a",
    message: "Dangit attacks Goblin 4 with Dagger (rolled 15). That hits!",
  };

  it("skips nudges and the new-encounter marker for the turn banner", () => {
    const events = [
      { id: "n", message: nudgeMessage("Dangit") },
      { id: "r", message: NEW_ENCOUNTER_MESSAGE },
      attack,
    ];
    expect(latestGameEvent(events)).toBe(attack);
  });

  it("returns null when there is nothing but housekeeping", () => {
    expect(
      latestGameEvent([{ id: "n", message: nudgeMessage("Dangit") }]),
    ).toBeNull();
    expect(latestGameEvent()).toBeNull();
  });

  it("only treats real nudge lines as housekeeping", () => {
    expect(isHousekeepingMessage(nudgeMessage("Sir Pip"))).toBe(true);
    expect(isHousekeepingMessage("🔔 The bell tolls")).toBe(false);
    expect(isHousekeepingMessage(attack.message)).toBe(false);
  });
});

describe("getDmPrepSteps: short status lines", () => {
  it("counts players, creatures and who is still to roll", () => {
    const steps = getDmPrepSteps({
      combatants: [player("Billie", 15), player("Rowan"), monster("Goblin 1"), monster("Goblin 2")],
      canStart: true,
    });
    expect(steps.map((step) => step.status)).toEqual([
      "2 players joined",
      "2 creatures added",
      "Waiting for 3 initiatives",
      "Ready to start",
    ]);
  });

  it("uses the singular, and says what is missing on an empty table", () => {
    expect(getDmPrepSteps({ combatants: [player("Billie", 12), monster("Wolf", 8)], canStart: true }).map((step) => step.status)).toEqual([
      "1 player joined",
      "1 creature added",
      "Everyone has rolled",
      "Ready to start",
    ]);
    expect(getDmPrepSteps({ combatants: [], canStart: false }).map((step) => step.status)).toEqual([
      "No players yet",
      "None added yet",
      "Nobody to roll yet",
      "Set at least one initiative",
    ]);
  });

  it("says combat is on once it has started", () => {
    expect(getDmPrepSteps({ combatants: [player("Billie", 12)], combatActive: true })[3].status).toBe("Combat is on");
  });
});

describe("eventTone", () => {
  it("calls hurting lines damage", () => {
    expect(eventTone({ message: "Vracien Marlowe takes 12 damage." })).toBe("damage");
    expect(eventTone({ message: "(Shroom) hits Vracien Marlowe for 17!" })).toBe("damage");
    expect(eventTone({ message: "StarShard Corpse (Shroom) is down!" })).toBe("damage");
    expect(eventTone({ message: "Pippa is down!" }, [{ kind: "player", name: "Pippa" }])).toBe("damage");
    expect(eventTone({ kind: "damage", message: "Ouch" })).toBe("damage");
  });

  it("calls healing lines healing", () => {
    expect(eventTone({ message: "Ash looks healthier." })).toBe("healing");
    expect(eventTone({ kind: "healing", message: "Cure Wounds on Pippa" })).toBe("healing");
  });

  it("calls a fallen enemy good news", () => {
    const fight = [
      { kind: "monster", name: "Brown Bear" },
      { kind: "player", name: "Pippa" },
      { kind: "ally", name: "Victory" },
    ];
    expect(eventTone({ message: "Brown Bear is down!" }, fight)).toBe("victory");
    // A friendly NPC going down is bad news, like a player.
    expect(eventTone({ message: "Victory is down!" }, fight)).toBe("damage");
    // Someone else with a similar name, or no list at all, stays red.
    expect(eventTone({ message: "Brown Bear Cub is down!" }, fight)).toBe("damage");
    expect(eventTone({ message: "Brown Bear is down!" })).toBe("damage");
  });

  it("leaves everything else plain", () => {
    expect(eventTone({ message: "Billie attacks Kobold with Dagger (rolled 15). That hits!" })).toBe("");
    expect(eventTone({ message: "Pippa ends their turn." })).toBe("");
    expect(eventTone(null)).toBe("");
  });
});


describe("activeReminders", () => {
  const now = new Date("2026-11-30T20:00:00Z").getTime();
  const at = (minutesAgo) => new Date(now - minutesAgo * 60000).toISOString();
  const fight = { id: "r1", kind: "reminder", message: "⏰ Pippa reminds the DM to end the fight.", created_at: at(2) };
  const session = { id: "r2", kind: "reminder", message: "⏰ Billie reminds the DM to start the next session.", created_at: at(3) };

  it("shows fresh reminders, newest first", () => {
    expect(activeReminders([fight, session], { combatActive: true, now })).toEqual([fight, session]);
  });

  it("drops a reminder once the job is done", () => {
    expect(activeReminders([fight], { combatActive: false, now })).toEqual([]);
    const started = { id: "e1", kind: null, message: "📖 Session 3 has started.", created_at: at(1) };
    expect(activeReminders([started, session], { now })).toEqual([]);
  });

  it("drops dismissed, repeated and old reminders", () => {
    const older = { ...fight, id: "r0", created_at: at(5) };
    expect(activeReminders([fight, older], { combatActive: true, dismissed: ["r1"], now })).toEqual([]);
    const stale = { ...session, created_at: at(45) };
    expect(activeReminders([stale], { now })).toEqual([]);
  });
});
