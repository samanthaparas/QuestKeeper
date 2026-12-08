import { useEffect, useState } from "react";
import UseCounter from "../UseCounter/UseCounter";
import RollButton from "../RollDock/RollButton";
import { useRoller } from "../RollDock/rollContext";
import EditableItemList from "../EditableItemList/EditableItemList";
import SrdDetailDialog from "../SrdDetailDialog/SrdDetailDialog";
import CastEffectPanel, { CastSpellPanel, EffectStrip } from "../CastEffectPanel/CastEffectPanel";
import { findSrdMatches, formatSpellDetails } from "../../utils/srdDetails";
import { getSpells, getSpellDetails } from "../../utils/api";
import {
  ABILITY_ABBREVIATIONS,
  getSpellSaveDC,
  getSpellAttackModifier,
  getSpellSlots,
  formatModifier,
  getSafeSpellLink,
  countPreparedSpells,
  countsTowardSpellsKnown,
  isSpellPrepared,
} from "../../utils/characterSheet";
import { useSrdDetailView } from "../../hooks/useSrdDetailView";
import {
  castingTimeGroup,
  castingTimeOrder,
  durationGroup,
  durationRounds,
  SPELL_SCHOOLS,
  spellFactsFrom,
  spellsMissingDetails,
  spellsNeedingTypedComponents,
} from "../../utils/spellComponents";

// --- Sort and Show for the spell list ---------------------------------------
// Level first (the default) keeps cantrips on top and each level together.
const schoolOf = (spell) => spell.school || "School not filled in";
const SPELL_SORTS = [
  { key: "level", label: "Level", compare: (a, b) => (a.level ?? 0) - (b.level ?? 0) },
  { key: "name", label: "Name (A–Z)", compare: () => 0 },
  {
    key: "school",
    label: "School",
    compare: (a, b) => (a.school ? 0 : 1) - (b.school ? 0 : 1) || schoolOf(a).localeCompare(schoolOf(b)),
    groupOf: schoolOf,
  },
  {
    key: "castingTime",
    label: "Casting time",
    compare: (a, b) => castingTimeOrder(a) - castingTimeOrder(b),
    groupOf: castingTimeGroup,
  },
  {
    key: "duration",
    label: "Duration",
    compare: (a, b) => durationRounds(a) - durationRounds(b),
    groupOf: durationGroup,
  },
  {
    key: "components",
    label: "Components",
    compare: (a, b) => String(a.components ?? "").localeCompare(String(b.components ?? "")),
    groupOf: (spell) => spell.components || "Components not filled in",
  },
];
const hasComponent = (letter) => (spell) =>
  String(spell.components ?? "").toUpperCase().split(/[^A-Z]+/).includes(letter);
const SPELL_FILTERS = [
  { key: "concentration", label: "Concentration", match: (spell) => spell.concentration === true },
  { key: "ritual", label: "Ritual", match: (spell) => spell.ritual === true },
  { key: "cantrips", label: "Cantrips", match: (spell) => spell.level === 0 },
  { key: "leveled", label: "Levelled spells", match: (spell) => spell.level > 0 },
  { key: "bonus", label: "Bonus spells (don't count)", match: (spell) => Boolean(spell.bonusSpell || spell.grantedBy) },
  { key: "bonusAction", label: "Bonus action", match: (spell) => castingTimeGroup(spell) === "Bonus action" },
  { key: "reaction", label: "Reaction", match: (spell) => castingTimeGroup(spell) === "Reaction" },
  { key: "noMaterial", label: "No material component", match: (spell) => spell.components && !hasComponent("M")(spell) },
  { key: "material", label: "Needs a material component", match: hasComponent("M") },
  ...SPELL_SCHOOLS.map((school) => ({
    key: `school:${school}`,
    label: school,
    match: (spell) => spell.school === school,
  })),
];

// "1st", "2nd", "3rd", "4th"... for the slot chips.
function ordinal(level) {
  return `${level}${level === 1 ? "st" : level === 2 ? "nd" : level === 3 ? "rd" : "th"}`;
}

