import { describe, it, expect, vi } from "vitest";
import {
  getItemSpellBonuses,
  getSpellNumbers,
  getAbilityModifier,
  getProficiencyBonus,
  applyRaceBonuses,
  getRaceBonusPattern,
  canCustomizeRaceBonuses,
  isCustomRaceBonusComplete,
  applyCustomRaceBonuses,
  getStartingHitPoints,
  getStartingArmorClass,
  getSpellSaveDC,
  getSpellAttackModifier,
  applyAbilityScoreChoice,
  canIncreaseAbility,
  rollAbilityScore,
  rollD20,
  finalizeLevelUp,
  buildLevelUpSummary,
  getLevelUpSpellPlan,
  getLevelUpStepKeys,
  applyLevelUpSpellChoices,
  countsTowardSpellsKnown,
  addManualSpell,
  getSafeSpellLink,
  getBookSpellChoice,
  createResource,
  getPreparedLimit,
  countPreparedSpells,
  isSpellPrepared,
  resourceMaxFrom,
  withResourceMaxes,
  createCompanionCreature,
  createCompanionAbilityScores,
  getCompanionNotes,
  applyDeathSave,
  getDeathSaveOutcome,
  getConcentrationDc,
  getCompanionSave,
  setResourceCurrent,
  removeResource,
  updateResource,
  setCurrentHp,
  setTemporaryHp,
  applyRest,
  createCharacterSheet,
  takeShortRest,
  getHitDiceRemaining,
  getLongRestHitDice,
  describeSpellLock,
  createEquipmentItem,
  updateEquipmentItem,
  getAttunedCount,
  toggleSkillProficiency,
  cycleSkillProficiency,
  getSaveModifier,
  getEffectiveArmorClass,
  computeStartingArmorClass,
  buildStartingAttacks,
  findInventoryWeapons,
  getWeaponAttackMath,
  describeToHitMath,
  describeToHitBasics,
  splitMagicWeaponName,
  buildStartingLanguages,
  buildStartingProficiencies,
  isProficientWithWeapon,
  getSkillModifier,
  createAttack,
  updateAttack,
  createFeat,
  getLevelUpHitPointGain,
  refreshWeaponAttacks,
  getFightingStyles,
  attackWeaponFor,
  getOutOfDateNumbers,
  switchOptionalFeature,
  describeOptionSwitch,
  isReplacedByOption,
  getGrantDamage,
  getOptionalClassFeatures,
  applyOptionalFeatureLevel,
  applyExpertiseChoices,
  hasLevelUpFeatureChoices,
  addSubclassSpells,
  subclassSpellsToGrant,
  subclassSpellsCountedByHand,
  markSpellsGrantedBy,
  applySpeedUpdates,
  withAutoInitiative,
  setTypedInitiative,
  getStaleInitiative,
  applyInitiativeUpdate,
  getFreeCastsToSplit,
  getGrantRollDice,
  getNewOptionalFeatures,
  markOptionalFeaturesSeen,
  applyFreeCastsSplit,
  updateFeat,
  updateSpell,
  getSpellcastingAbility,
  getStartingSpellCounts,
  buildStartingSpellcasting,
  getFeatDescriptionLines,
  getSpellSlotProgression,
  mergeSubrace,
  getSubraceCantripTraitId,
  addRacialCantrip,
} from "./characterSheet";
import {
  BOOK_OPTION,
  SKIP_OPTION,
  expertiseFromSrd,
  getInvocationsKnown,
  getLevelUpFeatureChoices,
  optionIndexesFromSrd,
  resolveLevelUpFeatureChoices,
} from "./featureChoices";
import { getSetupTasks } from "./setupTasks";
import {
  cleanHomebrewData,
  featureDamageAt,
  getSubclassBonusSpells,
  getSubclassFeatureDamage,
  toHomebrewSubclass,
} from "./homebrewMappers";
import {
  applySummonAction,
  getSummonInfo,
  getSummonStats,
  isSummonPresent,
  SUMMON_TEMPLATES,
  subclassFreeCastsToAdd,
  tickSummonRounds,
  withSummonEnded,
} from "./characterSheet";
import { toCompanionRow } from "./partyStrip";
import {
  getInventoryCategory,
  cleanRegain,
  rollRegain,
  applyDawn,
  undoDawn,
  describeReset,
  setItemCharges,
  itemChargesFor,
  unlinkedResources,
  removeEquipmentKeepingAttacks,
  cleanMagicDetails,
  describeMagicItem,
  itemSpellNumbers,
  getCompanions,
  saveCompanions,
  updateCompanion,
  addCompanion,
  removeCompanion,
  companionView,
  companionFightName,
  withCompanionCurrentHp,
} from "./characterSheet";
import { toCompanionRows } from "./partyStrip";
import { featuresForNewLevel } from "./srdDetails";

describe("getAbilityModifier", () => {
  it("matches the 5e modifier table", () => {
    expect(getAbilityModifier(10)).toBe(0);
    expect(getAbilityModifier(11)).toBe(0);
    expect(getAbilityModifier(8)).toBe(-1);
    expect(getAbilityModifier(15)).toBe(2);
    expect(getAbilityModifier(20)).toBe(5);
  });
});

describe("getProficiencyBonus", () => {
  it("matches the 5e proficiency bonus table", () => {
    expect(getProficiencyBonus(1)).toBe(2);
    expect(getProficiencyBonus(4)).toBe(2);
    expect(getProficiencyBonus(5)).toBe(3);
    expect(getProficiencyBonus(9)).toBe(4);
    expect(getProficiencyBonus(17)).toBe(6);
  });
});

describe("getStartingHitPoints", () => {
  it("adds the CON modifier to the hit die", () => {
    expect(getStartingHitPoints(8, 2)).toBe(10);
  });

  it("never goes below 1, even with a very negative modifier", () => {
    expect(getStartingHitPoints(4, -6)).toBe(1);
  });
});

describe("getStartingArmorClass", () => {
  it("is 10 plus the DEX modifier", () => {
    expect(getStartingArmorClass(3)).toBe(13);
    expect(getStartingArmorClass(-1)).toBe(9);
  });
});

describe("getSpellSaveDC", () => {
  it("is 8 plus proficiency bonus plus ability modifier", () => {
    expect(getSpellSaveDC(16, 2)).toBe(13); // +3 mod, +2 prof
    expect(getSpellSaveDC(20, 6)).toBe(19); // +5 mod, +6 prof
  });
});

describe("getSpellAttackModifier", () => {
  it("is proficiency bonus plus ability modifier", () => {
    expect(getSpellAttackModifier(16, 2)).toBe(5);
    expect(getSpellAttackModifier(8, 3)).toBe(2);
  });
});

describe("getSpellcastingAbility", () => {
  it("returns the right ability for known caster classes", () => {
    expect(getSpellcastingAbility("wizard")).toBe("intelligence");
    expect(getSpellcastingAbility("paladin")).toBe("charisma");
  });

  it("returns null for non-caster classes", () => {
    expect(getSpellcastingAbility("fighter")).toBeNull();
  });
});

describe("applyRaceBonuses", () => {
  const baseScores = {
    strength: 15,
    dexterity: 14,
    constitution: 13,
    intelligence: 12,
    wisdom: 10,
    charisma: 8,
  };

  it("applies flat ability score increases (e.g. Human)", () => {
    const human = {
      abilityScoreIncreases: {
        strength: 1,
        dexterity: 1,
        constitution: 1,
        intelligence: 1,
        wisdom: 1,
        charisma: 1,
      },
    };

    expect(applyRaceBonuses(baseScores, human).charisma).toBe(9);
  });

  it("applies chosen flexible bonuses on top of flat ones (e.g. Half-Elf)", () => {
    const halfElf = {
      abilityScoreIncreases: { charisma: 2 },
      abilityScoreChoice: {
        choose: 2,
        options: [
          { ability: "strength", bonus: 1 },
          { ability: "wisdom", bonus: 1 },
        ],
      },
    };

    const result = applyRaceBonuses(baseScores, halfElf, [
      "strength",
      "wisdom",
    ]);

    expect(result.charisma).toBe(10);
    expect(result.strength).toBe(16);
    expect(result.wisdom).toBe(11);
  });
});

describe("mergeSubrace", () => {
  it("merges the subrace's ability bonuses on top of the base race's", () => {
    const race = {
      name: "Elf",
      abilityScoreIncreases: { dexterity: 2 },
      traits: ["Darkvision"],
    };
    const subrace = {
      id: "high-elf",
      name: "High Elf",
      abilityScoreIncreases: { intelligence: 1 },
      traits: ["High Elf Cantrip"],
    };

    const result = mergeSubrace(race, subrace);

    expect(result.name).toBe("High Elf");
    expect(result.abilityScoreIncreases).toEqual({
      dexterity: 2,
      intelligence: 1,
    });
    expect(result.traits).toEqual(["Darkvision", "High Elf Cantrip"]);
  });

  it("returns the race unchanged when there is no subrace", () => {
    const race = { name: "Human", abilityScoreIncreases: {} };
    expect(mergeSubrace(race, null)).toBe(race);
  });

  it("keeps a subrace's own ability pick (Delver: STR or DEX)", () => {
    const race = { name: "Drow", abilityScoreIncreases: { intelligence: 2 } };
    const pick = {
      choose: 1,
      options: [
        { ability: "strength", bonus: 1 },
        { ability: "dexterity", bonus: 1 },
      ],
    };
    const result = mergeSubrace(race, {
      id: "toh_delver",
      name: "Delver",
      abilityScoreIncreases: {},
      abilityScoreChoice: pick,
    });
    expect(result.abilityScoreChoice).toEqual(pick);
  });

  it("adds up matching picks from race and subrace (Gearforged + Human Chassis)", () => {
    const anyAbility = ["strength", "dexterity", "constitution"].map(
      (ability) => ({ ability, bonus: 1 }),
    );
    const race = {
      name: "Gearforged",
      abilityScoreIncreases: {},
      abilityScoreChoice: { choose: 2, options: anyAbility },
    };
    const result = mergeSubrace(race, {
      id: "toh_human-chassis",
      name: "Human Chassis",
      abilityScoreIncreases: {},
      abilityScoreChoice: { choose: 1, options: anyAbility },
    });
    expect(result.abilityScoreChoice).toEqual({ choose: 3, options: anyAbility });
  });
});

describe("applyAbilityScoreChoice", () => {
  const scores = { strength: 15, dexterity: 14, constitution: 13 };

  it("adds +2 to one ability for asi-one", () => {
    const result = applyAbilityScoreChoice(scores, {
      type: "asi-one",
      ability: "strength",
    });
    expect(result.strength).toBe(17);
  });

  it("adds +1 each to two abilities for asi-two", () => {
    const result = applyAbilityScoreChoice(scores, {
      type: "asi-two",
      abilities: ["dexterity", "constitution"],
    });
    expect(result.dexterity).toBe(15);
    expect(result.constitution).toBe(14);
  });

  it("returns an unchanged copy when there's no choice (feat instead)", () => {
    expect(applyAbilityScoreChoice(scores, null)).toEqual(scores);
  });
});

describe("createResource", () => {
  it("creates a resource with current equal to max", () => {
    const resource = createResource({
      name: "Channel Divinity",
      max: 1,
      resetOn: "long",
    });

    expect(resource.name).toBe("Channel Divinity");
    expect(resource.max).toBe(1);
    expect(resource.current).toBe(1);
    expect(resource.resetOn).toBe("long");
    expect(resource.id).toBeTruthy();
  });
});

describe("resources whose max follows the proficiency bonus or a modifier", () => {
  const sheet = (level, intelligence, resources) => ({
    level,
    abilityScores: { intelligence },
    resources,
  });

  it("works out the max from the proficiency bonus or an ability modifier (at least 1)", () => {
    expect(resourceMaxFrom("proficiency", sheet(5, 10))).toBe(3);
    expect(resourceMaxFrom("intelligence", sheet(1, 16))).toBe(3);
    expect(resourceMaxFrom("intelligence", sheet(1, 8))).toBe(1);
    expect(resourceMaxFrom("", sheet(1, 16))).toBeNull();
  });

  it("only remembers a source it knows", () => {
    expect(createResource({ name: "A", max: 2, maxFrom: "proficiency" }).maxFrom).toBe("proficiency");
    expect(createResource({ name: "A", max: 2, maxFrom: "nonsense" }).maxFrom).toBeUndefined();
    expect(createResource({ name: "A", max: 2 }).maxFrom).toBeUndefined();
  });

  it("adds the new uses when a level-up raises the proficiency bonus, keeping the used ones used", () => {
    const resource = { id: "r1", name: "Bardic Inspiration", max: 2, current: 1, maxFrom: "proficiency" };
    const next = withResourceMaxes(sheet(5, 10, [resource]));
    expect(next.resources[0]).toMatchObject({ max: 3, current: 2 });
  });

  it("follows an ability modifier up and down, cutting uses left to the new max", () => {
    const resource = { id: "r1", name: "Arcane Thing", max: 4, current: 4, maxFrom: "intelligence" };
    const lower = withResourceMaxes(sheet(1, 12, [resource]));
    expect(lower.resources[0]).toMatchObject({ max: 1, current: 1 });
    const higher = withResourceMaxes(sheet(1, 18, [lower.resources[0]]));
    expect(higher.resources[0]).toMatchObject({ max: 4, current: 4 });
  });

  it("leaves typed-number resources and an unchanged sheet alone", () => {
    const typed = sheet(5, 10, [{ id: "r1", name: "Second Wind", max: 1, current: 0 }]);
    expect(withResourceMaxes(typed)).toBe(typed);
    const same = sheet(5, 10, [{ id: "r2", name: "X", max: 3, current: 1, maxFrom: "proficiency" }]);
    expect(withResourceMaxes(same)).toBe(same);
  });

  it("forgets the source when edited back to a typed number, but not on other edits", () => {
    const resources = [{ id: "r1", name: "X", max: 3, current: 3, maxFrom: "proficiency" }];
    expect(updateResource(resources, "r1", { notes: "hi" })[0].maxFrom).toBe("proficiency");
    expect(updateResource(resources, "r1", { max: 2, maxFrom: "" })[0].maxFrom).toBeUndefined();
  });
});

describe("prepared spells", () => {
  const caster = (classId, level, scoreKey, score, spellsKnown = []) => ({
    class: { id: classId },
    level,
    abilityScores: { [scoreKey]: score },
    spellcasting: { cantripsKnown: [], spellsKnown },
  });

  it("limits a Wizard to level plus Intelligence modifier, at least 1", () => {
    expect(getPreparedLimit(caster("wizard", 1, "intelligence", 16))).toMatchObject({ limit: 4 });
    expect(getPreparedLimit(caster("wizard", 5, "intelligence", 18))).toMatchObject({ limit: 9 });
    expect(getPreparedLimit(caster("wizard", 1, "intelligence", 6))).toMatchObject({ limit: 1 });
  });

  it("uses Wisdom for Clerics and Druids, and half the level for a Paladin", () => {
    expect(getPreparedLimit(caster("cleric", 3, "wisdom", 16)).limit).toBe(6);
    expect(getPreparedLimit(caster("druid", 2, "wisdom", 12)).limit).toBe(3);
    expect(getPreparedLimit(caster("paladin", 5, "charisma", 14)).limit).toBe(2 + 2);
    expect(getPreparedLimit(caster("paladin", 1, "charisma", 8)).limit).toBe(1);
  });

  it("has no limit for casters who know a fixed list", () => {
    expect(getPreparedLimit(caster("sorcerer", 5, "charisma", 16))).toBeNull();
    expect(getPreparedLimit(caster("fighter", 5, "strength", 16))).toBeNull();
  });

  it("counts levelled, non-bonus prepared spells; no mark means prepared", () => {
    const spells = [
      { index: "a", level: 1 },
      { index: "b", level: 2, prepared: true },
      { index: "c", level: 1, prepared: false },
      { index: "d", level: 1, bonusSpell: true },
      { index: "e", level: 2, grantedBy: "Domain" },
    ];
    expect(countPreparedSpells({ spellsKnown: spells })).toBe(2);
    expect(isSpellPrepared({ index: "x" })).toBe(true);
    expect(isSpellPrepared({ index: "x", prepared: false })).toBe(false);
  });

  it("puts a Wizard's starting and manual spells in the spellbook, not on the prepared list", () => {
    const starting = buildStartingSpellcasting(
      { id: "wizard", spellcastingType: "prepared" },
      [{ index: "fire-bolt", name: "Fire Bolt", level: 0 }],
      [{ index: "shield", name: "Shield", level: 1 }],
    );
    expect(starting.spellsKnown[0].prepared).toBe(false);
    expect(starting.cantripsKnown[0].prepared).toBeUndefined();

    const added = addManualSpell({ class: { id: "wizard" }, spellcasting: starting }, { name: "Sleep", level: 1 });
    expect(added.spellsKnown.at(-1).prepared).toBe(false);

    const cleric = addManualSpell({ class: { id: "cleric" }, spellcasting: null }, { name: "Bless", level: 1 });
    expect(cleric.spellsKnown[0].prepared).toBeUndefined();
  });
});

describe("death saves", () => {
  it("counts 10 or more as a success, under 10 as a failure, and a 1 as two failures", () => {
    expect(applyDeathSave(undefined, 10).deathSaves).toEqual({ successes: 1, failures: 0 });
    expect(applyDeathSave({ successes: 1, failures: 0 }, 9).deathSaves).toEqual({ successes: 1, failures: 1 });
    expect(applyDeathSave({ successes: 0, failures: 2 }, 1).deathSaves.failures).toBe(3);
  });

  it("brings the character back on a natural 20 and clears the marks", () => {
    expect(applyDeathSave({ successes: 1, failures: 2 }, 20)).toEqual({
      deathSaves: { successes: 0, failures: 0 },
      regainsHp: true,
    });
  });

  it("is stable at three successes and dead at three failures", () => {
    expect(getDeathSaveOutcome({ successes: 3, failures: 1 })).toBe("stable");
    expect(getDeathSaveOutcome({ successes: 2, failures: 3 })).toBe("dead");
    expect(getDeathSaveOutcome({ successes: 2, failures: 2 })).toBeNull();
  });
});

describe("getConcentrationDc", () => {
  it("is 10, or half the damage when that's higher", () => {
    expect(getConcentrationDc(7)).toBe(10);
    expect(getConcentrationDc(25)).toBe(12);
  });
});

describe("getCompanionSave", () => {
  it("uses the typed save bonus, or else the ability modifier", () => {
    const horse = { abilityScores: { dexterity: 12, strength: 18 }, savingThrows: { dexterity: 5 } };
    expect(getCompanionSave(horse, "dexterity")).toBe(5);
    expect(getCompanionSave(horse, "strength")).toBe(4);
    expect(getCompanionSave({}, "wisdom")).toBe(0);
  });
});

describe("getCompanionNotes", () => {
  it("turns old notes and freeform companion text into bullets", () => {
    const notes = getCompanionNotes({ notes: "- Wears barding\n\n• Flies 90 ft" }, "Loves apples");
    expect(notes.map((note) => note.text)).toEqual(["Wears barding", "Flies 90 ft", "Loves apples"]);
  });

  it("uses the saved bullet list once there is one", () => {
    const noteList = [{ id: "n1", text: "Knows Help" }];
    expect(getCompanionNotes({ notes: "old text", noteList }, "old freeform")).toBe(noteList);
  });
});

describe("createCompanionAbilityScores", () => {
  it("starts every score at 10 and keeps any that were saved", () => {
    expect(createCompanionAbilityScores()).toEqual({
      strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10, charisma: 10,
    });
    expect(createCompanionAbilityScores({ strength: 18 }).strength).toBe(18);
    expect(createCompanionCreature().abilityScores.wisdom).toBe(10);
  });
});

describe("createCompanionCreature", () => {
  it("creates a companion creature with sensible defaults", () => {
    const creature = createCompanionCreature();

    expect(creature.name).toBe("");
    expect(creature.armorClass).toBe(10);
    expect(creature.speed).toBe(30);
    expect(creature.hitPoints).toEqual({ current: 0, max: 0 });
    expect(creature.notes).toBe("");
  });
});

describe("setResourceCurrent", () => {
  const resources = [
    { id: "a", name: "Channel Divinity", max: 1, current: 1, resetOn: "long" },
    { id: "b", name: "Second Wind", max: 1, current: 1, resetOn: "short" },
  ];

  it("updates only the matching resource", () => {
    const result = setResourceCurrent(resources, "a", 0);

    expect(result.find((r) => r.id === "a").current).toBe(0);
    expect(result.find((r) => r.id === "b").current).toBe(1);
  });

  it("clamps the value between 0 and max", () => {
    expect(setResourceCurrent(resources, "a", -5)[0].current).toBe(0);
    expect(setResourceCurrent(resources, "a", 99)[0].current).toBe(1);
  });

  it("treats a missing resources list as empty", () => {
    expect(setResourceCurrent(undefined, "a", 1)).toEqual([]);
  });
});

describe("removeResource", () => {
  const resources = [
    { id: "a", name: "Channel Divinity", max: 1, current: 1, resetOn: "long" },
    { id: "b", name: "Second Wind", max: 1, current: 1, resetOn: "short" },
  ];

  it("removes only the matching resource", () => {
    const result = removeResource(resources, "a");

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("b");
  });
});

describe("setCurrentHp", () => {
  it("clamps between 0 and max", () => {
    const hitPoints = { max: 20, current: 5, temporary: 0 };

    expect(setCurrentHp(hitPoints, 15).current).toBe(15);
    expect(setCurrentHp(hitPoints, -3).current).toBe(0);
    expect(setCurrentHp(hitPoints, 50).current).toBe(20);
  });
});

describe("setTemporaryHp", () => {
  it("sets temporary HP without touching current or max", () => {
    const hitPoints = { max: 20, current: 5, temporary: 0 };
    const result = setTemporaryHp(hitPoints, 8);

    expect(result).toEqual({ max: 20, current: 5, temporary: 8 });
  });

  it("never goes below zero and is not capped by max HP", () => {
    const hitPoints = { max: 20, current: 5, temporary: 3 };

    expect(setTemporaryHp(hitPoints, -4).temporary).toBe(0);
    expect(setTemporaryHp(hitPoints, 50).temporary).toBe(50);
  });
});

