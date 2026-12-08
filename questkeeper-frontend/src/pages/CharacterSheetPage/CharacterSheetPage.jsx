import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { useTableTurn } from "../../hooks/useTableTurn";
import { useSheetRolls } from "../../hooks/useSheetRolls";
import RollButton from "../../components/RollDock/RollButton";
import RollDock, { DiceHelp, DiceHelpBody } from "../../components/RollDock/RollDock";
import { getBeginnerTips } from "../../utils/beginnerTips";
import { cancelGift, giveItem, listGiftReceivers, listGiftsFor, returnGift, takeGift } from "../../utils/giftStore";
import { RollContext } from "../../components/RollDock/rollContext";
import ConditionBadges from "../../components/ConditionBadges/ConditionBadges";
import DeathSaves from "../../components/DeathSaves/DeathSaves";
import Concentration from "../../components/Concentration/Concentration";
import { conditionWord, turnsElapsed, rollNotesFor, tickConditionRounds } from "../../utils/conditions";
import { countMyTurnsEnded } from "../../utils/initiative";
import { applyDamageToHitPoints } from "../../utils/attacks";
import { bringCompanion, dismissCompanion, setCompanionHp } from "../../utils/tableStore";
import { getCharacter, saveCharacter } from "../../utils/characterStore";
import { loadSheet } from "../../utils/loadSheet";
import { clearSheetCache, writeSheetCache } from "../../utils/sheetCache";
import { useSaveQueue } from "../../hooks/useSaveQueue";
import SaveStatus from "../../components/SaveStatus/SaveStatus";
import {
  ABILITY_SCORES,
  ABILITY_ABBREVIATIONS,
  ABILITY_LABELS,
  SKILLS,
  getAbilityModifier,
  getSkillModifier,
  getSaveModifier,
  getEffectiveArmorClass,
  getProficiencyBonus,
  getSpellcastingAbility,
  formatModifier,
  buildLevelUpSummary,
  createResource,
  getPreparedLimit,
  isSpellPrepared,
  resourceMaxFrom,
  withResourceMaxes,
  cleanRegain,
  applyDawn,
  undoDawn,
  setItemCharges,
  itemChargesFor,
  unlinkedResources,
  cleanMagicDetails,
  createCompanionAbilityScores,
  EMPTY_DEATH_SAVES,
  applyDeathSave,
  getConcentrationDc,
  getCompanionNotes,
  updateResource,
  setResourceCurrent,
  removeResource,
  setCurrentHp,
  applyRest,
  takeShortRest,
  getHitDiceRemaining,
  createEquipmentItem,
  updateEquipmentItem,
  splitEquipmentItem,
  giftCopyOf,
  receivedItem,
  getAttunedCount,
  cycleSkillProficiency,
  setTemporaryHp,
  createAttack,
  cleanExtraDamage,
  magicChoiceToFields,
  equipWeapon,
  unequipWeapon,
  unlinkAttack,
  syncLinkedAttacks,
  shareAttackFacts,
  removeEquipmentKeepingAttacks,
  fillPendingAttacks,
  linkedAttacksFor,
  linkedItemFor,
  isAttackPutAway,
  isWeaponItem,
  removeAttack,
  updateAttack,
  createFeat,
  updateFeat,
  removeFeat,
  addManualSpell,
  updateSpell,
  removeSpell,
  getSpellSlots,
  setSpellSlot,
  getSpellsStartAt,
  refreshWeaponAttacks,
  getFightingStyles,
  getOutOfDateNumbers,
  applySpeedUpdates,
  withAutoInitiative,
  setTypedInitiative,
  applyInitiativeUpdate,
  applyFreeCastsSplit,
  applySummonAction,
  getCompanions,
  companionView,
  updateCompanion,
  addCompanion,
  companionHeadingId,
  removeCompanion,
  saveCompanions,
  getInventoryCategory,
  getSummonInfo,
  companionFightName,
  withCompanionCurrentHp,
  getSummonTemplate,
  SUMMON_TEMPLATES,
  getSpellNumbers,
  isSummonPresent,
  tickSummonRounds,
  withSummonEnded,
  getNewOptionalFeatures,
  markOptionalFeaturesSeen,
  splitMagicWeaponName,
  addSubclassSpells,
  subclassFreeCastsToAdd,
  subclassSpellsToGrant,
  subclassSpellsCountedByHand,
  markSpellsGrantedBy,
  isReplacedByOption,
  applyExpertiseChoices,
  getOptionalClassFeatures,
  describeOptionSwitch,
  switchOptionalFeature,
  hpBarColor,
} from "../../utils/characterSheet";
import LevelUpWizard from "../../components/LevelUpWizard/LevelUpWizard";
import Button from "../../components/Button/Button";
import { getFeatureSubclassId, sourceFromEntry } from "../../utils/featureSources";
import { getSetupTasks } from "../../utils/setupTasks";
import { loadHomebrew } from "../../utils/homebrewCache";
import { getSubclassBonusSpells, getSubclassFeatureDamage } from "../../utils/homebrewMappers";
import { describePicks } from "../../utils/featureChoices";
import { RETRY_DELAYS } from "../../hooks/useSrdEquipmentLookup";
import { fillMissingComponents, spellFactsFromForm } from "../../utils/spellComponents";
import {
  isArmorDetails,
  isShieldDetails,
  magicArmorFor,
  withArmorBonus,
  withAutoArmorClass,
  computeWornArmorClass,
  equipArmor,
  findArmorConflicts,
} from "../../utils/armorClass";
import { getEquipment, getEquipmentDetails } from "../../utils/api";
import { featuresForNewLevel, isRulesItemIndex, loadFeatureEntries, normalizeItemName } from "../../utils/srdDetails";
import CompanionCard from "../../components/CompanionCard/CompanionCard";
import AddCompanionForm from "../../components/CompanionCard/AddCompanionForm";
import { focusInPane } from "../../utils/focusInPane";
import CompanionIcon from "../../components/CompanionIcon/CompanionIcon";
import CharacterDetailsDialog from "../../components/CharacterDetailsDialog/CharacterDetailsDialog";
import PortraitUpload from "../../components/PortraitUpload/PortraitUpload";
import CalcHint from "../../components/CalcHint/CalcHint";
import TableHandouts from "../../components/TableHandouts/TableHandouts";
import TableJournal from "../../components/TableJournal/TableJournal";
import TurnBanner from "../../components/TurnBanner/TurnBanner";
import AttackPanel from "../../components/AttackPanel/AttackPanel";
import {
  castEffect,
  castSpell,
  effectTemplateForSpell,
  endEffect,
  endEffectsForRest,
  getActiveEffects,
  getCastSlotLevels,
  getEffectiveAttack,
  getAttackBreakdown,
  canUseSharpshooter,
  getOnHitFeatures,
  onHitEligibility,
  recordOnHit,
  turnKeyFor,
  getEligibleWeapons,
  previewEffect,
  withEffectsEnded,
} from "../../utils/combatEffects";
import RollHistory from "../../components/RollHistory/RollHistory";
import PersonalJournal from "../../components/PersonalJournal/PersonalJournal";
import ShortRestPanel from "../../components/ShortRestPanel/ShortRestPanel";
import CharacterSheetTabs from "../../components/CharacterSheetTabs/CharacterSheetTabs";
import CharacterSheetActionsTab from "../../components/CharacterSheetActionsTab/CharacterSheetActionsTab";
import CharacterSheetSpellsTab from "../../components/CharacterSheetSpellsTab/CharacterSheetSpellsTab";
import CharacterSheetResourcesTab from "../../components/CharacterSheetResourcesTab/CharacterSheetResourcesTab";
import CharacterSheetInventoryTab from "../../components/CharacterSheetInventoryTab/CharacterSheetInventoryTab";
import CharacterSheetFeaturesTab from "../../components/CharacterSheetFeaturesTab/CharacterSheetFeaturesTab";
import CharacterSheetStoryTab from "../../components/CharacterSheetStoryTab/CharacterSheetStoryTab";
import TabFind from "../../components/TabFind/TabFind";
import { FindContext } from "../../utils/findContext";
import "./CharacterSheetPage.css";

// What each tab's Find box says. A tab not listed has no box.
const FIND_LABELS = {
  actions: "Find an attack by name",
  spells: "Find a spell by name",
  resources: "Find a resource by name",
  inventory: "Find an item by name",
  features: "Find a feature or feat by name",
  rolls: "Find a roll by name",
  journal: "Search notes and handouts",
};

// A controlled number input keeps typed text like "025" on screen even though
// the stored value is 25. Rewrite the visible text once, sheet-wide, so a
// leading zero never sticks around.

// Every tab the sheet can show (see CharacterSheetTabs).
const SHEET_TAB_KEYS = new Set([
  "actions",
  "spells",
  "resources",
  "inventory",
  "features",
  "rolls",
  "story",
  "journal",
]);
function stripLeadingZeros(event) {
  const input = event.target;
  if (input.type === "number" && /^-?0+\d/.test(input.value)) {
    input.value = input.value.replace(/^(-?)0+(?=\d)/, "$1");
  }
}

const SHEET_TERMS = [
  ["Hit Points", "Your health. At 0 you fall unconscious."],
  ["Temp", "Temporary Hit Points. They absorb damage first and do not heal."],
  [
    "AC",
    "Armor Class. An attack must roll this or higher to hit you. Use the Temporary AC bonus box for effects like Haste.",
  ],
  [
    "Init",
    "Initiative bonus. Added to your d20 roll to decide who goes first.",
  ],
  ["Speed", "How far you can move on your turn, in feet."],
  ["Prof", "Proficiency bonus. Added to everything you are trained in."],
  ["Hit Dice", "Dice you can spend on a short rest to heal."],
  [
    "Save",
    "Saving throw bonus, used to resist spells and effects. Tap it to roll the save; tap the dot beside it to mark the save as proficient. Use the bonus box for flat extras.",
  ],
  [
    "P / E (skills)",
    "P: proficient, you add your proficiency bonus. E: expertise, you add it twice. Click the badge to step through them.",
  ],
  [
    "Inspiration",
    "A reward from your DM for great roleplay. You can only hold one at a time: switch it on when you get it, and off when you spend it for advantage.",
  ],
  [
    "Long / Short Rest",
    "A long rest restores HP and spell slots. A short rest lets you spend Hit Dice.",
  ],
];

function CharacterSheetPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [sheet, setSheet] = useState(null);
  const [loadedId, setLoadedId] = useState(null);
  const [showSkillBonuses, setShowSkillBonuses] = useState(false);
  // The companion just added this visit, which opens ready to fill in.
  // "+ Add companion" opens the "Who are you adding?" form; nothing is saved
  // until its Add button.
  const [isAddingCompanion, setIsAddingCompanion] = useState(false);
  // "Beginner tips" in Settings: off hides "New to dice?" (and the roll card's
  // "What does this mean?").
  const [beginnerTips] = useState(getBeginnerTips);
  // Below 1024px the skills list would sit under everything else, so a
  // Stats | Skills switch by the name flips the top of the sheet instead.
  const isCompact = useMediaQuery("(max-width: 1023px)");
  // Wide screens get a third column on the right for the portrait and the
  // quick controls, so the tabs fit on one line.
  const isWide = useMediaQuery("(min-width: 1300px)");
  // Phones keep them under the tabs, where they get a tidy grid of their own.
  const isPhone = useMediaQuery("(max-width: 600px)");
  const controlsPlace = isWide ? "side" : isPhone ? "tabbar" : "header";
  const [compactPanel, setCompactPanel] = useState("stats");
  const [isLevelingUp, setIsLevelingUp] = useState(false);
  const [showShortRest, setShowShortRest] = useState(false);
  // The Help panel (what the boxes mean, and the dice) on screens with no side
  // panel to keep it in.
  const [showHelp, setShowHelp] = useState(false);
  // At a table, the Journal tab switches between the table's journal (with its
  // handouts) and the character's own private notes.
  const [journalView, setJournalView] = useState("table");
  const [restMessage, setRestMessage] = useState("");
  const [levelUpSummary, setLevelUpSummary] = useState(null);
  // The open tab is part of the address (?tab=inventory), so a reload keeps
  // it and the browser's Back returns to the tab you were on before leaving
  // the sheet. Actions, the first tab, has no ?tab.
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get("tab") ?? "actions";
  function setActiveTab(tab) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      if (tab === "actions") next.delete("tab");
      else next.set("tab", tab);
      return next;
    });
  }
  const [isEditingDetails, setIsEditingDetails] = useState(false);
  // Stats are locked until the player taps "Edit stats", so a stray tap can't
  // change AC or a score by accident. Current HP, temp HP, the temporary AC
  // box, conditions, Inspiration and Gold always stay editable.
  const [statsLocked, setStatsLocked] = useState(true);
  // The latest death save ("Rolled 14: a success"), and the CON save owed
  // after taking damage while concentrating ({ dc }). Neither is saved.
  const [deathSaveNote, setDeathSaveNote] = useState("");
  // The "± Damage / Heal" box by Hit Points: type 25, tap Take damage, and
  // the sheet does the math (temporary HP goes first).
  const [hpToolOpen, setHpToolOpen] = useState(false);
  useEffect(() => {
    if (!hpToolOpen) return undefined;
    function closeOnOutside(event) {
      // The button that opens it closes it by itself.
      if (!event.target.closest?.(".character-sheet__hp-tool, .character-sheet__hp-adjust")) setHpToolOpen(false);
    }
    function closeOnEscape(event) {
      if (event.key === "Escape") setHpToolOpen(false);
    }
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [hpToolOpen]);
  const [hpAmount, setHpAmount] = useState("");
  const [hpNote, setHpNote] = useState("");
  const [concentrationCheck, setConcentrationCheck] = useState(null);
  // True while a finished level-up looks up the new level's features.
  const [isAddingLevelFeatures, setIsAddingLevelFeatures] = useState(false);
  // Every SRD feature for this race and class: shared with the Features tab,
  // and used to spot choices still to make (Character setup).
  const [featureEntries, setFeatureEntries] = useState({ key: null, entries: [] });
  const [activeSlotLevels, setActiveSlotLevels] = useState(() => new Set());
  const [attackWith, setAttackWith] = useState(null);
  // Attacks with Sharpshooter switched on (by attack id). Never saved: it's
  // chosen for one attack at a time, and cleared when that attack is done.
  const [sharpshooterOn, setSharpshooterOn] = useState(() => new Set());
  // An inventory weapon being equipped when a standalone attack already
  // looks like it: { itemIndex, matches }. The player picks what happens.
  const [pendingLink, setPendingLink] = useState(null);
  // Armor or a shield being put on while another of its kind is worn:
  // { itemIndex, blockedBy }. The player can swap or cancel.
  const [pendingArmor, setPendingArmor] = useState(null);
  // What the last New dawn did ("Wand of Conducting regained 2 (3/3)"),
  // shown with an Undo until something else happens.
  const [dawnNote, setDawnNote] = useState(null);
  function setSharpshooter(attackIndex, on) {
    setSharpshooterOn((previous) => {
      const next = new Set(previous);
      if (on) next.add(attackIndex);
      else next.delete(attackIndex);
      return next;
    });
  }
  const tableCombat = useTableTurn(sheet?.id);

  // Companion HP in a fight: the DM's damage and healing reach the companion
  // card, and HP the player types reaches the DM's screen (see
  // 20261202_companion_hp_sync.sql). seenCompanionHp holds the last number
  // from the fight for each companion, so only a real change is copied onto
  // the card. A typed number is sent after a short pause, and nothing from the
  // fight is copied over it until it's been sent, so a half-typed number never
  // bounces back.
  const seenCompanionHp = useRef({});
  const pendingCompanionHp = useRef({});
  const companionHpTimers = useRef({});
  const myCompanions = tableCombat?.myCompanions;
  useEffect(() => {
    if (!sheet || !myCompanions?.length) return;
    let next = sheet;
    for (const combatant of myCompanions) {
      const hp = combatant.companion_hp;
      if (hp == null || pendingCompanionHp.current[combatant.id]) continue;
      if (seenCompanionHp.current[combatant.id] === hp) continue;
      seenCompanionHp.current[combatant.id] = hp;
      const creature = getCompanions(next).find(
        (candidate) => companionFightName(candidate).toLowerCase() === combatant.name.trim().toLowerCase(),
      );
      if (creature) next = withCompanionCurrentHp(next, creature, hp);
    }
    if (next !== sheet) persistSheet(next);
    // persistSheet is a plain function rebuilt every render; the seen numbers
    // above keep this from saving twice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet, myCompanions]);
  useEffect(() => {
    const timers = companionHpTimers.current;
    return () => Object.values(timers).forEach(clearTimeout);
  }, []);
  // Click-to-roll: any bonus on the sheet rolls, and can be shared with the
  // character's table.
  const roller = useSheetRolls(sheet?.id, sheet?.name);

  // Giving items to another player at the same table (see giftStore.js):
  // the gift box's contents, and who can be given to. Checked when the sheet
  // opens, when the window comes back into view, and every 30 seconds.
  const [gifts, setGifts] = useState(null);
  const [giftReceivers, setGiftReceivers] = useState([]);
  const giftTableId = roller.tableId;
  const giftSheetId = sheet?.id ?? null;
  const reloadGifts = useCallback(() => {
    if (!giftSheetId) return;
    listGiftsFor(giftSheetId)
      .then(setGifts)
      .catch(() => setGifts(null)); // No gift box yet (SQL not run) or offline: none shown.
  }, [giftSheetId]);
  useEffect(() => {
    reloadGifts();
    const timer = setInterval(reloadGifts, 30000);
    window.addEventListener("focus", reloadGifts);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", reloadGifts);
    };
  }, [reloadGifts]);
  useEffect(() => {
    if (!giftTableId || !user?.id) return undefined;
    let ignore = false;
    listGiftReceivers(giftTableId, user.id)
      .then((people) => !ignore && setGiftReceivers(people))
      .catch(() => !ignore && setGiftReceivers([]));
    return () => {
      ignore = true;
    };
  }, [giftTableId, user?.id]);


  // A Tireless roll (Deft Explorer) waiting for the player to choose whether
  // it becomes their temporary HP. Kept here, not read from the roll card,
  // because the card fades after a few seconds. Regular and max HP are never
  // touched.
  const [tempHpOffer, setTempHpOffer] = useState(null);
  // Only a new roll (a new id) can make a new offer.
  const [offerSeenRollId, setOfferSeenRollId] = useState(null);
  const lastRollForOffer = roller?.lastRoll;
  if (lastRollForOffer?.id && lastRollForOffer.id !== offerSeenRollId) {
    setOfferSeenRollId(lastRollForOffer.id);
    if (lastRollForOffer.kind === "damage" && lastRollForOffer.label === "Tireless temporary HP") {
      setTempHpOffer({ id: lastRollForOffer.id, total: lastRollForOffer.total });
    }
  }

  // Timed conditions ("Poisoned for 3 rounds") and a timed concentration spell
  // lose a round at the end of each of this character's own turns, and end at
  // 0. The sheet remembers how many of its turns it has counted (roundSeen),
  // so a reload never counts one twice. (Two tabs of the same sheet open at
  // once would each count it.)
  const [endedConditionsNote, setEndedConditionsNote] = useState("");
  // The "Save bonus" disclosure in the stats (the bonus to every save).
  const [showSaveBonus, setShowSaveBonus] = useState(false);
  const fightTableId = tableCombat?.table?.id ?? null;
  const fightTurns = tableCombat
    ? countMyTurnsEnded(
        tableCombat.combatants ?? [],
        tableCombat.table?.current_combatant_id,
        tableCombat.round,
        tableCombat.myCombatant?.id,
      )
    : null;
  const elapsedRounds = sheet ? turnsElapsed(sheet.roundSeen, fightTableId, fightTurns) : 0;
  // A concentration spell can be timed the same way ("Bless, 10 rounds").
  const hasTimers =
    Boolean(sheet?.conditions?.some((condition) => typeof condition.rounds === "number")) ||
    typeof sheet?.concentration?.rounds === "number" ||
    // A summon cast for 1 minute (no concentration) counts down too.
    getCompanions(sheet).some(
      (creature) =>
        isSummonPresent(companionView(sheet, creature)) && typeof creature.summon.rounds === "number",
    );
  // Out of step with the fight: one of this character's turns ended, or it's a
  // new fight or a different table, which just resets the count.
  const roundOutOfStep =
    Boolean(fightTableId) &&
    fightTurns !== null &&
    (sheet?.roundSeen?.tableId !== fightTableId || sheet?.roundSeen?.turns !== fightTurns);
  useEffect(() => {
    if (!hasTimers || !roundOutOfStep) return undefined;
    // After this render, so the save doesn't happen mid-render.
    const timer = setTimeout(() => {
      const { conditions, ended } = tickConditionRounds(sheet.conditions ?? [], elapsedRounds);
      const names = ended.map((key) => conditionWord(key)?.name ?? key);

      let { concentration } = sheet;
      if (typeof concentration?.rounds === "number" && elapsedRounds > 0) {
        const left = concentration.rounds - elapsedRounds;
        if (left > 0) {
          concentration = { ...concentration, rounds: left };
        } else {
          names.push(concentration.spell);
          concentration = null;
          setConcentrationCheck(null);
        }
      }

      const summonTick = tickSummonRounds(sheet, elapsedRounds);
      names.push(...summonTick.endedSpells);

      persistSheet({
        ...summonTick.sheet,
        conditions,
        // (Only the 1-minute version ticks, and it never holds concentration.)
        concentration,
        roundSeen: { tableId: fightTableId, turns: fightTurns },
      });
      if (names.length > 0) {
        setEndedConditionsNote(
          `${names.join(" and ")} ${names.length === 1 ? "has" : "have"} ended (the rounds ran out).`,
        );
      }
    }, 0);
    return () => clearTimeout(timer);
    // Runs once per new round; the sheet itself is read fresh inside.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasTimers, roundOutOfStep, elapsedRounds, fightTableId, fightTurns]);

  const entriesKey = sheet
    ? [sheet.class?.id, getFeatureSubclassId(sheet.class), sheet.race?.id, sheet.race?.subrace?.id].join("|")
    : null;
  useEffect(() => {
    if (!entriesKey || !sheet?.class?.id) return undefined;
    let ignore = false;
    loadFeatureEntries({
      classId: sheet.class.id,
      subclassId: getFeatureSubclassId(sheet.class),
      raceId: sheet.race?.id,
      subraceId: sheet.race?.subrace?.id,
    })
      .then((entries) => !ignore && setFeatureEntries({ key: entriesKey, entries }))
      .catch(() => {});
    return () => {
      ignore = true;
    };
    // Reload only when the race, class or subclass changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entriesKey]);
  const currentEntries = featureEntries.key === entriesKey ? featureEntries.entries : [];

  // SRD details for inventory items, by name, so armor and shields can be
  // equipped and the AC worked out (null: not SRD gear). Magic armor gets the
  // details of the armor it's made from, with its bonus added.
  const [gearDetails, setGearDetails] = useState({});
  // Inventory items, plus the weapon behind each attack ("Longbow" for a
  // "+1 Longbow" or a renamed one), so attack numbers can be checked too.
  const lookupItems = [
    ...(sheet?.equipment ?? []),
    // A renamed inventory weapon ("Wisteria's Kiss") is looked up as its type.
    ...(sheet?.equipment ?? [])
      .filter((item) => item.baseWeapon)
      .map((item) => ({ name: splitMagicWeaponName(item.baseWeapon).baseName })),
    ...(sheet?.attacks ?? []).map((attack) => ({
      name: splitMagicWeaponName(attack.baseWeapon || attack.name).baseName,
    })),
  ];
  const gearNames = lookupItems.map((item) => normalizeItemName(item.name)).join("|");
  // If the rules server can't be reached (the free plan's server can take up to
  // a minute to wake up), nothing is remembered for those items and the look-up
  // tries again after a pause, a few times, so armor isn't lost for good.
  const [gearAttempt, setGearAttempt] = useState(0);
  const gearFailures = useRef(0);
  useEffect(() => {
    const items = lookupItems.filter(
      (item, position) =>
        !(normalizeItemName(item.name) in gearDetails) &&
        lookupItems.findIndex((other) => normalizeItemName(other.name) === normalizeItemName(item.name)) ===
          position,
    );
    if (items.length === 0) return undefined;
    let ignore = false;
    let timer = null;
    let listFailed = false;
    getEquipment("2014")
      .catch(() => {
        listFailed = true;
        return [];
      })
      .then((list) =>
        listFailed
          ? []
          : Promise.all(
              items.map(async (item) => {
                const match = list.find(
                  (entry) => normalizeItemName(entry.name) === normalizeItemName(item.name),
                );
                // Magic armor ("Armor of Invulnerability", "+1 Chain Mail") isn't
                // in the plain list; look up the armor it's made from instead.
                const magicArmor = match ? null : magicArmorFor(item.name);
                const index = match?.index ?? magicArmor?.base ?? item.index;
                // Only rules items have details to fetch; the player's own items
                // (long random ids) would just come back "not found".
                const details = isRulesItemIndex(index) ? await getEquipmentDetails(index).catch(() => null) : null;
                return [normalizeItemName(item.name), withArmorBonus(details, magicArmor?.bonus)];
              }),
            ),
      )
      .then((pairs) => {
        if (ignore) return;
        if (listFailed) {
          gearFailures.current += 1;
          if (gearFailures.current <= RETRY_DELAYS.length) {
            timer = setTimeout(() => setGearAttempt((count) => count + 1), RETRY_DELAYS[gearFailures.current - 1]);
          }
          return;
        }
        gearFailures.current = 0;
        setGearDetails((known) => ({ ...known, ...Object.fromEntries(pairs) }));
      });
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
    // Look up only when the inventory's names change (or a retry is due).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gearNames, gearAttempt]);
  const gearDetailsFor = (item) => gearDetails[normalizeItemName(item.name)];
  const isShieldItem = (item) => gearDetailsFor(item)?.armor_category === "Shield";

  // The player's homebrew, so a race, background or subclass picked as a
  // draft in creation can remind them to fill in its details.
  const [homebrewList, setHomebrewList] = useState([]);
  useEffect(() => {
    let ignore = false;
    loadHomebrew().then((entries) => !ignore && setHomebrewList(entries));
    return () => {
      ignore = true;
    };
  }, []);

  const setupTasks = getSetupTasks(sheet, currentEntries, homebrewList);

  // Saves in the background, keeps a copy on this device, and retries by
  // itself on a weak signal (see useSaveQueue.js). The server's "last updated"
  // time of the version being edited is kept so a copy can tell, next visit,
  // whether the sheet changed somewhere else meanwhile.
  const serverUpdatedAt = useRef(null);
  // notOwner: someone else's character (a DM opening a player's sheet), shown
  // as a short note instead of an editable sheet.
  const [loadNote, setLoadNote] = useState({ offline: false, recovered: false, conflict: null, failed: false, notOwner: false, refreshed: false });
  const [loadAttempt, setLoadAttempt] = useState(0);
  // Another device (or tab) saved this character first. Show its newer version
  // and ask which to keep; the edits made here are held (see keepMyChanges).
  async function handleSaveConflict(mine) {
    try {
      const newer = await getCharacter(id);
      if (!newer) return false;
      serverUpdatedAt.current = newer.updatedAt;
      setSheet(newer);
      setLoadNote((note) => ({ ...note, conflict: mine, refreshed: false }));
      return true;
    } catch {
      return false;
    }
  }

  const queue = useSaveQueue({
    characterId: id,
    // A save only goes through if nobody saved a newer version meanwhile.
    save: (toSave) => saveCharacter(toSave, { baseUpdatedAt: serverUpdatedAt.current }),
    baseUpdatedAt: () => serverUpdatedAt.current,
    onConflict: handleSaveConflict,
    onSaved: (saved) => {
      if (saved?.updatedAt) serverUpdatedAt.current = saved.updatedAt;
      setLoadNote((note) => (note.offline || note.recovered ? { ...note, offline: false } : note));
      setSheet((current) =>
        current?.id === saved?.id ? { ...current, updatedAt: saved.updatedAt } : current,
      );
    },
  });

  const isLoading = loadedId !== id;

  // Coming back to this tab (or window): if the character was changed on
  // another device meanwhile and nothing here is waiting to save, bring this
  // sheet up to date first, so a stale screen never saves over newer work.
  const { isIdle } = queue;
  useEffect(() => {
    if (loadedId !== id || loadNote.notOwner || loadNote.conflict) return undefined;
    let isCancelled = false;
    async function refreshIfStale() {
      if (document.visibilityState !== "visible" || !isIdle()) return;
      const newer = await getCharacter(id).catch(() => null);
      if (isCancelled || !newer || newer.updatedAt === serverUpdatedAt.current) return;
      // Something was typed while we were asking: leave it alone.
      if (!isIdle()) return;
      serverUpdatedAt.current = newer.updatedAt;
      writeSheetCache(id, { sheet: newer, synced: true, baseUpdatedAt: newer.updatedAt });
      setSheet(newer);
      setLoadNote((note) => ({ ...note, refreshed: true }));
    }
    document.addEventListener("visibilitychange", refreshIfStale);
    window.addEventListener("focus", refreshIfStale);
    return () => {
      isCancelled = true;
      document.removeEventListener("visibilitychange", refreshIfStale);
      window.removeEventListener("focus", refreshIfStale);
    };
  }, [id, loadedId, loadNote.notOwner, loadNote.conflict, isIdle]);

  // The "updated with changes from another device" line goes away by itself.
  useEffect(() => {
    if (!loadNote.refreshed) return undefined;
    const timer = setTimeout(() => setLoadNote((note) => ({ ...note, refreshed: false })), 8000);
    return () => clearTimeout(timer);
  }, [loadNote.refreshed]);

  useEffect(() => {
    let isCancelled = false;

    function show(loaded) {
      setSheet(loaded);
      setLoadedId(id);
      setIsLevelingUp(false);
      setLevelUpSummary(null);
      setActiveSlotLevels(
        new Set(
          getSpellSlots(loaded?.spellcasting)
            .filter((slot) => slot.max > 0)
            .map((slot) => slot.level),
        ),
      );
    }

    loadSheet(id, undefined, { viewerId: user?.id ?? null })
      .then((result) => {
        if (isCancelled) return;
        serverUpdatedAt.current = result.sheet?.updatedAt ?? null;
        setLoadNote({
          offline: result.source === "offline",
          recovered: result.source === "recovered",
          conflict: result.source === "conflict" ? result.mine : null,
          failed: false,
          notOwner: result.source === "not-owner",
        });
        show(result.sheet);
        // Edits that hadn't saved (from an earlier visit or while offline)
        // go back into the queue, which keeps trying.
        if (result.unsynced && result.sheet) queue.queueSave(result.sheet);
      })
      .catch(() => {
        if (isCancelled) return;
        // No signal and no copy on this device: say so, instead of loading forever.
        setLoadNote({ offline: false, recovered: false, conflict: null, failed: true, notOwner: false });
        show(null);
      });

    return () => {
      isCancelled = true;
    };
    // queue.queueSave only changes with the character; it isn't a reason to reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, loadAttempt]);

  // An attack made while its weapon's details were still loading (a renamed
  // weapon added and equipped in one go) gets its numbers as soon as they
  // arrive, after a refresh too. Nothing changes when nothing is waiting.
  useEffect(() => {
    if (!sheet?.attacks?.some((attack) => attack.numbersPending)) return;
    const filled = fillPendingAttacks(sheet, (name) => gearDetails[normalizeItemName(name)]);
    if (filled !== sheet) persistSheet(filled);
    // persistSheet is the same save used everywhere; it isn't a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gearDetails, sheet]);

  if (isLoading) {
    return (
      <main className="character-sheet character-sheet--empty">
        <h1 className="character-sheet__title">Loading character...</h1>
      </main>
    );
  }

  if (!sheet && loadNote.failed) {
    return (
      <main className="character-sheet character-sheet--empty">
        <h1 className="character-sheet__title">Can&apos;t reach QuestKeeper right now</h1>
        <p>Check your connection. Nothing is lost: this sheet will open as soon as the connection is back.</p>
        <button type="button" className="character-sheet__back-link" onClick={() => setLoadAttempt((count) => count + 1)}>
          Try again
        </button>
        <Link className="character-sheet__back-link" to="/characters">
          Back to Characters
        </Link>
      </main>
    );
  }

  if (!sheet) {
    return (
      <main className="character-sheet character-sheet--empty">
        <h1 className="character-sheet__title">Character not found</h1>
        <Link className="character-sheet__back-link" to="/characters">
          Back to Characters
        </Link>
      </main>
    );
  }

  // Someone else's character. A DM can read the characters at their table,
  // but only on the table's Players tab, which is read-only by design. An
  // editable sheet here would only fail to save.
  if (loadNote.notOwner) {
    return (
      <main className="character-sheet character-sheet--empty">
        <h1 className="character-sheet__title">{sheet.name || "This character"} belongs to another player</h1>
        <p>
          Only the player who made this character can change it. If you&apos;re their DM, you can read it on your
          table&apos;s <strong>Players</strong> tab.
        </p>
        <Link className="character-sheet__back-link" to="/dm">
          Go to your DM tables
        </Link>
        <Link className="character-sheet__back-link" to="/characters">
          Back to your Characters
        </Link>
      </main>
    );
  }

  // The new level's class and subclass features, added for the player so
  // they don't have to go looking. The free server can take about 20 seconds
  // to wake up, so it waits up to 45 seconds (and tries once more if the first
  // look-up fails quickly) before saying so in the summary instead.
  // skippedFeatures: ones the player chose to leave off in the wizard (a
  // Favored Enemy their table replaces with Favored Foe).
  async function withNewLevelFeatures(updatedSheet, skippedFeatures = []) {
    const attempt = () =>
      loadFeatureEntries({
        classId: updatedSheet.class?.id,
        subclassId: getFeatureSubclassId(updatedSheet.class),
        raceId: updatedSheet.race?.id,
        subraceId: updatedSheet.race?.subrace?.id,
      }).then((entries) =>
        featuresForNewLevel(
          entries,
          updatedSheet.level,
          [...(updatedSheet.features ?? []).map((feature) => feature.name), ...skippedFeatures],
        ).filter((entry) => !isReplacedByOption(updatedSheet, entry.name)),
      );
    const lookup = attempt().catch(() => attempt());
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error("slow")), 45000));
    // The subclass's bonus spells (from the player's homebrew), up to the new
    // level: any it gave at earlier levels that aren't on the sheet yet come
    // too, and ones already there are left as they are. The list is read
    // again, in case the subclass was made in this level-up.
    const latestHomebrew = await loadHomebrew().catch(() => homebrewList);
    const subclass = updatedSheet.class?.subclass;
    updatedSheet = addSubclassSpells(
      updatedSheet,
      getSubclassBonusSpells(subclass?.id, latestHomebrew),
      updatedSheet.level,
      subclass?.name ?? "your subclass",
    );
    try {
      const found = await Promise.race([lookup, timeout]);
      const added = found.map((entry) =>
        createFeat({
          name: entry.name,
          description: entry.description,
          source: sourceFromEntry(entry),
          choices: entry.choices ?? null,
        }),
      );
      return {
        sheet: { ...updatedSheet, features: [...(updatedSheet.features ?? []), ...added] },
        featuresFailed: false,
      };
    } catch {
      return { sheet: updatedSheet, featuresFailed: true };
    }
  }

  async function handleLevelUpComplete(leveledSheet, { skippedFeatures = [] } = {}) {
    setIsAddingLevelFeatures(true);
    const { sheet: withFeatures, featuresFailed } = await withNewLevelFeatures(
      leveledSheet,
      skippedFeatures,
    );
    // A new Dexterity or proficiency bonus changes the AC and attacks too.
    const updatedSheet = withCurrentNumbers(sheet, withFeatures);
    setIsAddingLevelFeatures(false);
    // Lists both the features picked in the wizard (a Fighting Style) and the
    // ones added for the new level.
    const baseSummary = buildLevelUpSummary(sheet, updatedSheet);
    const summary = {
      ...baseSummary,
      // With what was picked: "Favored Enemy (2 types): Fiends".
      addedFeatures: baseSummary.newFeatures.map((feature) => {
        const picks = describePicks(feature.choices ?? []);
        return picks ? `${feature.name}: ${picks}` : feature.name;
      }),
      featuresFailed,
    };
    setSheet(updatedSheet);
    setLevelUpSummary(summary);
    setIsLevelingUp(false);
    setActiveSlotLevels((prev) => {
      const next = new Set(prev);
      getSpellSlots(updatedSheet.spellcasting)
        .filter((slot) => slot.max > 0)
        .forEach((slot) => next.add(slot.level));
      return next;
    });

    queue.queueSave(updatedSheet);
  }

  // The numbers saved on the sheet that come from its scores and level: the
  // AC (when on auto) and auto-filled weapon attacks, worked out again.
  const weaponDetailsFor = (name) => gearDetails[normalizeItemName(name)] ?? null;
  // The same, but undefined while a weapon's details are still loading, so a
  // new linked attack can wait for them (see createLinkedAttack).
  const weaponDetailsOrLoading = (name) => gearDetails[normalizeItemName(name)];
  function withCurrentNumbers(before, next) {
    // Initiative follows Dexterity too (see withAutoInitiative).
    return withResourceMaxes(
      withAutoInitiative(
        before,
        withAutoArmorClass(refreshWeaponAttacks(before, next, weaponDetailsFor), gearDetailsFor),
      ),
    );
  }

  // Tasha's options this character could use now and hasn't looked at: a red
  // dot on the Features tab and the options line until they open it.
  const newOptionalFeatures = getNewOptionalFeatures(sheet);

  // Saved numbers that are out of date (often from before they followed
  // level-ups). Only changed when the player taps Update.
  const outOfDate = getOutOfDateNumbers(
    sheet,
    weaponDetailsFor,
    sheet.acMode === "auto" ? computeWornArmorClass(sheet, gearDetailsFor) : null,
  );
  const outOfDateCount =
    (outOfDate.armorClass ? 1 : 0) +
    (outOfDate.initiative ? 1 : 0) +
    outOfDate.freeCasts.length +
    outOfDate.attacks.length +
    outOfDate.speed.length;

  // Bonus spells the homebrew subclass gives that the sheet doesn't have yet
  // (a character who passed those levels before bonus spells existed), and
  // ones typed in by hand that still count toward spells known.
  const subclassName = sheet.class?.subclass?.name ?? "your subclass";
  const bonusSpells = getSubclassBonusSpells(sheet.class?.subclass?.id, homebrewList);
  const missingBonusSpells = subclassSpellsToGrant(sheet, bonusSpells);
  const handCountedBonusSpells = subclassSpellsCountedByHand(sheet, bonusSpells);
  // Spells on the sheet whose free cast (once per long rest, no slot) isn't
  // tracked yet, e.g. the subclass was edited to say so after they arrived.
  const missingFreeCasts = subclassFreeCastsToAdd(sheet, bonusSpells);
  const bonusSpellSource = (name) =>
    bonusSpells.find((spell) => spell.name.toLowerCase() === name.toLowerCase())?.source ||
    subclassName;

  function handleAddBonusSpells() {
    persistSheet(addSubclassSpells(sheet, bonusSpells, sheet.level ?? 1, subclassName));
  }

  // Each one is marked with where it comes from: its feature, or the subclass.
  function handleMarkBonusSpells() {
    persistSheet(
      handCountedBonusSpells.reduce(
        (next, spell) => markSpellsGrantedBy(next, [spell.index], bonusSpellSource(spell.name)),
        sheet,
      ),
    );
  }

  function handleUpdateNumbers() {
    // worked can carry a magicBonus: a magic weapon whose bonus is saved now.
    const worked = new Map(outOfDate.attacks.map((item) => [item.index, item.worked]));
    const attacks = (sheet.attacks ?? []).map((attack) =>
      worked.has(attack.index) ? { ...attack, ...worked.get(attack.index) } : attack,
    );
    // persistSheet works the auto AC out again as it saves.
    // A linked attack that just got its magic bonus saved shares it with its
    // inventory weapon.
    const shared = outOfDate.attacks
      .filter((item) => item.magicBonus)
      .reduce((next, item) => shareAttackFacts(next, item.index, weaponDetailsFor), { ...sheet, attacks });
    const updated = applySpeedUpdates(shared, outOfDate.speed);
    const withInitiative = outOfDate.initiative ? applyInitiativeUpdate(updated) : updated;
    persistSheet(outOfDate.freeCasts.length ? applyFreeCastsSplit(withInitiative) : withInitiative);
  }

  // "Keep mine": these numbers stay as typed and aren't offered again. The AC
  // goes to manual (the player can switch auto back on beside it).
  function handleKeepNumbers() {
    const keep = new Set(outOfDate.attacks.map((item) => item.index));
    const next = {
      ...sheet,
      attacks: (sheet.attacks ?? []).map((attack) =>
        keep.has(attack.index) ? { ...attack, manual: true } : attack,
      ),
      ...(outOfDate.armorClass ? { acMode: "manual" } : {}),
    };
    const kept = applySpeedUpdates(next, outOfDate.speed, { keep: true });
    const keptInitiative = outOfDate.initiative ? applyInitiativeUpdate(kept, { keep: true }) : kept;
    persistSheet(
      outOfDate.freeCasts.length ? applyFreeCastsSplit(keptInitiative, { keep: true }) : keptInitiative,
    );
  }

  function persistSheet(next) {
    // Never save over someone else's character (the page shows a note, not
    // the sheet, but a background tidy-up must not slip through either).
    if (loadNote.notOwner) return;
    // Back above 0 HP (healing, a rest, a typed number): the death save
    // marks are wiped, ready for the next time.
    const isUp = (next.combat?.hitPoints?.current ?? 0) > 0;
    const hasMarks = (next.deathSaves?.successes ?? 0) + (next.deathSaves?.failures ?? 0) > 0;
    if (isUp && hasMarks) {
      next = { ...next, deathSaves: { ...EMPTY_DEATH_SAVES } };
      setDeathSaveNote("");
    }

    // On auto AC, worn armor and Dexterity set the AC (see armorClass.js), and
    // auto-filled weapon attacks follow new scores (see refreshWeaponAttacks).
    // A summoned companion whose spell has ended (concentration broken, the
    // minute run out) is marked as gone, never left looking present.
    // So is an effect like Elemental Weapon whose concentration has ended
    // (see combatEffects.js): the weapon goes back to its own numbers.
    const updated = withEffectsEnded(withSummonEnded(withCurrentNumbers(sheet, next)));
    setSheet(updated);
    queue.queueSave(updated);
  }

  function handlePortraitUpload(url) {
    persistSheet({ ...sheet, portraitUrl: url });
  }

  // Race, class, background and spellcasting can all be retyped, so homebrew
  // or non-SRD options (an Artificer, a custom race) can match the paper sheet.
  function handleDetailChange(field, value) {
    if (field === "name") {
      persistSheet({ ...sheet, name: value });
    } else if (field === "race") {
      persistSheet({ ...sheet, race: { ...(sheet.race ?? {}), name: value } });
    } else if (field === "background") {
      persistSheet({
        ...sheet,
        background: { ...(sheet.background ?? {}), name: value },
      });
    } else if (field === "class") {
      persistSheet({
        ...sheet,
        class: { ...(sheet.class ?? {}), name: value },
      });
    } else if (field === "subclass") {
      const { subclass: currentSubclass, ...rest } = sheet.class ?? {};
      persistSheet({
        ...sheet,
        class: value
          ? {
              ...rest,
              subclass: {
                ...(currentSubclass ?? {}),
                name: value,
                // Remember what was picked, so a retyped subclass stops
                // offering the old one's features (getFeatureSubclassId).
                ...(currentSubclass?.id
                  ? { originalName: currentSubclass.originalName ?? currentSubclass.name }
                  : {}),
              },
            }
          : rest,
      });
    } else if (field === "spellcastingAbility") {
      const nextClass = { ...(sheet.class ?? {}) };
      delete nextClass.spellcastingAbility;
      if (value !== "default") {
        nextClass.spellcastingAbility = value === "none" ? "" : value;
      }
      persistSheet({ ...sheet, class: nextClass });
    }
  }

  function handleSaveToggle(ability) {
    persistSheet({
      ...sheet,
      savingThrows: {
        ...sheet.savingThrows,
        [ability]: !sheet.savingThrows?.[ability],
      },
    });
  }

  function handleLevelChange(value) {
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return;
    persistSheet({ ...sheet, level: numeric });
  }

  // Typing an AC means "I'll set it myself" (auto stops until switched back).
  function handleArmorClassChange(value) {
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return;
    persistSheet({
      ...sheet,
      acMode: sheet.acMode ? "manual" : sheet.acMode,
      combat: { ...sheet.combat, armorClass: numeric },
    });
  }

  function handleArmorClassAuto() {
    persistSheet({ ...sheet, acMode: "auto" });
  }

  // Putting armor on (or taking it off). The first time, AC goes on auto.
  // One body armor and one shield at a time: if another is already worn,
  // the item asks whether to swap instead (see armorChoiceFor).
  function handleEquipToggle(id, currentlyEquipped) {
    setPendingArmor(null);
    if (currentlyEquipped) {
      persistSheet({ ...sheet, equipment: updateEquipmentItem(sheet.equipment, id, { equipped: false }) });
      return;
    }
    const result = equipArmor(sheet, id, gearDetailsFor);
    if (result.blockedBy) {
      setPendingArmor({ itemIndex: id, blockedBy: result.blockedBy });
      return;
    }
    persistSheet({ ...result.sheet, acMode: sheet.acMode ?? "auto" });
  }

  function handleArmorSwap() {
    if (!pendingArmor) return;
    const { sheet: swapped } = equipArmor(sheet, pendingArmor.itemIndex, gearDetailsFor, { swap: true });
    persistSheet({ ...swapped, acMode: sheet.acMode ?? "auto" });
    setPendingArmor(null);
  }

  // Takes one item off (the warning about two worn at once).
  function handleTakeOff(id) {
    persistSheet({ ...sheet, equipment: updateEquipmentItem(sheet.equipment, id, { equipped: false }) });
  }

  // A typed Initiative keeps following Dexterity, with the difference kept
  // as a bonus (see setTypedInitiative).
  function handleInitiativeChange(value) {
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return;
    persistSheet(setTypedInitiative(sheet, numeric));
  }

  function handleSpeedChange(value) {
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return;
    persistSheet({ ...sheet, combat: { ...sheet.combat, speed: numeric } });
  }

  function handleSizeChange(value) {
    persistSheet({ ...sheet, size: value });
  }

  function handleLanguagesChange(value) {
    persistSheet({ ...sheet, languages: value });
  }

  // You either have inspiration or you don't, so it's an on/off switch.
  // Saved as 1 or 0, which older sheets (with a number box) also used.
  function handleInspirationToggle() {
    persistSheet({ ...sheet, inspiration: sheet.inspiration > 0 ? 0 : 1 });
  }

  // Prone, Poisoned, Exhaustion 2...
  function handleConditionsChange(conditions) {
    setEndedConditionsNote("");
    // Mid-fight, a new timer starts counting from this turn.
    const roundSeen = fightTableId && fightTurns !== null ? { tableId: fightTableId, turns: fightTurns } : sheet.roundSeen;
    persistSheet({ ...sheet, conditions, roundSeen });
  }

  function handleGoldChange(value) {
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return;
    persistSheet({ ...sheet, gold: numeric });
  }

  // Damage the DM posted for this character ("Kobold hits you for 5").
  // Temporary HP absorbs it first.
  function handleApplyIncomingDamage(amount) {
    const before = sheet.combat.hitPoints;
    const after = applyDamageToHitPoints(before, amount);

    persistSheet(
      withDamageEffects({ ...sheet, combat: { ...sheet.combat, hitPoints: after } }, before, after, {
        incoming: amount,
      }),
    );

    // Tell the player where it went, so "my HP didn't change" is never a mystery.
    const fromTemp = (before.temporary ?? 0) - (after.temporary ?? 0);
    const fromHp = before.current - after.current;
    const parts = [];
    if (fromTemp > 0) parts.push(`${fromTemp} from temporary HP`);
    if (fromHp > 0) parts.push(`${fromHp} from HP`);
    // Already at 0 HP, there's no HP left to lose, but the hit still counts.
    if (parts.length === 0 && before.current <= 0 && amount > 0) {
      return `Applied ${amount} damage. You were already at 0 HP, so that's a failed death save.`;
    }
    return `Applied ${amount} damage: ${parts.join(" and ") || "nothing left to lose"}.`;
  }

  // Healing from the "± Damage / Heal" box: up to max HP, never past it.
  function handleHeal(amount) {
    const before = sheet.combat.hitPoints;
    const current = Math.min(before.max, before.current + amount);
    persistSheet({ ...sheet, combat: { ...sheet.combat, hitPoints: { ...before, current } } });
    const healed = current - before.current;
    if (healed <= 0) return "You're already at full HP.";
    return `Healed ${healed} HP${current >= before.max ? ". You're at full HP." : "."}`;
  }

  function applyHpTool(kind) {
    const amount = Math.floor(Number(hpAmount));
    if (!Number.isFinite(amount) || amount <= 0) {
      setHpNote("Type how much first, like 25.");
      return;
    }
    setHpNote(kind === "heal" ? handleHeal(amount) : handleApplyIncomingDamage(amount));
    setHpAmount("");
    setHpToolOpen(false);
  }

  // What taking damage does besides lowering HP: while concentrating, a CON
  // save is owed (DC 10 or half the damage). Damage applied from the DM is one
  // clear hit, so it also ends concentration at 0 HP and counts as a failed
  // death save when already at 0. A number typed in the HP box only gives the
  // reminder: clearing the box to retype it passes through 0 on the way.
  function withDamageEffects(next, before, after, { typed = false, incoming = 0 } = {}) {
    const lost = before.current + (before.temporary ?? 0) - (after.current + (after.temporary ?? 0));
    // A hit on someone already at 0 HP loses no HP (there's none left), but it
    // is still a hit, so it counts as a failed death save.
    const hitAtZero = !typed && before.current <= 0 && (lost > 0 || incoming > 0);
    if (lost <= 0 && !hitAtZero) return next;

    let result = next;
    if (sheet.concentration) {
      if (!typed && after.current <= 0) {
        result = { ...result, concentration: null };
        setConcentrationCheck(null);
      } else if (after.current > 0) {
        setConcentrationCheck((check) => ({ dc: Math.max(check?.dc ?? 0, getConcentrationDc(lost)) }));
      }
    }
    if (!typed && before.current <= 0) {
      const marks = { ...EMPTY_DEATH_SAVES, ...sheet.deathSaves };
      result = {
        ...result,
        deathSaves: { ...marks, failures: Math.min(3, marks.failures + 1) },
      };
      setDeathSaveNote("Taking damage at 0 HP counts as a failed death save.");
    }
    return result;
  }

  function handleHpChange(value) {
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return;

    const before = sheet.combat.hitPoints;
    const after = setCurrentHp(before, numeric);
    const next = { ...sheet, combat: { ...sheet.combat, hitPoints: after } };
    // An empty box is someone mid-retype, not damage.
    persistSheet(value === "" ? next : withDamageEffects(next, before, after, { typed: true }));
  }

  // A death save: d20, no bonus. Shared with the table like any roll.
  function handleRollDeathSave() {
    // With real dice the roll finishes after the player types their number.
    roller.roll("Death save", 0, { onResult: applyDeathSaveRoll });
  }

  function applyDeathSaveRoll(result) {
    const { deathSaves, regainsHp } = applyDeathSave(sheet.deathSaves, result.natural);
    if (regainsHp) {
      setDeathSaveNote("Natural 20! You're back up with 1 HP.");
      persistSheet({
        ...sheet,
        deathSaves,
        combat: { ...sheet.combat, hitPoints: setCurrentHp(sheet.combat.hitPoints, 1) },
      });
      return;
    }
    setDeathSaveNote(
      result.natural === 1
        ? "Rolled a 1: that's two failures."
        : `Rolled ${result.natural}: ${result.natural >= 10 ? "a success" : "a failure"}.`,
    );
    persistSheet({ ...sheet, deathSaves });
  }

  function handleConcentrationStart(spell) {
    setConcentrationCheck(null);
    persistSheet({ ...sheet, concentration: { spell } });
  }

  // Sets the spell's rounds left (0 takes the timer off). Mid-fight, the
  // count starts from this round.
  function handleConcentrationRounds(rounds) {
    // Keeps what it's held for (an effect's id), so a timer doesn't end it.
    const next = { ...sheet.concentration };
    delete next.rounds;
    if (rounds > 0) next.rounds = rounds;
    const roundSeen = fightTableId && fightTurns !== null ? { tableId: fightTableId, turns: fightTurns } : sheet.roundSeen;
    persistSheet({ ...sheet, concentration: next, roundSeen });
  }

  function handleConcentrationEnd() {
    setConcentrationCheck(null);
    persistSheet({ ...sheet, concentration: null });
  }

  // The CON save after damage: a failure ends the spell.
  function handleConcentrationCheck(conSave) {
    const dc = concentrationCheck.dc;
    roller.roll(`Concentration (CON save, DC ${dc})`, conSave, {
      onResult: (result) => {
        setConcentrationCheck(null);
        if (result.total < dc) persistSheet({ ...sheet, concentration: null });
      },
    });
  }

  function handleMaxHpChange(value) {
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return;

    persistSheet({
      ...sheet,
      combat: {
        ...sheet.combat,
        hitPoints: { ...sheet.combat.hitPoints, max: numeric },
      },
    });
  }

  // Temporary HP doesn't stack (2014 rules): the player picks the new
  // amount or keeps what they have.
  function handleUseTempHpOffer() {
    persistSheet({
      ...sheet,
      combat: {
        ...sheet.combat,
        hitPoints: setTemporaryHp(sheet.combat.hitPoints, tempHpOffer.total),
      },
    });
    setTempHpOffer(null);
  }

  function handleTempHpChange(value) {
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return;

    persistSheet({
      ...sheet,
      combat: {
        ...sheet.combat,
        hitPoints: setTemporaryHp(sheet.combat.hitPoints, numeric),
      },
    });
  }

  function handleHitDiceChange(field, value) {
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return;

    persistSheet({
      ...sheet,
      combat: {
        ...sheet.combat,
        hitDice: {
          ...sheet.combat.hitDice,
          // What's left can't go below 0 or above the total.
          [field]:
            field === "remaining"
              ? Math.max(0, Math.min(numeric, Number(sheet.combat.hitDice.total) || 0))
              : numeric,
        },
      },
    });
  }

  function handleAbilityScoreChange(ability, value) {
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return;

    persistSheet({
      ...sheet,
      abilityScores: { ...sheet.abilityScores, [ability]: numeric },
    });
  }

  // " Spritey is gone (Summon Fey ended)." for each summon that was up.
  function summonsEndedNote(before) {
    return getCompanions(before)
      .filter((creature) => isSummonPresent(companionView(before, creature)))
      .map((creature) => ` ${creature.name || "Your summon"} is gone (${getSummonTemplate(creature).spell} ended).`)
      .join("");
  }

  function handleNotesChange(value) {
    persistSheet({ ...sheet, notes: value });
  }

  // "+ Add companion" on the Actions tab. A companion saved before (even one
  // set aside as text notes) comes back first, with everything it had;
  // otherwise the "Who are you adding?" form opens.
  function handleCompanionAddStart() {
    if (getCompanions(sheet).length === 0 && sheet.companionCreature) {
      persistSheet(saveCompanions(sheet, [{ ...sheet.companionCreature, id: sheet.companionCreature.id ?? "companion-1" }]));
      return;
    }
    setIsAddingCompanion(true);
  }

  // Back to the "+ Add companion" button when the form closes.
  function focusAddCompanion() {
    window.requestAnimationFrame(() => focusInPane(document.getElementById("add-companion-button")));
  }

  function handleCompanionAddCancel() {
    setIsAddingCompanion(false);
    focusAddCompanion();
  }

  // The form's Add: the companion is saved now, once. link is
  // { template, attackName } for a summon, which then follows that spell.
  function handleCompanionAdd(creature, link = null) {
    const existing = getCompanions(sheet);
    let next = addCompanion(sheet, creature);
    const added = getCompanions(next).find((item) => !existing.some((old) => old.id === item.id));
    if (added && link) {
      next = updateCompanion(next, added.id, (view) => applySummonAction(view, "link", link));
    }
    // The first companion takes the old companion text as bullet points
    // (getCompanionNotes); new notes typed in the form go after them.
    if (added && existing.length === 0 && sheet.companion?.trim() && creature.noteList?.length) {
      const older = getCompanionNotes({}, sheet.companion);
      next = {
        ...updateCompanion(next, added.id, (view) => ({
          ...view,
          companionCreature: { ...view.companionCreature, noteList: [...older, ...creature.noteList] },
        })),
        companion: "",
      };
    }
    setIsAddingCompanion(false);
    persistSheet(next);
    // Focus moves to the new card's name, so the player sees where it went.
    if (added) window.requestAnimationFrame(() => focusInPane(document.getElementById(companionHeadingId(added.id))));
  }

  // The "Jump to companions" link by the attacks. On a wide screen the
  // middle pane scrolls on its own, so only it moves (scrolling the whole
  // window would shift the sheet's frame); elsewhere the page scrolls.
  function jumpToCompanions() {
    focusInPane(document.getElementById("companions-heading"), { block: "start" });
  }

  // "View item" on a resource that's an item's charges: the Inventory tab,
  // with that item brought into view and its Manage button focused.
  function viewInventoryItem(item) {
    setActiveTab("inventory");
    // Waits a few frames for the Inventory tab to show the item.
    let tries = 0;
    const find = () => {
      const button = document.getElementById(`inventory-manage-${item.index}-button`);
      if (button) focusInPane(button, { block: "center" });
      else if ((tries += 1) < 20) window.requestAnimationFrame(find);
    };
    window.requestAnimationFrame(find);
  }

  // Removes one companion (its card asks first). A summon of its ends.
  function handleCompanionRemove(id) {
    persistSheet(removeCompanion(sheet, id));
  }

  // Changes one companion: change(creature) gives the new creature.
  function changeCompanion(id, change) {
    persistSheet(
      updateCompanion(sheet, id, (view) => ({ ...view, companionCreature: change(view.companionCreature) })),
    );
  }

  function handleCompanionCreatureChange(id, field, value) {
    const numeric = field === "name" ? value : Number(value);
    if (field !== "name" && Number.isNaN(numeric)) return;
    changeCompanion(id, (creature) => ({ ...creature, [field]: numeric }));
  }

  function handleCompanionCreatureHpChange(id, field, value) {
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return;
    changeCompanion(id, (creature) => ({ ...creature, hitPoints: { ...creature.hitPoints, [field]: numeric } }));
  }

  // One of a companion's six ability scores.
  function handleCompanionAbilityChange(id, ability, value) {
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return;
    changeCompanion(id, (creature) => ({
      ...creature,
      abilityScores: { ...createCompanionAbilityScores(creature.abilityScores), [ability]: numeric },
    }));
  }

  // A companion's saving throw bonus, typed while editing its stats. An empty
  // box goes back to the plain ability modifier.
  function handleCompanionSaveChange(id, ability, value) {
    if (value !== "" && Number.isNaN(Number(value))) return;
    changeCompanion(id, (creature) => {
      const savingThrows = { ...creature.savingThrows };
      if (value === "") delete savingThrows[ability];
      else savingThrows[ability] = Number(value);
      return { ...creature, savingThrows };
    });
  }

  function handleCompanionPortraitUpload(id, url) {
    changeCompanion(id, (creature) => ({ ...creature, portraitUrl: url }));
  }

  // A companion's attacks (Bite, Talons), rolled from the Actions tab.
  function setCompanionAttacks(id, change) {
    changeCompanion(id, (creature) => ({ ...creature, attacks: change(creature.attacks ?? []) }));
  }

  const cleanCompanionAttack = (values) => ({
    name: values.name.trim(),
    toHit: Number(values.toHit) || 0,
    damage: (values.damage ?? "").trim(),
    damageType: (values.damageType ?? "").trim(),
    notes: (values.notes ?? "").trim(),
  });

  function handleCompanionAttackAdd(id, values) {
    setCompanionAttacks(id, (attacks) => [...attacks, { id: crypto.randomUUID(), ...cleanCompanionAttack(values) }]);
  }

  function handleCompanionAttackUpdate(id, attackId, values) {
    setCompanionAttacks(id, (attacks) =>
      attacks.map((attack) => (attack.id === attackId ? { ...attack, ...cleanCompanionAttack(values) } : attack)),
    );
  }

  function handleCompanionAttackRemove(id, attackId) {
    setCompanionAttacks(id, (attacks) => attacks.filter((attack) => attack.id !== attackId));
  }

  // A companion's bulleted notes. The first companion's old single block of
  // text (sheet.companion) has already been turned into bullets, so saving
  // its list clears that.
  function handleCompanionNotesChange(id, noteList) {
    const isFirst = getCompanions(sheet)[0]?.id === id;
    persistSheet({
      ...updateCompanion(sheet, id, (view) => ({
        ...view,
        companionCreature: { ...view.companionCreature, notes: "", noteList },
      })),
      ...(isFirst ? { companion: "" } : {}),
    });
  }

  function handleBackstoryChange(value) {
    persistSheet({ ...sheet, backstory: value });
  }

  function handleToggleBackstoryVisibility() {
    persistSheet({ ...sheet, showBackstory: sheet.showBackstory === false });
  }

  function handleAppearanceChange(value) {
    persistSheet({ ...sheet, appearance: value });
  }

  function handleResourceCurrentChange(id, value) {
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return;

    persistSheet({
      ...sheet,
      resources: setResourceCurrent(sheet.resources ?? [], id, numeric),
    });
  }

  // The item editor's weapon box as fields on the item (nothing when the
  // item isn't a weapon, so other items stay as they were).
  function weaponFieldsFrom(values) {
    const weapon = values.weapon ?? {};
    if (!weapon.known && !isWeaponItem({ name: values.name, category: values.category })) return {};
    return {
      baseWeapon: String(weapon.baseWeapon ?? "").trim() || undefined,
      ...magicChoiceToFields(weapon.magic),
      extraDamage: cleanExtraDamage(weapon.extraDamage),
    };
  }

  // Equipping a weapon brings back or makes its attack; when a standalone
  // attack already looks like it, the player chooses (see linkChoiceFor).
  function equipOrAsk(next, itemIndex) {
    const result = equipWeapon(next, itemIndex, weaponDetailsOrLoading);
    if (result.needsChoice) {
      setPendingLink({ itemIndex, matches: result.needsChoice });
      return next;
    }
    return result.sheet;
  }

  // The editor's "Magic item details" as the item's own fields (rarity,
  // type, attunement), and its charges as a separate step (setItemCharges),
  // since those live on the Resources tab.
  const chargesFrom = (values) => {
    const details = values.magicDetails ?? {};
    return {
      max: details.chargesMax,
      resetOn: details.chargesResetOn ?? "dawn",
      regain: details.chargesRegain,
      linkResourceId: details.linkResourceId || null,
    };
  };

  function handleEquipmentAdd(values) {
    const item = {
      ...createEquipmentItem({
        name: values.name.trim(),
        quantity: Number(values.quantity) || 1,
        description: values.description.trim(),
        category: values.category,
      }),
      ...weaponFieldsFrom(values),
      ...cleanMagicDetails(values.magicDetails),
    };
    // Never attuned on adding, even if it requires attunement.
    let next = { ...sheet, equipment: [...(sheet.equipment ?? []), item] };
    next = setItemCharges(next, item, chargesFrom(values));
    persistSheet(values.weapon?.wielded ? equipOrAsk(next, item.index) : next);
  }

  function handleEquipmentUpdate(id, values) {
    const before = (sheet.equipment ?? []).find((item) => item.index === id);
    let next = {
      ...sheet,
      equipment: updateEquipmentItem(sheet.equipment, id, {
        name: values.name.trim(),
        quantity: Number(values.quantity) || 1,
        description: values.description.trim(),
        // "Guess for me" clears a picked category.
        category: values.category || undefined,
        ...weaponFieldsFrom(values),
        ...cleanMagicDetails(values.magicDetails),
      }),
    };
    // Its charges (kept as they are unless the maximum went down).
    const edited = next.equipment.find((item) => item.index === id);
    if (edited) next = setItemCharges(next, edited, chargesFrom(values), before);
    // Its linked attacks follow the edit (customised numbers are kept).
    next = syncLinkedAttacks(next, id, before, weaponDetailsOrLoading);
    const wantWielded = Boolean(values.weapon?.wielded);
    if (values.weapon && wantWielded !== Boolean(before?.wielded)) {
      next = wantWielded ? equipOrAsk(next, id) : unequipWeapon(next, id);
    }
    persistSheet(next);
  }

  // Its attacks are kept, unlinked (the Remove question says so).
  function handleEquipmentRemove(id) {
    if (pendingLink?.itemIndex === id) setPendingLink(null);
    persistSheet(removeEquipmentKeepingAttacks(sheet, id));
  }

  function handleWeaponEquipToggle(item) {
    setPendingLink(null);
    persistSheet(item.wielded ? unequipWeapon(sheet, item.index) : equipOrAsk(sheet, item.index));
  }

  // The answer to "an attack already matches": "link:<attack>", "new" or "none".
  function handleLinkChoice(choice) {
    if (!pendingLink) return;
    persistSheet(equipWeapon(sheet, pendingLink.itemIndex, weaponDetailsOrLoading, choice).sheet);
    setPendingLink(null);
  }

  function handleAttackUnlink(attack) {
    persistSheet(unlinkAttack(sheet, attack.index));
  }

  function handleEquipmentAttuneToggle(id, currentlyAttuned) {
    if (!currentlyAttuned && getAttunedCount(sheet.equipment) >= 3) {
      window.alert("You can only attune to 3 items at a time.");
      return;
    }
    persistSheet({
      ...sheet,
      equipment: updateEquipmentItem(sheet.equipment, id, {
        attuned: !currentlyAttuned,
      }),
    });
  }

  function handleEquipmentProficientToggle(id, currentlyProficient) {
    persistSheet({
      ...sheet,
      equipment: updateEquipmentItem(sheet.equipment, id, {
        proficient: !currentlyProficient,
      }),
    });
  }

  function handleSkillCycle(skillIndex) {
    persistSheet({
      ...sheet,
      ...cycleSkillProficiency(sheet.skills, sheet.skillExpertise, skillIndex),
    });
  }

  function handleSkillBonusChange(skillIndex, value) {
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return;
    persistSheet({
      ...sheet,
      skillBonuses: { ...(sheet.skillBonuses ?? {}), [skillIndex]: numeric },
    });
  }

  function handleAcBonusChange(value) {
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return;
    persistSheet({ ...sheet, acBonus: numeric });
  }

  function handleSaveBonusChange(value) {
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return;
    persistSheet({ ...sheet, saveBonus: numeric });
  }

  function handleResourceAdd(values) {
    const resource = createResource({
      name: values.name.trim(),
      max: resourceMaxFrom(values.maxFrom, sheet) ?? Number(values.max),
      maxFrom: values.maxFrom,
      resetOn: values.resetOn,
      regain: values.regain,
      notes: values.notes.trim(),
    });
    persistSheet({
      ...sheet,
      resources: [...(sheet.resources ?? []), resource],
    });
  }

  function handleResourceUpdate(id, values) {
    persistSheet({
      ...sheet,
      // Charges left are kept (only cut down to a lower maximum).
      resources: updateResource(sheet.resources, id, {
        name: values.name.trim(),
        max: resourceMaxFrom(values.maxFrom, sheet) ?? Number(values.max),
        maxFrom: values.maxFrom,
        resetOn: values.resetOn,
        regain: values.resetOn === "dawn" ? cleanRegain(values.regain) || undefined : undefined,
        notes: values.notes.trim(),
      }),
    });
  }

  // New dawn: daily items regain their charges, once, with a note saying
  // what each got and an Undo for an accidental tap.
  function handleDawn() {
    const { sheet: dawned, results } = applyDawn(sheet);
    if (results.length === 0) return;
    persistSheet(dawned);
    setDawnNote({
      text: `Dawn of day ${dawned.day}: ${results
        .map((result) => `${result.name} regained ${result.gained} (${result.text}), now ${result.current}/${result.max}`)
        .join("; ")}.`,
    });
  }

  function handleUndoDawn() {
    persistSheet(undoDawn(sheet));
    setDawnNote(null);
  }

  function handleResourceRemove(id) {
    persistSheet({ ...sheet, resources: removeResource(sheet.resources, id) });
  }

  function handleFeatAdd(values) {
    const feat = createFeat({
      name: values.name.trim(),
      description: values.description.trim(),
    });
    persistSheet({ ...sheet, feats: [...(sheet.feats ?? []), feat] });
  }

  function handleFeatUpdate(id, values) {
    persistSheet({
      ...sheet,
      feats: updateFeat(sheet.feats, id, {
        name: values.name.trim(),
        description: values.description.trim(),
      }),
    });
  }

  function handleFeatRemove(id) {
    persistSheet({ ...sheet, feats: removeFeat(sheet.feats, id) });
  }

  function handleFeatureAdd(values) {
    const feature = createFeat({
      name: values.name.trim(),
      description: values.description.trim(),
    });
    persistSheet({ ...sheet, features: [...(sheet.features ?? []), feature] });
  }

  function handleFeaturesAddMany(list) {
    const added = list.map((feature) =>
      createFeat({
        name: feature.name,
        description: feature.description,
        source: feature.source ?? null,
        choices: feature.choices ?? null,
      }),
    );
    persistSheet({ ...sheet, features: [...(sheet.features ?? []), ...added] });
  }

  // A pick for a feature's choice (Favored Enemy: Undead).
  function handleFeatureChoose(id, choices) {
    // A pick that grants Expertise (Canny) doubles that skill, with the
    // feature saved as where it came from.
    const withExpertise = applyExpertiseChoices(sheet, id, choices);
    persistSheet({ ...withExpertise, features: updateFeat(sheet.features, id, { choices }) });
  }

  // Switching one of Tasha's optional class features on or off, after the
  // player sees what comes off and what goes on.
  function handleOptionalFeatureSwitch(key, turnOn) {
    const option = getOptionalClassFeatures(sheet.class).find((item) => item.key === key);
    const { remove, add } = describeOptionSwitch(sheet, key, turnOn);
    const lines = [
      turnOn ? `Use ${option.name} instead of ${option.replaces}?` : `Stop using ${option.name}?`,
      remove.length ? `Comes off: ${remove.join(", ")}` : "",
      add.length ? `Goes on: ${add.join(", ")}` : "",
      turnOn
        ? ""
        : `To get ${option.replaces} back, use "Add from my class and race" on the Features tab.`,
    ].filter(Boolean);
    if (!window.confirm(lines.join("\n\n"))) return;
    persistSheet(switchOptionalFeature(sheet, key, turnOn));
  }

  // Removing features that belong to another subclass (the player confirms
  // which ones first, on the Features tab).
  function handleFeaturesRemoveMany(ids) {
    const removing = new Set(ids);
    persistSheet({
      ...sheet,
      features: (sheet.features ?? []).filter((feature) => !removing.has(feature.index)),
    });
  }

  function handleFeatureUpdate(id, values) {
    persistSheet({
      ...sheet,
      features: updateFeat(sheet.features, id, {
        name: values.name.trim(),
        description: values.description.trim(),
      }),
    });
  }

  function handleFeatureRemove(id) {
    persistSheet({ ...sheet, features: removeFeat(sheet.features, id) });
  }

  function handleProficiencyAdd(values) {
    const proficiency = createFeat({
      name: values.name.trim(),
      description: values.description.trim(),
    });
    persistSheet({
      ...sheet,
      proficiencies: [...(sheet.proficiencies ?? []), proficiency],
    });
  }

  function handleProficiencyUpdate(id, values) {
    persistSheet({
      ...sheet,
      proficiencies: updateFeat(sheet.proficiencies, id, {
        name: values.name.trim(),
        description: values.description.trim(),
      }),
    });
  }

  function handleProficiencyRemove(id) {
    persistSheet({
      ...sheet,
      proficiencies: removeFeat(sheet.proficiencies, id),
    });
  }

  function findSpellListKey(id) {
    return (sheet.spellcasting?.cantripsKnown ?? []).some(
      (spell) => spell.index === id,
    )
      ? "cantripsKnown"
      : "spellsKnown";
  }

  function handleSpellAdd(values) {
    const spellcasting = addManualSpell(sheet, {
      name: values.name.trim(),
      level: values.level,
      notes: values.notes.trim(),
      components: values.components.trim(),
      bonusSpell: Boolean(values.bonusSpell),
      link: values.link?.trim() ?? "",
      facts: spellFactsFromForm(values),
    });
    persistSheet({ ...sheet, spellcasting });
  }

  function handleSpellUpdate(id, values) {
    const spellcasting = updateSpell(
      sheet.spellcasting,
      findSpellListKey(id),
      id,
      {
        name: values.name.trim(),
        level: Number(values.level),
        notes: values.notes.trim(),
        components: values.components.trim(),
        bonusSpell: Boolean(values.bonusSpell),
        link: values.link?.trim() ?? "",
        ...spellFactsFromForm(values, { keepBlank: true }),
      },
    );
    persistSheet({ ...sheet, spellcasting });
  }

  // "Fill in from the SRD": only spells missing components or details
  // (school, casting time, duration...) get them; typed ones are kept.
  async function handleFillComponents(findSrdIndex) {
    const spellcasting = await fillMissingComponents(sheet.spellcasting, findSrdIndex);
    if (spellcasting !== sheet.spellcasting) persistSheet({ ...sheet, spellcasting });
  }

  function handleSpellRemove(id) {
    const spellcasting = removeSpell(
      sheet.spellcasting,
      findSpellListKey(id),
      id,
    );
    persistSheet({ ...sheet, spellcasting });
  }

  function handleSpellLockToggle(spell) {
    const spellcasting = updateSpell(
      sheet.spellcasting,
      findSpellListKey(spell.index),
      spell.index,
      { locked: !spell.locked },
    );
    persistSheet({ ...sheet, spellcasting });
  }

  // ♡ / ♥: pins a spell to the top of the Spells list.
  function handleSpellFavoriteToggle(spell) {
    const spellcasting = updateSpell(
      sheet.spellcasting,
      findSpellListKey(spell.index),
      spell.index,
      { favorite: !spell.favorite },
    );
    persistSheet({ ...sheet, spellcasting });
  }

  // Gives some (or all) of an item: it goes into their gift box first, and
  // only then leaves this sheet, so a failed gift never loses anything.
  async function handleGiveItem(item, toUserId, amount) {
    await giveItem(giftTableId, toUserId, giftCopyOf(item, amount));
    const total = Number(item.quantity) || 1;
    persistSheet(
      amount >= total
        ? removeEquipmentKeepingAttacks(sheet, item.index)
        : { ...sheet, equipment: updateEquipmentItem(sheet.equipment, item.index, { quantity: total - amount }) },
    );
    reloadGifts();
  }

  // Taking a gift (or taking back one nobody took): its details come out of
  // the gift box and go into Inventory as a fresh item.
  async function addFromGift(details) {
    persistSheet({ ...sheet, equipment: [...(sheet.equipment ?? []), receivedItem(details)] });
    reloadGifts();
  }

  // Split a stack: some of it into a new row of its own.
  function handleEquipmentSplit(item, amount) {
    persistSheet({ ...sheet, equipment: splitEquipmentItem(sheet.equipment, item.index, amount) });
  }

  // ♡ / ♥: pins an item to the top of the Inventory list.
  function handleEquipmentFavoriteToggle(item) {
    persistSheet({
      ...sheet,
      equipment: updateEquipmentItem(sheet.equipment, item.index, { favorite: !item.favorite }),
    });
  }

  // Prepared / not prepared, for casters who ready only some of their spells.
  function handleSpellPreparedToggle(spell) {
    const spellcasting = updateSpell(
      sheet.spellcasting,
      findSpellListKey(spell.index),
      spell.index,
      { prepared: !isSpellPrepared(spell) },
    );
    persistSheet({ ...sheet, spellcasting });
  }

  // " Elemental Weapon ended." for the rest message.
  const effectsEndedNote = (names) => (names.length ? ` ${names.join(" and ")} ended.` : "");

  // --- Spells the sheet casts for you (Elemental Weapon) -------------------

  // The Cast panel's choices for a spell, or null when it isn't one the sheet
  // can run (most spells are just tracked as before).
  function castOptionsFor(spellName) {
    const template = effectTemplateForSpell(spellName);
    if (!template) return null;
    return {
      template,
      weapons: getEligibleWeapons(sheet, template).map((attack) => ({ index: attack.index, name: attack.name })),
      slotLevels: getCastSlotLevels(sheet, template),
      otherConcentration:
        sheet.concentration?.spell && sheet.concentration.spell !== template.spell ? sheet.concentration.spell : "",
      preview: (choices) => previewEffect(sheet, template.key, choices),
    };
  }

  // Casts it (spends the slot, starts concentration). Returns an error to
  // show in the panel, or "" when done.
  function handleCastEffect(key, choices) {
    const result = castEffect(sheet, key, choices);
    if (result.error) return result.error;
    setConcentrationCheck(null);
    persistSheet(result.sheet);
    return "";
  }

  // What could pay for any other levelled spell's Cast button, or null for no
  // button: cantrips cost nothing, spells with their own cast panel use that,
  // and summons are cast from their companion card (which spends the slot).
  function plainCastFor(spell) {
    const level = Number(spell.level) || 0;
    const name = String(spell.name ?? "").trim().toLowerCase();
    if (level < 1 || effectTemplateForSpell(spell.name)) return null;
    if (Object.values(SUMMON_TEMPLATES).some((template) => template.spell.toLowerCase() === name)) return null;
    const slotLevels = getCastSlotLevels(sheet, { baseLevel: level });
    const free = (sheet.resources ?? []).find((item) => String(item.freeCastFor ?? "").toLowerCase() === name);
    if (slotLevels.length === 0 && !free) return null;
    const holding = sheet.concentration?.spell ?? "";
    return {
      slotLevels,
      freeUses: free ? free.current : null,
      otherConcentration: spell.concentration && holding.toLowerCase() !== name ? holding : "",
    };
  }

  function handlePlainCast(spell, payWith) {
    const next = castSpell(sheet, {
      spell: spell.name,
      level: payWith,
      payWith: payWith === "free" ? "free" : "slot",
      concentration: Boolean(spell.concentration),
    });
    if (!next) return "Nothing left to cast that with.";
    if (spell.concentration) setConcentrationCheck(null);
    persistSheet(next);
    return "";
  }

  function handleEndEffect(effectId) {
    if (sheet.concentration?.effectId === effectId) setConcentrationCheck(null);
    persistSheet(endEffect(sheet, effectId));
  }

  function handleLongRest() {
    // Spells like Elemental Weapon (up to an hour) end with the rest.
    const { sheet: rested, ended: endedEffects } = endEffectsForRest(applyRest(sheet, "long"), "long");
    // A summoned companion isn't healed by the rest: its spell ends instead.
    // Healed companions ("Victory's too") and summons that ended.
    const healedNames = getCompanions(sheet)
      .filter((creature) => !getSummonTemplate(creature))
      .map((creature) => creature.name || "your companion");
    const companionName = healedNames.length > 0 ? healedNames.join(" and ") : null;
    const summonEnded = summonsEndedNote(sheet);
    const regained =
      getHitDiceRemaining(rested.combat.hitDice) -
      getHitDiceRemaining(sheet.combat.hitDice);
    persistSheet(rested);
    setShowShortRest(false);
    setRestMessage(
      `Long rest done. HP is back to full${companionName ? ` (${companionName}'s too)` : ""}${
        regained > 0
          ? `, you got ${regained} Hit ${regained === 1 ? "Die" : "Dice"} back,`
          : ""
      } and spell slots and abilities are refilled.${summonEnded}${effectsEndedNote(endedEffects)}`,
    );
  }

  // "Bring <companion> into the fight" on a companion card, while this
  // character's table is fighting. The companion goes in by name, with its
  // HP and AC (a summon's come from its spell).
  function joinedCompanion(creature) {
    const name = companionFightName(creature).toLowerCase();
    return (tableCombat?.myCompanions ?? []).find((combatant) => combatant.name.trim().toLowerCase() === name);
  }

  // HP typed on a companion card that's in the fight goes to the DM's screen
  // too, once the typing stops.
  function sendCompanionHp(creature, value) {
    const joined = joinedCompanion(creature);
    if (!joined || String(value ?? "").trim() === "" || Number.isNaN(Number(value))) return;
    const id = joined.id;
    pendingCompanionHp.current[id] = true;
    clearTimeout(companionHpTimers.current[id]);
    companionHpTimers.current[id] = setTimeout(async () => {
      try {
        await setCompanionHp(id, Math.max(0, Number(value)));
      } catch {
        // The card keeps the typed number; the DM can still set it by hand.
      } finally {
        delete pendingCompanionHp.current[id];
        delete seenCompanionHp.current[id];
        tableCombat?.refresh();
      }
    }, 600);
  }

  function companionFight(creature, summonInfo) {
    if (!tableCombat?.myCombatant) return null;
    const name = companionFightName(creature);
    const joined = joinedCompanion(creature);
    const hp = summonInfo ? summonInfo.hp : creature.hitPoints;
    const armorClass = summonInfo ? summonInfo.stats?.armorClass : creature.armorClass;
    return {
      inFight: Boolean(joined),
      onBring: async () => {
        await bringCompanion(tableCombat.table.id, {
          name,
          maxHp: Number(hp?.max) || 0,
          currentHp: Number(hp?.current ?? hp?.max) || null,
          armorClass: Number(armorClass) || null,
        });
        tableCombat.refresh();
      },
      onLeave: async () => {
        await dismissCompanion(joined.id);
        tableCombat.refresh();
      },
    };
  }

  function handleShortRest(rolls) {
    const shortRest = takeShortRest(sheet, rolls);
    const { summary } = shortRest;
    // A short rest is an hour or more, which outlasts Elemental Weapon.
    const { sheet: rested, ended: endedEffects } = endEffectsForRest(shortRest.sheet, "short");
    persistSheet(rested);
    setShowShortRest(false);
    // Tireless (Deft Explorer) takes a level of exhaustion off a short rest.
    const exhaustionNote = summary.exhaustion
      ? ` Tireless: exhaustion ${summary.exhaustion.from} → ${summary.exhaustion.to}.`
      : "";
    // A short rest (an hour or more) outlasts a summon too.
    const summonNote = summonsEndedNote(sheet);
    setRestMessage(
      (summary.rolls.length > 0
        ? `Short rest done. Rolled ${summary.rolls.join(" + ")} (${formatModifier(
            summary.con,
          )} CON each) and healed ${summary.healed} HP: ${summary.hpBefore} → ${
            summary.hpAfter
          }. ${summary.hitDiceLeft} Hit ${
            summary.hitDiceLeft === 1 ? "Die" : "Dice"
          } left. Short-rest abilities are refilled.`
        : "Short rest done. Short-rest abilities are refilled.") +
        exhaustionNote +
        summonNote +
        effectsEndedNote(endedEffects),
    );
  }

  function handleAttackAdd(values) {
    const magic = magicChoiceToFields(values.magic);
    const attack = createAttack({
      name: values.name.trim(),
      toHit: values.toHit,
      damage: values.damage.trim(),
      damageType: values.damageType.trim(),
      notes: values.notes.trim(),
      baseWeapon: (values.baseWeapon ?? "").trim(),
      magicBonus: magic.magicBonus,
      isMagic: magic.isMagic,
      extraDamage: cleanExtraDamage(values.extraDamage),
    });
    persistSheet({ ...sheet, attacks: [...(sheet.attacks ?? []), attack] });
  }

  function handleAttackUpdate(id, values) {
    // A linked attack's weapon setup goes back to its inventory weapon and
    // that weapon's other attacks (see shareAttackFacts).
    const save = (next) => persistSheet(shareAttackFacts(next, id, weaponDetailsOrLoading));
    save({
      ...sheet,
      // Saved by the player, so its numbers are theirs now (not waiting).
      attacks: updateAttack(sheet.attacks, id, {
        numbersPending: undefined,
        name: values.name.trim(),
        toHit: Number(values.toHit) || 0,
        damage: values.damage.trim(),
        damageType: values.damageType.trim(),
        notes: values.notes.trim(),
        baseWeapon: (values.baseWeapon ?? "").trim(),
        ...magicChoiceToFields(values.magic),
        extraDamage: cleanExtraDamage(values.extraDamage),
      }),
    });
  }

  function handleAttackRemove(id) {
    persistSheet({ ...sheet, attacks: removeAttack(sheet.attacks, id) });
  }

  function handleSpellSlotChange(level, field, value) {
    const numeric = Number(value);
    if (Number.isNaN(numeric)) return;

    persistSheet({
      ...sheet,
      spellcasting: setSpellSlot(sheet.spellcasting, level, field, numeric),
    });
  }

  function handleShowSlotLevel(level) {
    setActiveSlotLevels((prev) => new Set(prev).add(level));
  }

  function handleHideSlotLevel(level) {
    setActiveSlotLevels((prev) => {
      const next = new Set(prev);
      next.delete(level);
      return next;
    });
  }

  const proficiencyBonus = getProficiencyBonus(sheet.level);
  // How full the health bar under the HP numbers is.
  const maxHp = sheet.combat?.hitPoints?.max ?? 0;
  const hpPercent =
    maxHp > 0 ? Math.round(Math.max(0, Math.min(1, (sheet.combat.hitPoints.current ?? 0) / maxHp)) * 100) : 0;
  // The Constitution save, for keeping concentration after damage.
  const conSave = getSaveModifier(
    sheet.abilityScores.constitution,
    sheet.savingThrows?.constitution,
    proficiencyBonus,
    sheet.saveBonus ?? 0,
  );
  const { combat } = sheet;
  const spellcastingAbility =
    sheet.class?.spellcastingAbility ?? getSpellcastingAbility(sheet.class ?? null);
  const hasSpellcasting =
    Boolean(spellcastingAbility) ||
    (sheet.spellcasting?.cantripsKnown?.length ?? 0) > 0 ||
    (sheet.spellcasting?.spellsKnown?.length ?? 0) > 0 ||
    getSpellSlots(sheet.spellcasting).some((slot) => slot.max > 0);
  // An address with a tab this character doesn't have (?tab=spells for a
  // fighter, or an old link) just shows Actions.
  const activeTab =
    SHEET_TAB_KEYS.has(requestedTab) &&
    (requestedTab !== "spells" || hasSpellcasting)
      ? requestedTab
      : "actions";

  // Shown in the left rail on wide screens, or at the top of the sheet when
  // the Stats | Skills switch is on Skills.
  const skillsPanel = (
    <section className="character-sheet__section character-sheet__skills">
      <div className="character-sheet__section-header-row">
        {/* Proficiency bonus sits by the title: it's what P adds to a skill. */}
        <div className="character-sheet__skills-heading">
          <h2 className="character-sheet__section-title">Skills</h2>
          <span
            className="character-sheet__prof"
            title="Proficiency bonus: added to everything you are trained in. It grows as you level."
          >
            Prof <strong>+{proficiencyBonus}</strong>
          </span>
        </div>
        <button
          type="button"
          className="character-sheet__resource-remove"
          aria-pressed={showSkillBonuses}
          title="Show boxes to add flat bonuses to individual skills"
          onClick={() => setShowSkillBonuses((shown) => !shown)}
        >
          {showSkillBonuses ? "Done" : "Bonuses"}
        </button>
      </div>
      <ul className="character-sheet__skills-list">
        {SKILLS.map((skill) => {
          const isProficient = Boolean(sheet.skills?.[skill.index]);
          const hasExpertise =
            isProficient && Boolean(sheet.skillExpertise?.[skill.index]);
          const bonus = sheet.skillBonuses?.[skill.index] ?? 0;
          const modifier = getSkillModifier(
            sheet.abilityScores[skill.ability],
            isProficient,
            proficiencyBonus,
            { expertise: hasExpertise, bonus },
          );

          return (
            <li
              className={`character-sheet__skill-row${
                isProficient ? " character-sheet__skill-row--proficient" : ""
              }`}
              key={skill.index}
            >
              <span className="character-sheet__skill-name">{skill.name}</span>
              <span className="character-sheet__skill-ability">
                {ABILITY_ABBREVIATIONS[skill.ability]}
              </span>
              <button
                type="button"
                className="character-sheet__skill-prof-badge"
                aria-pressed={isProficient}
                aria-label={`${skill.name} proficiency`}
                title={
                  hasExpertise
                    ? "Expertise (double proficiency) - click to remove"
                    : isProficient
                      ? "Proficient - click for expertise"
                      : "Not proficient - click to add"
                }
                onClick={() => handleSkillCycle(skill.index)}
              >
                {hasExpertise ? "E" : isProficient ? "P" : ""}
              </button>
              {showSkillBonuses && (
                <input
                  type="number"
                  className="character-sheet__skill-bonus-input"
                  value={bonus}
                  aria-label={`${skill.name} bonus`}
                  onChange={(e) =>
                    handleSkillBonusChange(skill.index, e.target.value)
                  }
                />
              )}
              <RollButton
                label={skill.name}
                bonus={modifier}
                className="character-sheet__skill-modifier"
              >
                {formatModifier(modifier)}
              </RollButton>
            </li>
          );
        })}
      </ul>
      {/* What the P and E badges mean, written out so it doesn't depend on hovering. */}
      <p className="character-sheet__skills-legend">
        <span className="character-sheet__skills-legend-badge" aria-hidden="true">P</span> Proficient
        <span aria-hidden="true"> · </span>
        <span className="character-sheet__skills-legend-badge" aria-hidden="true">E</span> Expertise
      </p>
    </section>
  );

  // Below 1024px the skills share the top card: this pill flips between
  // the stats and the skills. One button: a tap anywhere on the pill flips
  // it, and the thumb slides to the side that's showing.
  const panelSwitch = (
    <button
      type="button"
      role="switch"
      aria-checked={compactPanel === "skills"}
      aria-label="Show skills"
      className={`character-sheet__panel-switch${
        compactPanel === "skills"
          ? " character-sheet__panel-switch--skills"
          : ""
      }`}
      onClick={() =>
        setCompactPanel((panel) =>
          panel === "skills" ? "stats" : "skills",
        )
      }
    >
      <span
        className="character-sheet__panel-switch-thumb"
        aria-hidden="true"
      />
      <span
        className="character-sheet__panel-switch-label character-sheet__panel-switch-label--stats"
        aria-hidden="true"
      >
        Stats
      </span>
      <span
        className="character-sheet__panel-switch-label character-sheet__panel-switch-label--skills"
        aria-hidden="true"
      >
        Skills
      </span>
    </button>
  );

  // What the boxes at the top mean. On wide screens it is a collapsed item in
  // the side panel; on smaller ones it is in the Help panel under the tabs.
  const glossaryBody = (
    <>
      <p className="character-sheet__glossary-tip">
        Tip: tap any bonus to roll it. The dot beside a Save marks that saving throw as proficient. Use All
        saves for extras like a Paladin&apos;s Aura of Protection, and the small box beside AC for a temporary
        bonus like Haste.
      </p>
      <dl>
        {SHEET_TERMS.map(([term, meaning]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{meaning}</dd>
          </div>
        ))}
      </dl>
    </>
  );

  // Inspiration, Gold, Level Up and the rests. Where they sit depends on the
  // screen: a side panel on wide screens, the top card on laptops and
  // tablets, and under the tabs on phones (see controlsPlace).
  const quickControls = (
    <div className="character-sheet__actions">
      {/* Inspiration and Gold, then Level Up and the rests. */}
      <div className="character-sheet__keepsakes">
        <button
          type="button"
          role="switch"
          aria-checked={sheet.inspiration > 0}
          className="character-sheet__inspiration"
          title="You can hold one inspiration at a time. Switch it off when you spend it."
          onClick={handleInspirationToggle}
        >
          <span className="character-sheet__vital-label">
            Inspiration
          </span>
          <span
            className="character-sheet__toggle"
            aria-hidden="true"
          />
        </button>
        <label className="character-sheet__gold">
          <span className="character-sheet__vital-label">
            Gold
          </span>
          <input
            type="number"
            className="character-sheet__vital-input character-sheet__vital-input--wide"
            value={sheet.gold ?? 0}
            onChange={(e) => handleGoldChange(e.target.value)}
            min={0}
          />
        </label>
      </div>
      <Button onClick={() => setIsLevelingUp(true)}>
        Level Up
      </Button>
      <Button variant="secondary" onClick={handleLongRest}>
        Long Rest
      </Button>
      <Button
        variant="secondary"
        aria-expanded={showShortRest}
        onClick={() => {
          setRestMessage("");
          setShowShortRest((open) => !open);
        }}
      >
        Short Rest
      </Button>
    </div>
  );

  // Where this character plays: a link to their game, or a way to join one.
  const tableLink = (
    <p className="character-sheet__table-link">
      {roller.tableId ? (
        <>
          <span className="character-sheet__table-line">
            Playing at <strong>{roller.tableName}</strong>
          </span>
          <span className="character-sheet__table-sep"> · </span>
          <Link className="character-sheet__table-line character-sheet__tap-link" to={`/games/${roller.tableId}`}>
            Open the game page
          </Link>
        </>
      ) : (
        <>
          <span className="character-sheet__table-line">Not at a table yet</span>
          <span className="character-sheet__table-sep"> · </span>
          <Link className="character-sheet__table-line character-sheet__tap-link" to={`/games?character=${sheet.id}`}>
            Join a table
          </Link>
        </>
      )}
    </p>
  );

  // The sheet changed on another device while edits here were waiting: keep
  // those edits (they replace the other version), or drop them.
  function keepMyChanges() {
    const mine = loadNote.conflict;
    setLoadNote((note) => ({ ...note, conflict: null }));
    if (!mine) return;
    const merged = { ...mine, updatedAt: serverUpdatedAt.current };
    setSheet(merged);
    queue.queueSave(merged);
  }

  function useSavedVersion() {
    clearSheetCache(id);
    writeSheetCache(id, { sheet, synced: true, baseUpdatedAt: serverUpdatedAt.current });
    setLoadNote((note) => ({ ...note, conflict: null }));
  }

  const sheetPage = (
    <main className="character-sheet" onChange={stripLeadingZeros}>
      <TurnBanner
        combat={tableCombat}
        onApplyDamage={handleApplyIncomingDamage}
      />

      <div className="character-sheet__content">
        {/* Only speaks up when something isn't simply "saved": a weak signal,
            changes waiting, or a copy kept on this device. */}
        <SaveStatus
          status={queue.status}
          isOfflineCopy={loadNote.offline}
          recovered={loadNote.recovered}
          conflict={Boolean(loadNote.conflict)}
          refreshed={loadNote.refreshed}
          onRetry={queue.retryNow}
          onReload={() => setLoadAttempt((count) => count + 1)}
          onKeepMine={keepMyChanges}
          onUseSaved={useSavedVersion}
        />

        {controlsPlace !== "side" && tableLink}

        {isLevelingUp && (
          <LevelUpWizard
            sheet={sheet}
            // The character's table and what its DM doesn't allow: those
            // feats are hidden in "Take a Feat" (one tap brings them back).
            rulesTableName={roller.tableName}
            rulesBanned={roller.tableBanned}
            onComplete={handleLevelUpComplete}
            setupTasks={setupTasks}
            onCancel={() => setIsLevelingUp(false)}
            isFinishing={isAddingLevelFeatures}
          />
        )}

        {!isLevelingUp && levelUpSummary && (
          <div className="character-sheet__level-up-summary">
            <h2 className="character-sheet__section-title">
              Level {levelUpSummary.toLevel}!
            </h2>

            <ul className="character-sheet__level-up-summary-list">
              <li>
                Hit Points: +{levelUpSummary.hpGained} (now{" "}
                {sheet.combat.hitPoints.max})
              </li>

              {levelUpSummary.toProficiency !==
                levelUpSummary.fromProficiency && (
                <li>
                  Proficiency Bonus: +{levelUpSummary.fromProficiency} &rarr; +
                  {levelUpSummary.toProficiency}
                </li>
              )}

              {levelUpSummary.abilityChanges.map(({ ability, from, to }) => (
                <li key={ability}>
                  {ABILITY_ABBREVIATIONS[ability]}: {from} &rarr; {to}
                </li>
              ))}

              {levelUpSummary.newFeat && (
                <li>New Feat: {levelUpSummary.newFeat.name}</li>
              )}

              {levelUpSummary.newSubclass && (
                <li>New Subclass: {levelUpSummary.newSubclass.name}</li>
              )}

              {levelUpSummary.newSpells?.length > 0 && (
                <li>
                  New {levelUpSummary.newSpells.length === 1 ? "Spell" : "Spells"}:{" "}
                  {levelUpSummary.newSpells.map((spell) => spell.name).join(", ")}
                </li>
              )}

              {levelUpSummary.removedSpells?.length > 0 && (
                <li>
                  Swapped Out: {levelUpSummary.removedSpells.map((spell) => spell.name).join(", ")}
                </li>
              )}

              {levelUpSummary.newExpertise?.length > 0 && (
                <li>Expertise: {levelUpSummary.newExpertise.join(", ")}</li>
              )}

              {levelUpSummary.addedFeatures?.length > 0 && (
                <li>New features added: {levelUpSummary.addedFeatures.join(", ")}</li>
              )}

              {levelUpSummary.featuresFailed && (
                <li>
                  Couldn&rsquo;t look up this level&rsquo;s features right now. On the Features tab, tap
                  &ldquo;Add from my class and race&rdquo; to add them.
                </li>
              )}
            </ul>

            <Button onClick={() => setLevelUpSummary(null)}>Continue</Button>
          </div>
        )}

        {!isLevelingUp && !levelUpSummary && (
          <>
            <div className="character-sheet__shell">
              {!isCompact && (
                <aside className="character-sheet__rail">{skillsPanel}</aside>
              )}

              <div className="character-sheet__body">
                <section
                  className={`character-sheet__vitals${
                    statsLocked ? " character-sheet__vitals--locked" : ""
                  }${
                    isCompact && compactPanel === "skills"
                      ? " character-sheet__vitals--skills"
                      : ""
                  }`}
                >
                  <div className="character-sheet__identity">
                    {isCompact && controlsPlace !== "header" && panelSwitch}
                    {/* No side panel on smaller screens: a small portrait here instead. */}
                    {controlsPlace !== "side" && (
                      <PortraitUpload
                        userId={user.id}
                        characterId={sheet.id}
                        name={sheet.name}
                        character={sheet}
                        portraitUrl={sheet.portraitUrl}
                        onUpload={handlePortraitUpload}
                        size="tiny"
                        // The same Edit menu as the big portrait: the coin opens it.
                        withMenu
                      />
                    )}
                    <h1 className="character-sheet__title">{sheet.name}</h1>
                    <p className="character-sheet__subtitle">
                      Level {sheet.level} {sheet.race?.name ?? "No race"}{" "}
                      {sheet.class?.name ?? "No class"}
                      {sheet.class?.subclass?.name
                        ? ` (${sheet.class.subclass.name})`
                        : ""}{" "}
                      · {sheet.background?.name ?? "No background"}{" "}
                      <button
                        type="button"
                        className="character-sheet__edit-details"
                        onClick={() => setIsEditingDetails(true)}
                      >
                        ✏️ Edit details
                      </button>{" "}
                      <Link className="character-sheet__edit-details" to={`/characters/${sheet.id}/print`}>
                        🖨 Print or PDF
                      </Link>
                    </p>
                  </div>

                  <div className="character-sheet__vital character-sheet__vital--hp">
                    <span className="character-sheet__vital-label">
                      Hit Points
                      {combat.hitPoints.temporary > 0 && (
                        <span className="character-sheet__vital-total">
                          {" "}
                          +{combat.hitPoints.temporary} ={" "}
                          {combat.hitPoints.current +
                            combat.hitPoints.temporary}
                        </span>
                      )}
                    </span>
                    <span className="character-sheet__vital-value">
                      <input
                        type="number"
                        className="character-sheet__vital-input character-sheet__vital-input--hp"
                        value={combat.hitPoints.current}
                        aria-label="Current HP"
                        onChange={(e) => handleHpChange(e.target.value)}
                        min={0}
                        max={combat.hitPoints.max}
                      />
                      {"/"}
                      <input
                        type="number"
                        className="character-sheet__vital-input character-sheet__vital-input--hp"
                        value={combat.hitPoints.max}
                        aria-label="Max HP"
                        readOnly={statsLocked}
                        onChange={(e) => handleMaxHpChange(e.target.value)}
                        min={0}
                      />
                      {/* Temporary HP, in the same group but its own box. */}
                      <label className="character-sheet__temp-hp">
                        <span
                          className="character-sheet__vital-label"
                          title="Temporary Hit Points: a buffer that soaks up damage first and does not heal."
                        >
                          Temp
                        </span>
                        <input
                          type="number"
                          className="character-sheet__vital-input"
                          value={combat.hitPoints.temporary ?? 0}
                          aria-label="Temporary HP"
                          onChange={(e) => handleTempHpChange(e.target.value)}
                          min={0}
                        />
                      </label>
                    </span>
                    <button
                      type="button"
                      className="character-sheet__hp-adjust"
                      aria-expanded={hpToolOpen}
                      aria-controls="hp-tool"
                      onClick={() => {
                        setHpToolOpen((open) => !open);
                        setHpNote("");
                      }}
                    >
                      ± Damage / Heal
                    </button>
                    {hpToolOpen && (
                      <form
                        id="hp-tool"
                        className="character-sheet__hp-tool"
                        noValidate
                        onSubmit={(event) => {
                          event.preventDefault();
                          applyHpTool("damage");
                        }}
                      >
                        <label className="character-sheet__hp-tool-label" htmlFor="hp-tool-amount">
                          How much?
                        </label>
                        <input
                          id="hp-tool-amount"
                          className="character-sheet__vital-input character-sheet__hp-tool-input"
                          type="number"
                          inputMode="numeric"
                          min="1"
                          autoFocus
                          value={hpAmount}
                          onChange={(event) => setHpAmount(event.target.value)}
                        />
                        <div className="character-sheet__hp-tool-buttons">
                          <Button type="submit" variant="primary">
                            Take damage
                          </Button>
                          <Button type="button" variant="secondary" onClick={() => applyHpTool("heal")}>
                            Heal
                          </Button>
                        </div>
                      </form>
                    )}
                    {hpNote && (
                      <span className="character-sheet__hp-note" role="status">
                        {hpNote}
                      </span>
                    )}
                    {/* A slim bar under the numbers (the numbers say it in words). */}
                    {combat.hitPoints.max > 0 && (
                      <span className="character-sheet__hp-bar" aria-hidden="true">
                        <span
                          style={{
                            width: `${hpPercent}%`,
                            backgroundColor: hpBarColor(hpPercent),
                          }}
                        />
                      </span>
                    )}
                  </div>

                  {/* AC, plus a small box for a temporary bonus (Haste, Shield of
                      Faith). When the bonus isn't 0 the label shows the total. */}
                  <div className="character-sheet__vital character-sheet__vital--ac">
                    <span
                      className="character-sheet__vital-label"
                      title="Armor Class: an attack has to roll this number or higher to hit you. The small box is a temporary bonus."
                    >
                      AC
                      {sheet.acMode === "auto" ? (
                        <CalcHint label="How AC is worked out">
                          Worked out from your equipped armor and Dexterity. Tap Edit stats and type a number to set
                          it yourself.
                        </CalcHint>
                      ) : (
                        (sheet.equipment ?? []).some((item) => isArmorDetails(gearDetailsFor(item))) && (
                          <button
                            type="button"
                            className="character-sheet__ac-mode character-sheet__ac-mode--button"
                            title="Work AC out from your equipped armor again"
                            onClick={handleArmorClassAuto}
                          >
                            {" "}↺ auto
                          </button>
                        )
                      )}
                      {(sheet.acBonus ?? 0) !== 0 && (
                        <span className="character-sheet__vital-total">
                          {" "}= {getEffectiveArmorClass(sheet)}
                        </span>
                      )}
                    </span>
                    <span className="character-sheet__vital-value">
                      <input
                        type="number"
                        className="character-sheet__vital-input"
                        value={combat.armorClass}
                        aria-label="Armor Class"
                        readOnly={statsLocked}
                        onChange={(e) => handleArmorClassChange(e.target.value)}
                        min={0}
                      />
                      <span className="character-sheet__ac-plus" aria-hidden="true">+</span>
                      <input
                        type="number"
                        className={`character-sheet__vital-input character-sheet__ac-bonus${
                          (sheet.acBonus ?? 0) !== 0 ? " character-sheet__ac-bonus--on" : ""
                        }`}
                        value={sheet.acBonus ?? 0}
                        aria-label="Temporary AC bonus"
                        title="Temporary AC bonus, like +2 from Haste. Set it back to 0 when it ends."
                        onChange={(e) => handleAcBonusChange(e.target.value)}
                      />
                    </span>
                  </div>

                  <label className="character-sheet__vital">
                    {/* Tap "Init" to roll initiative; the hint sits on the
                        same line, as on AC, so the number isn't pushed down. */}
                    <span className="character-sheet__vital-label-row">
                      <RollButton
                        label="Initiative"
                        bonus={combat.initiative}
                        className="character-sheet__vital-label"
                      >
                        Init
                      </RollButton>
                      {sheet.initiativeMode === "auto" && (
                        <CalcHint label="How Initiative is worked out">
                          Your Dexterity modifier
                          {sheet.combat?.initiativeBonus
                            ? `, plus a ${formatModifier(sheet.combat.initiativeBonus)} bonus`
                            : ""}
                          . Tap Edit stats and type a number to add a bonus (like Alert&apos;s +5).
                        </CalcHint>
                      )}
                    </span>
                    <span className="character-sheet__vital-value">
                    {/* The sign, so it reads "+5" like other modifiers. */}
                    {Number(combat.initiative) >= 0 && (
                      <span className="character-sheet__vital-sign" aria-hidden="true">
                        +
                      </span>
                    )}
                    <input
                      type="number"
                      className="character-sheet__vital-input"
                      value={combat.initiative}
                      aria-label="Initiative"
                      readOnly={statsLocked}
                      onChange={(e) => handleInitiativeChange(e.target.value)}
                    />
                    </span>
                  </label>

                  <div className="character-sheet__vital">
                    <span className="character-sheet__vital-label">Speed</span>
                    <span className="character-sheet__vital-value">
                      <input
                        type="number"
                        className="character-sheet__vital-input"
                        value={combat.speed}
                        aria-label="Speed"
                        readOnly={statsLocked}
                        onChange={(e) => handleSpeedChange(e.target.value)}
                        min={0}
                      />
                      <span className="character-sheet__vital-unit">ft</span>
                    </span>
                  </div>

                  <div className="character-sheet__vital character-sheet__vital--hit-dice">
                    <span className="character-sheet__vital-label">
                      Hit Dice
                    </span>
                    {/* Left / total, then the die: "3 / 15 d10". What's left
                        goes down on a Short Rest and back up on a Long Rest,
                        and can always be typed, like current HP. */}
                    <span className="character-sheet__vital-value">
                      <input
                        type="number"
                        className="character-sheet__vital-input character-sheet__hit-dice-left"
                        value={getHitDiceRemaining(combat.hitDice)}
                        aria-label="Hit dice left"
                        onChange={(e) =>
                          handleHitDiceChange("remaining", e.target.value)
                        }
                        min={0}
                        max={combat.hitDice.total}
                      />
                      <span className="character-sheet__vital-unit">/</span>
                      <input
                        type="number"
                        className="character-sheet__vital-input"
                        value={combat.hitDice.total}
                        aria-label="Hit dice total"
                        readOnly={statsLocked}
                        onChange={(e) =>
                          handleHitDiceChange("total", e.target.value)
                        }
                        min={0}
                        max={20}
                      />
                      <span className="character-sheet__vital-unit">d</span>
                      <input
                        type="number"
                        className="character-sheet__vital-input"
                        value={combat.hitDice.die ?? ""}
                        aria-label="Hit die size"
                        readOnly={statsLocked}
                        onChange={(e) =>
                          handleHitDiceChange("die", e.target.value)
                        }
                        min={1}
                      />
                    </span>
                  </div>

                  <div className="character-sheet__ability-row">
                  <div className="character-sheet__abilities">
                    {ABILITY_SCORES.map((ability) => {
                      const score = sheet.abilityScores[ability];
                      const modifier = getAbilityModifier(score);
                      const isSaveProficient = sheet.savingThrows[ability];
                      const saveBonus = getSaveModifier(
                        score,
                        isSaveProficient,
                        proficiencyBonus,
                        sheet.saveBonus ?? 0,
                      );

                      return (
                        <div
                          className="character-sheet__ability-card"
                          key={ability}
                        >
                          <span className="character-sheet__ability-name">
                            {ABILITY_ABBREVIATIONS[ability]}
                          </span>
                          <input
                            type="number"
                            className="character-sheet__ability-input"
                            value={score}
                            aria-label={`${ability} score`}
                            readOnly={statsLocked}
                            onChange={(e) =>
                              handleAbilityScoreChange(ability, e.target.value)
                            }
                            min={1}
                            max={30}
                          />
                          <RollButton
                            label={`${ABILITY_LABELS[ability]} check`}
                            bonus={modifier}
                            className="character-sheet__ability-modifier"
                          >
                            {formatModifier(modifier)}
                          </RollButton>
                          {/* The dot marks the save as proficient; the badge
                              rolls it. */}
                          <span
                            className={`character-sheet__save${
                              isSaveProficient ? " character-sheet__save--proficient" : ""
                            }`}
                          >
                            <button
                              type="button"
                              className="character-sheet__save-dot"
                              aria-pressed={Boolean(isSaveProficient)}
                              aria-label={`${ABILITY_LABELS[ability]} save proficiency`}
                              disabled={statsLocked}
                              title={
                                statsLocked
                                  ? "Tap Edit stats to change save proficiency"
                                  : isSaveProficient
                                    ? "Proficient in this saving throw - click to remove"
                                    : "Not proficient - click to add"
                              }
                              onClick={() => handleSaveToggle(ability)}
                            />
                            <RollButton
                              label={`${ABILITY_LABELS[ability]} save`}
                              bonus={saveBonus}
                              className={`character-sheet__ability-save-badge${
                                isSaveProficient
                                  ? ""
                                  : " character-sheet__ability-save-badge--plain"
                              }`}
                            >
                              Save {formatModifier(saveBonus)}
                            </RollButton>
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  </div>

                  {/* Conditions, with what each one does on hover or tap. */}
                  <div className="character-sheet__conditions">
                    <ConditionBadges
                      conditions={sheet.conditions ?? []}
                      onChange={handleConditionsChange}
                    />
                    <Concentration
                      spell={sheet.concentration?.spell ?? ""}
                      spellNames={(sheet.spellcasting?.spellsKnown ?? [])
                        .map((spell) => spell?.name)
                        .filter(Boolean)}
                      check={concentrationCheck}
                      conSave={conSave}
                      onStart={handleConcentrationStart}
                      onEnd={handleConcentrationEnd}
                      rounds={sheet.concentration?.rounds ?? null}
                      onRoundsChange={handleConcentrationRounds}
                      onRollCheck={() => handleConcentrationCheck(conSave)}
                    />
                    {/* One bonus for every save, like a Paladin's Aura of
                        Protection: folded into a small disclosure, but when
                        it isn't 0 the button says so ("All saves +2"). */}
                    <span className="character-sheet__save-bonus">
                      <button
                        type="button"
                        className={`character-sheet__save-bonus-toggle${
                          (sheet.saveBonus ?? 0) !== 0 ? " character-sheet__save-bonus-toggle--on" : ""
                        }`}
                        aria-expanded={showSaveBonus}
                        aria-controls="save-bonus-box"
                        onClick={() => setShowSaveBonus((open) => !open)}
                      >
                        {(sheet.saveBonus ?? 0) !== 0
                          ? `All saves ${formatModifier(sheet.saveBonus)}`
                          : "Save bonus"}
                        <span aria-hidden="true">{showSaveBonus ? " ▴" : " ▾"}</span>
                      </button>
                      <label
                        id="save-bonus-box"
                        className="character-sheet__all-saves"
                        hidden={!showSaveBonus}
                        title="A flat extra added to every saving throw, like a Paladin's Aura of Protection"
                      >
                        <span className="character-sheet__vital-label">All saves</span>
                        <input
                          type="number"
                          className="character-sheet__vital-input"
                          value={sheet.saveBonus ?? 0}
                          aria-label="Bonus to all saves"
                          readOnly={statsLocked}
                          onChange={(e) => handleSaveBonusChange(e.target.value)}
                        />
                      </label>
                    </span>
                    {/* Unlock to change AC, scores and the rest on purpose. */}
                    <button
                      type="button"
                      className={`character-sheet__stats-lock${
                        statsLocked ? "" : " character-sheet__stats-lock--open"
                      }`}
                      aria-pressed={!statsLocked}
                      title={
                        statsLocked
                          ? "Unlock to change Max HP, AC, Initiative, Speed, Hit Dice, ability scores and saves"
                          : "Lock your stats again so a stray tap can't change them"
                      }
                      onClick={() => setStatsLocked((locked) => !locked)}
                    >
                      {statsLocked ? "🔒 Edit stats" : "🔓 Done editing"}
                    </button>
                  </div>

                  {endedConditionsNote && (
                    <p className="character-sheet__conditions-ended" role="status">
                      ⏱ {endedConditionsNote}{" "}
                      <button type="button" onClick={() => setEndedConditionsNote("")}>
                        OK
                      </button>
                    </p>
                  )}

                  {/* At 0 HP: the death saves, front and centre. */}
                  {(combat.hitPoints.current ?? 0) <= 0 && (combat.hitPoints.max ?? 0) > 0 && (
                    <DeathSaves
                      deathSaves={sheet.deathSaves}
                      onChange={(deathSaves) => persistSheet({ ...sheet, deathSaves })}
                      onRoll={handleRollDeathSave}
                      lastResult={deathSaveNote}
                    />
                  )}

                  {controlsPlace === "header" && (
                    <div className="character-sheet__ability-extras">
                      {/* Tablets: the Stats | Skills pill leads this line, so it
                          doesn't crowd the character's name. */}
                      {isCompact && panelSwitch}
                      {quickControls}
                    </div>
                  )}
                </section>

                {isCompact && compactPanel === "skills" && skillsPanel}

                {/* Saved numbers that don't match the sheet's scores any more. */}
                {outOfDateCount > 0 && (
                  <div className="character-sheet__setup" role="status">
                    <p className="character-sheet__stray-title">
                      {outOfDateCount === 1 ? "1 number is" : `${outOfDateCount} numbers are`} out of
                      date
                    </p>
                    <ul className="character-sheet__setup-list">
                      {outOfDate.armorClass && (
                        <li>
                          AC {outOfDate.armorClass.saved} → {outOfDate.armorClass.worked} (from your
                          armor and Dexterity)
                        </li>
                      )}
                      {outOfDate.initiative && (
                        <li>
                          Initiative {formatModifier(outOfDate.initiative.saved)} →{" "}
                          {formatModifier(outOfDate.initiative.worked)} (from your Dexterity)
                        </li>
                      )}
                      {/* A shared free-cast pool from before, split into one per
                          spell; any casts already used stay used. */}
                      {outOfDate.freeCasts.map((item) => (
                        <li key={item.key}>
                          {item.poolName} {item.pool.current}/{item.pool.max} → one free cast
                          each: {item.spells.join(", ")}
                          {item.used.length > 0 &&
                            ` (${item.used.join(", ")} will show as used; tap a pip to move it)`}
                        </li>
                      ))}
                      {outOfDate.speed.map((item) => (
                        <li key={item.featureIndex}>
                          Speed {item.saved} → {item.worked} ft (from {item.name})
                        </li>
                      ))}
                      {outOfDate.attacks.map((item) =>
                        item.magicBonus ? (
                          // The numbers are right; only the bonus isn't saved.
                          <li key={item.index}>
                            {item.name}: looks like a +{item.magicBonus} magic weapon. Update marks it +
                            {item.magicBonus} and keeps {formatModifier(item.saved.toHit)} / {item.saved.damage}.
                          </li>
                        ) : (
                          <li key={item.index}>
                            {item.name}: {formatModifier(item.saved.toHit)} / {item.saved.damage || "—"}{" "}
                            → {formatModifier(item.worked.toHit)} / {item.worked.damage}
                          </li>
                        ),
                      )}
                    </ul>
                    <div className="character-sheet__setup-actions">
                      <Button onClick={handleUpdateNumbers}>Update</Button>
                      <Button variant="secondary" onClick={handleKeepNumbers}>
                        Keep mine
                      </Button>
                    </div>
                  </div>
                )}

                {/* Tireless rolled: use it as temporary HP, or keep the current. */}
                {tempHpOffer && (
                  <div className="character-sheet__setup" role="status">
                    <p className="character-sheet__stray-title">
                      Tireless: {tempHpOffer.total} temporary HP
                    </p>
                    <p className="character-sheet__empty-text">
                      Temporary HP doesn&apos;t stack, so choose one. You have{" "}
                      {combat.hitPoints?.temporary ?? 0} now.
                    </p>
                    <div className="character-sheet__setup-actions">
                      <Button onClick={handleUseTempHpOffer}>Use {tempHpOffer.total}</Button>
                      <Button variant="secondary" onClick={() => setTempHpOffer(null)}>
                        {(combat.hitPoints?.temporary ?? 0) > 0
                          ? `Keep ${combat.hitPoints.temporary}`
                          : "Not now"}
                      </Button>
                    </div>
                  </div>
                )}

                {/* Subclass bonus spells not on the sheet, or counted by mistake. */}
                {(missingBonusSpells.length > 0 ||
                  handCountedBonusSpells.length > 0 ||
                  missingFreeCasts.length > 0) && (
                  <div className="character-sheet__setup" role="status">
                    <p className="character-sheet__stray-title">
                      {subclassName} spells to sort out
                    </p>
                    <ul className="character-sheet__setup-list">
                      {missingBonusSpells.length > 0 && (
                        <li>
                          Not on your sheet yet:{" "}
                          {missingBonusSpells.map((spell) => spell.name).join(", ")}
                        </li>
                      )}
                      {handCountedBonusSpells.length > 0 && (
                        <li>
                          On your sheet but counted toward spells known:{" "}
                          {handCountedBonusSpells.map((spell) => spell.name).join(", ")}
                        </li>
                      )}
                      {missingFreeCasts.length > 0 && (
                        <li>
                          Free cast not tracked yet:{" "}
                          {missingFreeCasts.map((spell) => spell.name).join(", ")}
                        </li>
                      )}
                    </ul>
                    <div className="character-sheet__setup-actions">
                      {(missingBonusSpells.length > 0 || missingFreeCasts.length > 0) && (
                        <Button onClick={handleAddBonusSpells}>
                          Add {missingBonusSpells.length + missingFreeCasts.length === 1 ? "it" : "them"}
                        </Button>
                      )}
                      {handCountedBonusSpells.length > 0 && (
                        <Button variant="secondary" onClick={handleMarkBonusSpells}>
                          Mark as from {subclassName}
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                <div className="character-sheet__tabbar">
                  <CharacterSheetTabs
                    activeTab={activeTab}
                    onSelect={setActiveTab}
                    hasTable={Boolean(roller.tableId)}
                    hasSpellcasting={hasSpellcasting}
                    // Setup choices still to make show as a count on Features.
                    badges={{ features: setupTasks.length }}
                    dots={{ features: newOptionalFeatures.length > 0 }}
                  />
                  {/* No side panel on smaller screens: one Help button opens the
                      explanations (what the boxes mean, and the dice). */}
                  {controlsPlace !== "side" && (
                    <button
                      type="button"
                      className="character-sheet__help-button"
                      aria-expanded={showHelp}
                      aria-controls="character-sheet-help"
                      onClick={() => setShowHelp((open) => !open)}
                    >
                      ? Help
                    </button>
                  )}
                  {controlsPlace === "tabbar" && quickControls}
                </div>

                {controlsPlace !== "side" && showHelp && (
                  <section id="character-sheet-help" className="character-sheet__help-panel" aria-label="Help with the sheet">
                    <h2 className="character-sheet__help-title">What do these boxes mean?</h2>
                    {glossaryBody}
                    {beginnerTips && (
                      <>
                        <h2 className="character-sheet__help-title">New to dice? What does this mean?</h2>
                        <DiceHelpBody />
                      </>
                    )}
                  </section>
                )}

                {showShortRest && (
                  <ShortRestPanel
                    sheet={sheet}
                    onRest={handleShortRest}
                    onClose={() => setShowShortRest(false)}
                  />
                )}

                {restMessage && (
                  <p className="character-sheet__rest-message" role="status">
                    {restMessage}
                    <button
                      type="button"
                      className="character-sheet__resource-remove"
                      onClick={() => setRestMessage("")}
                    >
                      Dismiss
                    </button>
                  </p>
                )}

                <div className="character-sheet__main">
                  {/* One Find box per tab; the key empties it on a tab change.
                      Story is all free text, so it has none. */}
                  <TabFind key={activeTab} label={FIND_LABELS[activeTab] ?? null}>
                  {activeTab === "actions" && (
                    <CharacterSheetActionsTab
                      onAttack={tableCombat?.isMyTurn ? setAttackWith : null}
                      // The attack panel opens right under the attack you
                      // tapped, so the target picker is where you're looking.
                      attackPanelFor={(attack) =>
                        tableCombat?.isMyTurn && attackWith && attack.index === attackWith.index ? (
                          <AttackPanel
                            // Worked out fresh each time, so an effect that
                            // ends mid-attack stops counting at once.
                            attack={getEffectiveAttack(
                              sheet,
                              (sheet.attacks ?? []).find((item) => item.index === attackWith.index) ?? attackWith,
                              { sharpshooter: sharpshooterOn.has(attackWith.index) },
                            )}
                            combat={tableCombat}
                            sharpshooter={
                              canUseSharpshooter(sheet, attackWith, weaponDetailsFor)
                                ? {
                                    on: sharpshooterOn.has(attackWith.index),
                                    onChange: (on) => setSharpshooter(attackWith.index, on),
                                  }
                                : null
                            }
                            // Dreadful Strikes and the like: offered for the
                            // creature this hit landed on, this turn.
                            onHitFeatures={getOnHitFeatures(
                              sheet,
                              getSubclassFeatureDamage(sheet.class?.subclass?.id, homebrewList),
                            ).map((feature) => ({
                              ...feature,
                              eligibility: onHitEligibility(sheet, feature, {
                                turnKey: turnKeyFor(tableCombat.table),
                                targetId: tableCombat.myCombatant?.attack_target ?? null,
                              }),
                            }))}
                            onOnHitDealt={(features) => {
                              const turnKey = turnKeyFor(tableCombat.table);
                              const targetId = tableCombat.myCombatant?.attack_target ?? null;
                              persistSheet(
                                features.reduce((next, feature) => recordOnHit(next, feature, turnKey, targetId), sheet),
                              );
                            }}
                            onClose={() => {
                              setSharpshooter(attackWith.index, false);
                              setAttackWith(null);
                            }}
                          />
                        ) : null
                      }
                      // Attacks of weapons put away are hidden, not gone.
                      attacks={(sheet.attacks ?? []).filter((attack) => !isAttackPutAway(sheet, attack))}
                      putAway={(sheet.equipment ?? [])
                        .filter((item) => !item.wielded)
                        .map((item) => ({ item, attacks: linkedAttacksFor(sheet, item.index) }))
                        .filter((entry) => entry.attacks.length > 0)}
                      onEquipWeapon={handleWeaponEquipToggle}
                      onInventoryWeaponAdd={handleWeaponEquipToggle}
                      linkedItemFor={(attack) => linkedItemFor(sheet, attack)}
                      onUnlink={handleAttackUnlink}
                      effectiveAttackFor={(attack) =>
                        getEffectiveAttack(sheet, attack, { sharpshooter: sharpshooterOn.has(attack.index) })
                      }
                      sharpshooterFor={(attack) =>
                        canUseSharpshooter(sheet, attack, weaponDetailsFor)
                          ? { on: sharpshooterOn.has(attack.index) }
                          : null
                      }
                      onSharpshooterToggle={(attack) => setSharpshooter(attack.index, !sharpshooterOn.has(attack.index))}
                      breakdownFor={(attack) =>
                        getAttackBreakdown(sheet, attack, weaponDetailsFor, {
                          sharpshooter: sharpshooterOn.has(attack.index),
                        })
                      }
                      onEndEffect={handleEndEffect}
                      onHitFeatures={getOnHitFeatures(
                        sheet,
                        getSubclassFeatureDamage(sheet.class?.subclass?.id, homebrewList),
                      )}
                      onAttackAdd={handleAttackAdd}
                      onAttackUpdate={handleAttackUpdate}
                      onAttackRemove={handleAttackRemove}
                      equipment={sheet.equipment ?? []}
                      abilityScores={sheet.abilityScores}
                      proficiencyNames={(sheet.proficiencies ?? []).map(
                        (proficiency) => proficiency.name,
                      )}
                      proficiencyBonus={proficiencyBonus}
                      fightingStyles={getFightingStyles(sheet.features)}
                      onJumpToCompanions={getCompanions(sheet).length > 0 ? jumpToCompanions : null}
                      spellNames={[
                        ...(sheet.spellcasting?.cantripsKnown ?? []),
                        ...(sheet.spellcasting?.spellsKnown ?? []),
                      ]
                        .map((spell) => spell?.name)
                        .filter(Boolean)}
                    />
                  )}

                  {/* Companions: its own part of the Actions tab, one card per
                      companion (a mount, a familiar, a summon), with
                      "+ Add companion" by its heading. */}
                  {activeTab === "actions" && (
                    <FindContext.Provider value="">
                    <section className="companions" aria-labelledby="companions-heading">
                      <div className="companions__header">
                        <h2 className="character-sheet__section-title companions__title" id="companions-heading" tabIndex={-1}>
                          <CompanionIcon name="companion-paw" size={22} /> Companions
                        </h2>
                        {!isAddingCompanion && (
                          <Button variant="secondary" id="add-companion-button" onClick={handleCompanionAddStart}>
                            + Add companion
                          </Button>
                        )}
                      </div>
                      {getCompanions(sheet).length === 0 && !isAddingCompanion && (
                        <p className="companions__empty">
                          {sheet.companion?.trim()
                            ? "Your companion notes will come along as bullet points when you add one."
                            : "A mount, familiar, animal friend or summoned creature can have its own card here, with its HP, attacks and notes."}
                        </p>
                      )}
                      {isAddingCompanion && (
                        <AddCompanionForm onAdd={handleCompanionAdd} onCancel={handleCompanionAddCancel} />
                      )}
                      {getCompanions(sheet).map((creature, index) => {
                        // A companion that follows a summon spell (Fable and
                        // Summon Fey); null for an ordinary one.
                        const summonInfo = getSummonInfo(
                          companionView(sheet, creature),
                          getSpellNumbers(sheet)?.spellAttack ?? proficiencyBonus,
                        );
                        return (
                        <CompanionCard
                          fight={companionFight(creature, summonInfo)}
                          key={creature.id}
                          companion={creature}
                          notes={getCompanionNotes(creature, index === 0 ? sheet.companion : "")}
                          userId={user.id}
                          characterId={sheet.id}
                          ownerName={sheet.name}
                          onPortraitUpload={(url) => handleCompanionPortraitUpload(creature.id, url)}
                          onFieldChange={(field, value) => handleCompanionCreatureChange(creature.id, field, value)}
                          onHpChange={(field, value) => {
                            handleCompanionCreatureHpChange(creature.id, field, value);
                            if (field === "current") sendCompanionHp(creature, value);
                          }}
                          onAbilityChange={(ability, value) => handleCompanionAbilityChange(creature.id, ability, value)}
                          onSaveChange={(ability, value) => handleCompanionSaveChange(creature.id, ability, value)}
                          onNotesChange={(noteList) => handleCompanionNotesChange(creature.id, noteList)}
                          onAttackAdd={(values) => handleCompanionAttackAdd(creature.id, values)}
                          onAttackUpdate={(attackId, values) => handleCompanionAttackUpdate(creature.id, attackId, values)}
                          onAttackRemove={(attackId) => handleCompanionAttackRemove(creature.id, attackId)}
                          onRemove={() => handleCompanionRemove(creature.id)}
                          summon={summonInfo}
                          onSummon={(action, payload) => {
                            persistSheet(
                              updateCompanion(sheet, creature.id, (view) => applySummonAction(view, action, payload)),
                            );
                            if (action === "hp") sendCompanionHp(creature, payload?.value);
                          }}
                        />
                        );
                      })}
                    </section>
                    </FindContext.Provider>
                  )}

                  {activeTab === "spells" && hasSpellcasting && (
                    <CharacterSheetSpellsTab
                      spellcasting={sheet.spellcasting}
                      spellcastingAbility={spellcastingAbility}
                      abilityScore={sheet.abilityScores[spellcastingAbility]}
                      proficiencyBonus={proficiencyBonus}
                      spellNumbers={getSpellNumbers(sheet)}
                      activeSlotLevels={activeSlotLevels}
                      onSpellSlotChange={handleSpellSlotChange}
                      onShowSlotLevel={handleShowSlotLevel}
                      onHideSlotLevel={handleHideSlotLevel}
                      onSpellAdd={handleSpellAdd}
                      onSpellUpdate={handleSpellUpdate}
                      onSpellRemove={handleSpellRemove}
                      onSpellLockToggle={handleSpellLockToggle}
                      preparedLimit={getPreparedLimit(sheet)}
                      onPreparedToggle={handleSpellPreparedToggle}
                      onFavoriteToggle={handleSpellFavoriteToggle}
                      spellsStartAt={getSpellsStartAt(sheet.class, sheet.level)}
                      onFillComponents={handleFillComponents}
                      castOptionsFor={castOptionsFor}
                      onCastEffect={handleCastEffect}
                      plainCastFor={plainCastFor}
                      onPlainCast={handlePlainCast}
                      activeEffects={getActiveEffects(sheet)}
                      onEndEffect={handleEndEffect}
                      concentratingOn={sheet.concentration?.spell ?? ""}
                      onConcentrate={handleConcentrationStart}
                    />
                  )}

                  {activeTab === "resources" && (
                    <CharacterSheetResourcesTab
                      resources={sheet.resources ?? []}
                      onResourceCurrentChange={handleResourceCurrentChange}
                      onResourceAdd={handleResourceAdd}
                      onResourceUpdate={handleResourceUpdate}
                      onResourceRemove={handleResourceRemove}
                      onDawn={handleDawn}
                      onUndoDawn={handleUndoDawn}
                      dawnNote={sheet.lastDawn ? dawnNote : null}
                      itemFor={(resource) =>
                        resource.itemIndex
                          ? ((sheet.equipment ?? []).find((item) => item.index === resource.itemIndex) ?? null)
                          : null
                      }
                      onViewItem={viewInventoryItem}
                    />
                  )}

                  {activeTab === "inventory" && (
                    <CharacterSheetInventoryTab
                      equipment={sheet.equipment ?? []}
                      onEquipmentAdd={handleEquipmentAdd}
                      onEquipmentUpdate={handleEquipmentUpdate}
                      onEquipmentRemove={handleEquipmentRemove}
                      onEquipmentAttuneToggle={handleEquipmentAttuneToggle}
                      onEquipmentProficientToggle={
                        handleEquipmentProficientToggle
                      }
                      onEquipmentFavoriteToggle={handleEquipmentFavoriteToggle}
                      onEquipmentSplit={handleEquipmentSplit}
                      giftReceivers={giftReceivers}
                      onGiveItem={handleGiveItem}
                      gifts={gifts}
                      onTakeGift={async (gift) => addFromGift(await takeGift(gift.id))}
                      onReturnGift={async (gift) => {
                        await returnGift(gift.id);
                        reloadGifts();
                      }}
                      onCancelGift={async (gift) => addFromGift(await cancelGift(gift.id))}
                      isArmor={(item) => isArmorDetails(gearDetailsFor(item))}
                      isShield={(item) => isShieldDetails(gearDetailsFor(item))}
                      categoryOf={(item) => getInventoryCategory(item, gearDetailsFor(item))}
                      onEquipToggle={handleEquipToggle}
                      isWeapon={(item) => isWeaponItem(item, gearDetailsFor(item))}
                      chargesFor={(item) => itemChargesFor(sheet, item)}
                      mySpellNumbers={getSpellNumbers(sheet)}
                      freeResources={unlinkedResources(sheet)}
                      onChargesChange={handleResourceCurrentChange}
                      onWeaponEquipToggle={handleWeaponEquipToggle}
                      linkedCountFor={(item) => linkedAttacksFor(sheet, item.index).length}
                      armorWarning={
                        // Worn two of a kind (saved before this was checked).
                        findArmorConflicts(sheet, gearDetailsFor).map((conflict) => (
                          <div className="character-sheet__link-choice" role="alert" key={conflict.slot}>
                            <p>
                              You&apos;re wearing{" "}
                              {conflict.slot === "body" ? "more than one set of armor" : "more than one shield"}:{" "}
                              {conflict.items.map((item) => item.name).join(" and ")}. Only {conflict.counted.name}{" "}
                              counts toward your AC. Take one off:
                            </p>
                            <div className="character-sheet__link-choice-actions">
                              {conflict.items.map((item) => (
                                <Button key={item.index} variant="secondary" onClick={() => handleTakeOff(item.index)}>
                                  Take off {item.name}
                                </Button>
                              ))}
                            </div>
                          </div>
                        ))
                      }
                      linkChoiceFor={(item) =>
                        pendingArmor?.itemIndex === item.index ? (
                          // Another armor (or shield) is already worn: a small
                          // question under the item, what's on → what goes on.
                          <div
                            className="character-sheet__swap-choice"
                            role="group"
                            aria-labelledby={`swap-${item.index}`}
                          >
                            <p className="character-sheet__swap-choice-title" id={`swap-${item.index}`}>
                              {isShieldItem(item) ? "Swap shield?" : "Swap armor?"}
                            </p>
                            <p className="character-sheet__swap-choice-detail">
                              {pendingArmor.blockedBy.map((other) => other.name).join(" and ")}{" "}
                              <span aria-hidden="true">→</span>
                              <span className="character-sheet__visually-hidden"> will be replaced by </span>{" "}
                              {item.name}
                            </p>
                            <div className="character-sheet__swap-choice-actions">
                              <Button onClick={handleArmorSwap}>
                                {isShieldItem(item) ? "Swap shield" : "Swap armor"}
                              </Button>
                              <Button variant="secondary" onClick={() => setPendingArmor(null)}>
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : pendingLink?.itemIndex === item.index ? (
                          // An attack already looks like this weapon: link it,
                          // make a new one, or just equip.
                          <div className="character-sheet__link-choice" role="group" aria-label={`Equipping ${item.name}`}>
                            <p>
                              {pendingLink.matches.length === 1
                                ? `"${pendingLink.matches[0].name}" on your Actions tab looks like ${item.name}.`
                                : `${pendingLink.matches.length} attacks on your Actions tab look like ${item.name}.`}{" "}
                              Link it so they share the weapon&apos;s setup? Its to hit and damage stay as they are.
                            </p>
                            <div className="character-sheet__link-choice-actions">
                              {pendingLink.matches.map((attack) => (
                                <Button key={attack.index} onClick={() => handleLinkChoice(`link:${attack.index}`)}>
                                  Link {attack.name}
                                </Button>
                              ))}
                              <Button variant="secondary" onClick={() => handleLinkChoice("new")}>
                                Make a new attack
                              </Button>
                              <Button variant="secondary" onClick={() => handleLinkChoice("none")}>
                                Just equip it
                              </Button>
                              <Button variant="secondary" onClick={() => setPendingLink(null)}>
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : null
                      }
                    />
                  )}

                  {activeTab === "features" && (
                    <CharacterSheetFeaturesTab
                      classId={sheet.class?.id}
                      subclassId={getFeatureSubclassId(sheet.class)}
                      subclassName={sheet.class?.subclass?.name ?? null}
                      raceId={sheet.race?.id}
                      subraceId={sheet.race?.subrace?.id}
                      features={sheet.features ?? []}
                      level={sheet.level}
                      onFeaturesAddMany={handleFeaturesAddMany}
                      onFeaturesRemoveMany={handleFeaturesRemoveMany}
                      onFeatureChoose={handleFeatureChoose}
                      optionalFeatures={getOptionalClassFeatures(sheet.class)}
                      optionalFeaturesOn={sheet.optionalFeatures ?? {}}
                      onOptionalFeatureSwitch={handleOptionalFeatureSwitch}
                      isReplacedFeature={(name) => isReplacedByOption(sheet, name)}
                      abilityScores={sheet.abilityScores}
                      homebrewFeatureDamage={getSubclassFeatureDamage(sheet.class?.subclass?.id, homebrewList)}
                      newOptionalCount={newOptionalFeatures.length}
                      onOptionalFeaturesSeen={() => persistSheet(markOptionalFeaturesSeen(sheet))}
                      featureEntries={currentEntries}
                      setupTasks={setupTasks}
                      background={sheet.background ?? null}
                      onFeatureAdd={handleFeatureAdd}
                      onFeatureUpdate={handleFeatureUpdate}
                      onFeatureRemove={handleFeatureRemove}
                      feats={sheet.feats ?? []}
                      onFeatAdd={handleFeatAdd}
                      onFeatUpdate={handleFeatUpdate}
                      onFeatRemove={handleFeatRemove}
                      proficiencies={sheet.proficiencies ?? []}
                      onProficiencyAdd={handleProficiencyAdd}
                      onProficiencyUpdate={handleProficiencyUpdate}
                      onProficiencyRemove={handleProficiencyRemove}
                      languages={sheet.languages ?? ""}
                      onLanguagesChange={handleLanguagesChange}
                      size={sheet.size ?? "Medium"}
                      onSizeChange={handleSizeChange}
                    />
                  )}

                  {activeTab === "journal" && (
                    <div className="character-sheet__journal-stack">
                      {/* At a table: the table's journal and handouts, or my own
                          private notes (which can be brought into the table). */}
                      {roller.tableId && (
                        <div className="character-sheet__journal-switch" role="group" aria-label="Which journal">
                          <button
                            type="button"
                            aria-pressed={journalView === "table"}
                            onClick={() => setJournalView("table")}
                          >
                            {roller.tableName ?? "Table"}: journal &amp; handouts
                          </button>
                          <button
                            type="button"
                            aria-pressed={journalView === "mine"}
                            onClick={() => setJournalView("mine")}
                          >
                            My private notes
                          </button>
                        </div>
                      )}

                      {roller.tableId && journalView === "table" ? (
                        <>
                          <TableHandouts tableId={roller.tableId} isDm={false} />
                          <TableJournal
                            tableId={roller.tableId}
                            userId={user.id}
                            isDm={false}
                            sessionNumber={roller.tableSession}
                            campaignNumber={roller.tableCampaign}
                            campaignNames={roller.tableCampaignNames}
                            avatarCharacters={new Map([[user.id, sheet]])}
                          />
                        </>
                      ) : (
                        <PersonalJournal
                          characterId={sheet.id}
                          name={sheet.name}
                          character={sheet}
                          portraitUrl={sheet.portraitUrl}
                          table={roller.tableId ? { id: roller.tableId, name: roller.tableName, session: roller.tableSession } : null}
                        />
                      )}
                    </div>
                  )}

                  {activeTab === "rolls" && (
                    <RollHistory history={roller.history} onClear={roller.clearHistory} />
                  )}

                  {activeTab === "story" && (
                    <CharacterSheetStoryTab
                      backstory={sheet.backstory}
                      showBackstory={sheet.showBackstory !== false}
                      onBackstoryChange={handleBackstoryChange}
                      onToggleBackstoryVisibility={
                        handleToggleBackstoryVisibility
                      }
                      appearance={sheet.appearance}
                      onAppearanceChange={handleAppearanceChange}
                      notes={sheet.notes}
                      onNotesChange={handleNotesChange}
                    />
                  )}
                  </TabFind>
                </div>
              </div>

              {/* Wide screens: portrait and the quick controls on the right. */}
              {controlsPlace === "side" && (
                <aside className="character-sheet__side" aria-label="Portrait and quick controls">
                  <PortraitUpload
                    userId={user.id}
                    characterId={sheet.id}
                    name={sheet.name}
                    character={sheet}
                    portraitUrl={sheet.portraitUrl}
                    onUpload={handlePortraitUpload}
                    size="large"
                    // An Edit menu on the picture: view, reframe or replace it.
                    withMenu
                  />
                  {quickControls}
                  {tableLink}
                  {/* Help, kept out of the middle of the sheet. */}
                  <details className="character-sheet__glossary">
                    <summary>What do these boxes mean?</summary>
                    {glossaryBody}
                  </details>
                  {beginnerTips && <DiceHelp />}
                </aside>
              )}
            </div>
          </>
        )}
      </div>
      <CharacterDetailsDialog
        isOpen={isEditingDetails}
        onClose={() => setIsEditingDetails(false)}
        name={sheet.name}
        level={sheet.level}
        onLevelChange={handleLevelChange}
        details={{
          race: sheet.race?.name ?? "",
          className: sheet.class?.name ?? "",
          subclass: sheet.class?.subclass?.name ?? "",
          background: sheet.background?.name ?? "",
          spellcastingAbility:
            sheet.class?.spellcastingAbility === undefined
              ? "default"
              : sheet.class.spellcastingAbility === ""
                ? "none"
                : sheet.class.spellcastingAbility,
        }}
        onDetailChange={handleDetailChange}
      />
      {/* Nothing is rolled while levelling up (or on the summary after), so
          the roll bar steps aside there instead of covering the buttons.
          Its settings (advantage, real dice, sharing) live on the sheet and
          are kept. */}
      {!isLevelingUp && !levelUpSummary && <RollDock />}
    </main>
  );

  // Every rollable number on the page reads the roller from here.
  // The roll bar also reminds you of conditions that change your rolls.
  return (
    <RollContext.Provider
      value={{
        ...roller,
        conditionNotes: rollNotesFor(sheet.conditions ?? []),
        // "See my roll history" on the roll card jumps to the Rolls tab.
        openHistory: () => setActiveTab("rolls"),
      }}
    >
      {sheetPage}
    </RollContext.Provider>
  );
}

export default CharacterSheetPage;