const sameSpellName = (a, b) => String(a ?? "").trim().toLowerCase() === String(b ?? "").trim().toLowerCase();

// "🎯 Concentrate" on a spell that needs it. Already holding this one: a quiet
// "Concentrating" tag. Holding another: asks before switching.
function ConcentrateButton({ spell, current, isAsking, onAsk, onCancel, onStart }) {
  if (current && sameSpellName(current, spell.name)) {
    return (
      <span className="character-sheet__resource-reset" title="You're concentrating on this now">
        🎯 Concentrating
      </span>
    );
  }
  if (isAsking) {
    return (
      <span className="character-sheet__concentrate-ask" role="group" aria-label={`Switch concentration to ${spell.name}?`}>
        <span>
          You&apos;re concentrating on {current}. Casting {spell.name} ends it.
        </span>
        <button type="button" className="character-sheet__concentrate-button" onClick={onStart}>
          Switch to {spell.name}
        </button>
        <button type="button" className="character-sheet__concentrate-button" onClick={onCancel}>
          Keep {current}
        </button>
      </span>
    );
  }
  return (
    <button
      type="button"
      className="character-sheet__concentrate-button"
      aria-label={`Concentrate on ${spell.name}`}
      title={current ? `Would end your concentration on ${current}` : "Start concentrating on this spell"}
      onClick={current ? onAsk : onStart}
    >
      🎯 Concentrate
    </button>
  );
}

const DAMAGE_DICE = [4, 6, 8, 10, 12];

// "Roll 8 × d6 + 0": a spell's damage dice all at once (Fireball, Ice Storm,
// a Smite), rolled through the sheet's roller so it shows on the roll card,
// works with "I roll real dice" and is shared with the table like any roll.
function SpellDamageRoller() {
  const roller = useRoller();
  const [count, setCount] = useState("1");
  const [sides, setSides] = useState("6");
  const [bonus, setBonus] = useState("0");
  if (!roller) return null;
  const dice = Math.max(1, Math.min(40, Math.floor(Number(count)) || 1));
  const plus = Math.floor(Number(bonus)) || 0;
  const formula = `${dice}d${sides}${plus > 0 ? `+${plus}` : plus < 0 ? `${plus}` : ""}`;
  return (
    <form
      className="character-sheet__spell-dice"
      aria-label="Roll damage dice"
      onSubmit={(event) => {
        event.preventDefault();
        roller.rollDamage("Spell damage", formula);
      }}
    >
      <span className="character-sheet__spell-stat-label">Roll damage dice</span>
      <input
        className="character-sheet__spell-dice-count"
        type="number"
        inputMode="numeric"
        min="1"
        max="40"
        aria-label="How many dice"
        value={count}
        onChange={(event) => setCount(event.target.value)}
      />
      <span aria-hidden="true">×</span>
      <select aria-label="Which die" value={sides} onChange={(event) => setSides(event.target.value)}>
        {DAMAGE_DICE.map((die) => (
          <option key={die} value={String(die)}>
            d{die}
          </option>
        ))}
      </select>
      <span aria-hidden="true">+</span>
      <input
        className="character-sheet__spell-dice-count"
        type="number"
        inputMode="numeric"
        aria-label="Bonus to add"
        value={bonus}
        onChange={(event) => setBonus(event.target.value)}
      />
      <button type="submit" className="character-sheet__spell-dice-roll">
        Roll {formula}
      </button>
    </form>
  );
}