describe("applyRest", () => {
  function makeSheet() {
    return {
      combat: { hitPoints: { max: 20, current: 5, temporary: 0 } },
      resources: [
        {
          id: "a",
          name: "Channel Divinity",
          max: 1,
          current: 0,
          resetOn: "long",
        },
        { id: "b", name: "Second Wind", max: 1, current: 0, resetOn: "short" },
      ],
    };
  }

  it("a long rest restores HP to max and every resource", () => {
    const result = applyRest(makeSheet(), "long");

    expect(result.combat.hitPoints.current).toBe(20);
    expect(result.resources.every((r) => r.current === r.max)).toBe(true);
  });

  it("a long rest clears temporary HP, but a short rest keeps it", () => {
    const sheet = makeSheet();
    sheet.combat.hitPoints.temporary = 7;

    expect(applyRest(sheet, "long").combat.hitPoints.temporary).toBe(0);
    expect(applyRest(sheet, "short").combat.hitPoints.temporary).toBe(7);
  });

  it("a short rest only restores short-rest resources and leaves HP alone", () => {
    const result = applyRest(makeSheet(), "short");

    expect(result.combat.hitPoints.current).toBe(5);
    expect(result.resources.find((r) => r.id === "a").current).toBe(0);
    expect(result.resources.find((r) => r.id === "b").current).toBe(1);
  });

  it("a short rest recovers a Warlock's Pact Magic slots", () => {
    const sheet = {
      ...makeSheet(),
      class: { id: "warlock" },
      spellcasting: {
        spellSlots: [{ level: 2, max: 2, current: 0 }],
      },
    };

    const result = applyRest(sheet, "short");
    expect(result.spellcasting.spellSlots[0].current).toBe(2);
  });

  it("a short rest does not recover a non-Warlock's spell slots", () => {
    const sheet = {
      ...makeSheet(),
      class: { id: "wizard" },
      spellcasting: {
        spellSlots: [{ level: 1, max: 4, current: 0 }],
      },
    };

    const result = applyRest(sheet, "short");
    expect(result.spellcasting.spellSlots[0].current).toBe(0);
  });
});

describe("finalizeLevelUp", () => {
  function makeSheet() {
    return {
      level: 1,
      abilityScores: { constitution: 14 }, // +2 modifier
      class: { spellcastingType: "known" },
      spellcasting: null,
      feats: [],
      combat: {
        hitPoints: { max: 8, current: 8, temporary: 0 },
        hitDice: { total: 1, remaining: 1, die: 6 },
        hpHistory: [],
      },
      pendingLevelUp: {
        targetLevel: 2,
        steps: [
          { key: "hitPoints", data: { amount: 4 } },
          {
            key: "spells",
            data: {
              spellIndex: "fire-bolt",
              spellName: "Fire Bolt",
              spellLevel: 0,
            },
          },
        ],
      },
    };
  }

  it("adds hit points (roll/average + CON modifier) and increments hit dice", () => {
    const result = finalizeLevelUp(makeSheet());

    expect(result.combat.hitPoints.max).toBe(14); // 8 + (4 + 2)
    expect(result.combat.hitDice.total).toBe(2);
    expect(result.level).toBe(2);
  });

  it("adds a new cantrip to cantripsKnown, not spellsKnown", () => {
    const result = finalizeLevelUp(makeSheet());

    expect(result.spellcasting.cantripsKnown).toHaveLength(1);
    expect(result.spellcasting.spellsKnown).toHaveLength(0);
    expect(result.spellcasting.cantripsKnown[0].name).toBe("Fire Bolt");
  });

  it("clears pendingLevelUp once applied", () => {
    const result = finalizeLevelUp(makeSheet());
    expect(result.pendingLevelUp).toBeNull();
  });

  it("saves a chosen feat with its name and SRD edition", () => {
    const sheet = makeSheet();
    sheet.pendingLevelUp.steps.push({
      key: "abilityOrFeat",
      data: { type: "feat", featName: "Grappler", featEdition: "2024" },
    });

    const [feat] = finalizeLevelUp(sheet).feats;

    expect(feat.name).toBe("Grappler");
    expect(feat.edition).toBe("2024");
  });

  it("a feat with extra HP per level (homebrew Tough) adds it for every level, and keeps it for later", () => {
    const sheet = makeSheet();
    sheet.pendingLevelUp.steps.push({
      key: "abilityOrFeat",
      data: { type: "feat", featName: "Tough", featEdition: "Homebrew", hpPerLevel: 2 },
    });

    const result = finalizeLevelUp(sheet);

    // 8 + (4 roll + 2 CON) + 2 per level for both levels.
    expect(result.combat.hitPoints.max).toBe(18);
    expect(result.feats[0]).toMatchObject({ name: "Tough", hpPerLevel: 2 });

    // The next level-up adds 2 more on its own.
    const next = finalizeLevelUp({
      ...result,
      pendingLevelUp: { targetLevel: 3, steps: [{ key: "hitPoints", data: { amount: 4 } }] },
    });
    expect(next.combat.hitPoints.max).toBe(18 + 4 + 2 + 2);
  });

  it("a feat without extra HP doesn't change hit points", () => {
    const sheet = makeSheet();
    sheet.pendingLevelUp.steps.push({
      key: "abilityOrFeat",
      data: { type: "feat", featName: "Grappler", featEdition: "2014", hpPerLevel: 0 },
    });
    const result = finalizeLevelUp(sheet);
    expect(result.combat.hitPoints.max).toBe(14);
    expect(result.feats[0]).not.toHaveProperty("hpPerLevel");
  });

  it("gives the same feat taken at two level-ups a separate id each time", () => {
    const takeFeat = (sheet) =>
      finalizeLevelUp({
        ...sheet,
        pendingLevelUp: {
          targetLevel: sheet.level + 1,
          steps: [
            { key: "hitPoints", data: { amount: 4 } },
            {
              key: "abilityOrFeat",
              data: {
                type: "feat",
                featName: "Ability Score Improvement",
                featEdition: "2024",
              },
            },
          ],
        },
      });

    const feats = takeFeat(takeFeat(makeSheet())).feats;

    expect(feats).toHaveLength(2);
    expect(feats[0].index).not.toBe(feats[1].index);
  });

  it("recomputes spell slots for the new level using the class's progression", () => {
    const sheet = {
      level: 1,
      abilityScores: { constitution: 14 },
      class: { id: "wizard", spellcastingType: "prepared" },
      spellcasting: {
        type: "prepared",
        cantripsKnown: [],
        spellsKnown: [],
        spellSlots: [{ level: 1, max: 2, current: 0 }],
      },
      feats: [],
      combat: {
        hitPoints: { max: 8, current: 8, temporary: 0 },
        hitDice: { total: 1, remaining: 1, die: 6 },
        hpHistory: [],
      },
      pendingLevelUp: {
        targetLevel: 3,
        steps: [
          { key: "hitPoints", data: { amount: 4 } },
          { key: "spells", data: null },
        ],
      },
    };

    const result = finalizeLevelUp(sheet);
    const slots = result.spellcasting.spellSlots;

    expect(slots.find((s) => s.level === 1)).toEqual({
      level: 1,
      max: 4,
      current: 4,
    });
    expect(slots.find((s) => s.level === 2)).toEqual({
      level: 2,
      max: 2,
      current: 2,
    });
  });
});

describe("buildLevelUpSummary", () => {
  function baseSheet(overrides = {}) {
    return {
      level: 1,
      abilityScores: { strength: 15, dexterity: 14 },
      feats: [],
      combat: { hitPoints: { max: 8 } },
      spellcasting: null,
      ...overrides,
    };
  }

  it("reports a newly learned cantrip even when leveled spells are already known", () => {
    const before = baseSheet({
      spellcasting: {
        cantripsKnown: [{ index: "fire-bolt", name: "Fire Bolt" }],
        spellsKnown: [{ index: "magic-missile", name: "Magic Missile" }],
      },
    });

    const after = baseSheet({
      level: 2,
      spellcasting: {
        cantripsKnown: [
          { index: "fire-bolt", name: "Fire Bolt" },
          { index: "mage-hand", name: "Mage Hand" },
        ],
        spellsKnown: [{ index: "magic-missile", name: "Magic Missile" }],
      },
    });

    expect(buildLevelUpSummary(before, after).newSpells.map((s) => s.name)).toEqual(["Mage Hand"]);
  });

  it("reports a newly learned leveled spell", () => {
    const before = baseSheet({
      spellcasting: { cantripsKnown: [], spellsKnown: [] },
    });

    const after = baseSheet({
      spellcasting: {
        cantripsKnown: [],
        spellsKnown: [{ index: "shield", name: "Shield" }],
      },
    });

    expect(buildLevelUpSummary(before, after).newSpells.map((s) => s.name)).toEqual(["Shield"]);
  });

  it("reports no new spell when nothing was learned", () => {
    const before = baseSheet({ spellcasting: null });
    const after = baseSheet({ spellcasting: null });

    expect(buildLevelUpSummary(before, after).newSpells).toEqual([]);
  });
});

describe("createAttack", () => {
  it("creates an attack with the given fields", () => {
    const attack = createAttack({
      name: "Night Terror Longsword",
      toHit: 13,
      damage: "2d8+10",
      damageType: "Slashing",
      notes: "Demons & Undead take additional 2d10 radiant damage.",
    });

    expect(attack.name).toBe("Night Terror Longsword");
    expect(attack.toHit).toBe(13);
    expect(attack.damage).toBe("2d8+10");
    expect(attack.damageType).toBe("Slashing");
    expect(attack.notes).toBe(
      "Demons & Undead take additional 2d10 radiant damage.",
    );
    expect(attack.index).toBeTruthy();
  });

  it("defaults toHit to 0 and the text fields to empty strings", () => {
    const attack = createAttack({ name: "Fists" });

    expect(attack.toHit).toBe(0);
    expect(attack.damage).toBe("");
    expect(attack.damageType).toBe("");
    expect(attack.notes).toBe("");
  });
});

describe("updateAttack", () => {
  const attacks = [
    {
      index: "a",
      name: "Javelin",
      toHit: 10,
      damage: "1d6+5",
      damageType: "Piercing",
      notes: "",
    },
    {
      index: "b",
      name: "Longsword",
      toHit: 13,
      damage: "2d8+10",
      damageType: "Slashing",
      notes: "",
    },
  ];

  it("updates only the matching attack", () => {
    const result = updateAttack(attacks, "a", { toHit: 11 });

    expect(result.find((a) => a.index === "a").toHit).toBe(11);
    expect(result.find((a) => a.index === "b").toHit).toBe(13);
  });

  it("merges partial updates without dropping other fields", () => {
    const result = updateAttack(attacks, "b", {
      notes: "Bonus radiant damage",
    });
    const updated = result.find((a) => a.index === "b");

    expect(updated.notes).toBe("Bonus radiant damage");
    expect(updated.damage).toBe("2d8+10");
    expect(updated.name).toBe("Longsword");
  });
});

describe("createEquipmentItem", () => {
  it("creates an item with the given quantity and description", () => {
    const item = createEquipmentItem({
      name: "Marked cards",
      quantity: 10,
      description: "regular cards",
    });

    expect(item.name).toBe("Marked cards");
    expect(item.quantity).toBe(10);
    expect(item.description).toBe("regular cards");
    expect(item.index).toBeTruthy();
  });

  it("defaults quantity to 1 when missing, zero, or negative", () => {
    expect(createEquipmentItem({ name: "Rope" }).quantity).toBe(1);
    expect(createEquipmentItem({ name: "Rope", quantity: 0 }).quantity).toBe(1);
    expect(createEquipmentItem({ name: "Rope", quantity: -3 }).quantity).toBe(
      1,
    );
  });

  it("defaults description to an empty string", () => {
    expect(createEquipmentItem({ name: "Rope" }).description).toBe("");
  });
});

describe("updateEquipmentItem", () => {
  const equipment = [
    { index: "a", name: "Chain Mail", quantity: 1, description: "" },
    { index: "b", name: "Pouch", quantity: 1, description: "" },
  ];

  it("updates only the matching item", () => {
    const result = updateEquipmentItem(equipment, "a", { quantity: 2 });

    expect(result.find((i) => i.index === "a").quantity).toBe(2);
    expect(result.find((i) => i.index === "b").quantity).toBe(1);
  });
});

describe("getAttunedCount", () => {
  it("counts only items marked as attuned", () => {
    const equipment = [
      { index: "a", name: "Ring", attuned: true },
      { index: "b", name: "Cloak", attuned: false },
      { index: "c", name: "Amulet", attuned: true },
    ];

    expect(getAttunedCount(equipment)).toBe(2);
  });

  it("returns 0 for empty or missing equipment", () => {
    expect(getAttunedCount([])).toBe(0);
    expect(getAttunedCount(undefined)).toBe(0);
  });
});

describe("createFeat", () => {
  it("creates a feat with a description", () => {
    const feat = createFeat({
      name: "Inspiring Leader",
      description: "3(Cha) + 12(current level) = 15 hit points",
    });

    expect(feat.name).toBe("Inspiring Leader");
    expect(feat.description).toBe("3(Cha) + 12(current level) = 15 hit points");
    expect(feat.index).toBeTruthy();
  });

  it("defaults description to an empty string", () => {
    expect(createFeat({ name: "Shield Master" }).description).toBe("");
  });
});

describe("updateFeat", () => {
  const feats = [
    { index: "a", name: "Shield Master", description: "" },
    { index: "b", name: "Inspiring Leader", description: "" },
  ];

  it("updates only the matching feat", () => {
    const result = updateFeat(feats, "b", { description: "Rally the party" });

    expect(result.find((f) => f.index === "b").description).toBe(
      "Rally the party",
    );
    expect(result.find((f) => f.index === "a").description).toBe("");
  });
});

describe("updateResource", () => {
  const resources = [
    {
      id: "a",
      name: "Lay on Hands",
      max: 65,
      current: 65,
      resetOn: "long",
      notes: "",
    },
    {
      id: "b",
      name: "Second Wind",
      max: 1,
      current: 0,
      resetOn: "short",
      notes: "",
    },
  ];

  it("updates fields on only the matching resource", () => {
    const result = updateResource(resources, "a", { name: "Healing Pool" });

    expect(result.find((r) => r.id === "a").name).toBe("Healing Pool");
    expect(result.find((r) => r.id === "b").name).toBe("Second Wind");
  });

  it("leaves current alone when max increases", () => {
    const result = updateResource(resources, "b", { max: 2 });
    const updated = result.find((r) => r.id === "b");

    expect(updated.max).toBe(2);
    expect(updated.current).toBe(0);
  });

  it("clamps current down when max shrinks below it", () => {
    const result = updateResource(resources, "a", { max: 10 });
    const updated = result.find((r) => r.id === "a");

    expect(updated.max).toBe(10);
    expect(updated.current).toBe(10);
  });
});

describe("updateSpell", () => {
  function makeSpellcasting() {
    return {
      type: "known",
      cantripsKnown: [{ index: "a", name: "Mage Hand", level: 0, notes: "" }],
      spellsKnown: [{ index: "b", name: "Bless", level: 1, notes: "" }],
    };
  }

  it("updates a spell without changing which list it's in", () => {
    const result = updateSpell(makeSpellcasting(), "spellsKnown", "b", {
      name: "Bless",
      level: 1,
      notes: "Pick 3 targets",
    });

    expect(result.spellsKnown).toHaveLength(1);
    expect(result.spellsKnown[0].notes).toBe("Pick 3 targets");
    expect(result.cantripsKnown).toHaveLength(1);
  });

  it("moves a spell into cantripsKnown when edited down to level 0", () => {
    const result = updateSpell(makeSpellcasting(), "spellsKnown", "b", {
      name: "Bless",
      level: 0,
      notes: "",
    });

    expect(result.spellsKnown).toHaveLength(0);
    expect(result.cantripsKnown).toHaveLength(2);
    expect(result.cantripsKnown.find((s) => s.index === "b").name).toBe(
      "Bless",
    );
  });

  it("moves a spell into spellsKnown when edited up from a cantrip", () => {
    const result = updateSpell(makeSpellcasting(), "cantripsKnown", "a", {
      name: "Mage Hand",
      level: 2,
      notes: "",
    });

    expect(result.cantripsKnown).toHaveLength(0);
    expect(result.spellsKnown).toHaveLength(2);
    expect(result.spellsKnown.find((s) => s.index === "a").level).toBe(2);
  });

  it("returns the spellcasting unchanged if the spell isn't found", () => {
    const spellcasting = makeSpellcasting();
    const result = updateSpell(spellcasting, "spellsKnown", "missing", {
      level: 0,
    });

    expect(result).toBe(spellcasting);
  });
});

describe("getStartingSpellCounts", () => {
  it("gives known casters the API's cantrips_known and spells_known", () => {
    expect(
      getStartingSpellCounts("sorcerer", {
        cantrips_known: 4,
        spells_known: 2,
      }),
    ).toEqual({ cantrips: 4, spells: 2 });
  });

  it("gives the wizard a fixed 6-spell spellbook regardless of spells_known", () => {
    expect(getStartingSpellCounts("wizard", { cantrips_known: 3 })).toEqual({
      cantrips: 3,
      spells: 6,
    });
  });

  it("gives prepared casters like cleric/druid cantrips only, no fixed spell list", () => {
    expect(getStartingSpellCounts("cleric", { cantrips_known: 3 })).toEqual({
      cantrips: 3,
      spells: 0,
    });
  });

  it("returns zero for classes with no starting spellcasting at level 1", () => {
    expect(
      getStartingSpellCounts("paladin", { spell_slots_level_1: 0 }),
    ).toEqual({ cantrips: 0, spells: 0 });
  });

  it("returns zero when there is no level-one spellcasting data at all", () => {
    expect(getStartingSpellCounts("fighter", null)).toEqual({
      cantrips: 0,
      spells: 0,
    });
  });
});

describe("buildStartingSpellcasting", () => {
  it("builds cantripsKnown/spellsKnown entries from the chosen spell objects", () => {
    const result = buildStartingSpellcasting(
      "wizard",
      [{ index: "fire-bolt", name: "Fire Bolt", level: 0 }],
      [{ index: "magic-missile", name: "Magic Missile", level: 1 }],
    );

    expect(result.type).toBe("prepared");
    expect(result.cantripsKnown).toHaveLength(1);
    expect(result.cantripsKnown[0].name).toBe("Fire Bolt");
    expect(result.spellsKnown[0].name).toBe("Magic Missile");
  });

  it("returns null for a class with no spellcasting type", () => {
    expect(buildStartingSpellcasting("fighter", [], [])).toBeNull();
  });
});

describe("getSpellSlotProgression", () => {
  it("gives a level 1 full caster 2 first-level slots and nothing else", () => {
    const slots = getSpellSlotProgression("wizard", 1);
    expect(slots.find((s) => s.level === 1).max).toBe(2);
    expect(slots.filter((s) => s.level !== 1).every((s) => s.max === 0)).toBe(
      true,
    );
  });

  it("matches the full-caster table at level 17 (every spell level unlocked)", () => {
    const slots = getSpellSlotProgression("cleric", 17);
    expect(slots.map((s) => s.max)).toEqual([4, 3, 3, 3, 2, 1, 1, 1, 1]);
  });

  it("gives a level 1 half-caster no slots at all", () => {
    const slots = getSpellSlotProgression("paladin", 1);
    expect(slots.every((s) => s.max === 0)).toBe(true);
  });

  it("gives a half-caster the full-caster table's row at level ceil(L/2)", () => {
    expect(getSpellSlotProgression("ranger", 2).map((s) => s.max)).toEqual(
      getSpellSlotProgression("bard", 1).map((s) => s.max),
    );
    expect(getSpellSlotProgression("ranger", 7).map((s) => s.max)).toEqual(
      getSpellSlotProgression("bard", 4).map((s) => s.max),
    );
  });

  it("gives a Warlock all their slots at one scaling spell level", () => {
    const level5 = getSpellSlotProgression("warlock", 5);
    expect(level5.find((s) => s.level === 3).max).toBe(2);
    expect(level5.filter((s) => s.level !== 3).every((s) => s.max === 0)).toBe(
      true,
    );

    const level17 = getSpellSlotProgression("warlock", 17);
    expect(level17.find((s) => s.level === 5).max).toBe(4);
  });

  it("gives a non-caster class no slots at any level", () => {
    expect(
      getSpellSlotProgression("fighter", 20).every((s) => s.max === 0),
    ).toBe(true);
  });
});

describe("getSubraceCantripTraitId", () => {
  it("returns the trait id for High Elf", () => {
    expect(getSubraceCantripTraitId("high-elf")).toBe("high-elf-cantrip");
  });

  it("returns null for subraces without a cantrip trait", () => {
    expect(getSubraceCantripTraitId("hill-dwarf")).toBeNull();
  });
});

describe("addRacialCantrip", () => {
  it("adds the cantrip to an existing spellcasting object", () => {
    const spellcasting = {
      type: "prepared",
      cantripsKnown: [],
      spellsKnown: [],
    };
    const result = addRacialCantrip(spellcasting, {
      index: "light",
      name: "Light",
    });

    expect(result.cantripsKnown).toHaveLength(1);
    expect(result.cantripsKnown[0]).toMatchObject({ name: "Light", level: 0 });
  });

  it("locks the cantrip and records where it came from", () => {
    const result = addRacialCantrip(
      null,
      { index: "thaumaturgy", name: "Thaumaturgy" },
      "your race (Tiefling)",
    );
    expect(result.cantripsKnown[0]).toMatchObject({
      locked: true,
      grantedBy: "your race (Tiefling)",
    });
    expect(describeSpellLock(result.cantripsKnown[0])).toBe(
      "From your race (Tiefling)",
    );
  });

  it("creates a spellcasting object for a non-caster who otherwise has none", () => {
    const result = addRacialCantrip(null, { index: "light", name: "Light" });
    expect(result.cantripsKnown[0].name).toBe("Light");
    expect(result.spellsKnown).toEqual([]);
  });
});

describe("getFeatDescriptionLines", () => {
  it("returns the desc array as-is for a 2014-shaped feat", () => {
    const lines = getFeatDescriptionLines({ desc: ["Line one.", "Line two."] });
    expect(lines).toEqual(["Line one.", "Line two."]);
  });

  it("splits a 2024-shaped feat's description string on newlines", () => {
    const lines = getFeatDescriptionLines({
      description: "Line one.\nLine two.",
    });
    expect(lines).toEqual(["Line one.", "Line two."]);
  });

  it("returns an empty array when neither shape is present", () => {
    expect(getFeatDescriptionLines({})).toEqual([]);
  });
});

describe("rollAbilityScore", () => {
  it("rolls four d6 and sums the three highest", () => {
    const original = Math.random;
    const values = [0, 0.5, 0.99, 0.2]; // -> dice 1, 4, 6, 2
    let call = 0;
    Math.random = () => values[call++];

    const result = rollAbilityScore();

    Math.random = original;

    expect(result.rolls).toEqual([1, 4, 6, 2]);
    expect(result.droppedIndex).toBe(0);
    expect(result.total).toBe(12); // 4 + 6 + 2, dropping the 1
  });

  it("always returns a total between 3 and 18", () => {
    for (let i = 0; i < 50; i++) {
      const { total } = rollAbilityScore();
      expect(total).toBeGreaterThanOrEqual(3);
      expect(total).toBeLessThanOrEqual(18);
    }
  });
});

