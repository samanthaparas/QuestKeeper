// First-time help for Tables: a DM prep checklist that ticks itself off from
// the table's real state, and a one-line "what now?" tip for players. Only
// public combatant fields are read here (names, kind, initiative), never
// anything from the DM's secret stat blocks.

function hasInitiative(combatant) {
  return combatant.initiative !== null && combatant.initiative !== undefined;
}

function listNames(names) {
  if (names.length <= 3) return names.join(", ");
  return `${names.slice(0, 3).join(", ")} and ${names.length - 3} more`;
}

// The four things a DM does before a fight, in order. `current` marks the
// first step that isn't done yet, so the page can highlight it.
// `status` is the short line shown on the step itself; `detail` is the longer
// explanation (and the names of who is still waiting) behind "Step details".
// canStart: whether Start combat is allowed right now (the page's own rule).
export function getDmPrepSteps({ combatants = [], combatActive = false, canStart = true }) {
  const players = combatants.filter((combatant) => combatant.kind === "player");
  const npcs = combatants.filter((combatant) => combatant.kind !== "player");
  const waiting = combatants.filter((combatant) => !hasInitiative(combatant));

  const steps = [
    {
      id: "invite",
      label: "Share the join code",
      done: players.length > 0,
      status: players.length > 0 ? `${players.length} ${players.length === 1 ? "player" : "players"} joined` : "No players yet",
      detail:
        players.length > 0
          ? `${players.length} ${players.length === 1 ? "player has" : "players have"} joined. More can join any time.`
          : "Give your players the code above. They enter it under Join a table on their Tables page.",
    },
    {
      id: "monsters",
      label: "Add the monsters",
      done: npcs.length > 0,
      status: npcs.length > 0 ? `${npcs.length} ${npcs.length === 1 ? "creature" : "creatures"} added` : "None added yet",
      detail:
        npcs.length > 0
          ? `${npcs.length} added. Only you can see their HP, AC and attacks.`
          : 'Use the form below. Tick "Also save to my library" to reuse a monster later.',
    },
    {
      id: "initiative",
      label: "Get everyone's initiative",
      done: combatants.length > 0 && waiting.length === 0,
      status:
        combatants.length === 0
          ? "Nobody to roll yet"
          : waiting.length > 0
            ? `Waiting for ${waiting.length} ${waiting.length === 1 ? "initiative" : "initiatives"}`
            : "Everyone has rolled",
      detail:
        combatants.length === 0
          ? "Players roll on their own screens. Roll for monsters with the button below."
          : waiting.length > 0
            ? `Still waiting on ${listNames(waiting.map((combatant) => combatant.name))}.`
            : "Everyone has rolled.",
    },
    {
      id: "start",
      label: "Start combat",
      done: combatActive,
      status: combatActive ? "Combat is on" : canStart ? "Ready to start" : "Set at least one initiative",
      detail:
        "Turns go from the highest initiative down. Use Next turn to move on.",
    },
  ];

  const currentIndex = steps.findIndex((step) => !step.done);
  return steps.map((step, index) => ({
    ...step,
    current: index === currentIndex,
  }));
}

// A single sentence telling a player what to do right now, or null when
// there's nothing useful to add (the page already asks for initiative).
export function getPlayerTableTip({
  me,
  combatActive = false,
  isMyTurn = false,
}) {
  if (!me) return null;

  if (!combatActive) {
    if (!hasInitiative(me)) return null;
    return "You're ready. When the DM starts combat, the turn order shows here and on your character sheet.";
  }

  if (isMyTurn) {
    return "It's your turn! Attack from your character sheet: open the Actions tab and tap Attack next to a weapon. Tap End my turn when you're done.";
  }

  return "Wait for your turn. A banner on your character sheet tells you when you're up, and asks you to apply damage if an enemy hits you.";
}

// Nudges ride on the table's activity log (the DM's dm_log), so they need no
// new database table: everyone sees a friendly line in the log, and the
// nudged player's "Roll initiative" card lights up.
export const NEW_ENCOUNTER_MESSAGE = "🧹 The DM started a new encounter.";

const NUDGE_ENDING = ", the DM is waiting for your initiative roll!";