function CharacterSheetSpellsTab({
  spellcasting,
  spellcastingAbility,
  abilityScore,
  proficiencyBonus,
  // The save DC and spell attack with everything counted, items included
  // (getSpellNumbers). Without it, the plain ability-and-proficiency ones.
  spellNumbers = null,
  activeSlotLevels,
  onSpellSlotChange,
  onShowSlotLevel,
  onHideSlotLevel,
  onSpellAdd,
  onSpellUpdate,
  onSpellRemove,
  onSpellLockToggle,
  // Casters who ready only some of their spells (Wizard, Cleric, Druid,
  // Paladin): { limit, ability } and the toggle. Null for everyone else.
  preparedLimit = null,
  onPreparedToggle = () => {},
  // ♥ Favourites: these spells are pinned to the top of the list.
  onFavoriteToggle = null,
  // When the class's own spellcasting hasn't started yet (a level 1 Ranger):
  // { className, level }. Null otherwise.
  spellsStartAt = null,
  // Fills in V, S, M from the SRD for spells that have none.
  onFillComponents = null,
  // Spells the sheet can cast for you (Elemental Weapon): castOptionsFor(name)
  // gives the cast panel's choices (null for other spells), onCastEffect
  // casts it, and activeEffects / onEndEffect show and end what's going.
  castOptionsFor = () => null,
  onCastEffect = () => "",
  // Every other levelled spell: plainCastFor(spell) says what could pay for
  // it (null for none), and onPlainCast spends it.
  plainCastFor = () => null,
  onPlainCast = () => "",
  activeEffects = [],
  onEndEffect = () => {},
  // The spell the character is concentrating on now ("" for none), and
  // onConcentrate(name) to start concentrating on another. A concentration
  // spell's 🎯 button warns before it would end the one you're holding.
  concentratingOn = "",
  onConcentrate = null,
}) {
  // The spell whose "this ends your other concentration" question is open.
  const [swappingIndex, setSwappingIndex] = useState(null);
  // The spell whose cast panel is open (by its index), or null.
  const [castingIndex, setCastingIndex] = useState(null);
  // "Cast: 1 level 3 slot used", under the spell just cast.
  const [castNote, setCastNote] = useState(null);
  const [allSpells, setAllSpells] = useState([]);
  const detailView = useSrdDetailView();

  useEffect(() => {
    getSpells()
      .then(setAllSpells)
      .catch(() => {
        // Autocomplete is a nice-to-have - freeform entry still works if this fails.
      });
  }, []);

  function getSpellAutofill(name) {
    const match = allSpells.find(
      (spell) => spell.name.toLowerCase() === name.trim().toLowerCase(),
    );
    if (!match) return null;

    return getSpellDetails(match.index)
      .then((details) => {
        const facts = spellFactsFrom(details);
        return {
          level: String(match.level),
          components: (details.components ?? []).join(", "),
          school: facts.school ?? "",
          castingTime: facts.castingTime ?? "",
          duration: facts.duration ?? "",
          concentration: Boolean(facts.concentration),
          ritual: Boolean(facts.ritual),
        };
      })
      .catch(() => null);
  }

  // Spells added without components (older characters' starting spells).
  const findSrdIndex = (name) =>
    allSpells.find((spell) => spell.name.toLowerCase() === String(name).trim().toLowerCase())?.index ?? null;
  const missingComponents = spellsMissingDetails(spellcasting, findSrdIndex).length;
  // Book spells the SRD can't fill (Beast Sense): named, so the player knows
  // to type them. Only once the SRD list has loaded, so SRD spells aren't
  // listed by mistake while it loads.
  const typeComponents =
    allSpells.length > 0 ? spellsNeedingTypedComponents(spellcasting, findSrdIndex) : [];
  const [isFilling, setIsFilling] = useState(false);

  async function fillComponents() {
    setIsFilling(true);
    try {
      await onFillComponents?.(findSrdIndex);
    } finally {
      setIsFilling(false);
    }
  }

  function openSpellDetails(spell) {
    const matches = findSrdMatches(spell.name, allSpells);
    detailView.open(matches[0].name, () =>
      Promise.all(
        matches.map((match) =>
          getSpellDetails(match.index).then(formatSpellDetails),
        ),
      ),
    );
  }

  const preparedCount = countPreparedSpells(spellcasting);
  const slots = getSpellSlots(spellcasting);
  // Slots' Max boxes, Hide and "+ Level N" show only while editing.
  const [isEditingSlots, setIsEditingSlots] = useState(false);

  return (
    <>
      {/* Spellcasting and slots in one section: the three numbers on a single
          line, then one small chip per slot level, so even a level 9 caster's
          slots take a couple of short rows and the spells stay close. */}
      <section className="character-sheet__section">
        <div className="character-sheet__spellcasting-head">
          <h2 className="character-sheet__section-title">Spellcasting</h2>
          {spellcastingAbility && (
            <div className="character-sheet__spell-stats">
              {/* Items adding to these numbers (a Moon Sickle's +1), named. */}
              {spellNumbers?.bonuses?.sources?.length > 0 && (
                <span className="character-sheet__spell-stat character-sheet__spell-stat--note">
                  includes{" "}
                  {spellNumbers.bonuses.sources
                    .map((source) => `${source.name} (${[source.attack ? `+${source.attack} attack` : "", source.dc ? `+${source.dc} DC` : ""].filter(Boolean).join(", ")})`)
                    .join(" and ")}
                </span>
              )}
              <span className="character-sheet__spell-stat">
                <span className="character-sheet__spell-stat-label">Ability</span>{" "}
                {ABILITY_ABBREVIATIONS[spellcastingAbility]}
              </span>
              <span className="character-sheet__spell-stat">
                <span className="character-sheet__spell-stat-label">Save DC</span>{" "}
                {spellNumbers?.saveDc ?? getSpellSaveDC(abilityScore, proficiencyBonus)}
              </span>
              <span className="character-sheet__spell-stat">
                <span className="character-sheet__spell-stat-label">Attack</span>{" "}
                {/* Tap to roll a spell attack. */}
                <RollButton
                  label="Spell attack"
                  bonus={spellNumbers?.spellAttack ?? getSpellAttackModifier(abilityScore, proficiencyBonus)}
                  className="character-sheet__spell-stat-roll"
                >
                  {formatModifier(spellNumbers?.spellAttack ?? getSpellAttackModifier(abilityScore, proficiencyBonus))}
                </RollButton>
              </span>
            </div>
          )}
        </div>

        <SpellDamageRoller />

        {/* How many of the levelled spells are ready right now. It warns, it
            never blocks: house rules and features can change the number. */}
        {preparedLimit && (
          <p
            className={`character-sheet__prepared-count${
              preparedCount > preparedLimit.limit ? " character-sheet__prepared-count--over" : ""
            }`}
            role="status"
          >
            <b>Prepared spells: {preparedCount} / {preparedLimit.limit}</b>
            <span>
              {preparedCount > preparedLimit.limit
                ? ` · ${preparedCount - preparedLimit.limit} over. Untick one, or ignore this if a feature lets you prepare more.`
                : preparedCount < preparedLimit.limit
                  ? ` · ${preparedLimit.limit - preparedCount} more to prepare. Cantrips and free bonus spells don't count.`
                  : " · all prepared. Cantrips and free bonus spells don't count."}
            </span>
          </p>
        )}

        {spellcastingAbility && spellsStartAt && (
          <p className="character-sheet__spells-not-yet" role="note">
            {spellsStartAt.className} spellcasting starts at level {spellsStartAt.level}, so
            there are no spell slots or spells from your class yet. Anything you add
            below is by hand (for house rules or other features).
          </p>
        )}

        <div className="character-sheet__spell-slots-bar">
          <span className="character-sheet__spell-stat-label">Slots</span>
          {/* role="list" keeps it a list for screen readers; its chips flow
              in one line with the label and Edit slots. */}
          <ul className="character-sheet__spell-slot-chips" role="list">
            {slots
              .filter((slot) => activeSlotLevels.has(slot.level))
              .map((slot) => (
                <li
                  className={`character-sheet__spell-slot-chip${
                    slot.max === 0 ? " character-sheet__spell-slot-chip--empty" : ""
                  }`}
                  key={slot.level}
                >
                  <span className="character-sheet__spell-slot-level">{ordinal(slot.level)}</span>
                  {/* − spends a slot, + gives one back (the same tracker as
                      resources and charges). More than 12 keeps its typed box. */}
                  {slot.max > 0 ? (
                    <UseCounter
                      compact
                      name={`Level ${slot.level}`}
                      unit="spell slot"
                      current={slot.current}
                      max={slot.max}
                      editable={slot.max > 12}
                      spendLabel={`Spend one level ${slot.level} spell slot`}
                      restoreLabel={`Restore one level ${slot.level} spell slot`}
                      onChange={(value) => onSpellSlotChange(slot.level, "current", value)}
                    />
                  ) : (
                    <span className="character-sheet__spell-slot-none">none</span>
                  )}
                  {/* Max and Hide are rarely needed (Level Up sets the max), so
                      they only show while editing. */}
                  {isEditingSlots && (
                    <>
                      <label className="character-sheet__spell-slot-max">
                        Max
                        <input
                          type="number"
                          className="character-sheet__hp-input character-sheet__hp-input--tiny"
                          value={slot.max}
                          onChange={(e) => onSpellSlotChange(slot.level, "max", e.target.value)}
                          min={0}
                        />
                      </label>
                      <button
                        type="button"
                        className="character-sheet__spell-slot-hide"
                        aria-label={`Hide level ${slot.level} slots`}
                        onClick={() => onHideSlotLevel(slot.level)}
                      >
                        ×
                      </button>
                    </>
                  )}
                </li>
              ))}
          </ul>
          <button
            type="button"
            className="character-sheet__spell-slot-edit"
            aria-expanded={isEditingSlots}
            onClick={() => setIsEditingSlots((editing) => !editing)}
          >
            {isEditingSlots ? "Done" : "Edit slots"}
          </button>
        </div>

        {isEditingSlots && slots.some((slot) => !activeSlotLevels.has(slot.level)) && (
          <div className="character-sheet__resource-form">
            {slots
              .filter((slot) => !activeSlotLevels.has(slot.level))
              .map((slot) => (
                <button
                  type="button"
                  key={slot.level}
                  className="character-sheet__resource-remove"
                  onClick={() => onShowSlotLevel(slot.level)}
                >
                  + Level {slot.level}
                </button>
              ))}
          </div>
        )}
      </section>

      {/* Older starting spells were saved without V, S, M. One tap fills
          them from the SRD; components someone typed are never changed. */}
      {onFillComponents && missingComponents > 0 && (
        <p className="character-sheet__fill-components">
          {missingComponents === 1 ? "1 spell is" : `${missingComponents} spells are`} missing
          {" "}details (components, school, casting time, duration).{" "}
          <button type="button" onClick={fillComponents} disabled={isFilling}>
            {isFilling ? "Filling in…" : "Fill in from the SRD"}
          </button>
        </p>
      )}
      {typeComponents.length > 0 && (
        <p className="character-sheet__fill-components">
          Not in the SRD, so type their components with Edit spells:{" "}
          {typeComponents.map((spell) => spell.name).join(", ")}.
        </p>
      )}

      <EditableItemList
        title="Spells"
        // Sorted by the Sort choice: by level (cantrips first), then A to Z,
        // unless the player picks another order.
        items={[...(spellcasting?.cantripsKnown ?? []), ...(spellcasting?.spellsKnown ?? [])]}
        viewKey="spells"
        sortOptions={SPELL_SORTS}
        isFavorite={(spell) => Boolean(spell.favorite)}
        onToggleFavorite={onFavoriteToggle}
        filterOptions={
          preparedLimit
            ? [
                { key: "prepared", label: "Prepared", match: (spell) => spell.level > 0 && countsTowardSpellsKnown(spell) && isSpellPrepared(spell) },
                { key: "notPrepared", label: "Not prepared", match: (spell) => spell.level > 0 && countsTowardSpellsKnown(spell) && !isSpellPrepared(spell) },
                ...SPELL_FILTERS,
              ]
            : SPELL_FILTERS
        }
        getItemId={(item) => item.index}
        fields={[
          {
            key: "name",
            type: "text",
            placeholder: "Spell name (e.g. Bless)",
            datalistId: "spell-name-suggestions",
            datalistOptions: allSpells.map((spell) => spell.name),
            getAutofill: getSpellAutofill,
          },
          {
            key: "level",
            type: "select",
            defaultValue: "0",
            options: [
              { value: "0", label: "Cantrip" },
              ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => ({
                value: String(lvl),
                label: `Level ${lvl}`,
              })),
            ],
          },
          {
            key: "components",
            type: "text",
            placeholder: "Components (V, S, M)",
            width: "large",
          },
          // Filled in for SRD spells; typed for book spells. Used to sort
          // and filter the list.
          {
            key: "school",
            type: "select",
            defaultValue: "",
            options: [
              { value: "", label: "School" },
              ...SPELL_SCHOOLS.map((school) => ({ value: school, label: school })),
            ],
          },
          { key: "castingTime", type: "text", placeholder: "Casting time (e.g. 1 action)" },
          { key: "duration", type: "text", placeholder: "Duration (e.g. 1 hour)" },
          { key: "concentration", type: "checkbox", label: "Concentration" },
          { key: "ritual", type: "checkbox", label: "Ritual" },
          {
            // Book spells aren't in the SRD: a link to where they're written
            // up (like dnd5e.wikidot.com), never the book's own text.
            key: "link",
            type: "url",
            placeholder: "Book link (optional)",
            width: "large",
            getHint: (values) =>
              values.name?.trim() && !findSrdIndex(values.name)
                ? "Not an SRD spell? Type its level and components yourself, and paste a link to where it's written up if you like."
                : "",
          },
          {
            key: "bonusSpell",
            type: "checkbox",
            label: "Doesn't count toward spells known",
            getHint: (values) =>
              values.bonusSpell
                ? "For spells a subclass or feature gives you for free (Fey Wanderer Magic, Primal Awareness). Level-up won't count them."
                : "",
          },
          {
            key: "notes",
            type: "textarea",
            placeholder: "Notes (optional) - one line per bullet point",
          },
        ]}
        emptyText="Add the spells your character knows or has prepared. Tap Add Spell and start typing a name: an SRD spell's level and components fill in for you. Book spells can be typed in with a link."
        addButtonLabel="Add Spell"
        onAdd={onSpellAdd}
        onUpdate={onSpellUpdate}
        onRemove={onSpellRemove}
        isLocked={(spell) => Boolean(spell.locked)}
        onToggleLock={onSpellLockToggle}
        // Lock, Unlock, the pencil and the trash wait behind "Edit spells",
        // so in play each row is just level, name and what helps at the table.
        hasEditToggle
        editToggleLabel="Edit spells"
        // Level, then components, each in a fixed-width slot, so every
        // spell name starts at the same spot whether it's "V" or "V, S, M".
        leadingContent={(spell) => (
          <>
            <span
              className="character-sheet__spell-level-pill"
              aria-label={spell.level === 0 ? "Cantrip" : `Level ${spell.level}`}
            >
              {spell.level === 0 ? "Cantrip" : `Lv ${spell.level}`}
            </span>
            <span className="character-sheet__spell-components character-sheet__spell-components--slot" title="Components">
              {spell.components}
            </span>
          </>
        )}
        isNameClickable={(spell) =>
          findSrdMatches(spell.name, allSpells).length > 0
        }
        onNameClick={openSpellDetails}
        // The cast panel opens right under the spell's row, and an active
        // effect from it shows there too.
        rowPanel={(spell) => {
          const options = castingIndex === spell.index ? castOptionsFor(spell.name) : null;
          const running = activeEffects.filter((effect) => effect.spell.toLowerCase() === spell.name.toLowerCase());
          const plain = castingIndex === spell.index ? plainCastFor(spell) : null;
          const note = castNote?.index === spell.index ? castNote.text : "";
          if (!options && !plain && !note && running.length === 0) return null;
          return (
            <>
              <EffectStrip effects={running} onEnd={onEndEffect} />
              {plain && (
                <CastSpellPanel
                  spell={spell.name}
                  options={plain}
                  onCast={(payWith) => {
                    const problem = onPlainCast(spell, payWith);
                    if (!problem) {
                      const used = payWith === "free" ? "a free use" : `one level ${payWith} slot`;
                      setCastNote({ index: spell.index, text: `Cast ${spell.name}: used ${used}.` });
                    }
                    return problem;
                  }}
                  onClose={() => setCastingIndex(null)}
                />
              )}
              {note && (
                <p className="effect-strip" role="status">
                  <span>✨ {note}</span>
                  <button type="button" className="effect-strip__end" onClick={() => setCastNote(null)}>
                    OK
                  </button>
                </p>
              )}
              {options && (
                <CastEffectPanel
                  options={options}
                  onCast={(choices) => onCastEffect(options.template.key, choices)}
                  onClose={() => setCastingIndex(null)}
                />
              )}
            </>
          );
        }}
        extraRowContent={(spell, { isEditMode: isEditingSpells } = {}) => (
          <>
            {/* Ready for today: levelled spells of a caster who prepares.
                Cantrips and free bonus spells are always ready. */}
            {preparedLimit && spell.level > 0 && countsTowardSpellsKnown(spell) && (
              <button
                type="button"
                className={`character-sheet__prepared-toggle${
                  isSpellPrepared(spell) ? " character-sheet__prepared-toggle--on" : ""
                }`}
                aria-pressed={isSpellPrepared(spell)}
                aria-label={`${spell.name} prepared`}
                title={isSpellPrepared(spell) ? "Prepared. Tap to take it off today's list." : "Not prepared. Tap to prepare it."}
                onClick={() => onPreparedToggle(spell)}
              >
                {isSpellPrepared(spell) ? "✓ Prepared" : "Prepare"}
              </button>
            )}

            {/* Where a spell came from always shows; a plain lock only
                matters while editing. */}
            {spell.grantedBy ? (
              // Where it came from shows whether or not it's locked.
              <span className="character-sheet__lock-tag">From {spell.grantedBy}</span>
            ) : (
              spell.locked &&
              isEditingSpells && <span className="character-sheet__lock-tag">🔒 Locked</span>
            )}
            {spell.bonusSpell && (
              <span
                className="character-sheet__resource-reset"
                title="Doesn't count toward spells known"
              >
                Bonus
              </span>
            )}
            {getSafeSpellLink(spell.link) && (
              <a
                className="character-sheet__spell-link"
                href={getSafeSpellLink(spell.link)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Book link
              </a>
            )}
            {/* Short tags for what matters mid-fight. */}
            {spell.concentration && (
              <span className="character-sheet__resource-reset" title="Needs concentration">
                Conc
              </span>
            )}
            {spell.ritual && (
              <span className="character-sheet__resource-reset" title="Can be cast as a ritual">
                Ritual
              </span>
            )}
            {/* Spells the sheet can cast for you: a filled Cast button,
                last on the row so it sits at the far right. Always shown
                (no hover needed), so it works on phones too. */}
            {/* Concentration spells (without their own Cast button): one tap to
                start concentrating, and a question first when it would end the
                spell already being held, so nobody stacks two by accident. */}
            {spell.concentration && onConcentrate && !castOptionsFor(spell.name) && (
              <ConcentrateButton
                spell={spell}
                current={concentratingOn}
                isAsking={swappingIndex === spell.index}
                onAsk={() => setSwappingIndex(spell.index)}
                onCancel={() => setSwappingIndex(null)}
                onStart={() => {
                  setSwappingIndex(null);
                  onConcentrate(spell.name);
                }}
              />
            )}
            {(castOptionsFor(spell.name) || plainCastFor(spell)) && (
              <button
                type="button"
                className="character-sheet__cast-button"
                aria-expanded={castingIndex === spell.index}
                aria-label={`Cast ${spell.name}`}
                onClick={() => {
                  setCastNote(null);
                  setCastingIndex((open) => (open === spell.index ? null : spell.index));
                }}
              >
                {castingIndex === spell.index ? "Close" : "✨ Cast"}
              </button>
            )}
          </>
        )}
      />
      <SrdDetailDialog view={detailView.view} onClose={detailView.close} />
    </>
  );
}

export default CharacterSheetSpellsTab;