describe("rollD20", () => {
  function withRandom(values, roll) {
    const original = Math.random;
    let call = 0;
    Math.random = () => values[call++];
    try {
      return roll();
    } finally {
      Math.random = original;
    }
  }

  it("rolls one d20 normally", () => {
    expect(withRandom([0.5], () => rollD20())).toEqual({
      rolls: [11],
      result: 11,
    });
  });

  it("keeps the higher of two d20s with advantage", () => {
    expect(withRandom([0.1, 0.9], () => rollD20("advantage"))).toEqual({
      rolls: [3, 19],
      result: 19,
    });
  });

  it("keeps the lower of two d20s with disadvantage", () => {
    expect(withRandom([0.1, 0.9], () => rollD20("disadvantage"))).toEqual({
      rolls: [3, 19],
      result: 3,
    });
  });
});

describe("toggleSkillProficiency", () => {
  it("turns proficiency on for a skill that was off or missing", () => {
    expect(toggleSkillProficiency({}, "stealth")).toEqual({ stealth: true });
    expect(toggleSkillProficiency(undefined, "stealth")).toEqual({
      stealth: true,
    });
  });

  it("turns proficiency off for a skill that was on", () => {
    const result = toggleSkillProficiency({ stealth: true }, "stealth");

    expect(result.stealth).toBe(false);
  });

  it("leaves other skills alone and does not mutate the input", () => {
    const skills = { stealth: true, arcana: true };
    const result = toggleSkillProficiency(skills, "history");

    expect(result).toEqual({ stealth: true, arcana: true, history: true });
    expect(skills).toEqual({ stealth: true, arcana: true });
  });
});

describe("getSkillModifier with expertise and bonuses", () => {
  it("doubles the proficiency bonus for expertise", () => {
    // DEX 14 (+2), proficiency +3, expertise = +2 + 6
    expect(getSkillModifier(14, true, 3, { expertise: true })).toBe(8);
  });

  it("ignores expertise on a skill that is not proficient", () => {
    expect(getSkillModifier(14, false, 3, { expertise: true })).toBe(2);
  });

  it("adds a flat bonus, such as Jack of All Trades", () => {
    expect(getSkillModifier(10, false, 4, { bonus: 2 })).toBe(2);
    expect(getSkillModifier(10, true, 4, { bonus: -1 })).toBe(3);
  });
});

describe("getSaveModifier", () => {
  it("adds proficiency and a flat extra to the ability modifier", () => {
    // WIS 14 (+2) + proficiency 5 + Aura of Protection +3
    expect(getSaveModifier(14, true, 5, 3)).toBe(10);
    expect(getSaveModifier(10, false, 5, 3)).toBe(3);
    expect(getSaveModifier(10, false, 5)).toBe(0);
  });
});

describe("cycleSkillProficiency", () => {
  it("steps from none to proficient to expertise and back to none", () => {
    const first = cycleSkillProficiency({}, {}, "stealth");
    expect(first.skills.stealth).toBe(true);
    expect(first.skillExpertise.stealth).toBeUndefined();

    const second = cycleSkillProficiency(
      first.skills,
      first.skillExpertise,
      "stealth",
    );
    expect(second.skills.stealth).toBe(true);
    expect(second.skillExpertise.stealth).toBe(true);

    const third = cycleSkillProficiency(
      second.skills,
      second.skillExpertise,
      "stealth",
    );
    expect(third.skills.stealth).toBe(false);
    expect(third.skillExpertise.stealth).toBeUndefined();
  });

  it("handles sheets saved before expertise existed", () => {
    expect(
      cycleSkillProficiency(undefined, undefined, "arcana").skills,
    ).toEqual({
      arcana: true,
    });
  });
});

describe("getEffectiveArmorClass", () => {
  it("adds the temporary AC bonus to the base AC", () => {
    expect(
      getEffectiveArmorClass({ combat: { armorClass: 21 }, acBonus: 2 }),
    ).toBe(23);
  });

  it("works for sheets saved before the bonus existed", () => {
    expect(getEffectiveArmorClass({ combat: { armorClass: 14 } })).toBe(14);
    expect(getEffectiveArmorClass({})).toBe(10);
  });
});

describe("computeStartingArmorClass", () => {
  const scores = { strength: 15, dexterity: 14, constitution: 13, wisdom: 12 };
  const leather = {
    armor_category: "Light",
    armor_class: { base: 11, dex_bonus: true },
  };
  const chain = {
    armor_category: "Heavy",
    armor_class: { base: 16, dex_bonus: false },
  };
  const scale = {
    armor_category: "Medium",
    armor_class: { base: 14, dex_bonus: true, max_bonus: 2 },
  };
  const shield = {
    armor_category: "Shield",
    armor_class: { base: 2, dex_bonus: false },
  };

  it("adds Dex to light armor", () => {
    expect(
      computeStartingArmorClass({ gear: [leather], scores, classId: "bard" }),
    ).toBe(13);
  });

  it("ignores Dex for heavy armor and caps it for medium armor", () => {
    expect(
      computeStartingArmorClass({ gear: [chain], scores, classId: "paladin" }),
    ).toBe(16);
    expect(
      computeStartingArmorClass({
        gear: [scale],
        scores: { ...scores, dexterity: 18 },
        classId: "cleric",
      }),
    ).toBe(16);
  });

  it("adds a shield on top of armor or of no armor", () => {
    expect(
      computeStartingArmorClass({
        gear: [chain, shield],
        scores,
        classId: "paladin",
      }),
    ).toBe(18);
    expect(
      computeStartingArmorClass({ gear: [shield], scores, classId: "cleric" }),
    ).toBe(14);
  });

  it("uses 10 + Dex with nothing worn, and the unarmored formulas for Barbarian and Monk", () => {
    expect(
      computeStartingArmorClass({ gear: [], scores, classId: "fighter" }),
    ).toBe(12);
    expect(
      computeStartingArmorClass({ gear: [], scores, classId: "barbarian" }),
    ).toBe(13);
    expect(
      computeStartingArmorClass({ gear: [], scores, classId: "monk" }),
    ).toBe(13);
  });
});

describe("buildStartingAttacks", () => {
  const scores = { strength: 15, dexterity: 14 };
  const dagger = {
    name: "Dagger",
    weapon_category: "Simple",
    weapon_range: "Melee",
    damage: { damage_dice: "1d4", damage_type: { name: "Piercing" } },
    properties: [
      { index: "finesse", name: "Finesse" },
      { index: "monk", name: "Monk" },
    ],
    throw_range: { normal: 20, long: 60 },
    quantity: 2,
  };
  const longbow = {
    name: "Longbow",
    weapon_category: "Martial",
    weapon_range: "Ranged",
    damage: { damage_dice: "1d8", damage_type: { name: "Piercing" } },
    properties: [{ index: "ammunition", name: "Ammunition" }],
    range: { normal: 150, long: 600 },
  };

  it("works out to-hit and damage from the ability scores and proficiency", () => {
    const [attack] = buildStartingAttacks({
      gear: [dagger],
      scores,
      proficiencyNames: ["Simple Weapons"],
      proficiencyBonus: 2,
    });

    expect(attack).toMatchObject({
      name: "Dagger",
      toHit: 4,
      damage: "1d4+2",
      damageType: "Piercing",
    });
    expect(attack.notes).toBe("Quantity: 2 - Finesse - Range 20/60 ft");
  });

  it("uses Dex for ranged weapons and skips the proficiency bonus when untrained", () => {
    const [attack] = buildStartingAttacks({
      gear: [longbow],
      scores,
      proficiencyNames: ["Simple Weapons"],
    });
    expect(attack).toMatchObject({
      name: "Longbow",
      toHit: 2,
      damage: "1d8+2",
    });
  });

  it("leaves out armor and other gear", () => {
    expect(
      buildStartingAttacks({
        gear: [{ name: "Chain Mail", armor_category: "Heavy" }],
        scores,
      }),
    ).toEqual([]);
  });

  it("writes a negative modifier and drops a zero one", () => {
    const negative = buildStartingAttacks({
      gear: [longbow],
      scores: { dexterity: 8 },
    });
    expect(negative[0].damage).toBe("1d8-1");
    const zero = buildStartingAttacks({
      gear: [longbow],
      scores: { dexterity: 10 },
    });
    expect(zero[0].damage).toBe("1d8");
  });
});

describe("isProficientWithWeapon", () => {
  it("matches by category or by named weapon", () => {
    expect(
      isProficientWithWeapon({ name: "Club", weapon_category: "Simple" }, [
        "Simple Weapons",
      ]),
    ).toBe(true);
    expect(
      isProficientWithWeapon({ name: "Rapier", weapon_category: "Martial" }, [
        "Rapiers",
      ]),
    ).toBe(true);
    expect(
      isProficientWithWeapon(
        { name: "Crossbow, hand", weapon_category: "Martial" },
        ["Hand crossbows"],
      ),
    ).toBe(true);
    expect(
      isProficientWithWeapon({ name: "Greataxe", weapon_category: "Martial" }, [
        "Simple Weapons",
      ]),
    ).toBe(false);
  });
});

describe("buildStartingLanguages", () => {
  it("lists known languages and reminds about any left to choose", () => {
    expect(
      buildStartingLanguages({
        raceLanguages: [{ name: "Common" }, { name: "Elvish" }],
        raceChoices: 1,
        backgroundChoices: 2,
        backgroundName: "Acolyte",
      }),
    ).toBe(
      "Common, Elvish\nChoose 1 more (your race)\nChoose 2 more (Acolyte)",
    );
  });

  it("includes languages a background always grants", () => {
    expect(
      buildStartingLanguages({
        raceLanguages: [{ name: "Common" }],
        backgroundLanguages: ["Thieves' Cant"],
      }),
    ).toBe("Common, Thieves' Cant");
  });

  it("is blank when there is nothing to say", () => {
    expect(buildStartingLanguages({})).toBe("");
  });
});

describe("buildStartingProficiencies", () => {
  it("keeps armor, weapon and tool proficiencies but not saving throws or skills", () => {
    const entries = buildStartingProficiencies([
      { name: "Light Armor" },
      { name: "Simple Weapons" },
      { name: "Saving Throw: DEX" },
      { name: "Skill: Stealth" },
      { name: "Thieves' Tools" },
    ]);

    expect(entries.map((entry) => entry.name)).toEqual([
      "Light Armor",
      "Simple Weapons",
      "Thieves' Tools",
    ]);
    expect(entries[0]).toMatchObject({ description: "" });
    expect(entries[0].index).toBeTruthy();
  });
});

describe("findInventoryWeapons", () => {
  const weapons = [
    { index: "dagger", name: "Dagger" },
    { index: "longsword", name: "Longsword" },
    { index: "shortbow", name: "Shortbow" },
  ];

  it("finds inventory items that are SRD weapons", () => {
    const equipment = [
      { index: "1", name: "Dagger", quantity: 2 },
      { index: "2", name: "Rope, hempen (50 feet)" },
      { index: "3", name: " shortbow " },
    ];

    expect(
      findInventoryWeapons(equipment, weapons, []).map(
        (entry) => entry.weapon.index,
      ),
    ).toEqual(["dagger", "shortbow"]);
  });

  it("skips weapons that are already attacks, including named versions", () => {
    const equipment = [
      { index: "1", name: "Dagger" },
      { index: "2", name: "Longsword" },
    ];
    const attacks = [{ name: "dagger" }, { name: "Night Terror Longsword" }];

    expect(findInventoryWeapons(equipment, weapons, attacks)).toEqual([]);
  });

  it("lists a weapon once even if it appears twice in the inventory", () => {
    const equipment = [
      { index: "1", name: "Dagger" },
      { index: "2", name: "Dagger" },
    ];

    expect(findInventoryWeapons(equipment, weapons, [])).toHaveLength(1);
  });

  it("returns nothing before the weapon list has loaded", () => {
    expect(findInventoryWeapons([{ name: "Dagger" }], [], [])).toEqual([]);
  });
});

describe("getWeaponAttackMath", () => {
  const scores = { strength: 12, dexterity: 16 };
  const rapier = {
    name: "Rapier",
    weapon_category: "Martial",
    weapon_range: "Melee",
    damage: { damage_dice: "1d8" },
    properties: [{ index: "finesse", name: "Finesse" }],
  };
  const greataxe = {
    name: "Greataxe",
    weapon_category: "Martial",
    weapon_range: "Melee",
    damage: { damage_dice: "1d12" },
    properties: [],
  };

  it("adds the better of STR and DEX for finesse weapons, plus proficiency", () => {
    const math = getWeaponAttackMath({
      weapon: rapier,
      scores,
      proficiencyNames: ["Martial Weapons"],
      proficiencyBonus: 3,
    });

    expect(math).toMatchObject({
      ability: "dexterity",
      abilityMod: 3,
      proficient: true,
      toHit: 6,
      damage: "1d8+3",
    });
  });

  it("leaves out proficiency when the character isn't trained", () => {
    const math = getWeaponAttackMath({
      weapon: greataxe,
      scores,
      proficiencyNames: ["Simple Weapons"],
    });

    expect(math).toMatchObject({
      ability: "strength",
      proficient: false,
      toHit: 1,
      damage: "1d12+1",
    });
  });

  it("adds a magic bonus to both to hit and damage", () => {
    const math = getWeaponAttackMath({
      weapon: greataxe,
      scores,
      proficiencyNames: ["Martial Weapons"],
      magicBonus: 1,
    });

    expect(math.toHit).toBe(4);
    expect(math.damage).toBe("1d12+2");
  });
});

describe("describeToHitMath", () => {
  const greatsword = {
    name: "Greatsword",
    weapon_category: "Martial",
    weapon_range: "Melee",
    damage: { damage_dice: "2d6" },
    properties: [],
  };
  const scores = { strength: 15, dexterity: 10 };

  it("explains each part in plain words, pointing at the sheet", () => {
    const text = describeToHitMath(
      getWeaponAttackMath({
        weapon: greatsword,
        scores,
        proficiencyNames: ["Martial Weapons"],
        proficiencyBonus: 4,
        magicBonus: 1,
      }),
    );

    expect(text.split("\n")).toEqual([
      "When you attack, roll a d20 and add 7.",
      "• +2 from your Strength (the +2 under STR 15 on your sheet). Greatsword uses Strength.",
      "• +4 proficiency bonus, because you're trained with this weapon.",
      "• +1 because it's magic.",
      "If the total beats the target's Armor Class (AC), you hit. Change the number if your DM says otherwise.",
    ]);
  });

  it("says when the proficiency list doesn't include the weapon", () => {
    const text = describeToHitMath(
      getWeaponAttackMath({
        weapon: greatsword,
        scores,
        proficiencyNames: ["Simple Weapons"],
      }),
    );

    expect(text).toContain("roll a d20 and add 2.");
    expect(text).toContain(
      "No proficiency bonus: your Proficiencies (Features tab) don't include this weapon.",
    );
  });

  it("tells sheets with no proficiencies listed how to get the bonus counted", () => {
    const text = describeToHitMath(
      getWeaponAttackMath({
        weapon: greatsword,
        scores,
        proficiencyNames: [],
        proficiencyBonus: 4,
      }),
    );

    expect(text).toContain(
      'Not counted yet: your +4 proficiency bonus. If your class is trained with this weapon, make it +6. Add "Martial Weapons" to Proficiencies on the Features tab and the sheet will count it for you.',
    );
  });

  it("says subtract for a negative total and explains finesse", () => {
    const text = describeToHitMath(
      getWeaponAttackMath({
        weapon: {
          name: "Dagger",
          weapon_category: "Simple",
          weapon_range: "Melee",
          damage: { damage_dice: "1d4" },
          properties: [{ index: "finesse" }],
        },
        scores: { strength: 6, dexterity: 8 },
        proficiencyNames: ["Martial Weapons"],
      }),
    );

    expect(text).toContain("roll a d20 and subtract 1.");
    expect(text).toContain(
      "Dagger can use Strength or Dexterity, so it uses your better one.",
    );
  });
});

describe("describeToHitBasics", () => {
  it("explains to hit with the character's own numbers", () => {
    expect(
      describeToHitBasics({
        scores: { strength: 10, dexterity: 16 },
        proficiencyBonus: 2,
      }).split("\n"),
    ).toEqual([
      "To Hit is what you add to a d20 when you attack. If the total beats the target's Armor Class (AC), you hit.",
      "• Melee weapons add your Strength (+0). Ranged weapons add your Dexterity (+3). Finesse weapons can use either.",
      "• Add your proficiency bonus (+2) if you're trained with the weapon.",
      "Pick a weapon from the list and the sheet works this out for you.",
    ]);
  });
});

describe("splitMagicWeaponName", () => {
  it("reads a bonus before or after the name", () => {
    expect(splitMagicWeaponName("+1 Longsword")).toEqual({
      baseName: "Longsword",
      magicBonus: 1,
    });
    expect(splitMagicWeaponName("Longsword +2")).toEqual({
      baseName: "Longsword",
      magicBonus: 2,
    });
  });

  it("leaves ordinary names alone", () => {
    expect(splitMagicWeaponName(" Dagger ")).toEqual({
      baseName: "Dagger",
      magicBonus: 0,
    });
  });
});

describe("ability scores stop at 20", () => {
  it("never raises a score past 20", () => {
    expect(
      applyAbilityScoreChoice(
        { strength: 19 },
        { type: "asi-one", ability: "strength" },
      ),
    ).toEqual({ strength: 20 });
    expect(
      applyAbilityScoreChoice(
        { strength: 20, dexterity: 14 },
        { type: "asi-two", abilities: ["strength", "dexterity"] },
      ),
    ).toEqual({ strength: 20, dexterity: 15 });
  });

  it("says when an increase would pass 20", () => {
    expect(canIncreaseAbility(18, 2)).toBe(true);
    expect(canIncreaseAbility(19, 2)).toBe(false);
    expect(canIncreaseAbility(19, 1)).toBe(true);
    expect(canIncreaseAbility(20, 1)).toBe(false);
  });
});

describe("describeSpellLock", () => {
  it("says Locked for a spell the player locked, and nothing when unlocked", () => {
    expect(describeSpellLock({ locked: true })).toBe("Locked");
    expect(describeSpellLock({ locked: false, grantedBy: "your race" })).toBe(
      "",
    );
    expect(describeSpellLock({})).toBe("");
  });
});

describe("Hit Dice and rests", () => {
  function restingSheet(overrides = {}) {
    return {
      abilityScores: { constitution: 14 }, // +2
      resources: [
        { id: "r1", name: "Second Wind", max: 1, current: 0, resetOn: "short" },
        { id: "r2", name: "Rage", max: 3, current: 0, resetOn: "long" },
      ],
      combat: {
        hitPoints: { max: 30, current: 10, temporary: 0 },
        hitDice: { total: 4, remaining: 3, die: 8 },
      },
      ...overrides,
    };
  }

  it("treats a missing remaining count as all Hit Dice, and caps it at the total", () => {
    expect(getHitDiceRemaining({ total: 3 })).toBe(3);
    expect(getHitDiceRemaining({ total: 3, remaining: 5 })).toBe(3);
    expect(getHitDiceRemaining({ total: 3, remaining: 0 })).toBe(0);
  });

  it("heals each spent die + CON and counts the dice down", () => {
    const { sheet, summary } = takeShortRest(restingSheet(), [5, 3]);

    expect(sheet.combat.hitPoints.current).toBe(10 + 7 + 5);
    expect(sheet.combat.hitDice.remaining).toBe(1);
    expect(summary).toMatchObject({
      rolls: [5, 3],
      con: 2,
      healed: 12,
      hpBefore: 10,
      hpAfter: 22,
      hitDiceLeft: 1,
    });
  });

  it("refills short-rest resources but not long-rest ones", () => {
    const { sheet } = takeShortRest(restingSheet(), []);

    expect(sheet.resources.find((r) => r.id === "r1").current).toBe(1);
    expect(sheet.resources.find((r) => r.id === "r2").current).toBe(0);
  });

  it("never heals past max HP or spends more dice than are left", () => {
    const { sheet, summary } = takeShortRest(restingSheet(), [8, 8, 8, 8, 8]);

    expect(sheet.combat.hitPoints.current).toBe(30);
    expect(summary.rolls).toHaveLength(3);
    expect(summary.healed).toBe(20);
    expect(sheet.combat.hitDice.remaining).toBe(0);
  });

  it("never loses HP on a low roll with a negative CON", () => {
    const sheet = restingSheet({ abilityScores: { constitution: 6 } }); // -2
    expect(takeShortRest(sheet, [1]).summary.healed).toBe(0);
  });

  it("gives back all the Hit Dice on a long rest, never more than the total", () => {
    expect(getLongRestHitDice({ total: 5 })).toBe(5);
    expect(getLongRestHitDice({ total: 1 })).toBe(1);

    const spent = restingSheet();
    spent.combat.hitDice = { total: 4, remaining: 0, die: 8 };
    expect(applyRest(spent, "long").combat.hitDice.remaining).toBe(4);

    const nearlyFull = restingSheet();
    nearlyFull.combat.hitDice = { total: 4, remaining: 3, die: 8 };
    expect(applyRest(nearlyFull, "long").combat.hitDice.remaining).toBe(4);
  });
});

describe("choosing where racial bonuses go", () => {
  const hillDwarf = { abilityScoreIncreases: { constitution: 2, wisdom: 1 } };
  const halfElf = {
    abilityScoreIncreases: { charisma: 2 },
    abilityScoreChoice: {
      choose: 2,
      options: [
        { ability: "strength", bonus: 1 },
        { ability: "dexterity", bonus: 1 },
      ],
    },
  };
  const human = {
    abilityScoreIncreases: {
      strength: 1,
      dexterity: 1,
      constitution: 1,
      intelligence: 1,
      wisdom: 1,
      charisma: 1,
    },
  };

  it("lists each race's bonus amounts, largest first", () => {
    expect(getRaceBonusPattern(hillDwarf)).toEqual([2, 1]);
    expect(getRaceBonusPattern(halfElf)).toEqual([2, 1, 1]);
    expect(getRaceBonusPattern(human)).toEqual([1, 1, 1, 1, 1, 1]);
  });

  it("offers the choice to every race except one that already raises all six", () => {
    expect(canCustomizeRaceBonuses(hillDwarf)).toBe(true);
    expect(canCustomizeRaceBonuses(halfElf)).toBe(true);
    expect(canCustomizeRaceBonuses(human)).toBe(false);
    expect(canCustomizeRaceBonuses(null)).toBe(false);
  });

  it("needs a different ability for every bonus", () => {
    expect(isCustomRaceBonusComplete([2, 1], ["dexterity", "wisdom"])).toBe(
      true,
    );
    expect(isCustomRaceBonusComplete([2, 1], ["dexterity", null])).toBe(false);
    expect(isCustomRaceBonusComplete([2, 1], ["dexterity", "dexterity"])).toBe(
      false,
    );
  });

  it("adds each amount to the picked ability", () => {
    expect(
      applyCustomRaceBonuses(
        { dexterity: 15, wisdom: 12, constitution: 14 },
        [2, 1],
        ["dexterity", "wisdom"],
      ),
    ).toEqual({ dexterity: 17, wisdom: 13, constitution: 14 });
  });
});