export function nudgeMessage(name) {
  return `🔔 ${name}${NUDGE_ENDING}`;
}

// Nudges and the new-encounter marker are pre-fight housekeeping. They stay
// in the activity log, but the sheet's turn banner skips them so a nudge
// doesn't linger as "the latest thing that happened" once the fight starts.
export function isHousekeepingMessage(message = "") {
  return (
    message === NEW_ENCOUNTER_MESSAGE ||
    (message.startsWith("🔔 ") && message.endsWith(NUDGE_ENDING))
  );
}

// The newest event worth showing in the turn banner, or null.
export function latestGameEvent(events = []) {
  return events.find((event) => !isHousekeepingMessage(event.message)) ?? null;
}

// The DM's latest nudge for this name since the last new encounter, or null.
// Each nudge is its own log line with its own id, so the player's card can
// tell a fresh nudge (shake it) from one it has already shown.
// `events` are newest first, as the table page loads them.
export function findActiveNudge(events = [], name) {
  const nudge = nudgeMessage(name);
  for (const event of events) {
    if (event.message === NEW_ENCOUNTER_MESSAGE) return null;
    if (event.message === nudge) return event;
  }
  return null;
}

export function hasActiveNudge(events = [], name) {
  return findActiveNudge(events, name) !== null;
}

// Whether a log line is bad news, good news or neither, so the turn banner can
// colour it: "damage" (red) when someone gets hurt or goes down, "healing"
// (green) when someone gets better, and "victory" (green too) when an enemy
// goes down, because that's good news for the party. The database tags some
// lines with a kind; the rest are read from the game's own wording ("takes 12
// damage", "hits Ash for 7!", "is down!", "looks healthier."). Anything else
// is "".
//
// combatants: the fight's list, used to tell whether the one who went down
// was an enemy (a monster) or on the party's side (a player, or an ally the
// DM runs, like a friendly NPC). Without it, "is down!" stays red, the
// careful choice.
const DAMAGE_WORDING = /takes \d+ damage|hits .+ for \d+!|is down!/i;
const HEALING_WORDING = /looks healthier|\bheals?\b|\bhealed\b|regains?\b|is back up/i;
const DOWN_WORDING = /^(.+) is down!$/i;

export function eventTone(event, combatants = []) {
  if (event?.kind === "damage") return "damage";
  if (event?.kind === "healing") return "healing";
  const message = String(event?.message ?? "").trim();
  if (HEALING_WORDING.test(message)) return "healing";
  const fallen = message.match(DOWN_WORDING)?.[1];
  if (fallen && isEnemyNamed(combatants, fallen)) return "victory";
  if (DAMAGE_WORDING.test(message)) return "damage";
  return "";
}

// True when the fight has a monster with exactly this name.
function isEnemyNamed(combatants, name) {
  return (combatants ?? []).some((combatant) => combatant.kind === "monster" && combatant.name === name);
}


// Players can remind the DM to end the fight or start the next session (see
// remind_dm in 20261130_players_start_session.sql). The DM screen shows each
// recent reminder as a pop-up note until the DM taps Dismiss, the job gets
// done, or half an hour goes by.
export const REMINDER_KEEP_MS = 30 * 60 * 1000;
const SESSION_STARTED = /^📖 Session \d+ has started\.$/;

// The reminders still worth showing, newest first, one per kind of reminder.
// `events` are newest first, as the table page loads them.
export function activeReminders(events = [], { combatActive = false, dismissed = [], now = Date.now() } = {}) {
  const shown = [];
  const seen = new Set();
  let sessionStartedSince = false;
  for (const event of events) {
    if (SESSION_STARTED.test(event.message ?? "")) sessionStartedSince = true;
    if (event.kind !== "reminder") continue;
    if (now - new Date(event.created_at).getTime() > REMINDER_KEEP_MS) break;
    const what = event.message.endsWith("end the fight.") ? "end_fight" : "start_session";
    if (seen.has(what)) continue;
    seen.add(what);
    if (dismissed.includes(event.id)) continue;
    if (what === "end_fight" && !combatActive) continue;
    if (what === "start_session" && sessionStartedSince) continue;
    shown.push(event);
  }
  return shown;
}