describe("long rest and companions", () => {
  it("heals the companion to full on a long rest, but not a short one", () => {
    const sheet = {
      ...createCharacterSheet({ name: "Billie", level: 3 }),
      companionMode: "creature",
      companionCreature: { name: "Victory", hitPoints: { current: 2, max: 59 } },
    };

    expect(applyRest(sheet, "long").companionCreature.hitPoints).toEqual({ current: 59, max: 59 });
    expect(applyRest(sheet, "short").companionCreature.hitPoints).toEqual({ current: 2, max: 59 });
    expect(applyRest(createCharacterSheet({ name: "Solo" }), "long").companionCreature).toBeUndefined();
  });
});


// --- Level-up spell counts (QA tracker #57-#59) ----------------------------------

// A pretend SRD spell for level-up picks.
const fakeSpell = (name, level = 1) => ({
  index: name.toLowerCase().replace(/ /g, "-"),
  name,
  level,
});

// Takes a class from level 1 to `toLevel`, picking whatever each level's
// spell plan asks for (cantrips and spells named after the level), and
// returns the finished sheet and the plan at each level.
function levelUpTo(characterClass, toLevel, startingSpellcasting) {
  let sheet = {
    level: 1,
    abilityScores: { constitution: 10 },
    class: characterClass,
    spellcasting: startingSpellcasting,
    feats: [],
    combat: {
      hitPoints: { max: 10, current: 10, temporary: 0 },
      hitDice: { total: 1, remaining: 1, die: 10 },
      hpHistory: [],
    },
  };
  const plans = {};
  while (sheet.level < toLevel) {
    const target = sheet.level + 1;
    const plan = getLevelUpSpellPlan(sheet.class, sheet.spellcasting, target);
    plans[target] = plan;
    const choices = {
      cantrips: Array.from({ length: plan.cantrips }, (_, i) =>
        fakeSpell(`Cantrip ${target}-${i}`, 0),
      ),
      spells: Array.from({ length: plan.spells }, (_, i) => fakeSpell(`Spell ${target}-${i}`)),
      swap: null,
    };
    sheet = finalizeLevelUp({
      ...sheet,
      pendingLevelUp: {
        targetLevel: target,
        steps: [
          { key: "hitPoints", data: { amount: 5 } },
          ...(getLevelUpStepKeys(target, sheet.class, sheet.spellcasting).includes("spells")
            ? [{ key: "spells", data: choices }]
            : []),
        ],
      },
    });
  }
  return { sheet, plans };
}

const startWith = (cantrips, spells) => ({
  type: "known",
  cantripsKnown: Array.from({ length: cantrips }, (_, i) => fakeSpell(`Start cantrip ${i}`, 0)),
  spellsKnown: Array.from({ length: spells }, (_, i) => fakeSpell(`Start spell ${i}`)),
});

describe("getLevelUpSpellPlan", () => {
  const ranger = { id: "ranger", name: "Ranger", spellcastingType: "known" };

  it("gives a Ranger 2 spells at level 2, none at 4/6/8/10, and 7 in all by level 11", () => {
    const { sheet, plans } = levelUpTo(ranger, 11, null);

    expect(plans[2].spells).toBe(2);
    [3, 5, 7, 9, 11].forEach((level) => expect(plans[level].spells).toBe(1));
    [4, 6, 8, 10].forEach((level) => expect(plans[level].spells).toBe(0));
    expect(sheet.spellcasting.spellsKnown).toHaveLength(7);
    expect(sheet.spellcasting.cantripsKnown).toHaveLength(0);
  });

  it("still offers a Ranger the swap on a level with no new spells", () => {
    const { plans } = levelUpTo(ranger, 4, null);
    expect(plans[2].canSwap).toBe(false); // nothing known yet to swap
    expect(plans[4]).toMatchObject({ spells: 0, canSwap: true });
    expect(
      getLevelUpStepKeys(4, ranger, { cantripsKnown: [], spellsKnown: [fakeSpell("Hunter's Mark")] }),
    ).toContain("spells");
  });

  it("ignores spells ticked as not counting toward spells known", () => {
    const spellcasting = {
      cantripsKnown: [],
      spellsKnown: [
        fakeSpell("Hunter's Mark"),
        fakeSpell("Cure Wounds"),
        { ...fakeSpell("Charm Person"), bonusSpell: true },
      ],
    };
    // A level 2 Ranger knows 2; going to 3 they should learn 1 more.
    expect(getLevelUpSpellPlan(ranger, spellcasting, 3).spells).toBe(1);
  });

  it("doesn't count racial cantrips toward cantrips known", () => {
    const wizard = { id: "wizard", spellcastingType: "prepared" };
    const spellcasting = {
      cantripsKnown: [
        fakeSpell("Fire Bolt", 0),
        fakeSpell("Light", 0),
        fakeSpell("Mage Hand", 0),
        { ...fakeSpell("Prestidigitation", 0), locked: true, grantedBy: "High Elf" },
      ],
      spellsKnown: [],
    };
    expect(getLevelUpSpellPlan(wizard, spellcasting, 4).cantrips).toBe(1);
  });

  it("follows the SRD tables for the known casters", () => {
    const bard = levelUpTo({ id: "bard", spellcastingType: "known" }, 10, startWith(2, 4));
    expect(bard.sheet.spellcasting.spellsKnown).toHaveLength(14);
    expect(bard.sheet.spellcasting.cantripsKnown).toHaveLength(4);
    expect(bard.plans[10].spells).toBe(2);

    const sorcerer = levelUpTo({ id: "sorcerer", spellcastingType: "known" }, 12, startWith(4, 2));
    expect(sorcerer.plans[12].spells).toBe(0);
    expect(sorcerer.sheet.spellcasting.spellsKnown).toHaveLength(12);
    expect(sorcerer.sheet.spellcasting.cantripsKnown).toHaveLength(6);

    const warlock = levelUpTo({ id: "warlock", spellcastingType: "known" }, 11, startWith(2, 2));
    expect(warlock.plans[10].spells).toBe(0);
    expect(warlock.sheet.spellcasting.spellsKnown).toHaveLength(11);
    expect(warlock.sheet.spellcasting.cantripsKnown).toHaveLength(4);
  });

  it("gives a Wizard 2 spellbook spells every level, and cantrips at 4 and 10", () => {
    const wizard = { id: "wizard", spellcastingType: "prepared" };
    const { sheet, plans } = levelUpTo(wizard, 10, startWith(3, 6));
    Object.values(plans).forEach((plan) => {
      expect(plan).toMatchObject({ spells: 2, canSwap: false, isSpellbook: true });
    });
    expect(sheet.spellcasting.spellsKnown).toHaveLength(6 + 2 * 9);
    expect(plans[4].cantrips).toBe(1);
    expect(plans[10].cantrips).toBe(1);
    expect(sheet.spellcasting.cantripsKnown).toHaveLength(5);
  });

  it("gives prepared casters no spells to learn, only new cantrips", () => {
    const cleric = { id: "cleric", spellcastingType: "prepared" };
    const { plans } = levelUpTo(cleric, 10, startWith(3, 0));
    Object.values(plans).forEach((plan) => expect(plan).toMatchObject({ spells: 0, canSwap: false }));
    expect(plans[4].cantrips).toBe(1);
    expect(plans[5].cantrips).toBe(0);
    expect(getLevelUpStepKeys(5, cleric, startWith(4, 0))).not.toContain("spells");

    const druid = { id: "druid", spellcastingType: "prepared" };
    expect(getLevelUpSpellPlan(druid, startWith(2, 0), 4).cantrips).toBe(1);
  });

  it("never gives a Paladin a spell step", () => {
    const paladin = { id: "paladin", spellcastingType: "prepared" };
    for (let level = 2; level <= 20; level += 1) {
      expect(getLevelUpStepKeys(level, paladin, null)).not.toContain("spells");
    }
  });

  it("offers a homebrew known caster one optional spell per level once it has slots", () => {
    const homebrew = { id: "hb_1", spellcastingType: "known", casterProgression: "half" };
    expect(getLevelUpSpellPlan(homebrew, null, 2)).toMatchObject({ spells: 1, cantrips: 0, isEstimate: true });
    const prepared = { id: "hb_2", spellcastingType: "prepared", casterProgression: "full" };
    expect(getLevelUpStepKeys(3, prepared, null)).not.toContain("spells");
  });

  it("gives non-casters no spell step", () => {
    expect(getLevelUpStepKeys(5, { id: "fighter", spellcastingType: null }, null)).toEqual([
      "hitPoints",
    ]);
  });
});

describe("applyLevelUpSpellChoices", () => {
  it("swaps one known spell for another", () => {
    const spellcasting = {
      type: "known",
      cantripsKnown: [],
      spellsKnown: [fakeSpell("Hunter's Mark"), fakeSpell("Cure Wounds")],
    };
    const result = applyLevelUpSpellChoices(spellcasting, { id: "ranger" }, {
      cantrips: [],
      spells: [fakeSpell("Pass without Trace", 2)],
      swap: { removeIndex: "cure-wounds", removeName: "Cure Wounds", add: fakeSpell("Goodberry") },
    });
    expect(result.spellsKnown.map((s) => s.name)).toEqual([
      "Hunter's Mark",
      "Pass without Trace",
      "Goodberry",
    ]);
  });

  it("still reads an older saved single-spell choice", () => {
    const result = applyLevelUpSpellChoices(null, { spellcastingType: "known" }, {
      spellIndex: "shield",
      spellName: "Shield",
      spellLevel: 1,
    });
    expect(result.spellsKnown.map((s) => s.name)).toEqual(["Shield"]);
  });

  it("shows a swap in the level-up summary as one in and one out", () => {
    const before = {
      level: 4,
      abilityScores: {},
      feats: [],
      combat: { hitPoints: { max: 30 } },
      spellcasting: { cantripsKnown: [], spellsKnown: [fakeSpell("Cure Wounds")] },
    };
    const after = {
      ...before,
      level: 5,
      spellcasting: { cantripsKnown: [], spellsKnown: [fakeSpell("Goodberry")] },
    };
    const summary = buildLevelUpSummary(before, after);
    expect(summary.newSpells.map((s) => s.name)).toEqual(["Goodberry"]);
    expect(summary.removedSpells.map((s) => s.name)).toEqual(["Cure Wounds"]);
  });
});

describe("book spells picked on level-up", () => {
  it("keeps the name, level, components and a safe link, and nothing else", () => {
    expect(
      getBookSpellChoice(
        {
          name: "  Lightning Arrow ",
          level: "3",
          components: "V, S",
          link: "https://dnd5e.wikidot.com/spell:lightning-arrow",
          desc: "book text",
        },
        { maxSpellLevel: 3 },
      ),
    ).toEqual({
      name: "Lightning Arrow",
      level: 3,
      components: "V, S",
      link: "https://dnd5e.wikidot.com/spell:lightning-arrow",
    });
  });

  it("isn't ready without a name, above the class's highest level, or with a bad link", () => {
    expect(getBookSpellChoice({ name: " ", level: "1" }, { maxSpellLevel: 1 })).toBeNull();
    expect(getBookSpellChoice({ name: "Elemental Weapon", level: "3" }, { maxSpellLevel: 2 })).toBeNull();
    expect(
      getBookSpellChoice(
        { name: "Absorb Elements", level: "1", link: "javascript:alert(1)" },
        { maxSpellLevel: 1 },
      ),
    ).toBeNull();
    expect(getBookSpellChoice(undefined)).toBeNull();
  });

  it("makes a cantrip pick level 0 whatever level was typed", () => {
    expect(getBookSpellChoice({ name: "Booming Blade", level: "4" }, { isCantrip: true })).toEqual({
      name: "Booming Blade",
      level: 0,
      components: "",
    });
  });

  it("adds a book spell to spells known with its own index and link", () => {
    const spellcasting = { type: "known", cantripsKnown: [], spellsKnown: [] };
    const result = applyLevelUpSpellChoices(spellcasting, { id: "ranger" }, {
      cantrips: [],
      spells: [{ name: "Ensnaring Strike", level: 1, components: "V", link: "https://example.com/es" }],
      swap: null,
    });
    const [spell] = result.spellsKnown;
    expect(spell).toMatchObject({
      name: "Ensnaring Strike",
      level: 1,
      components: "V",
      link: "https://example.com/es",
    });
    expect(spell.index).toEqual(expect.any(String));
    expect(countsTowardSpellsKnown(spell)).toBe(true);
  });

  it("drops a link that isn't a web link when saving", () => {
    const result = applyLevelUpSpellChoices(null, { spellcastingType: "known" }, {
      spells: [{ name: "Absorb Elements", level: 1, link: "javascript:alert(1)" }],
    });
    expect(result.spellsKnown[0].link).toBeUndefined();
  });
});

describe("bonus spells added on the Spells tab", () => {
  it("saves the 'doesn't count' tick and a book link", () => {
    const spellcasting = addManualSpell(
      { class: { spellcastingType: "known" }, spellcasting: null },
      {
        name: "Absorb Elements",
        level: "1",
        notes: "",
        components: "S",
        bonusSpell: true,
        link: "https://dnd5e.wikidot.com/spell:absorb-elements",
      },
    );
    const [spell] = spellcasting.spellsKnown;
    expect(spell).toMatchObject({ bonusSpell: true, link: "https://dnd5e.wikidot.com/spell:absorb-elements" });
    expect(countsTowardSpellsKnown(spell)).toBe(false);
  });

  it("only opens web links", () => {
    expect(getSafeSpellLink("https://dnd5e.wikidot.com/spell:misty-step")).toBe(
      "https://dnd5e.wikidot.com/spell:misty-step",
    );
    expect(getSafeSpellLink("javascript:alert(1)")).toBe("");
    expect(getSafeSpellLink("")).toBe("");
  });
});

describe("feature choices on level-up", () => {
  const safeLink = getSafeSpellLink;
  const sourceOf = (entry) => entry.owner ?? null;

  // Entries shaped like loadFeatureEntries' answer.
  const style = {
    key: "feature:ranger-fighting-style",
    name: "Fighting Style",
    level: 2,
    description: "Pick a style.",
    optionIndexes: { choose: 1, indexes: ["ranger-fighting-style-archery", "ranger-fighting-style-defense"] },
    owner: { type: "class", id: "ranger" },
  };
  const archery = {
    key: "feature:ranger-fighting-style-archery",
    name: "Fighting Style: Archery",
    level: 2,
    optionOf: "Fighting Style",
    description: "+2 to ranged attack rolls.",
    owner: { type: "class", id: "ranger" },
  };
  const defense = { ...archery, key: "feature:ranger-fighting-style-defense", name: "Fighting Style: Defense" };
  const favoredEnemy = {
    key: "feature:favored-enemy-2-types",
    name: "Favored Enemy (2 types)",
    level: 6,
    description: "One more enemy type.",
    choices: [{ key: "enemy_type_options", label: "Enemy type", choose: 1, options: ["undead", "fey"], picked: [] }],
  };
  const ranger = (level, features = []) => ({ level, class: { id: "ranger" }, features });

  it("adds a feature step only at levels that bring a pick", () => {
    expect(getLevelUpStepKeys(2, { id: "paladin" })).toContain("features");
    expect(getLevelUpStepKeys(6, { id: "ranger", spellcastingType: "known" })).toContain("features");
    expect(getLevelUpStepKeys(10, { id: "fighter", subclass: { id: "champion" } })).toContain("features");
    expect(getLevelUpStepKeys(10, { id: "fighter" })).not.toContain("features");
    expect(getLevelUpStepKeys(5, { id: "wizard" })).not.toContain("features");
    // Before spells, so a new Pact or Invocation is known when picking spells.
    const warlock = getLevelUpStepKeys(3, { id: "warlock", spellcastingType: "known" }, {
      type: "known",
      cantripsKnown: [],
      spellsKnown: [],
    });
    expect(warlock.indexOf("features")).toBeLessThan(warlock.indexOf("spells"));
  });

  it("follows the Player's Handbook for invocations known", () => {
    expect([1, 2, 4, 5, 6, 7, 9, 12, 15, 18, 20].map(getInvocationsKnown)).toEqual([
      0, 2, 2, 3, 3, 4, 5, 6, 7, 8, 8,
    ]);
  });

  it("reads the SRD's option lists and Expertise skills", () => {
    expect(
      optionIndexesFromSrd({
        subfeature_options: { choose: 2, type: "feature", from: { options: [{ item: { index: "metamagic-careful-spell" } }] } },
      }),
    ).toEqual({ choose: 2, indexes: ["metamagic-careful-spell"] });
    // A Rogue's first Expertise nests the skill list inside another choice.
    expect(
      expertiseFromSrd({
        expertise_options: {
          choose: 1,
          from: {
            options: [
              {
                option_type: "choice",
                choice: { choose: 2, from: { options: [{ item: { index: "skill-stealth" } }, { item: { index: "thieves-tools" } }] } },
              },
            ],
          },
        },
      }),
    ).toEqual({ choose: 2, skills: ["stealth"] });
    expect(expertiseFromSrd(null)).toBeNull();
  });

  it("offers Fighting Styles the character doesn't have, and a typed prefix for book ones", () => {
    const groups = getLevelUpFeatureChoices(
      [style, archery, defense],
      ranger(1, [{ name: "Fighting Style: Defense" }]),
      2,
    );
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ kind: "option", choose: 1, bookPrefix: "Fighting Style: " });
    expect(groups[0].options.map((option) => option.label)).toEqual(["Fighting Style: Archery"]);
  });

  it("doesn't offer a Favored Enemy picked at an earlier level", () => {
    const sheet = ranger(5, [
      { name: "Favored Enemy (1 type)", choices: [{ key: "enemy_type_options", picked: ["undead"] }] },
    ]);
    const [group] = getLevelUpFeatureChoices([favoredEnemy], sheet, 6);
    expect(group.options.map((option) => option.value)).toEqual(["fey"]);
  });

  it("turns picks into features: SRD text for SRD options, only name and link for book ones", () => {
    const sheet = ranger(1);
    const groups = getLevelUpFeatureChoices([style, archery, defense], sheet, 2);
    expect(resolveLevelUpFeatureChoices(groups, {}, {}, sheet, { safeLink, sourceOf })).toBeNull();

    expect(
      resolveLevelUpFeatureChoices(groups, { [style.key]: [archery.key] }, {}, sheet, { safeLink, sourceOf }),
    ).toEqual({
      features: [
        { name: "Fighting Style: Archery", description: "+2 to ranged attack rolls.", source: archery.owner },
      ],
      expertise: [],
      skipped: [],
    });

    const book = (draft) =>
      resolveLevelUpFeatureChoices(groups, { [style.key]: [BOOK_OPTION] }, { [`${style.key}#0`]: draft }, sheet, {
        safeLink,
        sourceOf,
      });
    expect(book({ name: "", link: "" })).toBeNull();
    expect(book({ name: "Blind Fighting", link: "javascript:alert(1)" })).toBeNull();
    expect(book({ name: "Fighting Style: Blind Fighting", link: "https://example.com/bf" })).toEqual({
      features: [
        { name: "Fighting Style: Blind Fighting", description: "", source: null, link: "https://example.com/bf" },
      ],
      expertise: [],
      skipped: [],
    });
  });

  it("saves a list pick on its feature, and won't take a name already on the sheet", () => {
    const sheet = ranger(5);
    const groups = getLevelUpFeatureChoices([favoredEnemy], sheet, 6);
    const result = resolveLevelUpFeatureChoices(groups, { [groups[0].key]: ["fey"] }, {}, sheet, {
      safeLink,
      sourceOf,
    });
    expect(result.features[0]).toMatchObject({ name: "Favored Enemy (2 types)" });
    expect(result.features[0].choices[0].picked).toEqual(["fey"]);

    const already = ranger(5, [{ name: "Favored Enemy (2 types)" }]);
    expect(
      resolveLevelUpFeatureChoices(groups, { [groups[0].key]: ["fey"] }, {}, already, { safeLink, sourceOf }),
    ).toBeNull();
  });

  it("leaves a skipped Favored Enemy off, for tables using Tasha's Favored Foe", () => {
    const sheet = ranger(5);
    const groups = getLevelUpFeatureChoices([favoredEnemy], sheet, 6);
    expect(
      resolveLevelUpFeatureChoices(groups, { [groups[0].key]: [SKIP_OPTION] }, {}, sheet, {
        safeLink,
        sourceOf,
      }),
    ).toEqual({ features: [], expertise: [], skipped: ["Favored Enemy (2 types)"] });
  });

  it("puts the picks on the sheet when the level-up finishes", () => {
    const sheet = {
      level: 5,
      abilityScores: { constitution: 10 },
      class: { id: "rogue" },
      feats: [],
      features: [],
      skills: { stealth: true, perception: true },
      skillExpertise: { stealth: true },
      combat: {
        hitPoints: { max: 30, current: 30, temporary: 0 },
        hitDice: { total: 5, remaining: 5, die: 8 },
        hpHistory: [],
      },
      pendingLevelUp: {
        targetLevel: 6,
        steps: [
          { key: "hitPoints", data: { amount: 5 } },
          {
            key: "features",
            data: {
              features: [{ name: "Fighting Style: Blind Fighting", description: "", link: "https://example.com/bf" }],
              expertise: ["perception"],
            },
          },
        ],
      },
    };
    const after = finalizeLevelUp(sheet);
    expect(after.skillExpertise).toEqual({ stealth: true, perception: true });
    expect(after.features[0]).toMatchObject({ name: "Fighting Style: Blind Fighting", link: "https://example.com/bf" });
    expect(after.features[0].index).toEqual(expect.any(String));

    const summary = buildLevelUpSummary(sheet, after);
    expect(summary.newFeatures.map((feature) => feature.name)).toEqual(["Fighting Style: Blind Fighting"]);
    expect(summary.newExpertise).toEqual(["Perception"]);
  });

  it("only keeps a web link on a feature", () => {
    expect(createFeat({ name: "X", link: "javascript:alert(1)" }).link).toBeUndefined();
    expect(createFeat({ name: "X", link: "https://example.com" }).link).toBe("https://example.com");
  });
});

describe("numbers that follow a level-up", () => {
  const steps = (abilityChoice) => [
    { key: "hitPoints", data: { amount: 6 } },
    ...(abilityChoice ? [{ key: "abilityOrFeat", data: abilityChoice }] : []),
  ];
  const ranger = { level: 3, abilityScores: { constitution: 13, dexterity: 16, strength: 12 } };

  it("adds the CON modifier to this level's HP", () => {
    expect(getLevelUpHitPointGain(ranger, steps()).total).toBe(7); // 6 + 1
  });

  it("uses a raised CON modifier for this level and every earlier one", () => {
    // CON 13 (+1) -> 15 (+2) at level 4: 6 + 2 for this level, +1 for each of 3 earlier levels.
    expect(getLevelUpHitPointGain(ranger, steps({ type: "asi-one", ability: "constitution" }))).toEqual({
      total: 11,
      thisLevel: 8,
      earlierLevels: 3,
      conModifier: 2,
      fromFeats: 0,
    });
    // A Dexterity increase doesn't touch HP.
    expect(getLevelUpHitPointGain(ranger, steps({ type: "asi-one", ability: "dexterity" })).total).toBe(7);
  });

  it("gives the raised CON HP when the level-up finishes", () => {
    const sheet = {
      ...ranger,
      class: { id: "ranger" },
      feats: [],
      combat: {
        hitPoints: { max: 28, current: 20, temporary: 0 },
        hitDice: { total: 3, remaining: 3, die: 10 },
        hpHistory: [],
      },
      pendingLevelUp: { targetLevel: 4, steps: steps({ type: "asi-one", ability: "constitution" }) },
    };
    const after = finalizeLevelUp(sheet);
    expect(after.combat.hitPoints.max).toBe(39);
    expect(after.combat.hitPoints.current).toBe(31);
  });

  const longbow = {
    name: "Longbow",
    weapon_category: "Martial",
    weapon_range: "Ranged",
    damage: { damage_dice: "1d8", damage_type: { name: "Piercing" } },
    properties: [],
  };
  const weaponDetailsFor = (name) => (name.toLowerCase() === "longbow" ? longbow : null);
  const before = {
    level: 3,
    abilityScores: { strength: 12, dexterity: 16 },
    proficiencies: [{ name: "Martial Weapons" }],
    attacks: [
      { index: "a", name: "Longbow", toHit: 5, damage: "1d8+3" },
      { index: "b", name: "+1 Longbow", toHit: 6, damage: "1d8+4" },
      { index: "c", name: "Longbow", toHit: 9, damage: "1d8+3" }, // typed by the player
      { index: "d", name: "Night Terror Dagger", toHit: 5, damage: "1d4+3" }, // not an SRD weapon
    ],
  };

  it("works auto-filled weapon attacks out again after a Dexterity increase", () => {
    const after = refreshWeaponAttacks(before, { ...before, abilityScores: { strength: 12, dexterity: 18 } }, weaponDetailsFor);
    expect(after.attacks.map((attack) => [attack.toHit, attack.damage])).toEqual([
      [6, "1d8+4"],
      [7, "1d8+5"],
      [9, "1d8+3"],
      [5, "1d4+3"],
    ]);
  });

  it("follows a higher proficiency bonus at level 5", () => {
    const after = refreshWeaponAttacks(before, { ...before, level: 5 }, weaponDetailsFor);
    expect(after.attacks[0]).toMatchObject({ toHit: 6, damage: "1d8+3" });
  });

  it("leaves attacks alone when nothing they use changed", () => {
    const after = { ...before, abilityScores: { ...before.abilityScores, wisdom: 16 } };
    expect(refreshWeaponAttacks(before, after, weaponDetailsFor)).toBe(after);
  });
});

describe("Fighting Styles and renamed weapons in the numbers", () => {
  const longbow = {
    name: "Longbow",
    weapon_category: "Martial",
    weapon_range: "Ranged",
    damage: { damage_dice: "1d8", damage_type: { name: "Piercing" } },
    properties: [],
  };
  const dagger = {
    name: "Dagger",
    weapon_category: "Simple",
    weapon_range: "Melee",
    damage: { damage_dice: "1d4" },
    properties: [{ index: "finesse" }],
  };
  const details = { longbow, dagger };
  const weaponDetailsFor = (name) => details[String(name).toLowerCase()] ?? null;
  const archer = [{ name: "Fighting Style: Archery" }];

  it("reads Archery and Defense from the feature names", () => {
    expect(getFightingStyles([{ name: "Fighting Style: Archery" }, { name: "Fighting Style" }, { name: "Fighting Style: Blind Fighting" }])).toEqual(["archery"]);
    expect(getFightingStyles([{ name: "Fighting Style: Defense" }])).toEqual(["defense"]);
  });

  it("adds Archery's +2 to ranged to-hit only", () => {
    const scores = { strength: 12, dexterity: 18 };
    const bow = getWeaponAttackMath({
      weapon: longbow,
      scores,
      proficiencyNames: ["Martial Weapons"],
      proficiencyBonus: 3,
      fightingStyles: ["archery"],
    });
    // Pippa at level 6: +4 DEX, +3 proficiency, +2 Archery.
    expect([bow.toHit, bow.damage]).toEqual([9, "1d8+4"]);
    const knife = getWeaponAttackMath({
      weapon: dagger,
      scores,
      proficiencyNames: ["Simple Weapons"],
      proficiencyBonus: 3,
      fightingStyles: ["archery"],
    });
    expect(knife.toHit).toBe(7);
  });

  it("adds Defense's +1 AC only while wearing armor", () => {
    const leather = { armor_category: "Light", armor_class: { base: 11, dex_bonus: true } };
    const shield = { armor_category: "Shield", armor_class: { base: 2 } };
    const scores = { dexterity: 18 };
    expect(computeStartingArmorClass({ gear: [leather], scores, fightingStyles: ["defense"] })).toBe(16);
    expect(computeStartingArmorClass({ gear: [shield], scores, fightingStyles: ["defense"] })).toBe(16);
    expect(computeStartingArmorClass({ gear: [shield], scores })).toBe(16);
  });

  it("works out a renamed weapon from its weapon type", () => {
    expect(attackWeaponFor({ name: "Wisteria's Kiss", baseWeapon: "Longbow" }, weaponDetailsFor).weapon).toBe(longbow);
    expect(attackWeaponFor({ name: "+1 Wisteria's Kiss", baseWeapon: "Longbow" }, weaponDetailsFor).magicBonus).toBe(1);
    // A weapon QuestKeeper doesn't know is never worked out.
    expect(attackWeaponFor({ name: "Wisteria's Kiss" }, weaponDetailsFor).weapon).toBeNull();
  });

  it("follows Archery being added, and leaves kept numbers alone", () => {
    const before = {
      level: 6,
      abilityScores: { strength: 12, dexterity: 18 },
      proficiencies: [{ name: "Martial Weapons" }],
      features: [],
      attacks: [
        { index: "a", name: "Wisteria's Kiss", baseWeapon: "Longbow", toHit: 7, damage: "1d8+4" },
        { index: "b", name: "Longbow", toHit: 7, damage: "1d8+4", manual: true },
      ],
    };
    const after = refreshWeaponAttacks(before, { ...before, features: archer }, weaponDetailsFor);
    expect(after.attacks[0]).toMatchObject({ toHit: 9, damage: "1d8+4" });
    expect(after.attacks[1]).toMatchObject({ toHit: 7 });
  });

  it("lists saved numbers that are out of date, without changing them", () => {
    // Pippa's sheet: levelled to 6 before the numbers followed level-ups.
    const pippa = {
      level: 6,
      acMode: "auto",
      combat: { armorClass: 14 },
      abilityScores: { strength: 12, dexterity: 18 },
      proficiencies: [{ name: "Martial Weapons" }, { name: "Simple Weapons" }],
      features: archer,
      attacks: [
        { index: "a", name: "Longbow", toHit: 5, damage: "1d8+3" },
        { index: "b", name: "Dagger", toHit: 7, damage: "1d4+4" },
        { index: "c", name: "Night Terror Dagger", toHit: 5, damage: "1d4+3" },
        { index: "d", name: "Longbow", toHit: 12, damage: "1d8+9", manual: true },
      ],
    };
    const before = JSON.stringify(pippa);
    expect(getOutOfDateNumbers(pippa, weaponDetailsFor, 15)).toEqual({
      armorClass: { saved: 14, worked: 15 },
      attacks: [
        { index: "a", name: "Longbow", saved: { toHit: 5, damage: "1d8+3" }, worked: { toHit: 9, damage: "1d8+4" } },
      ],
      speed: [],
      // No Initiative was saved (0) with Dexterity +4.
      initiative: { saved: 0, worked: 4 },
      freeCasts: [],
    });
    expect(JSON.stringify(pippa)).toBe(before);
    // A typed-in AC (manual) is never questioned.
    expect(getOutOfDateNumbers({ ...pippa, acMode: "manual" }, weaponDetailsFor, 15).armorClass).toBeNull();
  });
});

describe("Tasha's optional Ranger features", () => {
  const ranger = (extra = {}) => ({
    level: 6,
    class: { id: "ranger", name: "Ranger" },
    combat: { speed: 30 },
    languages: "Common, Elvish",
    skills: { stealth: true, perception: true },
    skillExpertise: {},
    resources: [],
    features: [
      { index: "1", name: "Favored Enemy (1 type)" },
      { index: "2", name: "Favored Enemy (2 types)", choices: [{ key: "enemy_type_options", picked: ["fiends"] }] },
      { index: "3", name: "Natural Explorer (1 terrain type)" },
      { index: "4", name: "Natural Explorer (2 terrain types)" },
      { index: "5", name: "Primeval Awareness" },
      { index: "6", name: "Fighting Style: Archery" },
    ],
    spellcasting: { type: "known", cantripsKnown: [], spellsKnown: [{ index: "s1", name: "Goodberry", level: 1 }] },
    ...extra,
  });
  const names = (sheet) => sheet.features.map((feature) => feature.name);

  it("is only offered to classes that have them", () => {
    expect(getOptionalClassFeatures({ id: "ranger" }).map((option) => option.key)).toEqual([
      "favoredFoe",
      "deftExplorer",
      "naturesVeil",
      "primalAwareness",
    ]);
    expect(getOptionalClassFeatures({ id: "wizard" })).toEqual([]);
  });

  it("swaps Favored Enemy for Favored Foe, and nothing else", () => {
    const sheet = ranger();
    expect(describeOptionSwitch(sheet, "favoredFoe", true)).toEqual({
      remove: ["Favored Enemy (1 type)", "Favored Enemy (2 types)"],
      add: ["Favored Foe"],
    });
    const after = switchOptionalFeature(sheet, "favoredFoe", true);
    expect(names(after)).toEqual([
      "Natural Explorer (1 terrain type)",
      "Natural Explorer (2 terrain types)",
      "Primeval Awareness",
      "Fighting Style: Archery",
      "Favored Foe",
    ]);
    expect(after.features.at(-1)).toMatchObject({ description: "", link: "https://dnd5e.wikidot.com/ranger" });
    // Uses equal to the proficiency bonus, per long rest.
    expect(after.resources[0]).toMatchObject({ name: "Favored Foe", max: 3, resetOn: "long", perProficiency: true });
    expect(isReplacedByOption(after, "Favored Enemy (3 types)")).toBe(true);
    expect(isReplacedByOption(after, "Natural Explorer (3 terrain types)")).toBe(false);
    const foe = getOptionalClassFeatures({ id: "ranger" })[0].grants[0];
    expect([1, 5, 6, 13, 14].map((level) => getGrantDamage(foe, level))).toEqual(["1d4", "1d4", "1d6", "1d6", "1d8"]);
  });

  it("gives Deft Explorer's Canny and Roving at level 6, with a pick, languages and speed", () => {
    const after = switchOptionalFeature(ranger(), "deftExplorer", true);
    expect(names(after)).toContain("Deft Explorer: Canny");
    expect(names(after)).toContain("Deft Explorer: Roving");
    expect(names(after)).not.toContain("Deft Explorer: Tireless");
    expect(names(after).some((name) => name.startsWith("Natural Explorer"))).toBe(false);
    expect(after.combat.speed).toBe(35);
    expect(after.languages).toBe("Common, Elvish\nChoose 2 more (Canny)");
    const canny = after.features.find((feature) => feature.name === "Deft Explorer: Canny");
    expect(canny.choices[0]).toMatchObject({ choose: 1, options: ["perception", "stealth"], grantsExpertise: true });
    // Nothing is doubled until the player picks.
    expect(after.skillExpertise).toEqual({});
  });

  it("adds Primal Awareness spells that don't count and can't be swapped", () => {
    const after = switchOptionalFeature(ranger(), "primalAwareness", true);
    expect(names(after)).toContain("Primal Awareness");
    expect(names(after)).not.toContain("Primeval Awareness");
    const added = after.spellcasting.spellsKnown.filter((spell) => spell.grantedBy === "Primal Awareness");
    expect(added.map((spell) => [spell.name, spell.level, spell.acquiredAtLevel])).toEqual([
      ["Speak with Animals", 1, 3],
      ["Beast Sense", 2, 5],
    ]);
    expect(added.every((spell) => !countsTowardSpellsKnown(spell) && spell.locked)).toBe(true);
  });

  it("switches back off cleanly", () => {
    const on = switchOptionalFeature(switchOptionalFeature(ranger(), "deftExplorer", true), "primalAwareness", true);
    const off = switchOptionalFeature(switchOptionalFeature(on, "deftExplorer", false), "primalAwareness", false);
    expect(off.combat.speed).toBe(30);
    expect(names(off).some((name) => name.startsWith("Deft Explorer") || name === "Primal Awareness")).toBe(false);
    expect(off.spellcasting.spellsKnown.map((spell) => spell.name)).toEqual(["Goodberry"]);
    expect(off.optionalFeatures).toEqual({ deftExplorer: false, primalAwareness: false });
  });

  it("grants later pieces on level-up and grows uses with proficiency", () => {
    let sheet = switchOptionalFeature(ranger({ level: 8 }), "favoredFoe", true);
    sheet = switchOptionalFeature(sheet, "deftExplorer", true);
    sheet = switchOptionalFeature(sheet, "primalAwareness", true);
    const nine = applyOptionalFeatureLevel({ ...sheet, level: 9 }, 9);
    expect(nine.resources.find((resource) => resource.name === "Favored Foe").max).toBe(4);
    expect(nine.spellcasting.spellsKnown.map((spell) => spell.name)).toContain("Speak with Plants");
    const ten = applyOptionalFeatureLevel({ ...nine, level: 10 }, 10);
    expect(names(ten)).toContain("Deft Explorer: Tireless");
    expect(ten.resources.map((resource) => resource.name)).toEqual([
      "Favored Foe",
      "Speak with Animals (free cast)",
      "Beast Sense (free cast)",
      "Speak with Plants (free cast)",
      "Deft Explorer: Tireless",
    ]);
    // Nothing doubles up when the same level comes round twice.
    expect(applyOptionalFeatureLevel(ten, 10).features).toHaveLength(ten.features.length);
  });

  it("drops the Ranger's level 6, 10 and 14 picks when both replacements are on", () => {
    const ranger6 = { id: "ranger" };
    expect(hasLevelUpFeatureChoices(ranger6, 6)).toBe(true);
    expect(hasLevelUpFeatureChoices(ranger6, 6, { favoredFoe: true })).toBe(true);
    expect(hasLevelUpFeatureChoices(ranger6, 6, { favoredFoe: true, deftExplorer: true })).toBe(false);
    expect(hasLevelUpFeatureChoices(ranger6, 10, { deftExplorer: true })).toBe(false);
    expect(hasLevelUpFeatureChoices(ranger6, 14, { favoredFoe: true })).toBe(false);
    expect(hasLevelUpFeatureChoices(ranger6, 2, { favoredFoe: true, deftExplorer: true })).toBe(true);
  });

  it("doesn't ask for Favored Enemy on level-up once Favored Foe is on", () => {
    const sheet = switchOptionalFeature(ranger({ level: 13 }), "favoredFoe", true);
    const entries = [
      { key: "feature:fe3", name: "Favored Enemy (3 types)", level: 14, choices: [{ key: "enemy_type_options", label: "Enemy type", choose: 1, options: ["undead"], picked: [] }] },
    ];
    expect(getLevelUpFeatureChoices(entries, sheet, 14)).toEqual([]);
  });

  it("records Canny as the source of its Expertise, keeping one set by hand", () => {
    const sheet = switchOptionalFeature(ranger({ skillExpertise: { stealth: true } }), "deftExplorer", true);
    const canny = sheet.features.find((feature) => feature.name === "Deft Explorer: Canny");
    const pick = (skill) => canny.choices.map((choice) => ({ ...choice, picked: [skill] }));
    const picked = applyExpertiseChoices(sheet, canny.index, pick("stealth"));
    expect(picked.skillExpertise).toEqual({ stealth: true });
    expect(picked.expertiseSources).toEqual({ stealth: "Deft Explorer: Canny" });
  });
});

// A sheet built like Pippa's at level 6: original 2014 Ranger features, a
// homebrew Fey Wanderer, four Ranger spells and Stealth Expertise set by hand.
// (Made up for the tests; her real sheet is never touched.)
const FEY_WANDERER = {
  id: "fw1",
  category: "subclass",
  name: "Fey Wanderer",
  data: {
    parentClass: "ranger",
    features: [
      { name: "Dreadful Strikes", level: 3, description: "" },
      { name: "Beguiling Twist", level: 7, description: "" },
    ],
    spells: [
      { name: "Charm Person", level: 3, spellLevel: 1 },
      { name: "Misty Step", level: 5, spellLevel: 2 },
      { name: "Dispel Magic", level: 9, spellLevel: 3 },
      { name: "Dimension Door", level: 13, spellLevel: 4 },
      { name: "Mislead", level: 17, spellLevel: 5 },
    ],
  },
};

function pippaLike() {
  const spell = (name, level) => ({ index: name, name, level, notes: "", components: "" });
  return {
    level: 6,
    class: { id: "ranger", name: "Ranger", hitDie: 10, subclass: { id: "hb_fw1", name: "Fey Wanderer" } },
    abilityScores: { strength: 12, dexterity: 18, constitution: 13, intelligence: 12, wisdom: 14, charisma: 13 },
    languages: "Common, Elvish\nChoose 1 more (your race)",
    skills: { stealth: true, perception: true, insight: true, survival: true },
    skillExpertise: { stealth: true },
    combat: {
      speed: 30,
      hitPoints: { max: 57, current: 57, temporary: 0 },
      hitDice: { total: 6, remaining: 6, die: 10 },
      hpHistory: [],
    },
    equipment: [{ index: "e1", name: "Leather Armor", equipped: true }],
    attacks: [{ index: "a1", name: "Wisteria's Kiss", baseWeapon: "Longbow", toHit: 9, damage: "1d8+4" }],
    resources: [],
    feats: [],
    features: [
      { index: "f1", name: "Favored Enemy (1 type)", choices: [{ key: "enemy_type_options", label: "Enemy type", choose: 1, options: ["fiends"], picked: [] }] },
      { index: "f2", name: "Natural Explorer (1 terrain type)", choices: [{ key: "terrain_type_options", label: "Terrain type", choose: 1, options: ["forest"], picked: [] }] },
      { index: "f3", name: "Fighting Style: Archery" },
      { index: "f4", name: "Primeval Awareness" },
      { index: "f5", name: "Dreadful Strikes" },
      { index: "f6", name: "Favored Enemy (2 types)", choices: [{ key: "enemy_type_options", label: "Enemy type", choose: 1, options: ["fiends"], picked: ["fiends"] }] },
      { index: "f7", name: "Natural Explorer (2 terrain types)", choices: [{ key: "terrain_type_options", label: "Terrain type", choose: 1, options: ["mountain"], picked: ["mountain"] }] },
    ],
    spellcasting: {
      type: "known",
      cantripsKnown: [],
      spellsKnown: [
        spell("Absorb Elements", 1),
        spell("Ensnaring Strike", 1),
        spell("Goodberry", 1),
        spell("Pass without Trace", 2),
      ],
    },
  };
}

const counted = (sheet) => sheet.spellcasting.spellsKnown.filter(countsTowardSpellsKnown).map((spell) => spell.name);

describe("homebrew subclass bonus spells", () => {
  it("are saved with the subclass as names and levels only", () => {
    const data = cleanHomebrewData("subclass", {
      ...FEY_WANDERER.data,
      spells: [{ name: "  Misty Step ", level: 5, spellLevel: 2, desc: "book text" }, { name: "", level: 3 }],
    });
    expect(data.spells).toEqual([{ name: "Misty Step", level: 5, spellLevel: 2 }]);
    // Older subclasses without any still load.
    expect(cleanHomebrewData("subclass", { parentClass: "ranger", features: [] }).spells).toEqual([]);
    expect(toHomebrewSubclass(FEY_WANDERER).bonus_spells).toHaveLength(5);
  });

  it("gives an existing level 6 character the ones they've passed, once, outside spells known", () => {
    const sheet = pippaLike();
    const bonus = getSubclassBonusSpells("hb_fw1", [FEY_WANDERER]);
    expect(subclassSpellsToGrant(sheet, bonus).map((spell) => spell.name)).toEqual(["Charm Person", "Misty Step"]);
    const after = addSubclassSpells(sheet, bonus, 6, "Fey Wanderer");
    const added = after.spellcasting.spellsKnown.filter((spell) => spell.grantedBy === "Fey Wanderer");
    expect(added.map((spell) => [spell.name, spell.level, spell.acquiredAtLevel, spell.locked])).toEqual([
      ["Charm Person", 1, 3, true],
      ["Misty Step", 2, 5, true],
    ]);
    // Her four Ranger spells are untouched and still the only ones counted.
    expect(counted(after)).toEqual(["Absorb Elements", "Ensnaring Strike", "Goodberry", "Pass without Trace"]);
    // Adding again changes nothing.
    expect(addSubclassSpells(after, bonus, 6, "Fey Wanderer")).toBe(after);
  });

  it("never doubles a spell typed in by hand, and offers to mark it instead", () => {
    const sheet = pippaLike();
    sheet.spellcasting.spellsKnown.push({ index: "cp", name: "charm person", level: 1 });
    const bonus = getSubclassBonusSpells("hb_fw1", [FEY_WANDERER]);
    const after = addSubclassSpells(sheet, bonus, 6, "Fey Wanderer");
    expect(after.spellcasting.spellsKnown.filter((spell) => /charm person/i.test(spell.name))).toHaveLength(1);
    expect(subclassSpellsCountedByHand(after, bonus).map((spell) => spell.index)).toEqual(["cp"]);
    const marked = markSpellsGrantedBy(after, ["cp"], "Fey Wanderer");
    expect(counted(marked)).not.toContain("charm person");
  });

  it("aren't given for SRD or book subclasses", () => {
    expect(getSubclassBonusSpells("hunter", [FEY_WANDERER])).toEqual([]);
    expect(getSubclassBonusSpells("hb_other", [FEY_WANDERER])).toEqual([]);
  });
});

describe("switching an existing level 6 Ranger to Tasha's options", () => {
  function switched() {
    let sheet = pippaLike();
    for (const key of ["favoredFoe", "deftExplorer", "primalAwareness"]) {
      sheet = switchOptionalFeature(sheet, key, true);
    }
    return sheet;
  }

  it("keeps HP, gear, attacks and unrelated features, and removes only what's replaced", () => {
    const before = pippaLike();
    const after = switched();
    expect(after.combat).toEqual({ ...before.combat, speed: 35 });
    expect(after.equipment).toEqual(before.equipment);
    expect(after.attacks).toEqual(before.attacks);
    const names = after.features.map((feature) => feature.name);
    expect(names).toEqual([
      "Fighting Style: Archery",
      "Dreadful Strikes",
      "Favored Foe",
      "Deft Explorer: Canny",
      "Deft Explorer: Roving",
      "Primal Awareness",
    ]);
    expect(after.combat.speed).toBe(35);
  });

  it("adds Primal Awareness's level 3 and 5 spells outside spells known", () => {
    const after = switched();
    expect(after.spellcasting.spellsKnown.filter((spell) => spell.grantedBy === "Primal Awareness").map((spell) => spell.name)).toEqual([
      "Speak with Animals",
      "Beast Sense",
    ]);
    expect(counted(after)).toHaveLength(4);
  });

  it("drops the old Favored Enemy and Natural Explorer reminders, keeps the racial language, and asks for Canny", () => {
    const labels = getSetupTasks(switched()).map((task) => task.label);
    expect(labels.some((label) => /Favored Enemy|Natural Explorer/.test(label))).toBe(false);
    expect(labels).toContain("Choose 1 more language (your race)");
    expect(labels).toContain("Choose 2 more languages (Canny)");
    expect(labels).toContain("Choose the expertise skill for Deft Explorer: Canny");
  });

  it("gives Canny's Expertise to Stealth without doubling it, and records the source", () => {
    const sheet = switched();
    const canny = sheet.features.find((feature) => feature.name === "Deft Explorer: Canny");
    expect(canny.choices[0].options).toEqual(["insight", "perception", "stealth", "survival"]);
    const after = applyExpertiseChoices(sheet, canny.index, canny.choices.map((choice) => ({ ...choice, picked: ["stealth"] })));
    expect(after.skillExpertise).toEqual({ stealth: true });
    expect(after.expertiseSources).toEqual({ stealth: "Deft Explorer: Canny" });
  });
});

describe("a level 6 to 7 Fey Wanderer Ranger using Tasha's options", () => {
  function atSix() {
    let sheet = pippaLike();
    for (const key of ["favoredFoe", "deftExplorer", "primalAwareness"]) {
      sheet = switchOptionalFeature(sheet, key, true);
    }
    return addSubclassSpells(sheet, FEY_WANDERER.data.spells, 6, "Fey Wanderer");
  }

  it("asks only for HP and one new Ranger spell", () => {
    const sheet = atSix();
    expect(getLevelUpStepKeys(7, sheet.class, sheet.spellcasting, sheet.optionalFeatures)).toEqual([
      "hitPoints",
      "spells",
    ]);
    expect(getLevelUpSpellPlan(sheet.class, sheet.spellcasting, 7)).toMatchObject({ cantrips: 0, spells: 1 });
  });

  it("adds 1d10 average + CON, keeps +3 proficiency, Favored Foe and the bonus spells", () => {
    const sheet = atSix();
    const after = finalizeLevelUp({
      ...sheet,
      pendingLevelUp: {
        targetLevel: 7,
        steps: [
          { key: "hitPoints", data: { amount: 6 } },
          { key: "spells", data: { cantrips: [], spells: [{ index: "silence", name: "Silence", level: 2 }], swap: null } },
        ],
      },
    });
    expect(after.combat.hitPoints.max).toBe(64); // 57 + 6 + 1 CON
    expect(getProficiencyBonus(after.level)).toBe(3);
    expect(counted(after)).toEqual(["Absorb Elements", "Ensnaring Strike", "Goodberry", "Pass without Trace", "Silence"]);
    const names = after.features.map((feature) => feature.name);
    expect(names.filter((name) => /Favored Enemy|Natural Explorer/.test(name))).toEqual([]);
    expect(names).toEqual(expect.arrayContaining(["Favored Foe", "Deft Explorer: Canny", "Deft Explorer: Roving", "Primal Awareness"]));
    expect(after.resources.find((resource) => resource.name === "Favored Foe").max).toBe(3);
    // Nothing new from the options at 7, and no bonus spell is doubled.
    expect(after.features).toHaveLength(sheet.features.length);
    expect(after.spellcasting.spellsKnown.filter((spell) => spell.name === "Misty Step")).toHaveLength(1);
  });

  it("gets Beguiling Twist from the homebrew subclass's features", () => {
    const subclass = toHomebrewSubclass(FEY_WANDERER);
    const entries = subclass.features.map((feature) => ({
      key: `feature:${feature.index}`,
      name: feature.name,
      level: feature.level,
      order: 3,
      description: "",
      choices: [],
      optionOf: null,
      otherSubclass: false,
    }));
    const sheet = atSix();
    expect(featuresForNewLevel(entries, 7, sheet.features.map((feature) => feature.name)).map((entry) => entry.name)).toEqual([
      "Beguiling Twist",
    ]);
  });
});

describe("Roving's speed", () => {
  it("goes on the Speed box when Deft Explorer is switched on, and comes off exactly", () => {
    const on = switchOptionalFeature(pippaLike(), "deftExplorer", true);
    expect(on.combat.speed).toBe(35);
    expect(on.features.find((feature) => feature.name === "Deft Explorer: Roving").speedBonus).toBe(5);
    expect(switchOptionalFeature(on, "deftExplorer", false).combat.speed).toBe(30);
    // A speed the player changed afterwards (a Longstrider spell, boots) only
    // loses Roving's 5.
    const typed = { ...on, combat: { ...on.combat, speed: 45 } };
    expect(switchOptionalFeature(typed, "deftExplorer", false).combat.speed).toBe(40);
  });

  it("is offered as an update on a sheet switched on before the fix, and not changed until then", () => {
    // Pippa's sheet as saved: Roving on, its 5 in an unused field, Speed 30.
    const on = switchOptionalFeature(pippaLike(), "deftExplorer", true);
    const roving = on.features.find((feature) => feature.name === "Deft Explorer: Roving");
    const saved = {
      ...on,
      speed: 35,
      combat: { ...on.combat, speed: 30 },
      features: on.features.map((feature) => (feature === roving ? { ...feature, speedBonus: undefined } : feature)),
    };
    const stale = getOutOfDateNumbers(saved, () => null, null).speed;
    expect(stale).toEqual([
      { featureIndex: roving.index, name: "Deft Explorer: Roving", saved: 30, worked: 35, bonus: 5 },
    ]);

    const updated = applySpeedUpdates(saved, stale);
    expect(updated.combat.speed).toBe(35);
    expect("speed" in updated).toBe(false);
    expect(getOutOfDateNumbers(updated, () => null, null).speed).toEqual([]);
    // The rest of the sheet is as it was.
    expect(updated.combat.hitPoints).toEqual(saved.combat.hitPoints);
    expect(updated.spellcasting).toEqual(saved.spellcasting);

    // "Keep mine": Speed stays 30, isn't asked again, and switching off
    // later doesn't take 5 the sheet never got.
    const kept = applySpeedUpdates(saved, stale, { keep: true });
    expect(kept.combat.speed).toBe(30);
    expect(getOutOfDateNumbers(kept, () => null, null).speed).toEqual([]);
    expect(switchOptionalFeature(kept, "deftExplorer", false).combat.speed).toBe(30);
  });
});

describe("Pippa's damage features don't stack by mistake", () => {
  const longbow = {
    name: "Longbow",
    weapon_category: "Martial",
    weapon_range: "Ranged",
    damage: { damage_dice: "1d8" },
    properties: [],
  };
  const math = (features) =>
    getWeaponAttackMath({
      weapon: longbow,
      scores: { strength: 12, dexterity: 18 },
      proficiencyNames: ["Martial Weapons"],
      proficiencyBonus: 3,
      fightingStyles: getFightingStyles(features),
    });

  it("counts Archery once, whatever other Fighting Style features are listed", () => {
    const features = [
      { name: "Fighting Style" },
      { name: "Fighting Style: Archery" },
      { name: "Fighting Style: Archery" },
    ];
    expect(math(features).toHit).toBe(9);
    expect(math([{ name: "Fighting Style" }]).toHit).toBe(7);
  });

  it("leaves Favored Foe and Dreadful Strikes out of the weapon's own damage", () => {
    const sheet = switchOptionalFeature(pippaLike(), "favoredFoe", true);
    expect(math(sheet.features).damage).toBe("1d8+4");
    const foe = sheet.features.find((feature) => feature.name === "Favored Foe");
    expect(foe).toBeTruthy();
    expect(sheet.features.some((feature) => feature.name === "Dreadful Strikes")).toBe(true);
    // Favored Foe tracks its own uses: proficiency bonus per long rest.
    expect(sheet.resources).toEqual([
      expect.objectContaining({ name: "Favored Foe", max: 3, resetOn: "long" }),
    ]);
    const grant = getOptionalClassFeatures(sheet.class)[0].grants[0];
    expect([getGrantDamage(grant, 6), grant.note]).toEqual(["1d6", "Needs concentration; once per turn"]);
  });
});

describe("language reminders", () => {
  it("clear as each placeholder line is replaced, and leave proficiencies alone", () => {
    const sheet = switchOptionalFeature(pippaLike(), "deftExplorer", true);
    sheet.proficiencies = [{ index: "p1", name: "Disguise kit" }];
    const languageTasks = (languages) =>
      getSetupTasks({ ...sheet, languages }).filter((task) => task.key.startsWith("language:")).map((task) => task.label);

    expect(languageTasks(sheet.languages)).toEqual([
      "Choose 1 more language (your race)",
      "Choose 2 more languages (Canny)",
    ]);
    expect(languageTasks("Common, Elvish, Sylvan\nChoose 2 more (Canny)")).toEqual([
      "Choose 2 more languages (Canny)",
    ]);
    expect(languageTasks("Common, Elvish, Sylvan, Draconic, Gnomish")).toEqual([]);
    expect(sheet.proficiencies).toEqual([{ index: "p1", name: "Disguise kit" }]);
  });
});

describe("inventory weapons and renamed attacks", () => {
  it("doesn't offer a Longbow again when a renamed attack is that Longbow", () => {
    const longbow = { index: "longbow", name: "Longbow" };
    const equipment = [{ index: "i1", name: "Longbow" }];
    expect(findInventoryWeapons(equipment, [longbow], [{ name: "Wisteria's Kiss", baseWeapon: "Longbow" }])).toEqual([]);
    expect(findInventoryWeapons(equipment, [longbow], [{ name: "Wisteria's Kiss" }])).toHaveLength(1);
  });
});

describe("feature-granted spells keep their details right", () => {
  it("give Primal Awareness spells their components, Beast Sense's S included", () => {
    const sheet = switchOptionalFeature(pippaLike(), "primalAwareness", true);
    const granted = sheet.spellcasting.spellsKnown.filter((spell) => spell.grantedBy === "Primal Awareness");
    expect(granted.map((spell) => [spell.name, spell.components])).toEqual([
      ["Speak with Animals", "V, S"],
      ["Beast Sense", "S"],
    ]);
  });

  it("give each Primal Awareness spell its own 1/1 free cast, added with the spell and removed when switched off", () => {
    const six = switchOptionalFeature(pippaLike(), "primalAwareness", true);
    expect(six.resources.map((resource) => [resource.name, resource.current, resource.max, resource.resetOn])).toEqual([
      ["Speak with Animals (free cast)", 1, 1, "long"],
      ["Beast Sense (free cast)", 1, 1, "long"],
    ]);
    const nine = applyOptionalFeatureLevel({ ...six, level: 9 }, 9);
    expect(nine.resources.map((resource) => resource.name)).toEqual([
      "Speak with Animals (free cast)",
      "Beast Sense (free cast)",
      "Speak with Plants (free cast)",
    ]);
    // The same level again adds nothing.
    expect(applyOptionalFeatureLevel(nine, 9).resources).toHaveLength(3);
    expect(switchOptionalFeature(nine, "primalAwareness", false).resources).toEqual([]);
  });

  it("keep their source and level when their details are corrected", () => {
    const sheet = switchOptionalFeature(pippaLike(), "primalAwareness", true);
    const beast = sheet.spellcasting.spellsKnown.find((spell) => spell.name === "Beast Sense");
    const edited = updateSpell(sheet.spellcasting, "spellsKnown", beast.index, {
      name: "Beast Sense",
      level: 2,
      notes: "",
      components: "S",
      bonusSpell: false,
      link: "",
    });
    const after = edited.spellsKnown.find((spell) => spell.index === beast.index);
    expect(after).toMatchObject({ components: "S", grantedBy: "Primal Awareness", locked: true, acquiredAtLevel: 5 });
    expect(countsTowardSpellsKnown(after)).toBe(false);
  });
});

describe("subclass-level stand-in features", () => {
  const entry = (name, order, level, extra = {}) => ({
    key: `feature:${name}`,
    name,
    order,
    level,
    description: "",
    choices: [],
    optionOf: null,
    otherSubclass: false,
    ...extra,
  });

  it("skip 'Ranger Archetype feature' when the subclass has its own feature at that level", () => {
    const entries = [entry("Ranger Archetype feature", 2, 7), entry("Beguiling Twist", 3, 7)];
    expect(featuresForNewLevel(entries, 7, []).map((item) => item.name)).toEqual(["Beguiling Twist"]);
  });

  it("keep it as a reminder when the subclass lists nothing there", () => {
    const entries = [entry("Ranger Archetype feature", 2, 7), entry("Hunter's Prey", 3, 3)];
    expect(featuresForNewLevel(entries, 7, []).map((item) => item.name)).toEqual(["Ranger Archetype feature"]);
  });

  it("never skip a real class feature that happens to sit at the same level", () => {
    const entries = [entry("Extra Attack", 2, 5), entry("Misty Wanderer", 3, 5)];
    expect(featuresForNewLevel(entries, 5, []).map((item) => item.name)).toEqual(["Extra Attack", "Misty Wanderer"]);
  });

  it("follow the 2014 Ranger spells-known table from level 5 to 11", () => {
    const counts = [5, 6, 7, 8, 9, 10, 11].map((level) =>
      getLevelUpSpellPlan({ id: "ranger" }, { type: "known", cantripsKnown: [], spellsKnown: [] }, level).spells,
    );
    // From an empty sheet, the picks equal the table: 4, 4, 5, 5, 6, 6, 7.
    expect(counts).toEqual([4, 4, 5, 5, 6, 6, 7]);
  });
});

describe("Initiative follows Dexterity", () => {
  const sheet = (dexterity, combat = {}, extra = {}) => ({
    abilityScores: { dexterity },
    combat: { initiative: 0, ...combat },
    ...extra,
  });

  it("on auto, follows a Dexterity increase and keeps a bonus on top", () => {
    const before = sheet(18, { initiative: 4, initiativeBonus: 0 }, { initiativeMode: "auto" });
    expect(withAutoInitiative(before, { ...before, abilityScores: { dexterity: 20 } }).combat.initiative).toBe(5);
    // Alert's +5 stays: 4 + 5 = 9, then 5 + 5 = 10.
    const alert = sheet(18, { initiative: 9, initiativeBonus: 5 }, { initiativeMode: "auto" });
    expect(withAutoInitiative(alert, { ...alert, abilityScores: { dexterity: 20 } }).combat.initiative).toBe(10);
  });

  it("starts following on an older sheet whose number was its Dexterity", () => {
    const before = sheet(18, { initiative: 4 });
    const after = withAutoInitiative(before, { ...before, abilityScores: { dexterity: 20 } });
    expect(after).toMatchObject({ initiativeMode: "auto", combat: { initiative: 5, initiativeBonus: 0 } });
  });

  it("leaves a stale older number alone, and offers it as an update", () => {
    // Pippa: saved +3 at creation (Dexterity 16), now Dexterity 20.
    const pippa = sheet(20, { initiative: 3 });
    expect(withAutoInitiative(sheet(18, { initiative: 3 }), pippa)).toBe(pippa);
    expect(getStaleInitiative(pippa)).toEqual({ saved: 3, worked: 5 });

    const updated = applyInitiativeUpdate(pippa);
    expect(updated).toMatchObject({ initiativeMode: "auto", combat: { initiative: 5, initiativeBonus: 0 } });
    expect(getStaleInitiative(updated)).toBeNull();

    // Keep mine: stays +3, isn't asked again, and doesn't move with Dexterity.
    const kept = applyInitiativeUpdate(pippa, { keep: true });
    expect(kept.combat.initiative).toBe(3);
    expect(getStaleInitiative(kept)).toBeNull();
    expect(withAutoInitiative(kept, { ...kept, abilityScores: { dexterity: 22 } }).combat.initiative).toBe(3);
  });

  it("keeps a typed number's difference from Dexterity as a bonus", () => {
    const typed = setTypedInitiative(sheet(20, { initiative: 5 }, { initiativeMode: "auto" }), 10);
    expect(typed).toMatchObject({ initiativeMode: "auto", combat: { initiative: 10, initiativeBonus: 5 } });
    expect(setTypedInitiative(sheet(20, { initiative: 3 }, { initiativeMode: "manual" }), 7)).toMatchObject({
      initiativeMode: "manual",
      combat: { initiative: 7 },
    });
  });
});

describe("splitting an older shared Primal Awareness pool", () => {
  // Pippa at 9 as saved before: one shared pool, one cast already used.
  function withSharedPool(current) {
    const nine = applyOptionalFeatureLevel(
      { ...switchOptionalFeature(pippaLike(), "primalAwareness", true), level: 9 },
      9,
    );
    return {
      ...nine,
      resources: [
        { id: "ff", name: "Favored Foe", max: 4, current: 4, resetOn: "long" },
        { id: "pool", name: "Primal Awareness free casts", max: 3, current },
      ],
    };
  }

  it("is offered without changing anything, saying which spells start used", () => {
    const sheet = withSharedPool(2);
    const before = JSON.stringify(sheet);
    expect(getFreeCastsToSplit(sheet)).toEqual([
      {
        key: "primalAwareness",
        poolName: "Primal Awareness free casts",
        pool: { current: 2, max: 3 },
        spells: ["Speak with Animals", "Beast Sense", "Speak with Plants"],
        used: ["Speak with Animals"],
      },
    ]);
    expect(JSON.stringify(sheet)).toBe(before);
  });

  it("splits into one 1/1 per spell, keeping a used cast used and other resources alone", () => {
    const split = applyFreeCastsSplit(withSharedPool(2));
    expect(split.resources.map((resource) => [resource.name, resource.current, resource.max])).toEqual([
      ["Favored Foe", 4, 4],
      ["Speak with Animals (free cast)", 0, 1],
      ["Beast Sense (free cast)", 1, 1],
      ["Speak with Plants (free cast)", 1, 1],
    ]);
    expect(getFreeCastsToSplit(split)).toEqual([]);
    // A full pool splits with nothing used.
    expect(applyFreeCastsSplit(withSharedPool(3)).resources.filter((resource) => resource.current === 0)).toEqual([]);
  });

  it("splits on its own at the next level-up, and never doubles a spell's cast", () => {
    const sheet = withSharedPool(3);
    const ten = applyOptionalFeatureLevel({ ...sheet, level: 10 }, 10);
    const names = ten.resources.map((resource) => resource.name);
    expect(names.filter((name) => name.endsWith("(free cast)"))).toEqual([
      "Speak with Animals (free cast)",
      "Beast Sense (free cast)",
      "Speak with Plants (free cast)",
    ]);
    expect(names).not.toContain("Primal Awareness free casts");
  });

  it("stays shared when the player keeps it, and just grows with new spells", () => {
    const kept = applyFreeCastsSplit(withSharedPool(2), { keep: true });
    expect(getFreeCastsToSplit(kept)).toEqual([]);
    const thirteen = applyOptionalFeatureLevel({ ...kept, level: 13 }, 13);
    const pool = thirteen.resources.find((resource) => resource.name === "Primal Awareness free casts");
    expect([pool.current, pool.max]).toEqual([3, 4]);
    expect(thirteen.resources.some((resource) => resource.freeCastFor)).toBe(false);
  });
});

describe("Nature's Veil (Tasha's) in place of Hide in Plain Sight", () => {
  const ranger = (level, features = []) => ({
    level,
    class: { id: "ranger", name: "Ranger" },
    resources: [],
    features,
    combat: { speed: 30 },
  });

  it("replaces Hide in Plain Sight on an existing level 10 Ranger, with uses equal to proficiency", () => {
    const sheet = ranger(10, [{ index: "h", name: "Hide in Plain Sight" }, { index: "x", name: "Extra Attack" }]);
    expect(describeOptionSwitch(sheet, "naturesVeil", true)).toEqual({
      remove: ["Hide in Plain Sight"],
      add: ["Nature's Veil"],
    });
    const after = switchOptionalFeature(sheet, "naturesVeil", true);
    expect(after.features.map((feature) => feature.name)).toEqual(["Extra Attack", "Nature's Veil"]);
    expect(after.resources).toEqual([
      expect.objectContaining({ name: "Nature's Veil", max: 4, current: 4, resetOn: "long", perProficiency: true }),
    ]);
    // Hide in Plain Sight is never offered or added alongside it.
    expect(isReplacedByOption(after, "Hide in Plain Sight")).toBe(true);
  });

  it("arrives at level 10 for a Ranger who switched it on earlier, and grows with proficiency", () => {
    const early = switchOptionalFeature(ranger(3), "naturesVeil", true);
    expect(early.features).toEqual([]);
    const ten = applyOptionalFeatureLevel({ ...early, level: 10 }, 10);
    expect(ten.features.map((feature) => feature.name)).toEqual(["Nature's Veil"]);
    const thirteen = applyOptionalFeatureLevel({ ...ten, level: 13 }, 13);
    expect(thirteen.resources[0].max).toBe(5);
    expect(thirteen.features).toHaveLength(1);
  });

  it("can be switched back off, taking its uses with it", () => {
    const on = switchOptionalFeature(ranger(10, [{ index: "h", name: "Hide in Plain Sight" }]), "naturesVeil", true);
    const off = switchOptionalFeature(on, "naturesVeil", false);
    expect(off.features).toEqual([]);
    expect(off.resources).toEqual([]);
  });
});

describe("Deft Explorer: Tireless", () => {
  const tireless = getOptionalClassFeatures({ id: "ranger" })
    .find((option) => option.key === "deftExplorer")
    .grants.find((grant) => grant.name === "Deft Explorer: Tireless");

  it("rolls 1d8 plus the character's Wisdom modifier", () => {
    expect(getGrantRollDice(tireless, { wisdom: 14 })).toBe("1d8+2");
    expect(getGrantRollDice(tireless, { wisdom: 8 })).toBe("1d8-1");
    expect(tireless.note).toMatch(/1d8 \+ Wisdom modifier temporary HP/);
  });

  const rester = (features, exhaustion) => ({
    abilityScores: { constitution: 12 },
    features,
    resources: [],
    conditions: exhaustion ? [{ key: "exhaustion", level: exhaustion }] : [],
    combat: { hitPoints: { current: 10, max: 20, temporary: 0 }, hitDice: { total: 5, remaining: 5, die: 10 } },
  });

  it("takes one level of exhaustion off a short rest, and says so", () => {
    const { sheet, summary } = takeShortRest(rester([{ name: "Deft Explorer: Tireless" }], 2));
    expect(sheet.conditions).toEqual([{ key: "exhaustion", level: 1 }]);
    expect(summary.exhaustion).toEqual({ from: 2, to: 1 });
    // At exhaustion 1 it goes away entirely, never below 0.
    expect(takeShortRest(rester([{ name: "Deft Explorer: Tireless" }], 1)).sheet.conditions).toEqual([]);
    expect(takeShortRest(rester([{ name: "Deft Explorer: Tireless" }], 0)).summary.exhaustion).toBeNull();
  });

  it("doesn't help a character without Tireless on a short rest", () => {
    const { sheet, summary } = takeShortRest(rester([{ name: "Natural Explorer (1 terrain type)" }], 2));
    expect(sheet.conditions).toEqual([{ key: "exhaustion", level: 2 }]);
    expect(summary.exhaustion).toBeNull();
  });
});

describe("new optional features to look at (the red dot)", () => {
  const ranger = (level, extra = {}) => ({
    level,
    class: { id: "ranger", name: "Ranger" },
    features: [],
    ...extra,
  });
  const keys = (sheet) => getNewOptionalFeatures(sheet).map((option) => option.key);

  it("shows Nature's Veil for a level 10 Ranger with Hide in Plain Sight who uses the other three", () => {
    const pippa = ranger(10, {
      features: [{ name: "Hide in Plain Sight" }],
      optionalFeatures: { favoredFoe: true, deftExplorer: true, primalAwareness: true },
    });
    expect(keys(pippa)).toEqual(["naturesVeil"]);
    // Opening the options marks it seen, without switching anything.
    const seen = markOptionalFeaturesSeen(pippa);
    expect(keys(seen)).toEqual([]);
    expect(seen.optionalFeatures).toEqual(pippa.optionalFeatures);
    expect(seen.features).toEqual(pippa.features);
  });

  it("only counts options a Ranger can use at their level, and brings Nature's Veil up at 10", () => {
    const three = ranger(3);
    expect(keys(three)).toEqual(["favoredFoe", "deftExplorer", "primalAwareness"]);
    const looked = markOptionalFeaturesSeen(three);
    expect(keys(looked)).toEqual([]);
    expect(keys({ ...looked, level: 10 })).toEqual(["naturesVeil"]);
  });

  it("doesn't flag an option already switched on, or switched back off", () => {
    expect(keys(ranger(10, { optionalFeatures: { favoredFoe: true, deftExplorer: false, primalAwareness: true, naturesVeil: false } }))).toEqual([]);
    expect(getNewOptionalFeatures({ level: 10, class: { id: "wizard" }, features: [] })).toEqual([]);
  });
});

// --- Level 11 Fey Wanderer: Fey Reinforcements, Dreadful Strikes, Fable ---

const FEY_REINFORCED = {
  ...FEY_WANDERER,
  data: {
    ...FEY_WANDERER.data,
    features: [
      {
        name: "Dreadful Strikes",
        level: 3,
        description: "",
        damage: [
          { level: 11, dice: "1d6", type: "psychic" },
          { level: 3, dice: "1d4", type: "psychic" },
        ],
        damageNote: "Once per creature per turn",
      },
      { name: "Beguiling Twist", level: 7, description: "" },
      { name: "Fey Reinforcements", level: 11, description: "" },
    ],
    spells: [
      ...FEY_WANDERER.data.spells,
      { name: "Summon Fey", level: 11, spellLevel: 3, source: "Fey Reinforcements", freeCast: true },
    ],
  },
};

describe("homebrew bonus spells from a feature, with a free cast", () => {
  it("keeps the feature and free cast when saved, and leaves older spells exactly as they were", () => {
    const data = cleanHomebrewData("subclass", FEY_REINFORCED.data);
    expect(data.spells.find((spell) => spell.name === "Summon Fey")).toEqual({
      name: "Summon Fey",
      level: 11,
      spellLevel: 3,
      source: "Fey Reinforcements",
      freeCast: true,
    });
    expect(data.spells[0]).toEqual({ name: "Charm Person", level: 3, spellLevel: 1 });
  });

  it("adds Summon Fey at 11 from Fey Reinforcements, outside spells known, with 1 free cast a long rest", () => {
    const sheet = { ...pippaLike(), level: 11 };
    const bonus = getSubclassBonusSpells("hb_fw1", [FEY_REINFORCED]);
    const after = addSubclassSpells(sheet, bonus, 11, "Fey Wanderer");
    const summon = after.spellcasting.spellsKnown.find((spell) => spell.name === "Summon Fey");
    expect(summon).toMatchObject({ level: 3, locked: true, grantedBy: "Fey Reinforcements", acquiredAtLevel: 11 });
    expect(counted(after)).toEqual(["Absorb Elements", "Ensnaring Strike", "Goodberry", "Pass without Trace"]);
    const free = after.resources.filter((resource) => resource.freeCastFor);
    expect(free).toEqual([
      expect.objectContaining({ name: "Summon Fey (free cast)", max: 1, current: 1, resetOn: "long", grantedBy: "Fey Reinforcements" }),
    ]);
    // The other bonus spells still say Fey Wanderer, and nothing is added twice.
    expect(after.spellcasting.spellsKnown.find((spell) => spell.name === "Dispel Magic").grantedBy).toBe("Fey Wanderer");
    expect(addSubclassSpells(after, bonus, 11, "Fey Wanderer")).toBe(after);
  });

  it("isn't due before level 11", () => {
    const bonus = getSubclassBonusSpells("hb_fw1", [FEY_REINFORCED]);
    const after = addSubclassSpells({ ...pippaLike(), level: 10 }, bonus, 10, "Fey Wanderer");
    expect(after.spellcasting.spellsKnown.some((spell) => spell.name === "Summon Fey")).toBe(false);
    expect(after.resources).toEqual([]);
  });

  it("offers the free cast for a spell already on the sheet, once", () => {
    const sheet = { ...pippaLike(), level: 11 };
    sheet.spellcasting.spellsKnown.push({ index: "sf", name: "Summon Fey", level: 3, locked: true, grantedBy: "Fey Wanderer" });
    const bonus = getSubclassBonusSpells("hb_fw1", [FEY_REINFORCED]);
    expect(subclassFreeCastsToAdd(sheet, bonus).map((spell) => spell.name)).toEqual(["Summon Fey"]);
    const after = addSubclassSpells(sheet, bonus, 11, "Fey Wanderer");
    expect(after.resources.map((resource) => resource.name)).toEqual(["Summon Fey (free cast)"]);
    expect(subclassFreeCastsToAdd(after, bonus)).toEqual([]);
  });
});

describe("homebrew feature damage by level", () => {
  it("keeps valid dice in level order, drops bad ones, and leaves plain features as before", () => {
    const data = cleanHomebrewData("subclass", {
      parentClass: "ranger",
      features: [
        { name: "Dreadful Strikes", level: 3, description: "", damage: [{ level: 11, dice: "1 d6", type: "psychic" }, { level: 3, dice: "1d4", type: "psychic" }, { level: 5, dice: "lots" }] },
        { name: "Plain", level: 7, description: "" },
      ],
    });
    expect(data.features[0].damage).toEqual([
      { level: 3, dice: "1d4", type: "psychic" },
      { level: 11, dice: "1d6", type: "psychic" },
    ]);
    expect(data.features[1]).toEqual({ name: "Plain", level: 7, description: "" });
  });

  it("gives 1d4 at levels 3 to 10 and 1d6 from 11", () => {
    const [strikes] = getSubclassFeatureDamage("hb_fw1", [FEY_REINFORCED]);
    expect(strikes.name).toBe("Dreadful Strikes");
    expect(strikes.damageNote).toBe("Once per creature per turn");
    expect(featureDamageAt(strikes, 2)).toBeNull();
    expect(featureDamageAt(strikes, 3).dice).toBe("1d4");
    expect(featureDamageAt(strikes, 10).dice).toBe("1d4");
    expect(featureDamageAt(strikes, 11)).toEqual({ level: 11, dice: "1d6", type: "psychic" });
    // SRD and book subclasses have none.
    expect(getSubclassFeatureDamage("hunter", [FEY_REINFORCED])).toEqual([]);
  });
});

describe("a companion summoned with Summon Fey", () => {
  const fable = () => ({
    name: "Fable",
    portraitUrl: "fable.png",
    armorClass: 15,
    speed: 40,
    hitPoints: { current: 30, max: 30 },
    abilityScores: { strength: 13, dexterity: 16, constitution: 14, intelligence: 14, wisdom: 11, charisma: 16 },
    attacks: [{ id: "b1", name: "Bite", toHit: 6, damage: "2d6+6", damageType: "Piercing" }],
    noteList: [{ id: "n1", text: "Loves riddles" }],
  });
  const ranger11 = () => ({
    ...pippaLike(),
    level: 11,
    features: [...pippaLike().features, { index: "fr", name: "Fey Reinforcements" }],
    spellcasting: {
      type: "known",
      cantripsKnown: [],
      spellsKnown: [],
      spellSlots: [
        { level: 1, max: 4, current: 4 },
        { level: 2, max: 3, current: 3 },
        { level: 3, max: 3, current: 3 },
        { level: 4, max: 0, current: 0 },
      ],
    },
    resources: [{ id: "fc", name: "Summon Fey (free cast)", max: 1, current: 1, resetOn: "long", freeCastFor: "Summon Fey" }],
    companionMode: "creature",
    companionCreature: fable(),
  });
  const linked = () => applySummonAction(ranger11(), "link", { template: "summonFey" });

  it("works out AC, HP, attacks and damage from the spell level", () => {
    const template = SUMMON_TEMPLATES.summonFey;
    expect(getSummonStats(template, 3, 7)).toMatchObject({
      armorClass: 15, maxHp: 30, attackCount: 1, toHit: 7, damage: "1d6+6", damageType: "Piercing", extraDamage: "1d6", extraDamageType: "Force",
    });
    expect(getSummonStats(template, 4, 7)).toMatchObject({ armorClass: 16, maxHp: 40, attackCount: 2, damage: "1d6+7" });
    expect(getSummonStats(template, 6, 7)).toMatchObject({ armorClass: 18, maxHp: 60, attackCount: 3 });
  });

  it("links without touching the saved companion, and keeps her Bite name", () => {
    const sheet = linked();
    const { summon, ...saved } = sheet.companionCreature;
    expect(saved).toEqual(fable());
    expect(summon).toMatchObject({ template: "summonFey", active: false, attackName: "Bite" });
    expect(isSummonPresent(sheet)).toBe(false);
    const info = getSummonInfo(sheet, 7);
    expect(info.present).toBe(false);
    expect(info.attackName).toBe("Bite");
    expect(info.canSkipConcentration).toBe(true);
    // Ordinary companions get no summon info.
    expect(getSummonInfo(ranger11(), 7)).toBeNull();
  });

  it("casts with the free cast at level 3 and concentration, using no slot", () => {
    const sheet = applySummonAction(linked(), "cast", { payWith: "free", mood: "mirthful", concentration: true });
    expect(isSummonPresent(sheet)).toBe(true);
    expect(sheet.resources[0].current).toBe(0);
    expect(sheet.spellcasting.spellSlots.find((slot) => slot.level === 3).current).toBe(3);
    expect(sheet.concentration).toEqual({ spell: "Summon Fey" });
    expect(sheet.companionCreature.summon).toMatchObject({ slotLevel: 3, mood: "mirthful", concentration: true, hitPoints: { current: 30, max: 30 } });
    expect(getSummonInfo(sheet, 7).mood.name).toBe("Mirthful");
    // No free cast left: a second free cast does nothing.
    const dismissed = applySummonAction(sheet, "dismiss");
    expect(applySummonAction(dismissed, "cast", { payWith: "free" })).toBe(dismissed);
  });

  it("casts with a slot, tracked apart from the free cast, and without concentration for 1 minute", () => {
    const sheet = applySummonAction(linked(), "cast", { payWith: "slot", slotLevel: 3, mood: "tricksy", concentration: false });
    expect(sheet.resources[0].current).toBe(1);
    expect(sheet.spellcasting.spellSlots.find((slot) => slot.level === 3).current).toBe(2);
    expect(sheet.concentration ?? null).toBeNull();
    expect(sheet.companionCreature.summon).toMatchObject({ concentration: false, rounds: 10 });
    // Ten of her turns later it's gone.
    const later = tickSummonRounds(sheet, 4);
    expect(later.ended).toBe(false);
    expect(later.sheet.companionCreature.summon.rounds).toBe(6);
    const end = tickSummonRounds(later.sheet, 6);
    expect(end.ended).toBe(true);
    expect(isSummonPresent(end.sheet)).toBe(false);
  });

  it("needs concentration when the character has no feature that skips it", () => {
    const base = linked();
    base.features = base.features.filter((feature) => feature.name !== "Fey Reinforcements");
    const sheet = applySummonAction(base, "cast", { payWith: "slot", slotLevel: 3, concentration: false });
    expect(sheet.companionCreature.summon.concentration).toBe(true);
    expect(sheet.concentration).toEqual({ spell: "Summon Fey" });
  });

  it("ends when concentration breaks, at 0 HP, or when dismissed", () => {
    const cast = applySummonAction(linked(), "cast", { payWith: "free" });
    // Concentration dropped some other way (a failed save).
    const broken = withSummonEnded({ ...cast, concentration: null });
    expect(broken.companionCreature.summon.active).toBe(false);
    // Damage down to 0.
    const hurt = applySummonAction(cast, "hp", { value: 12 });
    expect(hurt.companionCreature.summon.hitPoints).toEqual({ current: 12, max: 30 });
    expect(applySummonAction(hurt, "hp", { value: "" })).toBe(hurt);
    const down = applySummonAction(hurt, "hp", { value: 0 });
    expect(isSummonPresent(down)).toBe(false);
    expect(down.concentration).toBeNull();
    // Dismissed: concentration on it ends, other concentration is left alone.
    expect(applySummonAction(cast, "dismiss").concentration).toBeNull();
    const notSummoned = { ...linked(), concentration: { spell: "Hunter's Mark" } };
    expect(applySummonAction(notSummoned, "dismiss").concentration).toEqual({ spell: "Hunter's Mark" });
  });

  it("takes a summon's HP from the fight, and ends it at 0", () => {
    const cast = applySummonAction(linked(), "cast", { payWith: "free" });
    const fey = getCompanions(cast)[0];
    const hurt = withCompanionCurrentHp(cast, fey, 12);
    expect(hurt.companionCreature.summon.hitPoints).toEqual({ current: 12, max: 30 });
    expect(withCompanionCurrentHp(hurt, getCompanions(hurt)[0], 12)).toBe(hurt);
    expect(isSummonPresent(withCompanionCurrentHp(hurt, getCompanions(hurt)[0], 0))).toBe(false);
    // Not summoned right now: nothing to change.
    expect(withCompanionCurrentHp(linked(), getCompanions(linked())[0], 5)).toEqual(linked());
  });

  it("ends other concentration when cast with concentration", () => {
    const sheet = { ...linked(), concentration: { spell: "Hunter's Mark" } };
    expect(getSummonInfo(sheet, 7).otherConcentration).toBe("Hunter's Mark");
    expect(applySummonAction(sheet, "cast", { payWith: "free" }).concentration).toEqual({ spell: "Summon Fey" });
  });

  it("isn't healed or brought back by a long rest, but an ordinary companion still is", () => {
    const cast = applySummonAction(linked(), "cast", { payWith: "free" });
    const rested = applyRest(cast, "long");
    expect(isSummonPresent(rested)).toBe(false);
    expect(rested.concentration).toBeNull();
    expect(rested.resources[0].current).toBe(1);
    // An inactive summon stays inactive.
    expect(isSummonPresent(applyRest(linked(), "long"))).toBe(false);
    // Her saved numbers are left alone.
    expect(rested.companionCreature.hitPoints).toEqual({ current: 30, max: 30 });

    const wolf = { ...ranger11(), companionCreature: { ...fable(), hitPoints: { current: 3, max: 30 } } };
    expect(applyRest(wolf, "long").companionCreature.hitPoints.current).toBe(30);
  });

  it("shows on the party strip only while summoned, with the spell's numbers", () => {
    expect(toCompanionRow(linked())).toBeNull();
    const cast = applySummonAction(linked(), "cast", { payWith: "slot", slotLevel: 3 });
    expect(toCompanionRow(cast)).toMatchObject({ name: "Fable", hp: { current: 30, max: 30 }, armorClass: 15 });
    expect(toCompanionRow(ranger11())).toMatchObject({ name: "Fable", armorClass: 15 });
  });

  it("scales AC, HP, attacks and piercing damage at every slot level, with force always 1d6", () => {
    const rows = [3, 4, 5, 6, 7, 8, 9].map((level) => {
      const stats = getSummonStats(SUMMON_TEMPLATES.summonFey, level, 7);
      return [level, stats.armorClass, stats.maxHp, stats.attackCount, stats.toHit, stats.damage, stats.extraDamage];
    });
    expect(rows).toEqual([
      [3, 15, 30, 1, 7, "1d6+6", "1d6"],
      [4, 16, 40, 2, 7, "1d6+7", "1d6"],
      [5, 17, 50, 2, 7, "1d6+8", "1d6"],
      [6, 18, 60, 3, 7, "1d6+9", "1d6"],
      [7, 19, 70, 3, 7, "1d6+10", "1d6"],
      [8, 20, 80, 4, 7, "1d6+11", "1d6"],
      [9, 21, 90, 4, 7, "1d6+12", "1d6"],
    ]);
    // Below the spell's level isn't possible; it counts as level 3.
    expect(getSummonStats(SUMMON_TEMPLATES.summonFey, 1, 7).level).toBe(3);
  });

  it("uses the cast's own level: a slot at its level, the free cast always at 3", () => {
    const base = linked();
    base.spellcasting.spellSlots.push({ level: 5, max: 1, current: 1 });
    const slot5 = applySummonAction(base, "cast", { payWith: "slot", slotLevel: 5 });
    expect(slot5.companionCreature.summon).toMatchObject({ slotLevel: 5, hitPoints: { current: 50, max: 50 } });
    expect(getSummonInfo(slot5, 7).stats).toMatchObject({ armorClass: 17, attackCount: 2, damage: "1d6+8" });
    const free = applySummonAction(base, "cast", { payWith: "free", slotLevel: 5 });
    expect(free.companionCreature.summon.slotLevel).toBe(3);
    expect(free.spellcasting.spellSlots.find((item) => item.level === 5).current).toBe(1);
    // No slot of that level left: nothing happens.
    const spent = applySummonAction(slot5, "dismiss");
    expect(applySummonAction(spent, "cast", { payWith: "slot", slotLevel: 5 })).toBe(spent);
  });

  it("follows concentration: present only while it's held on Summon Fey", () => {
    const cast = applySummonAction(linked(), "cast", { payWith: "free" });
    expect(isSummonPresent(cast)).toBe(true);
    // Concentrating on another spell instead (casting it ends this one).
    expect(isSummonPresent({ ...cast, concentration: { spell: "Hunter's Mark" } })).toBe(false);
    // The 1-minute version doesn't care about concentration.
    const minute = applySummonAction(linked(), "cast", { payWith: "slot", slotLevel: 3, concentration: false });
    expect(isSummonPresent({ ...minute, concentration: { spell: "Hunter's Mark" } })).toBe(true);
    // Recasting while she's here starts fresh: full HP, new level, still concentrating.
    const hurt = applySummonAction(cast, "hp", { value: 5 });
    const recast = applySummonAction(hurt, "cast", { payWith: "slot", slotLevel: 3 });
    expect(recast.companionCreature.summon.hitPoints).toEqual({ current: 30, max: 30 });
    expect(recast.concentration).toEqual({ spell: "Summon Fey" });
    expect(isSummonPresent(recast)).toBe(true);
  });

  it("goes back to the saved numbers when unlinked", () => {
    const cast = applySummonAction(linked(), "cast", { payWith: "free" });
    const unlinked = applySummonAction(cast, "unlink");
    expect(unlinked.companionCreature).toEqual(fable());
    expect(unlinked.concentration).toBeNull();
  });
});

describe("inventory categories", () => {
  it("guesses from the SRD first, then from the name, and a picked one always wins", () => {
    expect(getInventoryCategory({ name: "Wisteria's Kiss" }, { weapon_category: "Martial" })).toBe("weapons");
    expect(getInventoryCategory({ name: "Leather Armor" }, { armor_category: "Light" })).toBe("armor");
    expect(getInventoryCategory({ name: "Arrows" }, { gear_category: { index: "ammunition" } })).toBe("consumables");
    expect(getInventoryCategory({ name: "Potion of Healing" })).toBe("consumables");
    expect(getInventoryCategory({ name: "Croissant" })).toBe("consumables");
    expect(getInventoryCategory({ name: "+1 Longsword" })).toBe("weapons");
    expect(getInventoryCategory({ name: "Cloak of Elvenkind" })).toBe("worn");
    expect(getInventoryCategory({ name: "Silver locket" })).toBe("treasure");
    expect(getInventoryCategory({ name: "Rope, hempen (50 feet)" })).toBe("gear");
    expect(getInventoryCategory({ name: "Croissant", category: "treasure" })).toBe("treasure");
    // Junk in the saved field is ignored.
    expect(getInventoryCategory({ name: "Croissant", category: "snacks" })).toBe("consumables");
  });

  it("saves a category only when one is picked", () => {
    expect(createEquipmentItem({ name: "Croissant", quantity: 1 })).not.toHaveProperty("category");
    expect(createEquipmentItem({ name: "Rock", quantity: 1, category: "treasure" }).category).toBe("treasure");
    expect(createEquipmentItem({ name: "Rock", quantity: 1, category: "nope" })).not.toHaveProperty("category");
  });
});

describe("spell details on new spells", () => {
  it("keeps them on a spell added by hand", () => {
    const sheet = { class: { spellcastingType: "known" }, spellcasting: { cantripsKnown: [], spellsKnown: [] } };
    const spellcasting = addManualSpell(sheet, {
      name: "Beast Sense",
      level: "2",
      components: "S",
      facts: { school: "Divination", ritual: true, concentration: true },
    });
    expect(spellcasting.spellsKnown[0]).toMatchObject({ name: "Beast Sense", school: "Divination", ritual: true, concentration: true });
  });

  it("keeps them on a spell learned at level-up", () => {
    const spellcasting = applyLevelUpSpellChoices(
      { type: "known", cantripsKnown: [], spellsKnown: [] },
      { id: "ranger" },
      { spells: [{ index: "silence", name: "Silence", level: 2, components: "V, S", facts: { school: "Illusion", ritual: true } }] },
      5,
    );
    expect(spellcasting.spellsKnown[0]).toMatchObject({ name: "Silence", school: "Illusion", ritual: true, acquiredAtLevel: 5 });
  });
});

// --- Recharging: rests, dawn and by hand ---------------------------------------------
describe("resources that refill at dawn or by hand", () => {
  const sheetWith = (resources, extra = {}) => ({
    resources,
    combat: { hitPoints: { current: 10, max: 10, temporary: 0 }, hitDice: { total: 3, remaining: 3, die: 8 } },
    ...extra,
  });
  const wand = { id: "w", name: "Wand of Conducting", max: 3, current: 0, resetOn: "dawn", regain: "1d3" };
  const staff = { id: "s", name: "Staff of Flowers", max: 10, current: 2, resetOn: "dawn", regain: "1d6+4" };
  const manual = { id: "m", name: "Lucky Coin", max: 2, current: 0, resetOn: "manual" };
  const shortOne = { id: "k", name: "Second Wind", max: 1, current: 0, resetOn: "short" };
  const longOne = { id: "l", name: "Channel Divinity", max: 1, current: 0, resetOn: "long" };
  const older = { id: "o", name: "Old resource", max: 2, current: 0 };

  it("keeps short and long rests working, and never refills dawn or by-hand ones from a rest", () => {
    const all = sheetWith([wand, staff, manual, shortOne, longOne, older]);
    const afterShort = applyRest(all, "short").resources;
    expect(afterShort.map((resource) => resource.current)).toEqual([0, 2, 0, 1, 0, 0]);
    const afterLong = applyRest(all, "long").resources;
    expect(afterLong.map((resource) => resource.current)).toEqual([0, 2, 0, 1, 1, 2]);
  });

  it("reads regain as a number, dice, or blank for all", () => {
    expect(cleanRegain(" 1d6 + 4 ")).toBe("1d6+4");
    expect(cleanRegain("3")).toBe("3");
    expect(cleanRegain("lots")).toBe("");
    vi.spyOn(Math, "random").mockReturnValue(0.5); // d3 -> 2, d6 -> 4
    expect(rollRegain(wand)).toEqual({ amount: 2, text: "1d3 [2] = 2" });
    expect(rollRegain(staff)).toEqual({ amount: 8, text: "1d6 [4]+4 = 8" });
    expect(rollRegain({ ...wand, regain: "" })).toEqual({ amount: 3, text: "all" });
    vi.restoreAllMocks();
  });

  it("regains dawn charges on New dawn, never past the maximum, and leaves the rest alone", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99); // d3 -> 3, d6 -> 6
    const { sheet, results } = applyDawn(sheetWith([wand, { ...staff, current: 5 }, manual, longOne]));
    expect(sheet.resources.map((resource) => resource.current)).toEqual([3, 10, 0, 0]);
    expect(results.map((result) => [result.name, result.gained])).toEqual([
      ["Wand of Conducting", 3],
      ["Staff of Flowers", 5],
    ]);
    expect(sheet.day).toBe(2);
    vi.restoreAllMocks();
  });

  it("undoes an accidental dawn exactly once", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const start = sheetWith([wand, staff], { day: 4 });
    const { sheet } = applyDawn(start);
    const undone = undoDawn(sheet);
    expect(undone.resources.map((resource) => resource.current)).toEqual([0, 2]);
    expect(undone.day).toBe(4);
    expect(undoDawn(undone)).toBe(undone);
    vi.restoreAllMocks();
  });

  it("does nothing at dawn when nothing refills at dawn", () => {
    const start = sheetWith([shortOne, longOne]);
    expect(applyDawn(start)).toEqual({ sheet: start, results: [] });
  });

  it("describes when each one refills", () => {
    expect([wand, { ...wand, regain: "" }, manual, shortOne, longOne, older].map(describeReset)).toEqual([
      "Dawn (+1d3)",
      "Dawn (+all)",
      "By hand",
      "Short Rest",
      "Long Rest",
      "Long Rest",
    ]);
    expect(createResource({ name: "x", max: 2, resetOn: "weekly" }).resetOn).toBe("long");
  });
});

// --- An item's charges are one shared resource -----------------------------------------
describe("inventory items with charges", () => {
  const item = { index: "i1", name: "Wand of Conducting", quantity: 1 };
  const base = (extra = {}) => ({ equipment: [item], resources: [], attacks: [], ...extra });

  it("makes one resource for an item's charges, shown by both tabs", () => {
    const sheet = setItemCharges(base(), item, { max: "3", resetOn: "dawn", regain: "1d3" });
    expect(sheet.resources).toHaveLength(1);
    expect(sheet.resources[0]).toMatchObject({ name: "Wand of Conducting", max: 3, current: 3, resetOn: "dawn", regain: "1d3", itemIndex: "i1" });
    expect(itemChargesFor(sheet, item)).toBe(sheet.resources[0]);
    // Spending a charge anywhere changes that same resource.
    const spent = { ...sheet, resources: setResourceCurrent(sheet.resources, sheet.resources[0].id, 1) };
    expect(itemChargesFor(spent, item).current).toBe(1);
  });

  it("keeps charges left when its settings change, and follows a rename", () => {
    let sheet = setItemCharges(base(), item, { max: 10, resetOn: "dawn", regain: "1d6+4" });
    sheet = { ...sheet, resources: setResourceCurrent(sheet.resources, sheet.resources[0].id, 4) };
    const renamed = { ...item, name: "Staff of Flowers" };
    sheet = setItemCharges(sheet, renamed, { max: 10, resetOn: "manual", regain: "" }, item);
    expect(sheet.resources).toHaveLength(1);
    expect(sheet.resources[0]).toMatchObject({ name: "Staff of Flowers", current: 4, resetOn: "manual" });
    expect(sheet.resources[0].regain).toBeUndefined();
    sheet = setItemCharges(sheet, renamed, { max: 3, resetOn: "dawn" });
    expect(sheet.resources[0].current).toBe(3);
  });

  it("takes over an existing resource without losing charges used", () => {
    const old = { id: "r1", name: "Wand charges", max: 3, current: 1, resetOn: "long" };
    const sheet = setItemCharges(base({ resources: [old] }), item, { linkResourceId: "r1" });
    expect(sheet.resources).toEqual([{ ...old, itemIndex: "i1" }]);
    expect(unlinkedResources(sheet)).toEqual([]);
  });

  it("never deletes the resource: clearing charges or removing the item unlinks it", () => {
    const linked = setItemCharges(base(), item, { max: 3, resetOn: "dawn" });
    const cleared = setItemCharges(linked, item, { max: "" });
    expect(cleared.resources).toHaveLength(1);
    expect(cleared.resources[0].itemIndex).toBeUndefined();
    const removed = removeEquipmentKeepingAttacks(linked, "i1");
    expect(removed.equipment).toEqual([]);
    expect(removed.resources).toHaveLength(1);
    expect(removed.resources[0].itemIndex).toBeUndefined();
  });

  it("leaves items without charges, and sheets without resources, as they were", () => {
    const plain = base();
    expect(setItemCharges(plain, item, { max: 0 })).toBe(plain);
    expect(itemChargesFor(plain, item)).toBeNull();
    expect(removeEquipmentKeepingAttacks({ equipment: [item] }, "i1")).toEqual({ equipment: [] });
  });
});

// --- Requiring attunement isn't being attuned -----------------------------------------
describe("attunement details", () => {
  it("keeps 'requires attunement' separate from being attuned, and never attunes on adding", () => {
    const added = { ...createEquipmentItem({ name: "Cloak of Protection", quantity: 1, description: "Wondrous item, uncommon (requires attunement)" }), ...cleanMagicDetails({ rarity: "Uncommon", itemType: "Wondrous item", requiresAttunement: true, attunementBy: "a ranger" }) };
    expect(added.attuned).toBe(false);
    expect(added).toMatchObject({ rarity: "Uncommon", requiresAttunement: true, attunementBy: "a ranger" });
    expect(getAttunedCount([added])).toBe(0);
    expect(describeMagicItem(added)).toBe("Uncommon wondrous item · Requires attunement by a ranger");
  });

  it("adds nothing to a plain item", () => {
    const details = cleanMagicDetails({});
    expect(Object.values(details).every((value) => value === undefined)).toBe(true);
    expect(describeMagicItem({ name: "Rope" })).toBe("");
    // "By" only counts when attunement is required; unknown rarities are dropped.
    expect(cleanMagicDetails({ attunementBy: "a druid", rarity: "Mythic" })).toMatchObject({ attunementBy: undefined, rarity: undefined });
  });
});

// --- An item's own save DC and spell attack ---------------------------------------
describe("items with their own save DC and spell attack", () => {
  const mine = { saveDc: 15, spellAttack: 7 };

  it("saves a fixed number, 'use mine', or nothing", () => {
    expect(cleanMagicDetails({ saveDcMode: "fixed", saveDcValue: "15", attackMode: "mine" })).toMatchObject({ saveDc: 15, spellAttack: "mine" });
    expect(cleanMagicDetails({ saveDcMode: "fixed", saveDcValue: "" })).toMatchObject({ saveDc: undefined });
    expect(cleanMagicDetails({ saveDcMode: "fixed", saveDcValue: "99", attackMode: "fixed", attackValue: "-9" })).toMatchObject({ saveDc: 30, spellAttack: -5 });
    expect(cleanMagicDetails({ saveDcMode: "", saveDcValue: "15" })).toMatchObject({ saveDc: undefined, spellAttack: undefined });
  });

  it("works out 'use mine' from the character, live, and fixed ones as typed", () => {
    expect(itemSpellNumbers({ saveDc: 13, spellAttack: 5 }, mine)).toEqual({ saveDc: 13, spellAttack: 5 });
    expect(itemSpellNumbers({ saveDc: "mine", spellAttack: "mine" }, mine)).toEqual({ saveDc: 15, spellAttack: 7 });
    // A level-up raises the character's numbers, and a "use mine" item follows.
    expect(itemSpellNumbers({ saveDc: "mine" }, { saveDc: 16, spellAttack: 8 }).saveDc).toBe(16);
  });

  it("shows nothing made-up when the character doesn't cast spells, and leaves plain items alone", () => {
    expect(itemSpellNumbers({ saveDc: "mine", spellAttack: 4 }, null)).toEqual({ saveDc: null, spellAttack: 4 });
    expect(itemSpellNumbers({ name: "Rope" }, mine)).toEqual({ saveDc: null, spellAttack: null });
  });
});

// --- Several companions ---------------------------------------------------------------
describe("several companions", () => {
  const pet = (id, name, extra = {}) => ({
    id,
    name,
    armorClass: 12,
    speed: 40,
    hitPoints: { current: 5, max: 20 },
    abilityScores: {},
    attacks: [{ id: `${id}-bite`, name: "Bite", toHit: 4, damage: "1d6+2", damageType: "Piercing" }],
    ...extra,
  });
  const ranger = (extra = {}) => ({
    name: "QA Ranger",
    level: 11,
    class: { id: "ranger", subclass: { name: "Fey Wanderer" } },
    abilityScores: { wisdom: 14 },
    features: [{ index: "fr", name: "Fey Reinforcements" }],
    spellcasting: {
      type: "known",
      cantripsKnown: [],
      spellsKnown: [],
      spellSlots: [
        { level: 1, max: 4, current: 4 },
        { level: 2, max: 3, current: 3 },
        { level: 3, max: 3, current: 3 },
      ],
    },
    resources: [{ id: "fc", name: "Summon Fey (free cast)", max: 1, current: 1, resetOn: "long", freeCastFor: "Summon Fey" }],
    combat: { hitPoints: { current: 50, max: 90, temporary: 0 }, hitDice: { total: 11, remaining: 5, die: 10 } },
    concentration: null,
    ...extra,
  });
  // Two Summon Fey companions ready to cast, and a horse.
  const withThree = () =>
    saveCompanions(ranger(), [
      pet("horse", "Ash"),
      { ...pet("fey1", "Spritey"), summon: undefined },
      { ...pet("fey2", "Thistle"), summon: undefined },
    ]);
  const link = (sheet, id) => updateCompanion(sheet, id, (view) => applySummonAction(view, "link", { template: "summonFey" }));
  const cast = (sheet, id, payload) => updateCompanion(sheet, id, (view) => applySummonAction(view, "cast", payload));
  const present = (sheet, id) => isSummonPresent(companionView(sheet, getCompanions(sheet).find((c) => c.id === id)));

  it("reads an older sheet's single companion as the first of the list, losing nothing", () => {
    const old = ranger({ companionMode: "creature", companionCreature: pet(undefined, "Ash") });
    const [first] = getCompanions(old);
    expect(first).toMatchObject({ id: "companion-1", name: "Ash", attacks: [expect.objectContaining({ name: "Bite" })] });
    expect(getCompanions(ranger())).toEqual([]);
    expect(getCompanions(ranger({ companionMode: "text", companionCreature: pet("x", "Hidden") }))).toEqual([]);
  });

  it("takes a companion's HP from the fight, within its max, and leaves the sheet alone when it matches", () => {
    let sheet = addCompanion(addCompanion(ranger()), { name: "  Ash  ", hitPoints: { current: 20, max: 20 } });
    const ash = getCompanions(sheet)[1];
    expect(companionFightName(ash)).toBe("Ash");
    expect(companionFightName({ name: " " })).toBe("Companion");
    sheet = withCompanionCurrentHp(sheet, ash, 13);
    expect(getCompanions(sheet)[1].hitPoints).toEqual({ current: 13, max: 20 });
    expect(getCompanions(sheet)[0].hitPoints).toEqual(getCompanions(addCompanion(ranger()))[0].hitPoints);
    expect(withCompanionCurrentHp(sheet, getCompanions(sheet)[1], 13)).toBe(sheet);
    expect(getCompanions(withCompanionCurrentHp(sheet, getCompanions(sheet)[1], 99))[1].hitPoints.current).toBe(20);
  });

  it("adds and changes each companion on its own, and keeps the first in the old place", () => {
    let sheet = addCompanion(addCompanion(ranger()));
    expect(getCompanions(sheet)).toHaveLength(2);
    const [a, b] = getCompanions(sheet);
    expect(a.id).not.toBe(b.id);
    sheet = updateCompanion(sheet, b.id, (view) => ({ ...view, companionCreature: { ...view.companionCreature, name: "Second" } }));
    expect(getCompanions(sheet).map((c) => c.name)).toEqual(["", "Second"]);
    expect(sheet.companionCreature.id).toBe(a.id);
    expect(sheet.companionMode).toBe("creature");
  });

  it("removes one companion and keeps the others; removing the last clears the old field", () => {
    let sheet = withThree();
    sheet = removeCompanion(sheet, "fey1");
    expect(getCompanions(sheet).map((c) => c.name)).toEqual(["Ash", "Thistle"]);
    sheet = removeCompanion(removeCompanion(sheet, "horse"), "fey2");
    expect(getCompanions(sheet)).toEqual([]);
    expect(sheet.companionCreature).toBeUndefined();
  });

  it("lets two Summon Feys be out at once: one on concentration, one without", () => {
    let sheet = link(link(withThree(), "fey1"), "fey2");
    sheet = cast(sheet, "fey1", { payWith: "slot", slotLevel: 3, concentration: true });
    expect(sheet.concentration).toEqual({ spell: "Summon Fey", companionId: "fey1" });
    // Fey Reinforcements: the second without concentration, for a minute.
    sheet = cast(sheet, "fey2", { payWith: "free", concentration: false });
    expect(present(sheet, "fey1")).toBe(true);
    expect(present(sheet, "fey2")).toBe(true);
    expect(sheet.concentration).toEqual({ spell: "Summon Fey", companionId: "fey1" });
  });

  it("ends only the summon that needed the concentration when it's dropped", () => {
    let sheet = link(link(withThree(), "fey1"), "fey2");
    sheet = cast(sheet, "fey1", { payWith: "slot", slotLevel: 3, concentration: true });
    sheet = cast(sheet, "fey2", { payWith: "free", concentration: false });
    sheet = withSummonEnded({ ...sheet, concentration: null });
    expect(present(sheet, "fey1")).toBe(false);
    expect(present(sheet, "fey2")).toBe(true);
  });

  it("casting a second summon with concentration ends the first one's", () => {
    let sheet = link(link(withThree(), "fey1"), "fey2");
    sheet = cast(sheet, "fey1", { payWith: "slot", slotLevel: 3, concentration: true });
    sheet = cast(sheet, "fey2", { payWith: "slot", slotLevel: 3, concentration: true });
    sheet = withSummonEnded(sheet);
    expect(sheet.concentration).toEqual({ spell: "Summon Fey", companionId: "fey2" });
    expect(present(sheet, "fey1")).toBe(false);
    expect(present(sheet, "fey2")).toBe(true);
  });

  it("counts down each 1-minute summon and says which spells ran out", () => {
    let sheet = link(withThree(), "fey2");
    sheet = cast(sheet, "fey2", { payWith: "free", concentration: false });
    const { sheet: ticked, ended, endedSpells } = tickSummonRounds(sheet, 100);
    expect(ended).toBe(true);
    expect(endedSpells).toEqual(["Summon Fey"]);
    expect(present(ticked, "fey2")).toBe(false);
  });

  it("heals every ordinary companion on a long rest and ends every summon", () => {
    let sheet = link(withThree(), "fey1");
    sheet = cast(sheet, "fey1", { payWith: "slot", slotLevel: 3, concentration: true });
    const rested = applyRest(sheet, "long");
    const [horse, fey1, fey2] = getCompanions(rested);
    expect(horse.hitPoints.current).toBe(20);
    expect(fey2.hitPoints.current).toBe(20);
    expect(fey1.summon.active).toBe(false);
    expect(rested.concentration).toBeNull();
  });

  it("removing a summoned companion ends its summon and its concentration", () => {
    let sheet = link(withThree(), "fey1");
    sheet = cast(sheet, "fey1", { payWith: "slot", slotLevel: 3, concentration: true });
    const removed = removeCompanion(sheet, "fey1");
    expect(removed.concentration).toBeNull();
    expect(getCompanions(removed).map((c) => c.id)).toEqual(["horse", "fey2"]);
  });

  it("puts every companion in the party strip (a summon only while it's up)", () => {
    let sheet = link(withThree(), "fey1");
    expect(toCompanionRows(sheet).map((row) => row.name)).toEqual(["Ash", "Thistle"]);
    sheet = cast(sheet, "fey1", { payWith: "slot", slotLevel: 3, concentration: true });
    expect(toCompanionRows(sheet).map((row) => row.name)).toEqual(["Ash", "Spritey", "Thistle"]);
    // The party strip's server data before its update: only the old field.
    const oldData = { companionMode: "creature", companionCreature: sheet.companionCreature, concentration: sheet.concentration };
    expect(toCompanionRows(oldData).map((row) => row.name)).toEqual(["Ash"]);
  });
});

describe("item spell bonuses", () => {
  const caster = (equipment) => ({
    level: 5,
    class: { spellcastingAbility: "wisdom" },
    abilityScores: { wisdom: 16 },
    equipment,
  });
  const sickle = { name: "Moon Sickle", requiresAttunement: true, attuned: true, spellDcBonus: 1, spellAttackBonus: 1 };

  it("counts an attuned item in the save DC and spell attack", () => {
    // 8 + 3 proficiency + 3 Wisdom = 14, then +1 from the sickle.
    expect(getSpellNumbers(caster([sickle]))).toMatchObject({ saveDc: 15, spellAttack: 7 });
  });

  it("skips an item that needs attunement but isn't attuned", () => {
    expect(getSpellNumbers(caster([{ ...sickle, attuned: false }]))).toMatchObject({ saveDc: 14, spellAttack: 6 });
  });

  it("counts items that need no attunement and adds several together", () => {
    const rod = { name: "Rod", spellAttackBonus: 2 };
    const bonuses = getItemSpellBonuses(caster([sickle, rod, { name: "Rope" }]));
    expect(bonuses).toMatchObject({ dc: 1, attack: 3 });
    expect(bonuses.sources.map((source) => source.name)).toEqual(["Moon Sickle", "Rod"]);
  });

  it("returns nothing for a character who can't cast", () => {
    expect(getSpellNumbers({ class: {}, abilityScores: {} })).toBeNull();
  });

  it("keeps item editor bonuses between +1 and +5", () => {
    const details = cleanMagicDetails({ spellDcBonus: "2", spellAttackBonus: "9" });
    expect(details.spellDcBonus).toBe(2);
    expect(details.spellAttackBonus).toBe(5); // capped at +5
  });
});

describe("the DM's summary card counts item spell bonuses", () => {
  it("shows the save DC and spell attack with an attuned Moon Sickle", async () => {
    const { createElement } = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { default: CharacterSummaryCard } = await import("../components/CharacterSummaryCard/CharacterSummaryCard");
    const sheet = {
      name: "Test Druid",
      level: 5,
      class: { name: "Druid", spellcastingAbility: "wisdom" },
      abilityScores: { wisdom: 16 },
      equipment: [{ name: "Moon Sickle", requiresAttunement: true, attuned: true, spellDcBonus: 1, spellAttackBonus: 1 }],
    };
    const html = renderToStaticMarkup(createElement(CharacterSummaryCard, { sheet, playerName: "Sam" }));
    expect(html).toContain("Spell save DC <b>15</b>");
    expect(html).toContain("Spell attack <b>+7</b>");
  });
});
