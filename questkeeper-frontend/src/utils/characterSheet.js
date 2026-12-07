import { afterLongRest } from "./conditions";
export const ABILITY_SCORES = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
];

export const SKILLS = [
  { index: "acrobatics", name: "Acrobatics", ability: "dexterity" },
  { index: "animal-handling", name: "Animal Handling", ability: "wisdom" },
  { index: "arcana", name: "Arcana", ability: "intelligence" },
  { index: "athletics", name: "Athletics", ability: "strength" },
  { index: "deception", name: "Deception", ability: "charisma" },
  { index: "history", name: "History", ability: "intelligence" },
  { index: "insight", name: "Insight", ability: "wisdom" },
  { index: "intimidation", name: "Intimidation", ability: "charisma" },
  { index: "investigation", name: "Investigation", ability: "intelligence" },
  { index: "medicine", name: "Medicine", ability: "wisdom" },
  { index: "nature", name: "Nature", ability: "intelligence" },
  { index: "perception", name: "Perception", ability: "wisdom" },
  { index: "performance", name: "Performance", ability: "charisma" },
  { index: "persuasion", name: "Persuasion", ability: "charisma" },
  { index: "religion", name: "Religion", ability: "intelligence" },
  { index: "sleight-of-hand", name: "Sleight of Hand", ability: "dexterity" },
  { index: "stealth", name: "Stealth", ability: "dexterity" },
  { index: "survival", name: "Survival", ability: "wisdom" },
];

// One-line plain-language examples so new players know what each skill is for.
export const SKILL_DESCRIPTIONS = {
  acrobatics: "Balance, tumble, and stay on your feet on tricky ground.",
  "animal-handling": "Calm, train, or read the mood of animals.",
  arcana: "Know about magic, spells, and magical creatures.",
  athletics: "Climb, jump, swim, and shove or grapple things.",
  deception: "Lie convincingly or disguise the truth.",
  history: "Recall past events, kingdoms, and legends.",
  insight: "Tell when someone is lying or what they really want.",
  intimidation: "Frighten or pressure someone into doing what you want.",
  investigation: "Search for clues and work out how things fit together.",
  medicine: "Stabilize a dying friend or diagnose an illness.",
  nature: "Know about plants, animals, weather, and the wilds.",
  perception: "Notice hidden things, sounds, and danger. Comes up the most.",
  performance: "Sing, act, play music, or tell a story to an audience.",
  persuasion: "Convince people kindly and honestly, or bargain with them.",
  religion: "Know about gods, rites, and holy symbols.",
  "sleight-of-hand": "Pick pockets, palm objects, and do quick tricks.",
  stealth: "Sneak past guards and hide from enemies.",
  survival: "Track, hunt, forage, and find your way outdoors.",
};

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

export function rollAbilityScore() {
  const rolls = [1, 2, 3, 4].map(() => Math.floor(Math.random() * 6) + 1);
  const droppedIndex = rolls.reduce(
    (lowest, roll, index) => (roll < rolls[lowest] ? index : lowest),
    0,
  );
  const total = rolls.reduce(
    (sum, roll, index) => (index === droppedIndex ? sum : sum + roll),
    0,
  );
  return { rolls, droppedIndex, total };
}

export const ABILITY_ABBREVIATIONS = {
  strength: "STR",
  dexterity: "DEX",
  constitution: "CON",
  intelligence: "INT",
  wisdom: "WIS",
  charisma: "CHA",
};

export const ABILITY_LABELS = {
  strength: "Strength",
  dexterity: "Dexterity",
  constitution: "Constitution",
  intelligence: "Intelligence",
  wisdom: "Wisdom",
  charisma: "Charisma",
};

export const ABILITY_DESCRIPTIONS = {
  strength:
    "Physical power. Governs melee attacks, carrying capacity, and forcing your way through things.",
  dexterity:
    "Agility and reflexes. Governs ranged attacks, Armor Class, initiative, and stealth.",
  constitution:
    "Health and stamina. Determines hit points and resistance to poison, disease, and exhaustion.",
  intelligence:
    "Reasoning and memory. Powers Wizard spellcasting and skills like Arcana, History, and Investigation.",
  wisdom:
    "Awareness and intuition. Powers Cleric and Druid spellcasting and skills like Perception and Insight.",
  charisma:
    "Force of personality. Powers Bard, Sorcerer, Warlock, and Paladin spellcasting and skills like Persuasion and Deception.",
};

export const SPELLCASTING_BY_CLASS = {
  bard: { type: "known", ability: "charisma" },
  cleric: { type: "prepared", ability: "wisdom" },
  druid: { type: "prepared", ability: "wisdom" },
  paladin: { type: "prepared", ability: "charisma" },
  ranger: { type: "known", ability: "wisdom" },
  sorcerer: { type: "known", ability: "charisma" },
  warlock: { type: "known", ability: "charisma" },
  wizard: { type: "prepared", ability: "intelligence" },
};

// The level each class picks its subclass. SRD and Open5e subclasses follow
// the same schedule: Cleric/Sorcerer/Warlock at 1 (handled at character
// creation, see CharacterCreationPage), Wizard/Druid at 2, everyone else
// at 3. Verified against each class's actual level-by-level feature data,
// not assumed.
export const SUBCLASS_LEVEL_BY_CLASS = {
  cleric: 1,
  sorcerer: 1,
  warlock: 1,
  wizard: 2,
  druid: 2,
  bard: 3,
  barbarian: 3,
  fighter: 3,
  monk: 3,
  paladin: 3,
  ranger: 3,
  rogue: 3,
};

// --- Class rules ---------------------------------------------------------------
// The SRD classes' rules are looked up by their ID ("wizard"). Homebrew
// classes carry their own on the class itself, so every helper below takes
// either an ID or a class object: a sheet's class snapshot ({ id,
// spellcastingType, casterProgression... }) or a raw class from the API
// ({ index, spellcasting_type, caster_progression... }).

// How a class gets spell slots: "full" (Wizard), "half" (Paladin, from level
// 2), "half-early" (half slots from level 1, like the Artificer), "pact"
// (Warlock) or "none".
const SRD_PROGRESSION = {
  bard: "full",
  cleric: "full",
  druid: "full",
  sorcerer: "full",
  wizard: "full",
  paladin: "half",
  ranger: "half",
  warlock: "pact",
};

export const CASTER_PROGRESSIONS = ["none", "full", "half", "half-early", "pact"];

function classRules(classRef) {
  const isObject = classRef !== null && typeof classRef === "object";
  const id = isObject ? (classRef.id ?? classRef.index) : classRef;
  const pick = (camel, snake, fallback) =>
    (isObject ? (classRef[camel] ?? classRef[snake]) : undefined) ?? fallback;

  const progression = pick("casterProgression", "caster_progression", SRD_PROGRESSION[id] ?? "none");
  return {
    id,
    type: pick("spellcastingType", "spellcasting_type", SPELLCASTING_BY_CLASS[id]?.type ?? null),
    ability: pick("spellcastingAbility", "spellcasting_ability", SPELLCASTING_BY_CLASS[id]?.ability ?? null),
    progression: CASTER_PROGRESSIONS.includes(progression) ? progression : "none",
    subclassLevel: pick("subclassLevel", "subclass_level", SUBCLASS_LEVEL_BY_CLASS[id] ?? null),
  };
}

export function getSubclassLevel(classRef) {
  return classRules(classRef).subclassLevel;
}

// Only High Elf currently grants a choosable free cantrip via a racial
// trait (SRD "High Elf Cantrip") - map subrace id -> trait id so this
// stays easy to extend if another subrace ever needs the same treatment.
export const SUBRACE_CANTRIP_TRAITS = {
  "high-elf": "high-elf-cantrip",
};

// Races whose trait always grants one specific cantrip, so there is nothing
// to choose (Tiefling's Infernal Legacy gives Thaumaturgy).
export const RACE_FIXED_CANTRIPS = {
  tiefling: { index: "thaumaturgy", name: "Thaumaturgy", level: 0 },
};

export function getRaceFixedCantrip(raceId) {
  return RACE_FIXED_CANTRIPS[raceId] ?? null;
}

export function getSubraceCantripTraitId(subraceId) {
  return SUBRACE_CANTRIP_TRAITS[subraceId] ?? null;
}

export function getSpellcastingType(classRef) {
  return classRules(classRef).type;
}

export function getSpellcastingAbility(classRef) {
  return classRules(classRef).ability;
}

export function getStartingSpellCounts(classRef, levelOneSpellcasting) {
  const cantrips = levelOneSpellcasting?.cantrips_known ?? 0;
  const known = levelOneSpellcasting?.spells_known ?? 0;
  if (cantrips === 0 && known === 0) return { cantrips: 0, spells: 0 };

  if (classRules(classRef).id === "wizard") return { cantrips, spells: 6 };
  if (getSpellcastingType(classRef) === "prepared")
    return { cantrips, spells: 0 };

  return { cantrips, spells: known };
}

export function getFeatDescriptionLines(feat) {
  if (Array.isArray(feat.desc)) return feat.desc;
  if (typeof feat.description === "string") return feat.description.split("\n");
  return [];
}

export function buildStartingSpellcasting(
  classRef,
  chosenCantrips,
  chosenSpells,
) {
  const type = getSpellcastingType(classRef);
  if (!type) return null;

  const toEntry = (spell) => ({
    index: spell.index,
    name: spell.name,
    level: spell.level,
    notes: "",
    components: Array.isArray(spell.components) ? spell.components.join(", ") : (spell.components ?? ""),
    // A Wizard's starting spells are the spellbook; they prepare some later.
    ...(keepsSpellbook(classRef) && spell.level > 0 ? { prepared: false } : {}),
  });

  return applySpellSlotProgression(
    {
      type,
      cantripsKnown: chosenCantrips.map(toEntry),
      spellsKnown: chosenSpells.map(toEntry),
    },
    classRef,
    1,
  );
}

// A cantrip that comes from the character's race (Tiefling's Thaumaturgy, a
// High Elf's wizard cantrip). It arrives locked, with where it came from, so
// it can't be swapped or deleted by accident on the sheet.
export function addRacialCantrip(spellcasting, cantrip, grantedBy = "") {
  const base = spellcasting ?? {
    type: "known",
    cantripsKnown: [],
    spellsKnown: [],
  };

  const entry = {
    index: cantrip.index,
    name: cantrip.name,
    level: 0,
    notes: "",
    components: cantrip.components ?? "",
    locked: true,
    grantedBy,
  };

  return { ...base, cantripsKnown: [...base.cantripsKnown, entry] };
}

// The AC the sheet shows: the base number plus any temporary bonus, like the
// +2 from the Haste spell, so the real AC never has to be overwritten.
// "From your race (Tiefling)" for a granted spell, "Locked" for one the
// player locked themselves, or "" when it isn't locked.
export function describeSpellLock(spell) {
  if (!spell?.locked) return "";
  return spell.grantedBy ? `From ${spell.grantedBy}` : "Locked";
}

export function getEffectiveArmorClass(sheet) {
  return (sheet?.combat?.armorClass ?? 10) + (sheet?.acBonus ?? 0);
}

export function getAbilityModifier(score) {
  return Math.floor((score - 10) / 2);
}

// `expertise` doubles the proficiency bonus (Rogue, Bard); `bonus` is any flat
// extra, like Jack of All Trades or a magic item.
export function getSkillModifier(
  score,
  isProficient,
  proficiencyBonus,
  { expertise = false, bonus = 0 } = {},
) {
  const proficiency = isProficient ? proficiencyBonus * (expertise ? 2 : 1) : 0;
  return getAbilityModifier(score) + proficiency + bonus;
}

// A saving throw: ability modifier, plus proficiency, plus any flat extra that
// applies to every save (Paladin's Aura of Protection, Cloak of Protection).
export function getSaveModifier(
  score,
  isProficient,
  proficiencyBonus,
  extraBonus = 0,
) {
  return (
    getAbilityModifier(score) +
    (isProficient ? proficiencyBonus : 0) +
    extraBonus
  );
}

// Death saves, made each turn at 0 HP: { successes, failures }, 0 to 3 each.
export const EMPTY_DEATH_SAVES = { successes: 0, failures: 0 };

// One death save from the d20 alone (no bonus): 10 or more is a success, a 1
// counts as two failures, and a 20 brings you back with 1 HP (and clears the
// marks). Returns the new marks and whether the character gets up.
export function applyDeathSave(deathSaves, natural) {
  const current = { ...EMPTY_DEATH_SAVES, ...deathSaves };
  if (natural === 20) return { deathSaves: { ...EMPTY_DEATH_SAVES }, regainsHp: true };

  const next =
    natural >= 10
      ? { ...current, successes: Math.min(3, current.successes + 1) }
      : { ...current, failures: Math.min(3, current.failures + (natural === 1 ? 2 : 1)) };
  return { deathSaves: next, regainsHp: false };
}

// "stable" after three successes, "dead" after three failures, else null.
export function getDeathSaveOutcome(deathSaves) {
  if ((deathSaves?.failures ?? 0) >= 3) return "dead";
  if ((deathSaves?.successes ?? 0) >= 3) return "stable";
  return null;
}

// The Constitution save to keep concentrating after taking damage: DC 10,
// or half the damage if that's higher.
export function getConcentrationDc(damage) {
  return Math.max(10, Math.floor(damage / 2));
}

export function getSpellSaveDC(abilityScore, proficiencyBonus) {
  return 8 + proficiencyBonus + getAbilityModifier(abilityScore);
}

export function getSpellAttackModifier(abilityScore, proficiencyBonus) {
  return proficiencyBonus + getAbilityModifier(abilityScore);
}

export function formatModifier(mod) {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

export function getProficiencyBonus(level) {
  return Math.ceil(level / 4) + 1;
}

export function applyRaceBonuses(baseScores, race, chosenAbilities = []) {
  const result = { ...baseScores };

  if (race?.abilityScoreIncreases) {
    for (const [ability, bonus] of Object.entries(race.abilityScoreIncreases)) {
      result[ability] = (result[ability] ?? 0) + bonus;
    }
  }

  if (race?.abilityScoreChoice) {
    chosenAbilities.forEach((ability) => {
      const option = race.abilityScoreChoice.options.find(
        (opt) => opt.ability === ability,
      );
      if (option) {
        result[ability] = (result[ability] ?? 0) + option.bonus;
      }
    });
  }

  return result;
}

// A race's ability bonuses as a list of amounts, largest first: a Hill Dwarf
// is [2, 1], a Half-Elf [2, 1, 1] (its +2 plus two +1s of its choice), a
// Human [1, 1, 1, 1, 1, 1].
export function getRaceBonusPattern(race) {
  const fixed = Object.values(race?.abilityScoreIncreases ?? {}).filter(
    (bonus) => bonus > 0,
  );
  const choice = race?.abilityScoreChoice;
  const chosen = choice
    ? Array.from(
        { length: choice.choose },
        () => choice.options[0]?.bonus ?? 1,
      )
    : [];
  return [...fixed, ...chosen].sort((a, b) => b - a);
}

// Players may put their race's bonuses on any abilities (newer rules do this
// by default, and many tables allow it). Pointless for a race that already
// gives +1 to all six, so it isn't offered there.
export function canCustomizeRaceBonuses(race) {
  const pattern = getRaceBonusPattern(race);
  return pattern.length > 0 && pattern.length < ABILITY_SCORES.length;
}

// True once every bonus has its own, different ability.
export function isCustomRaceBonusComplete(pattern, picks = []) {
  const chosen = pattern.map((_, index) => picks[index]).filter(Boolean);
  return (
    chosen.length === pattern.length && new Set(chosen).size === chosen.length
  );
}

// Adds the race's bonus amounts to the abilities the player picked:
// picks[i] receives pattern[i].
export function applyCustomRaceBonuses(baseScores, pattern, picks = []) {
  const result = { ...baseScores };
  pattern.forEach((bonus, index) => {
    const ability = picks[index];
    if (ability) result[ability] = (result[ability] ?? 0) + bonus;
  });
  return result;
}

export function mergeSubrace(race, subrace) {
  if (!subrace) return race;

  const abilityScoreIncreases = { ...race.abilityScoreIncreases };
  for (const [ability, bonus] of Object.entries(
    subrace.abilityScoreIncreases,
  )) {
    abilityScoreIncreases[ability] =
      (abilityScoreIncreases[ability] ?? 0) + bonus;
  }

  return {
    ...race,
    name: subrace.name,
    subrace: { id: subrace.id, name: subrace.name },
    abilityScoreIncreases,
    abilityScoreChoice: mergeAbilityScoreChoices(
      race.abilityScoreChoice,
      subrace.abilityScoreChoice,
    ),
    traits: [...(race.traits ?? []), ...(subrace.traits ?? [])],
  };
}

// Some Open5e subraces add their own "pick an ability" (Delver: STR or DEX).
// When race and subrace offer the same kind of pick (Gearforged's two +1s
// plus Human Chassis's one), they add up to one bigger pick.
function mergeAbilityScoreChoices(raceChoice, subraceChoice) {
  if (!subraceChoice) return raceChoice ?? null;
  if (!raceChoice) return subraceChoice;

  const sameOptions = (choice) =>
    choice.options.map((option) => `${option.ability}+${option.bonus}`).join();
  if (sameOptions(raceChoice) === sameOptions(subraceChoice)) {
    return {
      ...raceChoice,
      choose: raceChoice.choose + subraceChoice.choose,
    };
  }

  // No current race/subrace pair hits this; the subrace's pick wins.
  return subraceChoice;
}

export function getStartingHitPoints(hitDie, conModifier) {
  return Math.max(1, hitDie + conModifier);
}

export function getStartingArmorClass(dexModifier) {
  return 10 + dexModifier;
}

// --- Starting gear: what a new character's equipment does for them ----------

// AC from the armor and shield a character starts with. Body armor replaces
// 10 + Dex; a shield adds its bonus; Barbarians and Monks use their own
// unarmored formulas when they wear nothing.
// The Fighting Styles on the sheet that change numbers QuestKeeper works out:
// "Fighting Style: Archery" (+2 to hit with ranged weapons) and "Fighting
// Style: Defense" (+1 AC while wearing armor), from the feature names. Other
// styles (and typed-in book ones) change nothing here.
export function getFightingStyles(features = []) {
  return (features ?? []).flatMap((feature) => {
    const match = String(feature?.name ?? "").match(/fighting style:\s*(archery|defense)\b/i);
    return match ? [match[1].toLowerCase()] : [];
  });
}

export function computeStartingArmorClass({ gear = [], scores, classId, fightingStyles = [] }) {
  const mod = (ability) => getAbilityModifier(scores?.[ability] ?? 10);
  const dex = mod("dexterity");

  const bodyArmor = gear.filter((item) =>
    ["Light", "Medium", "Heavy"].includes(item.armor_category),
  );
  const shield = gear.some((item) => item.armor_category === "Shield")
    ? (gear.find((item) => item.armor_category === "Shield").armor_class
        ?.base ?? 2)
    : 0;

  const armorValues = bodyArmor.map((item) => {
    const armorClass = item.armor_class ?? {};
    if (!armorClass.dex_bonus) return armorClass.base ?? 10;
    const cap = armorClass.max_bonus ?? Infinity;
    return (armorClass.base ?? 10) + Math.min(dex, cap);
  });

  // Defense: +1 while wearing armor (a shield alone doesn't count).
  const defense = fightingStyles.includes("defense") ? 1 : 0;
  if (armorValues.length > 0) return Math.max(...armorValues) + shield + defense;

  let unarmored = 10 + dex;
  if (classId === "barbarian") unarmored += mod("constitution");
  if (classId === "monk" && shield === 0) unarmored += mod("wisdom");
  return unarmored + shield;
}

function wordsOf(name) {
  return String(name ?? "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.replace(/s$/, ""))
    .sort()
    .join(" ");
}

// Is the class proficient with this weapon? Matches "Simple Weapons",
// "Martial Weapons", or a named weapon ("Longswords", "Hand crossbows").
export function isProficientWithWeapon(weapon, proficiencyNames = []) {
  const names = proficiencyNames.map((name) => String(name).toLowerCase());
  if (weapon.weapon_category === "Simple" && names.includes("simple weapons"))
    return true;
  if (weapon.weapon_category === "Martial" && names.includes("martial weapons"))
    return true;
  const target = wordsOf(weapon.name);
  return proficiencyNames.some((name) => wordsOf(name) === target);
}

function describeWeaponNotes(weapon, quantity) {
  const parts = [];
  if (quantity > 1) parts.push(`Quantity: ${quantity}`);
  const properties = (weapon.properties ?? [])
    .filter((property) => property.index !== "monk")
    .map((property) => property.name);
  if (properties.length > 0) parts.push(properties.join(", "));
  const range =
    weapon.throw_range ??
    (weapon.weapon_range === "Ranged" ? weapon.range : null);
  if (range?.long) parts.push(`Range ${range.normal}/${range.long} ft`);
  return parts.join(" - ");
}

function formatBonus(value) {
  return value === 0 ? "" : value > 0 ? `+${value}` : String(value);
}

// The numbers behind a weapon attack, so the sheet can both fill them in and
// explain them: to hit = ability modifier + proficiency bonus (if trained)
// + any magic bonus, and damage = the weapon's dice + the same modifier
// + the magic bonus. Melee weapons use STR, ranged use DEX, and finesse
// weapons use whichever is higher.
//
// When the character has no proficiencies listed at all (sheets made before
// creation filled them in), we can't tell whether they're trained, so the
// bonus is left out and proficiencyKnown is false so the hint can say so.
export function getWeaponAttackMath({
  weapon,
  scores,
  proficiencyNames = [],
  proficiencyBonus = 2,
  magicBonus = 0,
  fightingStyles = [],
}) {
  const strengthScore = scores?.strength ?? 10;
  const dexterityScore = scores?.dexterity ?? 10;
  const strength = getAbilityModifier(strengthScore);
  const dexterity = getAbilityModifier(dexterityScore);
  const isFinesse = (weapon.properties ?? []).some(
    (property) => property.index === "finesse",
  );
  const reason =
    weapon.weapon_range === "Ranged"
      ? "ranged"
      : isFinesse
        ? "finesse"
        : "melee";
  const ability =
    reason === "ranged" || (reason === "finesse" && dexterity > strength)
      ? "dexterity"
      : "strength";
  const abilityMod = ability === "dexterity" ? dexterity : strength;
  const proficiencyKnown = proficiencyNames.length > 0;
  const proficient = isProficientWithWeapon(weapon, proficiencyNames);
  const bonus = Number(magicBonus || 0);
  // Archery: +2 to hit with ranged weapons (not damage).
  const styleBonus = reason === "ranged" && fightingStyles.includes("archery") ? 2 : 0;
  const toHit = abilityMod + (proficient ? proficiencyBonus : 0) + bonus + styleBonus;
  const dice = weapon.damage?.damage_dice ?? "";

  return {
    weaponName: weapon.name,
    weaponCategory: weapon.weapon_category,
    reason,
    ability,
    abilityScore: ability === "dexterity" ? dexterityScore : strengthScore,
    abilityMod,
    proficiencyKnown,
    proficient,
    proficiencyBonus,
    magicBonus: bonus,
    styleBonus,
    toHit,
    damage: dice ? `${dice}${formatBonus(abilityMod + bonus)}` : "",
  };
}

function describeRoll(total) {
  return total >= 0
    ? `When you attack, roll a d20 and add ${total}.`
    : `When you attack, roll a d20 and subtract ${-total}.`;
}

// A plain-language breakdown of a weapon's to-hit number, one short line per
// part, pointing at the numbers already on the sheet so a beginner can see
// where each one comes from. Lines are separated by newlines.
export function describeToHitMath(math) {
  const abilityName = ABILITY_LABELS[math.ability];
  const abbreviation = ABILITY_ABBREVIATIONS[math.ability];
  const why =
    math.reason === "ranged"
      ? `${math.weaponName} is a ranged weapon, so it uses ${abilityName}.`
      : math.reason === "finesse"
        ? `${math.weaponName} can use Strength or Dexterity, so it uses your better one.`
        : `${math.weaponName} uses ${abilityName}.`;

  const lines = [
    describeRoll(math.toHit),
    `• ${formatModifier(math.abilityMod)} from your ${abilityName} (the ${formatModifier(math.abilityMod)} under ${abbreviation} ${math.abilityScore} on your sheet). ${why}`,
  ];

  if (math.proficient) {
    lines.push(
      `• ${formatModifier(math.proficiencyBonus)} proficiency bonus, because you're trained with this weapon.`,
    );
  } else if (math.proficiencyKnown) {
    lines.push(
      `• No proficiency bonus: your Proficiencies (Features tab) don't include this weapon.`,
    );
  } else {
    const category = math.weaponCategory
      ? `"${math.weaponCategory} Weapons"`
      : "your weapon proficiencies";
    lines.push(
      `• Not counted yet: your ${formatModifier(math.proficiencyBonus)} proficiency bonus. If your class is trained with this weapon, make it ${formatModifier(math.toHit + math.proficiencyBonus)}. Add ${category} to Proficiencies on the Features tab and the sheet will count it for you.`,
    );
  }

  if (math.magicBonus) {
    lines.push(`• ${formatModifier(math.magicBonus)} because it's magic.`);
  }

  if (math.styleBonus) {
    lines.push(`• ${formatModifier(math.styleBonus)} from your Archery Fighting Style.`);
  }

  lines.push(
    "If the total beats the target's Armor Class (AC), you hit. Change the number if your DM says otherwise.",
  );

  return lines.join("\n");
}

// Shown under To Hit before a known weapon is picked, with this character's
// own numbers.
export function describeToHitBasics({ scores, proficiencyBonus = 2 }) {
  const strength = formatModifier(getAbilityModifier(scores?.strength ?? 10));
  const dexterity = formatModifier(getAbilityModifier(scores?.dexterity ?? 10));

  return [
    "To Hit is what you add to a d20 when you attack. If the total beats the target's Armor Class (AC), you hit.",
    `• Melee weapons add your Strength (${strength}). Ranged weapons add your Dexterity (${dexterity}). Finesse weapons can use either.`,
    `• Add your proficiency bonus (${formatModifier(proficiencyBonus)}) if you're trained with the weapon.`,
    "Pick a weapon from the list and the sheet works this out for you.",
  ].join("\n");
}

// Reads a magic bonus out of a weapon name: "+1 Longsword" or
// "Longsword +2" gives the plain weapon name and the bonus.
export function splitMagicWeaponName(name) {
  const text = String(name ?? "").trim();
  const match = text.match(/(^|\s)\+([1-3])(\s|$)/);
  if (!match) return { baseName: text, magicBonus: 0 };
  return {
    baseName: text.replace(match[0], " ").replace(/\s+/g, " ").trim(),
    magicBonus: Number(match[2]),
  };
}

// The magic bonus saved on an attack in its own field (the editor's "Magic"
// choice), or null when the attack has none saved (older attacks, which
// only had the bonus in their name).
export function savedMagicBonus(attack) {
  const value = attack?.magicBonus;
  if (value === undefined || value === null || value === "") return null;
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 ? number : null;
}

// The SRD weapon an attack is made with, and its magic bonus. The bonus
// saved in its own field wins ("Wisteria's Kiss", a +2 Longbow); without
// one it's read from the name ("+1 Longbow" -> Longbow, +1). A renamed
// weapon says what it is in baseWeapon ("Longbow").
// weapon is null for anything QuestKeeper doesn't know (a homebrew weapon).
export function attackWeaponFor(attack, weaponDetailsFor) {
  const fromName = splitMagicWeaponName(attack?.name);
  const base = String(attack?.baseWeapon ?? "").trim();
  const fromBase = base ? splitMagicWeaponName(base) : null;
  const weapon = weaponDetailsFor(fromBase ? fromBase.baseName : fromName.baseName);
  const isWeapon = Boolean(weapon?.damage?.damage_dice && weapon.weapon_category);
  return {
    weapon: isWeapon ? weapon : null,
    magicBonus: savedMagicBonus(attack) ?? (fromName.magicBonus || fromBase?.magicBonus || 0),
  };
}

// Is this attack made with a magic weapon? A magic bonus (saved or in the
// name) or the editor's "Magic, no bonus" choice (a Flame Tongue).
export function isMagicWeaponAttack(attack) {
  if (attack?.isMagic) return true;
  return attackWeaponFor(attack, () => null).magicBonus > 0;
}

// Does the character have this feat? Feats are kept on the Feats list, and
// older sheets sometimes have them as a feature instead ("Feat: Sharpshooter").
// edition: only count that ruleset's version ("2014" or "2024"). A feat
// picked on level-up remembers its edition; one typed in by hand (or a
// feature) has none and counts as 2014, the app's default ruleset. A
// homebrew feat of the same name never counts: its rules are its own.
export function hasFeat(sheet, featName, { edition = null } = {}) {
  const wanted = String(featName).trim().toLowerCase();
  const nameOf = (entry) =>
    String(entry?.name ?? "")
      .replace(/^feat:\s*/i, "")
      .trim()
      .toLowerCase();
  const editionOf = (entry) => String(entry?.edition ?? "2014");
  return [...(sheet?.feats ?? []), ...(sheet?.features ?? [])].some(
    (entry) => nameOf(entry) === wanted && (!edition || editionOf(entry) === edition),
  );
}

// Weapon attacks are saved as plain numbers (to hit +5, damage 1d8+3), so
// they don't follow the character on their own. When Strength, Dexterity or
// the proficiency bonus changes (an Ability Score Improvement, a new level),
// an attack whose numbers still match what QuestKeeper worked out from the
// old scores is worked out again. One the player typed or changed doesn't
// match, so it's left as it is. weaponDetailsFor(name): the weapon's SRD
// details, or null when it isn't known (then the attack is left alone too).
export function refreshWeaponAttacks(before, after, weaponDetailsFor) {
  if (!before || !after?.attacks?.length) return after;
  const modsOf = (sheet) => [
    getAbilityModifier(sheet.abilityScores?.strength ?? 10),
    getAbilityModifier(sheet.abilityScores?.dexterity ?? 10),
    getProficiencyBonus(sheet.level),
    getFightingStyles(sheet.features).sort().join("+"),
  ].join();
  if (modsOf(before) === modsOf(after)) return after;

  const proficiencyNames = (after.proficiencies ?? []).map((proficiency) => proficiency.name);
  let changed = false;
  const attacks = after.attacks.map((attack) => {
    // Kept as the player has it ("Keep mine" on an Update notice).
    if (attack.manual) return attack;
    const { weapon, magicBonus } = attackWeaponFor(attack, weaponDetailsFor);
    if (!weapon) return attack;

    // Tried both ways, because an inventory weapon can be marked proficient
    // on its own without being in the Proficiencies list.
    for (const names of [proficiencyNames, [...proficiencyNames, weapon.name]]) {
      const math = (sheet) =>
        getWeaponAttackMath({
          weapon,
          scores: sheet.abilityScores,
          proficiencyNames: names,
          proficiencyBonus: getProficiencyBonus(sheet.level),
          magicBonus,
          fightingStyles: getFightingStyles(sheet.features),
        });
      const old = math(before);
      if (Number(attack.toHit) !== old.toHit || attack.damage !== old.damage) continue;
      const fresh = math(after);
      if (fresh.toHit === old.toHit && fresh.damage === old.damage) return attack;
      changed = true;
      return { ...attack, toHit: fresh.toHit, damage: fresh.damage };
    }
    return attack;
  });
  return changed ? { ...after, attacks } : after;
}

// Numbers saved on the sheet that no longer match what QuestKeeper works out
// from its scores, level, gear and Fighting Style, so the sheet can offer to
// update them. Nothing is changed here; the player decides. Older sheets can
// have these from before the numbers followed level-ups. Attacks the player
// chose to keep ("manual") and weapons QuestKeeper doesn't know are skipped.
// workedArmorClass: the AC from worn armor (null when unknown or not on auto).
export function getOutOfDateNumbers(sheet, weaponDetailsFor, workedArmorClass = null) {
  const savedArmorClass = sheet?.combat?.armorClass;
  const armorClass =
    sheet?.acMode === "auto" && workedArmorClass !== null && workedArmorClass !== savedArmorClass
      ? { saved: savedArmorClass, worked: workedArmorClass }
      : null;

  const proficiencyNames = (sheet?.proficiencies ?? []).map((proficiency) => proficiency.name);
  const attacks = (sheet?.attacks ?? []).flatMap((attack) => {
    // Kept by the player, or about to be filled in (fillPendingAttacks).
    if (attack.manual || attack.numbersPending) return [];
    const { weapon, magicBonus } = attackWeaponFor(attack, weaponDetailsFor);
    if (!weapon) return [];
    const mathWith = (names) =>
      getWeaponAttackMath({
        weapon,
        scores: sheet.abilityScores,
        proficiencyNames: names,
        proficiencyBonus: getProficiencyBonus(sheet.level),
        magicBonus,
        fightingStyles: getFightingStyles(sheet.features),
      });
    // Either way counts as current: an inventory weapon can be marked
    // proficient without being in the Proficiencies list.
    const options = [mathWith(proficiencyNames), mathWith([...proficiencyNames, weapon.name])];
    const matches = options.some(
      (math) => math.toHit === Number(attack.toHit) && math.damage === attack.damage,
    );
    if (matches) return [];
    // A magic weapon whose bonus was never saved (typed into to hit and
    // damage by hand, like a +2 longbow with a new name). Its numbers are
    // right, so the notice offers to mark it +N instead of taking the +N off.
    if (savedMagicBonus(attack) === null && magicBonus === 0) {
      for (const bonus of [1, 2, 3]) {
        const asMagic = (names) =>
          getWeaponAttackMath({
            weapon,
            scores: sheet.abilityScores,
            proficiencyNames: names,
            proficiencyBonus: getProficiencyBonus(sheet.level),
            magicBonus: bonus,
            fightingStyles: getFightingStyles(sheet.features),
          });
        const fits = [asMagic(proficiencyNames), asMagic([...proficiencyNames, weapon.name])].some(
          (math) => math.toHit === Number(attack.toHit) && math.damage === attack.damage,
        );
        if (fits) {
          return [
            {
              index: attack.index,
              name: attack.name,
              saved: { toHit: Number(attack.toHit) || 0, damage: attack.damage },
              worked: { toHit: Number(attack.toHit) || 0, damage: attack.damage, magicBonus: bonus },
              magicBonus: bonus,
            },
          ];
        }
      }
    }
    const worked = options[0];
    return [
      {
        index: attack.index,
        name: attack.name,
        saved: { toHit: Number(attack.toHit) || 0, damage: attack.damage },
        worked: { toHit: worked.toHit, damage: worked.damage },
      },
    ];
  });

  // A speed feature (Roving) on the sheet that never added its speed: one
  // switched on before the speed went in the right place. Its speedBonus is
  // missing, where one that did add it (or that the player kept) has one.
  const speedGrants = getOptionalClassFeatures(sheet?.class).flatMap((option) =>
    option.grants.filter((grant) => grant.speed),
  );
  const savedSpeed = Number(sheet?.combat?.speed) || 30;
  const speed = (sheet?.features ?? [])
    .map((feature) => ({ feature, grant: speedGrants.find((grant) => sameName(grant.name, feature.name)) }))
    .filter(({ feature, grant }) => grant && feature.speedBonus === undefined)
    .map(({ feature, grant }) => ({
      featureIndex: feature.index,
      name: feature.name,
      saved: savedSpeed,
      worked: savedSpeed + grant.speed,
      bonus: grant.speed,
    }));

  return {
    armorClass,
    attacks,
    speed,
    initiative: getStaleInitiative(sheet),
    freeCasts: getFreeCastsToSplit(sheet),
  };
}

// An earlier version wrote Roving's speed to an unused top-level "speed"
// field instead of combat.speed; it's dropped so it can't confuse anything.
function withoutStraySpeed(sheet) {
  const copy = { ...sheet };
  delete copy.speed;
  return copy;
}

// Update for those speed features: the speed goes up and each one is marked
// as having added it. keep: the player's number stays (marked as 0 added).
export function applySpeedUpdates(sheet, updates = [], { keep = false } = {}) {
  if (updates.length === 0) return sheet;
  const byIndex = new Map(updates.map((update) => [update.featureIndex, update]));
  const added = keep ? 0 : updates.reduce((total, update) => total + update.bonus, 0);
  return {
    ...withoutStraySpeed(sheet),
    combat: { ...sheet.combat, speed: (Number(sheet.combat?.speed) || 30) + added },
    features: (sheet.features ?? []).map((feature) =>
      byIndex.has(feature.index)
        ? { ...feature, speedBonus: keep ? 0 : byIndex.get(feature.index).bonus }
        : feature,
    ),
  };
}

// Turns the weapons a character starts with into rows for the Actions tab,
// with the to-hit and damage worked out from their ability scores.
export function buildStartingAttacks({
  gear = [],
  scores,
  proficiencyNames = [],
  proficiencyBonus = 2,
  fightingStyles = [],
}) {
  return gear
    .filter((item) => item.damage?.damage_dice && item.weapon_category)
    .map((weapon) => {
      const math = getWeaponAttackMath({
        weapon,
        scores,
        proficiencyNames,
        proficiencyBonus,
        fightingStyles,
      });

      return createAttack({
        name: weapon.name,
        toHit: math.toHit,
        damage: math.damage,
        damageType: weapon.damage.damage_type?.name ?? "",
        notes: describeWeaponNotes(weapon, weapon.quantity ?? 1),
      });
    });
}

// Inventory items that are SRD weapons but aren't on the Actions tab yet, so
// the sheet can offer to turn them into attacks. An attack counts as covering
// a weapon when its name contains the weapon's name, so "Night Terror
// Longsword" covers a plain "Longsword" in the inventory.
export function findInventoryWeapons(
  equipment = [],
  weapons = [],
  attacks = [],
) {
  const weaponsByName = new Map(
    weapons.map((weapon) => [weapon.name.toLowerCase(), weapon]),
  );
  // A renamed weapon ("Wisteria's Kiss", weapon type Longbow) covers its
  // inventory Longbow too, so it isn't offered as a second attack.
  const attackNames = attacks.flatMap((attack) =>
    [attack.name, attack.baseWeapon].filter(Boolean).map((name) => String(name).toLowerCase()),
  );
  const seen = new Set();

  return equipment.flatMap((item) => {
    const name = String(item.name ?? "")
      .trim()
      .toLowerCase();
    const weapon = weaponsByName.get(name);
    if (!weapon || seen.has(name)) return [];
    seen.add(name);
    // Already linked to an attack (shown, or put away): nothing to offer.
    if (attacks.some((attack) => attack.inventoryIndex && attack.inventoryIndex === item.index)) return [];
    if (attackNames.some((attackName) => attackName.includes(name))) return [];
    return [{ item, weapon }];
  });
}

// "Common, Draconic" plus a reminder for any languages the player still has
// to pick (Half-Elf, Acolyte, and so on).
export function buildStartingLanguages({
  raceLanguages = [],
  raceChoices = 0,
  backgroundLanguages = [],
  backgroundChoices = 0,
  backgroundName,
}) {
  // Fixed languages from both race and background (e.g. Thieves' Cant).
  const known = [...raceLanguages, ...backgroundLanguages].map(
    (language) => language.name ?? language,
  );
  const lines = [known.join(", ")].filter(Boolean);
  if (raceChoices > 0) lines.push(`Choose ${raceChoices} more (your race)`);
  if (backgroundChoices > 0) {
    lines.push(
      `Choose ${backgroundChoices} more (${backgroundName ?? "your background"})`,
    );
  }
  return lines.join("\n");
}

// Armor, weapon and tool proficiencies the class grants, as sheet entries.
// Saving throws and skills are shown elsewhere, so they are left out.
export function buildStartingProficiencies(classProficiencies = []) {
  return classProficiencies
    .map((proficiency) => proficiency.name ?? proficiency)
    .filter((name) => !/^saving throw|^skill:/i.test(name))
    .map((name) => ({ index: crypto.randomUUID(), name, description: "" }));
}

export const ABILITY_SCORE_IMPROVEMENT_LEVELS = [4, 8, 12, 16, 19];

// --- How many spells each level brings ------------------------------------------
// The "Spells Known" and "Cantrips Known" columns of the 2014 SRD class tables,
// for levels 1 to 20 (the first number is level 1). These are the same numbers
// the SRD's class level data carries; they're kept here so the level-up can
// work out its steps straight away, without waiting on a lookup.
// Classes that "know" a set number of spells:
const SPELLS_KNOWN_BY_LEVEL = {
  bard: [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22],
  ranger: [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11],
  sorcerer: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15],
  warlock: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
};

// Every class with cantrips. Paladins and Rangers have none.
const CANTRIPS_KNOWN_BY_LEVEL = {
  bard: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
  cleric: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
  druid: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
  sorcerer: [4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6],
  warlock: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
  wizard: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
};

// A Wizard copies two new spells into their spellbook every level.
const WIZARD_SPELLBOOK_SPELLS_PER_LEVEL = 2;

// --- Prepared spells ---------------------------------------------------------
// Wizards, Clerics, Druids and Paladins (and homebrew "prepared" classes) can
// know or reach many spells but have only some ready at a time: class level
// (half for a half-caster like the Paladin) plus the spellcasting ability's
// modifier, at least 1. Cantrips and free bonus spells don't count. A spell
// with no mark counts as prepared, so older sheets look the same as before;
// only an explicit "not prepared" (a Wizard's spellbook spells) is off.
export const isSpellPrepared = (spell) => spell?.prepared !== false;

// The Wizard keeps a spellbook: new spells go in it, not into "prepared".
const keepsSpellbook = (classRef) => classRules(classRef).id === "wizard";

// { limit, ability } for a prepared caster, or null for everyone else.
export function getPreparedLimit(sheet) {
  const rules = classRules(sheet?.class ?? null);
  if (rules.type !== "prepared" || !rules.ability) return null;
  const level = Number(sheet?.level) || 1;
  const base = rules.progression === "half" ? Math.floor(level / 2) : rules.progression === "third" ? Math.floor(level / 3) : level;
  const modifier = getAbilityModifier(Number(sheet?.abilityScores?.[rules.ability]) || 10);
  return { limit: Math.max(1, base + modifier), ability: rules.ability };
}

// Levelled spells that are ready and count toward the limit.
export function countPreparedSpells(spellcasting) {
  return (spellcasting?.spellsKnown ?? []).filter(
    (spell) => countsTowardSpellsKnown(spell) && isSpellPrepared(spell),
  ).length;
}

// Whether a spell on the sheet counts toward the class's spells (or cantrips)
// known. Spells from a race (Tiefling's Thaumaturgy), and ones the player
// ticked "Doesn't count toward spells known" (a Fey Wanderer's Misty Step, a
// Ranger's Primal Awareness spells), are extras on top of the class's number.
export function countsTowardSpellsKnown(spell) {
  return !spell?.bonusSpell && !spell?.grantedBy;
}

// What the spell step of a level-up offers, for any class:
//   cantrips   - how many new cantrips to pick
//   spells     - how many new leveled spells to pick (spellbook spells for a Wizard)
//   canSwap    - whether they may swap one spell they know for another
//   isSpellbook - true for a Wizard (the picks go in the spellbook)
//   isEstimate - true for a homebrew class, which has no spells-known table
//                here, so the one spell offered is a guess the player can skip
// Picks are "the class's number at the new level minus what the sheet already
// counts", so a sheet that is short catches up and one that is over (from an
// older version of the app) isn't pushed further over.
export function getLevelUpSpellPlan(characterClass, spellcasting, targetLevel) {
  const none = { cantrips: 0, spells: 0, canSwap: false, isSpellbook: false, isEstimate: false };
  const { id, type } = classRules(characterClass);
  if (!type) return none;

  const maxSpellLevel = getMaxSpellLevel(characterClass, targetLevel);
  const counted = (list) => (list ?? []).filter(countsTowardSpellsKnown).length;
  const countedCantrips = counted(spellcasting?.cantripsKnown);
  const countedSpells = counted(spellcasting?.spellsKnown);
  const fromTable = (table, have) =>
    table ? Math.max(0, table[Math.min(20, targetLevel) - 1] - have) : 0;

  const cantrips = fromTable(CANTRIPS_KNOWN_BY_LEVEL[id], countedCantrips);

  if (id === "wizard") {
    return {
      ...none,
      cantrips,
      spells: maxSpellLevel > 0 ? WIZARD_SPELLBOOK_SPELLS_PER_LEVEL : 0,
      isSpellbook: true,
    };
  }

  // Clerics, Druids and Paladins prepare from their whole list each day, so
  // there is nothing to "learn" beyond new cantrips.
  if (type !== "known") return { ...none, cantrips };

  const knownTable = SPELLS_KNOWN_BY_LEVEL[id];
  // Homebrew "known" casters: one new spell per level once they have slots.
  const spells = knownTable
    ? fromTable(knownTable, countedSpells)
    : maxSpellLevel > 0
      ? 1
      : 0;

  return {
    ...none,
    cantrips,
    spells,
    // Each level, a known caster may trade one spell they know for another.
    canSwap: maxSpellLevel > 0 && countedSpells > 0,
    isEstimate: !knownTable,
  };
}

// The levels (2 and up) where an SRD class picks a feature option: Fighting
// Style, Expertise, Metamagic, Pact Boon, Eldritch Invocations, or a Ranger's
// extra Favored Enemy and terrain. Kept as a table, like the spells-known
// tables, so the wizard knows how many steps there are before anything loads.
// Level 1 picks are made at creation. Homebrew classes aren't listed, since
// their features don't say what they ask for.
const CLASS_FEATURE_CHOICE_LEVELS = {
  bard: [3, 10],
  paladin: [2],
  ranger: [2, 6, 10, 14],
  rogue: [6],
  sorcerer: [3, 10, 17],
  warlock: [2, 3, 5, 7, 9, 12, 15, 18],
};
// Subclass picks: the Champion's Additional Fighting Style.
const SUBCLASS_FEATURE_CHOICE_LEVELS = {
  champion: [10],
};

// A Ranger's picks at 6, 10 and 14 are Favored Enemy and Natural Explorer
// ones, so they're gone when Tasha's replacements are switched on.
const REPLACEABLE_CHOICE_LEVELS = {
  ranger: { favoredFoe: [6, 14], deftExplorer: [6, 10] },
};

export function hasLevelUpFeatureChoices(characterClass, level, optionalFeatures = null) {
  const replaceable = REPLACEABLE_CHOICE_LEVELS[characterClass?.id];
  if (replaceable) {
    const fromOptions = Object.entries(replaceable).flatMap(([key, levels]) =>
      optionalFeatures?.[key] ? [] : levels,
    );
    const replaceableLevels = new Set(Object.values(replaceable).flat());
    const other = (CLASS_FEATURE_CHOICE_LEVELS[characterClass.id] ?? []).filter(
      (choiceLevel) => !replaceableLevels.has(choiceLevel),
    );
    if (other.includes(level) || fromOptions.includes(level)) return true;
  }
  const classLevels = replaceable ? [] : (CLASS_FEATURE_CHOICE_LEVELS[characterClass?.id] ?? []);
  const subclassLevels = SUBCLASS_FEATURE_CHOICE_LEVELS[characterClass?.subclass?.id] ?? [];
  return classLevels.includes(level) || subclassLevels.includes(level);
}

export function getLevelUpStepKeys(
  targetLevel,
  characterClass,
  spellcasting = null,
  optionalFeatures = null,
) {
  const steps = ["hitPoints"];

  if (getSubclassLevel(characterClass) === targetLevel) {
    steps.push("subclass");
  }

  if (ABILITY_SCORE_IMPROVEMENT_LEVELS.includes(targetLevel)) {
    steps.push("abilityOrFeat");
  }

  // Fighting Style, Expertise and the like come before spells, so a Pact of
  // the Tome or a new Invocation is known when spells are picked.
  if (hasLevelUpFeatureChoices(characterClass, targetLevel, optionalFeatures)) {
    steps.push("features");
  }

  // Only when this level brings a spell choice: a Ranger at 4 has no new
  // spells but may still swap one; a Paladin never learns spells.
  const plan = getLevelUpSpellPlan(characterClass, spellcasting, targetLevel);
  if (plan.cantrips > 0 || plan.spells > 0 || plan.canSwap) {
    steps.push("spells");
  }

  return steps;
}

export function rollDie(sides) {
  return Math.floor(Math.random() * sides) + 1;
}

export function rollD20(mode = "normal") {
  if (mode === "normal") {
    const roll = rollDie(20);
    return { rolls: [roll], result: roll };
  }

  const rolls = [rollDie(20), rollDie(20)];
  const result = mode === "advantage" ? Math.max(...rolls) : Math.min(...rolls);
  return { rolls, result };
}

export function getAverageHitDieValue(die) {
  return Math.floor(die / 2) + 1;
}

// An Ability Score Improvement can't raise a score above 20.
export const MAX_ABILITY_SCORE = 20;

// Whether an ability can take this much of an increase without passing 20.
export function canIncreaseAbility(score, amount) {
  return (score ?? 0) + amount <= MAX_ABILITY_SCORE;
}

export function applyAbilityScoreChoice(abilityScores, choice) {
  if (!choice) return { ...abilityScores };

  const result = { ...abilityScores };
  const raise = (ability, amount) => {
    result[ability] = Math.min(
      MAX_ABILITY_SCORE,
      (result[ability] ?? 0) + amount,
    );
  };

  if (choice.type === "asi-one") {
    raise(choice.ability, 2);
  }

  if (choice.type === "asi-two") {
    choice.abilities.forEach((ability) => raise(ability, 1));
  }

  return result;
}

// One spell picked on level-up, in the shape the sheet stores. A book spell
// has no SRD index, so it gets a made-up one (like Add Spell on the Spells
// tab), and keeps its book link if it has a safe one.
function toSpellEntry(choice, acquiredAtLevel = null, spellbook = false) {
  const link = getSafeSpellLink(choice.link);
  return {
    // The level it was learned at, so the sheet knows where each spell came from.
    ...(acquiredAtLevel ? { acquiredAtLevel } : {}),
    index: choice.index ?? crypto.randomUUID(),
    name: choice.name,
    level: choice.level,
    notes: "",
    components: choice.components ?? "",
    // School, duration and so on, when the wizard looked them up.
    ...(choice.facts ?? {}),
    ...(link ? { link } : {}),
    // A Wizard copies it into the spellbook; preparing it is a separate choice.
    ...(spellbook && choice.level > 0 ? { prepared: false } : {}),
  };
}

// Turns a "Book spell instead" pick from the level-up wizard into a spell
// choice, or null if it isn't finished yet. Only the name, level, components
// and a link are kept: the book's own text never goes on the sheet. Cantrip
// slots are always level 0; spell slots must be 1 up to the highest level the
// class can cast at the new level. A link must be a web link so it can't run
// code; a blank link is fine.
export function getBookSpellChoice(draft, { isCantrip = false, maxSpellLevel = 0 } = {}) {
  const name = String(draft?.name ?? "").trim();
  if (!name) return null;

  const level = isCantrip ? 0 : Number(draft?.level);
  if (!isCantrip && (!Number.isInteger(level) || level < 1 || level > maxSpellLevel)) {
    return null;
  }

  const typedLink = String(draft?.link ?? "").trim();
  const link = getSafeSpellLink(typedLink);
  if (typedLink && !link) return null;

  return {
    name,
    level,
    components: String(draft?.components ?? "").trim(),
    ...(link ? { link } : {}),
  };
}

// Applies the spell step's choices: new cantrips, new spells, and an optional
// swap ({ removeIndex, add }) that trades one known spell for another.
// Older saved level-ups held a single { spellIndex, spellName, spellLevel }.
export function applyLevelUpSpellChoices(spellcasting, characterClass, choices, targetLevel = null) {
  const base = spellcasting ?? {
    type: getSpellcastingType(characterClass) ?? "known",
    cantripsKnown: [],
    spellsKnown: [],
  };
  if (!choices) return base;

  const picks = choices.spellIndex
    ? [{
        index: choices.spellIndex,
        name: choices.spellName,
        level: choices.spellLevel,
        components: choices.components,
      }]
    : [...(choices.cantrips ?? []), ...(choices.spells ?? [])];

  let cantripsKnown = [...(base.cantripsKnown ?? [])];
  let spellsKnown = [...(base.spellsKnown ?? [])];

  const swap = choices.swap;
  if (swap?.removeIndex && swap.add) {
    spellsKnown = spellsKnown.filter((spell) => spell.index !== swap.removeIndex);
    picks.push(swap.add);
  }

  picks.forEach((choice) => {
    if (choice.level === 0) cantripsKnown = [...cantripsKnown, toSpellEntry(choice, targetLevel)];
    else spellsKnown = [...spellsKnown, toSpellEntry(choice, targetLevel, keepsSpellbook(characterClass))];
  });

  return { ...base, cantripsKnown, spellsKnown };
}

// Extra max HP per level from feats the character already has (a homebrew
// feat whose "extra hit points per level" was filled in, like Tough).
export function getFeatHitPointsPerLevel(sheet) {
  return (sheet?.feats ?? []).reduce((sum, feat) => sum + Math.max(0, Number(feat?.hpPerLevel) || 0), 0);
}

// Hit points from a level-up: the roll (or average) plus the Constitution
// modifier, at least 1. If this level's Ability Score Improvement raises the
// CON modifier, the new modifier counts for this level, and the rules say it
// counts for every earlier level too: +1 HP per earlier level for each +1.
// Feats with extra hit points per level add theirs for this level; a feat
// taken at this level adds its amount for every level, this one included.
export function getLevelUpHitPointGain(sheet, steps = []) {
  const hpStep = steps.find((step) => step.key === "hitPoints");
  const abilityStep = steps.find((step) => step.key === "abilityOrFeat");
  const oldModifier = getAbilityModifier(sheet.abilityScores.constitution);
  const newScores = abilityStep?.data
    ? applyAbilityScoreChoice(sheet.abilityScores, abilityStep.data)
    : sheet.abilityScores;
  const conModifier = getAbilityModifier(newScores.constitution);
  const thisLevel = Math.max(1, (hpStep?.data?.amount ?? 0) + conModifier);
  const earlierLevels = (conModifier - oldModifier) * (sheet.level ?? 0);
  const targetLevel = (sheet.level ?? 0) + 1;
  const newFeat = abilityStep?.data?.type === "feat" ? Math.max(0, Number(abilityStep.data.hpPerLevel) || 0) : 0;
  const fromFeats = getFeatHitPointsPerLevel(sheet) + newFeat * targetLevel;
  return { total: thisLevel + earlierLevels + fromFeats, thisLevel, earlierLevels, conModifier, fromFeats };
}

export function finalizeLevelUp(sheet) {
  const { pendingLevelUp } = sheet;
  if (!pendingLevelUp) return sheet;

  const abilityStep = pendingLevelUp.steps.find(
    (s) => s.key === "abilityOrFeat",
  );

  const spellStep = pendingLevelUp.steps.find((s) => s.key === "spells");
  const subclassStep = pendingLevelUp.steps.find((s) => s.key === "subclass");
  const featureStep = pendingLevelUp.steps.find((s) => s.key === "features");

  const hpGained = getLevelUpHitPointGain(sheet, pendingLevelUp.steps).total;

  const abilityScores = abilityStep
    ? applyAbilityScoreChoice(sheet.abilityScores, abilityStep.data)
    : sheet.abilityScores;

  const characterClass = subclassStep?.data
    ? { ...sheet.class, subclass: subclassStep.data }
    : sheet.class;

  const spellcastingAfterSpellStep = spellStep?.data
    ? applyLevelUpSpellChoices(sheet.spellcasting, sheet.class, spellStep.data, pendingLevelUp.targetLevel)
    : sheet.spellcasting;

  const spellcasting = getSpellcastingType(characterClass)
    ? applySpellSlotProgression(
        spellcastingAfterSpellStep,
        characterClass,
        pendingLevelUp.targetLevel,
      )
    : spellcastingAfterSpellStep;

  const feats =
    abilityStep?.data?.type === "feat"
      ? [
          ...(sheet.feats ?? []),
          {
            index: crypto.randomUUID(),
            name: abilityStep.data.featName,
            edition: abilityStep.data.featEdition,
            // Extra max HP per level (a homebrew feat like Tough), so later
            // level-ups keep adding it.
            ...(abilityStep.data.hpPerLevel > 0 ? { hpPerLevel: abilityStep.data.hpPerLevel } : {}),
          },
        ]
      : (sheet.feats ?? []);

  // The feature step's picks: the chosen Fighting Style, Invocations and so
  // on go on as features, and Expertise doubles those skills' bonus.
  const features = featureStep?.data?.features?.length
    ? [...(sheet.features ?? []), ...featureStep.data.features.map(createFeat)]
    : sheet.features;
  const expertisePicks = featureStep?.data?.expertise ?? [];
  const skillExpertise = expertisePicks.length
    ? {
        ...(sheet.skillExpertise ?? {}),
        ...Object.fromEntries(expertisePicks.map((skill) => [skill, true])),
      }
    : sheet.skillExpertise;

  const leveled = {
    ...sheet,
    level: pendingLevelUp.targetLevel,
    class: characterClass,
    abilityScores,
    spellcasting,
    feats,
    ...(features ? { features } : {}),
    ...(skillExpertise ? { skillExpertise } : {}),
    combat: {
      ...sheet.combat,
      hitPoints: {
        ...sheet.combat.hitPoints,
        max: sheet.combat.hitPoints.max + hpGained,
        current: sheet.combat.hitPoints.current + hpGained,
      },
      hitDice: {
        ...sheet.combat.hitDice,
        total: sheet.combat.hitDice.total + 1,
        remaining: sheet.combat.hitDice.remaining + 1,
      },
      hpHistory: [
        ...sheet.combat.hpHistory,
        {
          level: pendingLevelUp.targetLevel,
          gained: hpGained,
          at: new Date().toISOString(),
        },
      ],
    },
    pendingLevelUp: null,
  };
  // Switched-on optional features (Tasha's) grant their own things by level.
  return applyOptionalFeatureLevel(leveled, pendingLevelUp.targetLevel);
}

export function buildLevelUpSummary(before, after) {
  const abilityChanges = ABILITY_SCORES.filter(
    (ability) => before.abilityScores[ability] !== after.abilityScores[ability],
  ).map((ability) => ({
    ability,
    from: before.abilityScores[ability],
    to: after.abilityScores[ability],
  }));

  const newFeat =
    (after.feats?.length ?? 0) > (before.feats?.length ?? 0)
      ? after.feats[after.feats.length - 1]
      : null;

  const newSubclass =
    after.class?.subclass &&
    after.class.subclass.id !== before.class?.subclass?.id
      ? after.class.subclass
      : null;

  // Spells that are new after the level-up, and any swapped out, matched by
  // their index so a swap shows as one out and one in.
  const allSpells = (sheet) => [
    ...(sheet.spellcasting?.cantripsKnown ?? []),
    ...(sheet.spellcasting?.spellsKnown ?? []),
  ];
  const beforeIndexes = new Set(allSpells(before).map((spell) => spell.index));
  const afterIndexes = new Set(allSpells(after).map((spell) => spell.index));
  const newSpells = allSpells(after).filter((spell) => !beforeIndexes.has(spell.index));
  const removedSpells = allSpells(before).filter((spell) => !afterIndexes.has(spell.index));

  // Features that are new (picked in the wizard or added for the new level),
  // and skills that gained Expertise.
  const beforeFeatures = new Set((before.features ?? []).map((feature) => feature.index));
  const newFeatures = (after.features ?? []).filter((feature) => !beforeFeatures.has(feature.index));
  const newExpertise = SKILLS.filter(
    (skill) => after.skillExpertise?.[skill.index] && !before.skillExpertise?.[skill.index],
  ).map((skill) => skill.name);

  return {
    fromLevel: before.level,
    toLevel: after.level,
    hpGained: after.combat.hitPoints.max - before.combat.hitPoints.max,
    fromProficiency: getProficiencyBonus(before.level),
    toProficiency: getProficiencyBonus(after.level),
    abilityChanges,
    newFeat,
    newSubclass,
    newSpells,
    removedSpells,
    newFeatures,
    newExpertise,
  };
}

function createDefaultAbilityScores() {
  return ABILITY_SCORES.reduce((scores, ability) => {
    scores[ability] = 10;
    return scores;
  }, {});
}

function createDefaultSavingThrows() {
  return ABILITY_SCORES.reduce((throws, ability) => {
    throws[ability] = false;
    return throws;
  }, {});
}

export function createCharacterSheet(overrides = {}) {
  const now = new Date().toISOString();

  return {
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,

    name: "Unnamed Character",
    level: 1,
    size: "Medium",
    languages: "",
    inspiration: 0,
    gold: 0,
    experienceMode: "guided", // "guided" | "freeForAll"

    race: null,
    class: null,
    background: null,

    abilityScores: createDefaultAbilityScores(),
    savingThrows: createDefaultSavingThrows(),
    skills: {},
    skillExpertise: {},
    skillBonuses: {},
    saveBonus: 0,
    acBonus: 0,

    combat: {
      armorClass: 10,
      initiative: 0,
      speed: 30,
      hitPoints: { max: 0, current: 0, temporary: 0 },
      hitDice: { total: 1, remaining: 1, die: null },
      hpHistory: [],
    },

    equipment: [],
    attacks: [],
    spellcasting: null,
    feats: [],
    features: [],
    proficiencies: [],
    resources: [],
    abilityScoreImprovements: [],
    pendingLevelUp: null,
    notes: "",
    backstory: "",
    showBackstory: true,
    appearance: "",

    ...overrides,
  };
}

export function createPendingLevelUp(targetLevel, stepKeys) {
  return {
    targetLevel,
    startedAt: new Date().toISOString(),
    status: "in_progress", // "in_progress" | "complete"
    steps: stepKeys.map((key) => ({ key, status: "pending", data: null })),
  };
}

// resetOn says when it refills:
//   "short"   on a short or long rest
//   "long"    on a long rest (the default, and what older resources have)
//   "dawn"    at dawn, which the player marks with the New dawn button
//             (never a rest, never the computer's clock). regain is how
//             many come back: a number ("1"), dice ("1d3", "1d6+4"), or ""
//             for all of them. A magic item's charges, usually.
//   "manual"  never by itself: the player sets it
// itemIndex: the inventory item whose charges these are (optional).
export const RESET_ON = ["short", "long", "dawn", "manual"];

// When a resource refills, for the editor's choice. Dawn is for magic
// items' charges; "By hand" never refills by itself.
export const RESET_OPTIONS = [
  { value: "long", label: "Long Rest" },
  { value: "short", label: "Short Rest" },
  { value: "dawn", label: "Daily at dawn" },
  { value: "manual", label: "By hand only" },
];


export function createResource({ name, max, resetOn, notes, regain = "", itemIndex = null, maxFrom = "" }) {
  const reset = RESET_ON.includes(resetOn) ? resetOn : "long";
  return {
    id: crypto.randomUUID(),
    name,
    max,
    current: max,
    // What the max follows, if not a typed number (see RESOURCE_MAX_SOURCES).
    ...(isMaxSource(maxFrom) ? { maxFrom } : {}),
    resetOn: reset,
    ...(reset === "dawn" && cleanRegain(regain) ? { regain: cleanRegain(regain) } : {}),
    ...(itemIndex ? { itemIndex } : {}),
    notes: notes || "",
  };
}

// What a resource's max uses can follow instead of a typed number: the
// proficiency bonus (Bardic Inspiration at some levels, "proficiency bonus
// times per day") or an ability modifier (Wizard's Arcane Recovery style
// features). Either way it changes on its own with level and scores.
export const RESOURCE_MAX_SOURCES = [
  { value: "", label: "A number I type" },
  { value: "proficiency", label: "Proficiency bonus" },
  ...ABILITY_SCORES.map((ability) => ({ value: ability, label: `${ABILITY_LABELS[ability]} modifier (at least 1)` })),
];

const isMaxSource = (source) => RESOURCE_MAX_SOURCES.some((option) => option.value && option.value === source);

// The max uses a source gives right now, or null for a typed number.
export function resourceMaxFrom(source, sheet) {
  if (!isMaxSource(source)) return null;
  if (source === "proficiency") return getProficiencyBonus(Number(sheet?.level) || 1);
  return Math.max(1, getAbilityModifier(Number(sheet?.abilityScores?.[source]) || 10));
}

// Words for the row: "Max follows Proficiency bonus".
export function describeMaxFrom(source) {
  const option = RESOURCE_MAX_SOURCES.find((item) => item.value && item.value === source);
  return option ? option.label.replace(" (at least 1)", "") : "";
}

// Resources that follow the proficiency bonus or a modifier get their max
// worked out again (after a level-up or a changed score). A higher max adds
// the new uses to the ones left; a lower one cuts them down.
export function withResourceMaxes(sheet) {
  const resources = sheet?.resources;
  if (!resources?.some((resource) => resource.maxFrom)) return sheet;
  let changed = false;
  const next = resources.map((resource) => {
    const max = resourceMaxFrom(resource.maxFrom, sheet);
    if (max === null || max === resource.max) return resource;
    changed = true;
    const gained = Math.max(0, max - (Number(resource.max) || 0));
    const current = Math.min(max, (Number(resource.current) || 0) + gained);
    return { ...resource, max, current };
  });
  return changed ? { ...sheet, resources: next } : sheet;
}

// "1d6 + 4" -> "1d6+4"; a plain number or NdM(+/-K). Anything else is "",
// which means "all of them".
export function cleanRegain(text) {
  const cleaned = String(text ?? "").replace(/\s+/g, "").toLowerCase();
  return /^(\d{1,3}|\d{1,2}d\d{1,3}([+-]\d{1,3})?)$/.test(cleaned) ? cleaned : "";
}

// How many charges come back at dawn: { amount, text } where text says how
// it was worked out ("1d3 [2] = 2"). An empty regain brings back all of
// them. Rolls with the app's own dice.
export function rollRegain(resource) {
  const regain = cleanRegain(resource?.regain);
  const missing = Math.max(0, (Number(resource?.max) || 0) - (Number(resource?.current) || 0));
  if (!regain) return { amount: missing, text: "all" };
  const flat = regain.match(/^(\d+)$/);
  if (flat) return { amount: Number(flat[1]), text: flat[1] };
  const [, count, sides, bonus] = regain.match(/^(\d+)d(\d+)([+-]\d+)?$/);
  const rolls = Array.from({ length: Number(count) }, () => rollDie(Number(sides)));
  const amount = Math.max(0, rolls.reduce((sum, roll) => sum + roll, 0) + Number(bonus ?? 0));
  return { amount, text: `${count}d${sides} [${rolls.join(", ")}]${bonus ?? ""} = ${amount}` };
}

// Words for when a resource refills ("Long Rest", "Dawn (+1d3)").
export function describeReset(resource) {
  if (resource?.resetOn === "short") return "Short Rest";
  if (resource?.resetOn === "dawn") return `Dawn (+${cleanRegain(resource.regain) || "all"})`;
  if (resource?.resetOn === "manual") return "By hand";
  return "Long Rest";
}

// Where a resource's uses come back from, in quiet words for its tracker,
// from its own settings (never guessed from its name): "Recovers on a long
// rest", "Recovers at dawn · +1d6+4". short: the Resources list's own
// Recovery column, where the heading says the rest ("Long rest", "Dawn ·
// +1d6+4"). (describeReset above is the form used elsewhere.)
export function describeRecovery(resource, { short = false } = {}) {
  const regain = resource?.resetOn === "dawn" ? cleanRegain(resource.regain) : "";
  if (resource?.resetOn === "short") return short ? "Short rest" : "Recovers on a short rest";
  if (resource?.resetOn === "dawn") {
    if (short) return `Dawn · ${regain ? `+${regain}` : "all"}`;
    return regain ? `Recovers at dawn · +${regain}` : "Recovers fully at dawn";
  }
  if (resource?.resetOn === "manual") return "No automatic recovery";
  return short ? "Long rest" : "Recovers on a long rest";
}

// A new dawn: every resource that refills at dawn regains its charges
// (never past its maximum), and nothing else changes. The player marks
// dawn on purpose, so it's never guessed from a rest or the clock. The day
// is counted, and the charges from before are kept for one Undo, so an
// accidental second tap can be taken back.
// Returns { sheet, results: [{ id, name, gained, text, current, max }] }.
export function applyDawn(sheet) {
  const results = [];
  const before = {};
  const resources = (sheet?.resources ?? []).map((resource) => {
    if (resource.resetOn !== "dawn") return resource;
    const max = Number(resource.max) || 0;
    const current = Number(resource.current) || 0;
    before[resource.id] = current;
    const { amount, text } = rollRegain(resource);
    const next = Math.min(max, current + amount);
    results.push({ id: resource.id, name: resource.name, gained: next - current, text, current: next, max });
    return { ...resource, current: next };
  });
  if (results.length === 0) return { sheet, results };
  const day = (Number(sheet.day) || 1) + 1;
  return { sheet: { ...sheet, resources, day, lastDawn: { day, before } }, results };
}

// Undoes the last New dawn (an accidental tap): charges go back to what
// they were, and the day count goes back one. Only once per dawn.
export function undoDawn(sheet) {
  const last = sheet?.lastDawn;
  if (!last) return sheet;
  return {
    ...sheet,
    day: Math.max(1, (Number(sheet.day) || 1) - 1),
    lastDawn: null,
    resources: (sheet.resources ?? []).map((resource) =>
      last.before?.[resource.id] !== undefined ? { ...resource, current: last.before[resource.id] } : resource,
    ),
  };
}

// --- Several companions ----------------------------------------------------------------
//
// A character can have several companions (a mount, a familiar, two Summon
// Feys). They're kept in sheet.companions, each with an id. Sheets from
// before kept one in sheet.companionCreature; it's read as the first of the
// list, so nothing is lost. The first one is also still saved there, so
// anything that reads only the old field (the party strip, until its
// database update is run) keeps showing it.
//
// Each companion's rules (its card, a summon's cast, HP, timers) work on one
// companion at a time: they get the sheet with that companion as
// companionCreature (companionView), and updateCompanion puts it back.

const FIRST_COMPANION_ID = "companion-1";

export function getCompanions(sheet) {
  if (Array.isArray(sheet?.companions)) return sheet.companions;
  if (sheet?.companionMode === "creature" && sheet?.companionCreature) {
    return [{ ...sheet.companionCreature, id: sheet.companionCreature.id ?? FIRST_COMPANION_ID }];
  }
  return [];
}

// The sheet as one companion's rules see it.
export const companionView = (sheet, creature) => ({ ...sheet, companionMode: "creature", companionCreature: creature });

// Saves the list, mirroring the first into the old field (see above).
export function saveCompanions(sheet, companions) {
  const next = { ...sheet, companions };
  if (companions.length > 0) {
    next.companionMode = "creature";
    next.companionCreature = companions[0];
  } else {
    delete next.companionCreature;
    if (next.companionMode === "creature") delete next.companionMode;
  }
  return next;
}

// Runs change(view) for one companion: it may change the companion and the
// rest of the sheet (a summon spends a slot, starts concentration). The
// companion keeps its id and its place in the list.
export function updateCompanion(sheet, id, change) {
  const companions = getCompanions(sheet);
  const position = companions.findIndex((creature) => creature.id === id);
  if (position === -1) return sheet;
  const changed = change(companionView(sheet, companions[position]));
  if (changed === null || changed === undefined) return sheet;
  const own = { ...changed.companionCreature, id };
  const list = companions.map((creature, i) => (i === position ? own : creature));
  return saveCompanions(changed, list);
}

// "+ Add companion": another card. `creature` is the one set up in the
// "Who are you adding?" form (see AddCompanionForm); without it, an empty
// one. Nothing is saved until the player taps Add, so a cancelled setup
// never leaves a blank card behind.
export function addCompanion(sheet, creature = null) {
  const added = creature ? { ...createCompanionCreature(), ...creature } : createCompanionCreature();
  return saveCompanions(sheet, [...getCompanions(sheet), added]);
}

// Removes one companion (asked first, on its card). A summon of its that
// was up ends first, so a concentration held for it is dropped too.
export function removeCompanion(sheet, id) {
  const creature = getCompanions(sheet).find((item) => item.id === id);
  if (!creature) return sheet;
  const ended = getSummonTemplate(creature) ? updateCompanion(sheet, id, endSummon) : sheet;
  return saveCompanions(ended, getCompanions(ended).filter((item) => item.id !== id));
}

// The id of a companion card's name heading (focused after it's added).
export const companionHeadingId = (id) => `companion-${String(id ?? "one").replace(/[^a-zA-Z0-9_-]/g, "")}-name`;

// 1 -> "1st", 3 -> "3rd": spell slot levels ("Uses one 3rd-level slot").
export function ordinalLevel(level) {
  const n = Number(level);
  const suffix = n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th";
  return `${n}${suffix}`;
}

// The "Add a pet, mount or familiar" form's boxes (AddCompanionForm) as a
// companion to save. Blank boxes get the usual starting values (AC 10,
// speed 30, scores of 10); notes become bullet points.
// A number typed in a box, or the fallback when it's blank or not a number.
const numberOr = (text, fallback) => {
  const value = Number(String(text).trim());
  return String(text).trim() !== "" && Number.isFinite(value) ? value : fallback;
};

export function companionFromDraft(draft) {
  const maxHp = Math.max(0, Math.round(numberOr(draft.maxHp, 0)));
  const abilityScores = Object.fromEntries(
    ABILITY_SCORES.map((ability) => [ability, Math.max(1, Math.min(30, numberOr(draft.scores[ability] ?? "", 10)))]),
  );
  const attack = draft.attackName.trim()
    ? [
        {
          id: crypto.randomUUID(),
          name: draft.attackName.trim(),
          toHit: numberOr(draft.attackToHit, 0),
          damage: draft.attackDamage.trim(),
          damageType: draft.attackType.trim(),
          notes: "",
        },
      ]
    : [];
  const noteList = draft.notes
    .split("\n")
    .map((line) => line.replace(/^\s*[-*•]\s*/, "").trim())
    .filter(Boolean)
    .map((text) => ({ id: crypto.randomUUID(), text }));
  return {
    name: draft.name.trim(),
    hitPoints: { current: maxHp, max: maxHp },
    armorClass: numberOr(draft.armorClass, 10),
    speed: numberOr(draft.speed, 30),
    abilityScores,
    attacks: attack,
    ...(noteList.length > 0 ? { notes: "", noteList } : {}),
  };
}

export function createCompanionCreature() {
  return {
    id: crypto.randomUUID(),
    name: "",
    armorClass: 10,
    speed: 30,
    hitPoints: { current: 0, max: 0 },
    abilityScores: createCompanionAbilityScores(),
    notes: "",
    // [{ id, name, toHit, damage, damageType, notes }], rolled on Actions.
    attacks: [],
  };
}

// The companion's notes as a bulleted list: [{ id, text }]. Companions saved
// before the list existed have one block of text instead (`notes`, and for
// freeform companions the sheet's `companion` text); each of its lines
// becomes a bullet, with any "-", "*" or "•" at the start dropped.
export function getCompanionNotes(creature, freeformText = "") {
  if (Array.isArray(creature?.noteList)) return creature.noteList;

  return [creature?.notes, freeformText]
    .filter(Boolean)
    .join("\n")
    .split("\n")
    .map((line) => line.replace(/^\s*[-*•]\s*/, "").trim())
    .filter(Boolean)
    .map((text, index) => ({ id: `note-${index}`, text }));
}

// A companion's saving throw bonus for one ability. Stat blocks list only
// the saves that are better than the plain modifier ("Saving Throws Dex +5"),
// so that's all a player types; every other save is just the modifier.
export function getCompanionSave(creature, ability) {
  const saved = creature?.savingThrows?.[ability];
  if (typeof saved === "number") return saved;
  return getAbilityModifier(createCompanionAbilityScores(creature?.abilityScores)[ability]);
}

// A companion's STR through CHA. Every score starts at 10 (a +0 modifier).
// Companions made before scores existed have none saved, so this also fills
// in 10 for any that are missing.
export function createCompanionAbilityScores(saved = {}) {
  return Object.fromEntries(ABILITY_SCORES.map((ability) => [ability, saved?.[ability] ?? 10]));
}

// --- Summoned companions --------------------------------------------------------
// A saved companion (its name, picture, personality and notes) can follow a
// summon spell's rules instead of fixed numbers: Fable the fey spirit is
// cast with Summon Fey, so her AC, HP and attacks come from the spell level,
// she's only there while the spell lasts, and a long rest doesn't bring her
// back. Her own saved numbers stay underneath, untouched, for if the player
// stops using the spell's rules.
//
// Summon Fey (Tasha's Cauldron of Everything) isn't in the SRD, so only its
// numbers, the mood names and short summaries in our own words are kept
// here; the book has the full wording.
export const SUMMON_TEMPLATES = {
  summonFey: {
    key: "summonFey",
    spell: "Summon Fey",
    creature: "Fey Spirit",
    baseLevel: 3,
    speed: 40,
    abilityScores: {
      strength: 13,
      dexterity: 16,
      constitution: 14,
      intelligence: 14,
      wisdom: 11,
      charisma: 16,
    },
    armorClass: (level) => 12 + level,
    hitPoints: (level) => 30 + 10 * (level - 3),
    attackCount: (level) => Math.floor(level / 2),
    attackName: "Shortsword",
    // Piercing and force are rolled and shown apart, never merged.
    damage: (level) => ({ dice: `1d6+${3 + level}`, type: "Piercing" }),
    extraDamage: { dice: "1d6", type: "Force" },
    // Concentration, up to 1 hour. A feature can let the caster skip
    // concentration, and then it lasts 1 minute (10 rounds).
    noConcentrationFeature: "Fey Reinforcements",
    shortRounds: 10,
    // Its bonus-action teleport; the mood's effect happens after it.
    // What the setup calls the mood choice.
    moodLabel: "Fey mood",
    // Its bonus-action teleport; the mood's effect happens after it.
    // destination: where it may land (said in full in the rules line).
    step: { name: "Fey Step", action: "Bonus action", distance: 30, destination: "an unoccupied space it can see" },
    // Each mood, in our own words:
    //   effect: a few words for the active card's Fey Step line
    //   short:  the choice card's line before casting
    //   note:   the full summary, with its conditions
    moods: [
      {
        key: "fuming",
        name: "Fuming",
        effect: "advantage on its next attack this turn",
        short: "After Fey Step: advantage on its next attack this turn.",
        note: "After Fey Step: it has advantage on the next attack roll it makes before the end of this turn.",
      },
      {
        key: "mirthful",
        name: "Mirthful",
        effect: "may try to charm a creature within 10 ft",
        short: "After Fey Step: may try to charm a creature within 10 ft.",
        note: "After Fey Step: it can pick one creature it can see within 10 ft, which makes a Wisdom save against your spell save DC. On a failure, it's charmed by you and the spirit for 1 minute, or until it takes any damage.",
      },
      {
        key: "tricksy",
        name: "Tricksy",
        effect: "may fill a 10-ft cube nearby with darkness",
        short: "After Fey Step: may fill a 10-ft cube nearby with darkness.",
        note: "After Fey Step: it can fill a 10-foot cube within 5 ft of it with magical darkness, which lasts until the end of its next turn.",
      },
    ],
    notes: [
      "Fey Step (bonus action): teleports up to 30 ft to an unoccupied space it can see, then its mood's effect happens.",
      "Takes its turn right after yours and follows your spoken commands; with none, it takes the Dodge action.",
      "Can't be charmed. Darkvision 60 ft. Speaks Sylvan and understands your languages.",
      "Disappears at 0 HP or when the spell ends.",
    ],
  },
};

export function getSummonTemplate(creature) {
  return SUMMON_TEMPLATES[creature?.summon?.template] ?? null;
}

// The numbers for a spell level. spellAttack is the caster's spell attack
// modifier, which the attack uses as its to-hit.
export function getSummonStats(template, slotLevel, spellAttack = 0) {
  const level = Math.max(template.baseLevel, Math.min(9, Number(slotLevel) || template.baseLevel));
  const damage = template.damage(level);
  return {
    level,
    armorClass: template.armorClass(level),
    maxHp: template.hitPoints(level),
    speed: template.speed,
    abilityScores: template.abilityScores,
    attackCount: template.attackCount(level),
    toHit: spellAttack,
    damage: damage.dice,
    damageType: damage.type,
    extraDamage: template.extraDamage.dice,
    extraDamageType: template.extraDamage.type,
  };
}

function concentratingOnSpell(sheet, spell) {
  return sameName(sheet?.concentration?.spell ?? "", spell);
}

// Is the character's concentration holding up this companion's summon? It
// names the companion it's for (concentration.companionId), so with two
// Summon Feys out, only the one cast with concentration counts. Older
// sheets saved no id; then the spell's name is enough, as before.
function holdsConcentrationFor(sheet, creature, spell) {
  if (!concentratingOnSpell(sheet, spell)) return false;
  const holder = sheet?.concentration?.companionId;
  return !holder || !creature?.id || holder === creature.id;
}

// Physically there right now? Only while the spell is up: cast and not
// dismissed, the concentration (when it needs it) still held, and the
// 1-minute version's rounds not run out. A saved companion that isn't
// summoned is never treated as present.
export function isSummonPresent(sheet) {
  const creature = sheet?.companionCreature;
  const template = getSummonTemplate(creature);
  if (!template || !creature.summon.active) return false;
  if (creature.summon.concentration) return holdsConcentrationFor(sheet, creature, template.spell);
  return typeof creature.summon.rounds !== "number" || creature.summon.rounds > 0;
}

// Everything the companion card needs about a linked summon, or null for an
// ordinary companion.
export function getSummonInfo(sheet, spellAttack = 0) {
  const creature = sheet?.companionCreature;
  const template = getSummonTemplate(creature);
  if (!template) return null;
  const state = creature.summon;
  const present = isSummonPresent(sheet);
  const slots = getSpellSlots(sheet.spellcasting).filter(
    (slot) => slot.level >= template.baseLevel && slot.max > 0,
  );
  const freeCast = (sheet.resources ?? []).find((resource) =>
    sameName(resource.freeCastFor ?? "", template.spell),
  );
  return {
    template,
    present,
    slotLevel: state.slotLevel ?? template.baseLevel,
    mood: template.moods.find((mood) => mood.key === state.mood) ?? null,
    concentration: Boolean(state.concentration),
    roundsLeft: !state.concentration && typeof state.rounds === "number" ? state.rounds : null,
    hp: present ? (state.hitPoints ?? null) : null,
    stats: getSummonStats(template, state.slotLevel, spellAttack),
    attackName: state.attackName || template.attackName,
    slots: slots.map((slot) => ({ level: slot.level, current: slot.current, max: slot.max })),
    freeCast: freeCast
      ? {
          id: freeCast.id,
          current: Number(freeCast.current) || 0,
          max: Number(freeCast.max) || 1,
          resetOn: freeCast.resetOn ?? "long",
        }
      : null,
    canSkipConcentration: (sheet.features ?? []).some((feature) =>
      sameName(feature.name, template.noConcentrationFeature ?? ""),
    ),
    // Another spell being concentrated on, which casting with
    // concentration would end.
    otherConcentration:
      sheet.concentration?.spell && !holdsConcentrationFor(sheet, creature, template.spell)
        ? sheet.concentration.spell
        : "",
  };
}

// Ends the summon: it's gone, and a concentration it needed is dropped too.
function endSummon(sheet) {
  const creature = sheet.companionCreature;
  const template = getSummonTemplate(creature);
  if (!template) return sheet;
  return {
    ...sheet,
    concentration:
      creature.summon.active && creature.summon.concentration && holdsConcentrationFor(sheet, creature, template.spell)
        ? null
        : (sheet.concentration ?? null),
    companionCreature: {
      ...creature,
      summon: { ...creature.summon, active: false, rounds: null, hitPoints: null },
    },
  };
}

// The summon's changes, from the companion card:
// - link { template, attackName }: follow a spell's rules (not summoned yet).
//   The attack keeps the companion's own name for it ("Bite").
// - unlink: back to the saved numbers.
// - cast { slotLevel, payWith: "free" | "slot", mood, concentration }
// - dismiss
// - hp { value }: at 0 the spirit disappears.
// - attackName { name }
export function applySummonAction(sheet, action, payload = {}) {
  const creature = sheet.companionCreature;
  if (action === "link") {
    const template = SUMMON_TEMPLATES[payload.template];
    if (!creature || !template) return sheet;
    return {
      ...sheet,
      companionCreature: {
        ...creature,
        summon: {
          template: template.key,
          active: false,
          slotLevel: template.baseLevel,
          mood: template.moods[0].key,
          concentration: true,
          rounds: null,
          hitPoints: null,
          attackName: (payload.attackName ?? creature.attacks?.[0]?.name ?? "").trim() || template.attackName,
        },
      },
    };
  }

  const template = getSummonTemplate(creature);
  if (!template) return sheet;
  const summon = creature.summon;

  if (action === "unlink") {
    const ended = endSummon(sheet);
    const saved = { ...ended.companionCreature };
    delete saved.summon;
    return { ...ended, companionCreature: saved };
  }

  if (action === "dismiss") return endSummon(sheet);

  if (action === "attackName") {
    return {
      ...sheet,
      companionCreature: {
        ...creature,
        summon: { ...summon, attackName: String(payload.name ?? "").slice(0, 80) },
      },
    };
  }

  if (action === "hp") {
    // An emptied box (mid-retype) changes nothing; a typed 0 ends it.
    if (!isSummonPresent(sheet) || String(payload.value ?? "").trim() === "") return sheet;
    const max = summon.hitPoints?.max ?? template.hitPoints(summon.slotLevel);
    const value = Math.max(0, Math.min(max, Math.round(Number(payload.value) || 0)));
    if (value === 0) return endSummon(sheet);
    return {
      ...sheet,
      companionCreature: { ...creature, summon: { ...summon, hitPoints: { current: value, max } } },
    };
  }

  if (action === "cast") {
    // The free cast is at the spell's own level; a slot casts at its level.
    const payWith = payload.payWith === "free" ? "free" : "slot";
    const level =
      payWith === "free"
        ? template.baseLevel
        : Math.max(template.baseLevel, Math.min(9, Number(payload.slotLevel) || template.baseLevel));
    const paid = spendSpellCasting(isSummonPresent(sheet) ? endSummon(sheet) : sheet, {
      spell: template.spell,
      level,
      payWith,
    });
    if (!paid) return sheet;
    const next = paid;

    const canSkip = (next.features ?? []).some((feature) =>
      sameName(feature.name, template.noConcentrationFeature ?? ""),
    );
    const concentration = payload.concentration !== false || !canSkip;
    const mood = template.moods.some((item) => item.key === payload.mood) ? payload.mood : template.moods[0].key;
    const maxHp = template.hitPoints(level);
    return {
      ...next,
      // Concentrating on it ends any other concentration, as casting does
      // (another companion's summon too). It names this companion, so a
      // second summon without concentration doesn't count as held by it.
      concentration: concentration
        ? { spell: template.spell, ...(creature.id ? { companionId: creature.id } : {}) }
        : (next.concentration ?? null),
      companionCreature: {
        ...next.companionCreature,
        summon: {
          ...next.companionCreature.summon,
          active: true,
          slotLevel: level,
          mood,
          concentration,
          rounds: concentration ? null : template.shortRounds,
          hitPoints: { current: maxHp, max: maxHp },
        },
      },
    };
  }

  return sheet;
}

// Pays for casting a spell: one slot of `level`, or (payWith "free") the
// spell's own free cast ("Summon Fey (free cast)", from a feature). Returns
// the sheet with it spent, or null when there's nothing left to pay with, so
// a cast never happens for free by mistake. Shared by every spell the sheet
// can cast for you (Summon Fey, Elemental Weapon).
export function spendSpellCasting(sheet, { spell, level, payWith = "slot" }) {
  if (payWith === "free") {
    const resource = (sheet.resources ?? []).find((item) => sameName(item.freeCastFor ?? "", spell));
    if (!resource || resource.current <= 0) return null;
    return { ...sheet, resources: setResourceCurrent(sheet.resources, resource.id, resource.current - 1) };
  }
  const slot = getSpellSlots(sheet.spellcasting).find((item) => item.level === Number(level));
  if (!slot || slot.current <= 0) return null;
  return { ...sheet, spellcasting: setSpellSlot(sheet.spellcasting, slot.level, "current", slot.current - 1) };
}

// Tidies a summon that has ended some other way (concentration broken by a
// failed save or 0 HP, or the 1-minute version running out), so it's never
// left marked as there. Run as the sheet saves.
function withOneSummonEnded(sheet) {
  const creature = sheet?.companionCreature;
  if (!getSummonTemplate(creature) || !creature.summon.active || isSummonPresent(sheet)) return sheet;
  return endSummon(sheet);
}

// For every companion (a character can have several). Returns the same
// sheet when nothing ended, so it's cheap to run on every save.
export function withSummonEnded(sheet) {
  const companions = getCompanions(sheet);
  const ending = companions.filter((creature) => {
    const view = companionView(sheet, creature);
    return withOneSummonEnded(view) !== view;
  });
  if (ending.length === 0) return sheet;
  return ending.reduce((next, creature) => updateCompanion(next, creature.id, withOneSummonEnded), sheet);
}

// The 1-minute version loses a round at the end of each of the character's
// own turns (like a timed concentration spell). Returns the sheet and
// whether it ran out.
// Every companion's 1-minute summon ticks. Returns { sheet, ended (any
// ran out), endedSpells: the spells that ran out }.
export function tickSummonRounds(sheet, rounds) {
  let next = sheet;
  const endedSpells = [];
  getCompanions(sheet).forEach((creature) => {
    let result = null;
    next = updateCompanion(next, creature.id, (view) => {
      result = tickOneSummon(view, rounds);
      return result.sheet;
    });
    if (result?.ended) endedSpells.push(getSummonTemplate(creature).spell);
  });
  return { sheet: next, ended: endedSpells.length > 0, endedSpells };
}

function tickOneSummon(sheet, rounds) {
  const creature = sheet?.companionCreature;
  const summon = creature?.summon;
  if (!getSummonTemplate(creature) || !summon.active || summon.concentration || typeof summon.rounds !== "number" || rounds <= 0) {
    return { sheet, ended: false };
  }
  const left = summon.rounds - rounds;
  if (left > 0) {
    return { sheet: { ...sheet, companionCreature: { ...creature, summon: { ...summon, rounds: left } } }, ended: false };
  }
  return { sheet: endSummon(sheet), ended: true };
}

export function setResourceCurrent(resources, id, value) {
  return (resources ?? []).map((resource) =>
    resource.id === id
      ? { ...resource, current: Math.max(0, Math.min(value, resource.max)) }
      : resource,
  );
}

export function removeResource(resources, id) {
  return (resources ?? []).filter((resource) => resource.id !== id);
}

export function updateResource(resources, id, updates) {
  return (resources ?? []).map((resource) => {
    if (resource.id !== id) return resource;
    const updated = { ...resource, ...updates };
    // Back to a typed number: forget what it used to follow.
    if ("maxFrom" in updates && !updates.maxFrom) delete updated.maxFrom;
    if (updates.max !== undefined) {
      updated.current = Math.min(resource.current, updates.max);
    }
    return updated;
  });
}

export function setCurrentHp(hitPoints, value) {
  return {
    ...hitPoints,
    current: Math.max(0, Math.min(value, hitPoints.max)),
  };
}

export function setTemporaryHp(hitPoints, value) {
  return { ...hitPoints, temporary: Math.max(0, value) };
}

// Deft Explorer's Tireless (Tasha's): a short rest removes a level of
// exhaustion, like a long rest does.
function hasTireless(sheet) {
  return (sheet.features ?? []).some((feature) => sameName(feature.name, "Deft Explorer: Tireless"));
}

// A grant's tap-to-roll dice with the character's own modifier: "1d8+2".
export function getGrantRollDice(grant, abilityScores) {
  if (!grant?.roll) return "";
  const modifier = getAbilityModifier(abilityScores?.[grant.roll.ability] ?? 10);
  return `${grant.roll.dice}${modifier < 0 ? modifier : `+${modifier}`}`;
}

export function applyRest(sheet, restType) {
  // Dawn and by-hand resources never refill from a rest (dawn is marked
  // on its own, with New dawn).
  const resources = (sheet.resources ?? []).map((resource) => {
    if (resource.resetOn === "dawn" || resource.resetOn === "manual") return resource;
    const shouldReset = restType === "long" || resource.resetOn === "short";
    return shouldReset ? { ...resource, current: resource.max } : resource;
  });

  const hitPoints =
    restType === "long"
      ? setTemporaryHp(
          setCurrentHp(sheet.combat.hitPoints, sheet.combat.hitPoints.max),
          0,
        )
      : sheet.combat.hitPoints;

  const isWarlock = sheet.class?.id === "warlock";
  const shouldResetSpellSlots =
    restType === "long" || (restType === "short" && isWarlock);

  const spellcasting =
    shouldResetSpellSlots && sheet.spellcasting
      ? {
          ...sheet.spellcasting,
          spellSlots: getSpellSlots(sheet.spellcasting).map((slot) => ({
            ...slot,
            current: slot.max,
          })),
        }
      : sheet.spellcasting;

  // A long rest also gives back all your spent Hit Dice.
  const hitDice =
    restType === "long" && sheet.combat.hitDice
      ? {
          ...sheet.combat.hitDice,
          remaining: Math.min(
            Number(sheet.combat.hitDice.total) || 0,
            getHitDiceRemaining(sheet.combat.hitDice) +
              getLongRestHitDice(sheet.combat.hitDice),
          ),
        }
      : sheet.combat.hitDice;

  // A long rest heals each companion (a mount, a familiar) to full too; it
  // rests along with its character. A summoned one (Summon Fey) isn't healed
  // or brought back: no summon lasts through a rest, so it ends instead
  // (and a concentration it needed ends with it).
  const restedCompanions = getCompanions(sheet).reduce(
    (next, creature) =>
      updateCompanion(next, creature.id, (view) => {
        const own = view.companionCreature;
        if (getSummonTemplate(own)) return endSummon(view);
        if (restType !== "long" || !own.hitPoints) return view;
        return {
          ...view,
          companionCreature: {
            ...own,
            hitPoints: { ...own.hitPoints, current: own.hitPoints.max ?? own.hitPoints.current },
          },
        };
      }),
    sheet,
  );

  return {
    ...sheet,
    resources,
    spellcasting,
    ...(restedCompanions !== sheet
      ? {
          companions: restedCompanions.companions,
          companionCreature: restedCompanions.companionCreature,
          // A rest outlasts the summon, so a concentration it needed ends too.
          concentration: restedCompanions.concentration ?? null,
        }
      : {}),
    // A long rest takes away one level of exhaustion, and so does a short
    // rest for a Ranger with Deft Explorer's Tireless.
    ...((restType === "long" || (restType === "short" && hasTireless(sheet))) && sheet.conditions
      ? { conditions: afterLongRest(sheet.conditions) }
      : {}),
    combat: {
      ...sheet.combat,
      hitPoints,
      hitDice,
    },
  };
}

// How many Hit Dice are left to spend. Older sheets never tracked this, so
// a missing value means all of them.
export function getHitDiceRemaining(hitDice) {
  const total = Number(hitDice?.total) || 0;
  const remaining =
    hitDice?.remaining === undefined || hitDice?.remaining === null
      ? total
      : Number(hitDice.remaining) || 0;
  return Math.max(0, Math.min(total, remaining));
}

// A long rest gives back every spent Hit Die. This is the 2024 rule, which
// the group uses as a house rule (the 2014 rule gave back only half).
export function getLongRestHitDice(hitDice) {
  return Number(hitDice?.total) || 0;
}

// A short rest: spend Hit Dice to heal (each die roll + CON modifier, never
// less than 0), then refill short-rest resources (and a Warlock's slots).
// `rolls` are the results of the dice spent. Returns the new sheet and a
// summary the page can show.
export function takeShortRest(sheet, rolls = []) {
  const hitDice = sheet.combat.hitDice ?? { total: 0, remaining: 0 };
  const remaining = getHitDiceRemaining(hitDice);
  const used = rolls.slice(0, remaining);
  const con = getAbilityModifier(sheet.abilityScores?.constitution ?? 10);
  const healing = used.reduce((sum, roll) => sum + Math.max(0, roll + con), 0);
  const before = sheet.combat.hitPoints.current;
  const hitPoints = setCurrentHp(sheet.combat.hitPoints, before + healing);

  const rested = applyRest(
    {
      ...sheet,
      combat: {
        ...sheet.combat,
        hitPoints,
        hitDice: { ...hitDice, remaining: remaining - used.length },
      },
    },
    "short",
  );

  return {
    sheet: rested,
    summary: {
      rolls: used,
      con,
      healed: hitPoints.current - before,
      hpBefore: before,
      hpAfter: hitPoints.current,
      hitDiceLeft: remaining - used.length,
      // Tireless: one level of exhaustion off ({ from, to }), or null.
      exhaustion: exhaustionChange(sheet.conditions, rested.conditions),
    },
  };
}

// The exhaustion level before and after (0 when there's none), or null if
// it didn't change.
function exhaustionChange(before = [], after = []) {
  const level = (conditions) =>
    (conditions ?? []).find((condition) => condition.key === "exhaustion")?.level ?? 0;
  const from = level(before);
  const to = level(after);
  return from === to ? null : { from, to };
}

export function createEquipmentItem({ name, quantity, description, category = "" }) {
  return {
    index: crypto.randomUUID(),
    name,
    quantity: quantity && quantity > 0 ? quantity : 1,
    description: description || "",
    attuned: false,
    // Only when the player picked one; otherwise it's guessed when shown.
    ...(INVENTORY_KEYS.includes(category) ? { category } : {}),
  };
}

// --- Inventory categories --------------------------------------------------------
// Each item can have a category, picked in Add/Edit item. Without one it's
// guessed: from the SRD when the item is in it (a Longsword is a weapon),
// else from words in its name (a potion or a croissant is a consumable).
// The guess is never saved, so picking one always wins.
export const INVENTORY_CATEGORIES = [
  { key: "weapons", label: "Weapons" },
  { key: "armor", label: "Armor & shields" },
  { key: "worn", label: "Worn items" },
  { key: "gear", label: "Gear & tools" },
  { key: "consumables", label: "Consumables" },
  { key: "treasure", label: "Treasure & keepsakes" },
];
const INVENTORY_KEYS = INVENTORY_CATEGORIES.map((category) => category.key);

const CATEGORY_WORDS = [
  ["consumables", /potion|elixir|philter|oil of|scroll|ration|food|bread|cheese|apple|pie\b|cake|croissant|pastry|cookie|candy|jerky|meat|fish|egg|wine|ale\b|beer|mead|tea\b|antitoxin|arrows?\b|bolts?\b|bullets?\b|needles\b|ammunition|torch(es)?\b|candles?\b/],
  ["armor", /\barmou?r\b|shield|chain ?mail|chain shirt|breastplate|half plate|plate\b|scale mail|ring mail|splint|studded|hide\b|padded/],
  ["weapons", /sword|\bbow\b|longbow|shortbow|crossbow|\baxe|dagger|mace|hammer|spear|staff|\bclub\b|dart|sling|whip|pike|halberd|lance|trident|flail|scimitar|rapier|javelin|glaive|maul|morningstar|sickle|blowgun/],
  ["treasure", /\bgems?\b|jewel|ruby|diamond|emerald|sapphire|pearl|opal|amethyst|\bgold\b|\bcoins?\b|\bgp\b|\bsp\b|\bcp\b|locket|necklace|trinket|figurine|statuette|painting|keepsake|heirloom|token|letter\b|bracelet|earring|idol/],
  ["worn", /cloak|boots|\bring\b|amulet|bracers|gloves|gauntlets|\bhat\b|helm|robe|clothes|outfit|belt|circlet|cape|mantle|goggles|mask|headband|periapt|brooch/],
];

export function getInventoryCategory(item, details = null) {
  if (INVENTORY_KEYS.includes(item?.category)) return item.category;
  if (details?.weapon_category || details?.equipment_category?.index === "weapon") return "weapons";
  if (details?.armor_category || details?.equipment_category?.index === "armor") return "armor";
  if (details?.gear_category?.index === "ammunition") return "consumables";
  const name = String(item?.name ?? "").toLowerCase();
  const found = CATEGORY_WORDS.find(([, words]) => words.test(name));
  if (found) return found[0];
  return "gear";
}

export const inventoryCategoryLabel = (key) =>
  INVENTORY_CATEGORIES.find((category) => category.key === key)?.label ?? "Gear & tools";

export function removeEquipmentItem(equipment, index) {
  return (equipment ?? []).filter((item) => item.index !== index);
}

export function updateEquipmentItem(equipment, index, updates) {
  return (equipment ?? []).map((item) =>
    item.index === index ? { ...item, ...updates } : item,
  );
}

// Splits `amount` off a stack into a new row right after it: the same item
// (name, notes, category, weapon and magic details), but a fresh id, so it
// starts unequipped, unattuned and not a favourite, and linked attacks and
// charges stay with the original. Returns the list unchanged if the amount
// doesn't leave at least 1 in each stack.
export function splitEquipmentItem(equipment, index, amount) {
  const list = equipment ?? [];
  const position = list.findIndex((item) => item.index === index);
  const original = list[position];
  const count = Math.floor(Number(amount));
  const total = Number(original?.quantity) || 0;
  if (!original || !(count >= 1) || count >= total) return list;
  const copy = {
    ...original,
    index: crypto.randomUUID(),
    quantity: count,
    equipped: false,
    wielded: false,
    attuned: false,
    favorite: false,
  };
  return [...list.slice(0, position), { ...original, quantity: total - count }, copy, ...list.slice(position + 1)];
}

// What goes to another player when an item is given: its details (name,
// notes, category, weapon and magic details) and how many, but nothing that
// belongs to this character (worn, attuned, proficient, favourite, its id).
const NOT_GIVEN = ["index", "equipped", "wielded", "attuned", "proficient", "favorite"];

export function giftCopyOf(item, amount) {
  const details = Object.fromEntries(Object.entries(item ?? {}).filter(([key]) => !NOT_GIVEN.includes(key)));
  return { ...details, quantity: Math.max(1, Math.floor(Number(amount) || 1)) };
}

// A received (or returned) item, ready for this character's Inventory: a
// fresh id, and not worn, attuned or a favourite until they choose.
export function receivedItem(details) {
  return {
    ...giftCopyOf(details, details?.quantity ?? 1),
    index: crypto.randomUUID(),
    attuned: false,
  };
}

export function getAttunedCount(equipment) {
  return (equipment ?? []).filter((item) => item.attuned).length;
}

// --- Inventory weapons linked to attacks -----------------------------------------
//
// A weapon in the inventory can be linked to attacks on the Actions tab, so
// a weapon is set up once. The pieces:
//   item.baseWeapon, magicBonus, isMagic, extraDamage   the weapon's facts
//     (what it is, +1/+2/+3, extra typed damage), kept on the item
//   item.wielded         equipped as a weapon (armor uses item.equipped for
//                        AC; this is separate so AC never changes)
//   attack.inventoryIndex  the item an attack is made with. Several attacks
//                        can point at one item. Each keeps its own copy of
//                        the facts, so everything that reads an attack
//                        (Sharpshooter, Elemental Weapon, typed damage)
//                        works the same whether it's linked or not.
// Attacks with no inventoryIndex (everything saved before this) are
// standalone and always shown. Nothing here changes a sheet unless the
// player equips, edits, links or unlinks something.

const WEAPON_FACT_KEYS = ["baseWeapon", "magicBonus", "isMagic", "extraDamage"];
const sameText = (a, b) => String(a ?? "").trim().toLowerCase() === String(b ?? "").trim().toLowerCase();

// Is this inventory item a weapon? Its category (picked or guessed from the
// SRD or its name), or weapon facts already saved on it.
export function isWeaponItem(item, details = null) {
  if (WEAPON_FACT_KEYS.some((key) => item?.[key] !== undefined && item?.[key] !== "")) return true;
  return getInventoryCategory(item, details) === "weapons";
}

// The weapon facts an item passes to its attacks (only the ones it has).
export function weaponFactsOf(item) {
  const facts = {};
  if (item?.baseWeapon) facts.baseWeapon = item.baseWeapon;
  if (savedMagicBonus(item) !== null) facts.magicBonus = savedMagicBonus(item);
  if (item?.isMagic !== undefined) facts.isMagic = Boolean(item.isMagic);
  if (Array.isArray(item?.extraDamage)) facts.extraDamage = item.extraDamage.map((row) => ({ ...row }));
  return facts;
}

export const linkedAttacksFor = (sheet, itemIndex) =>
  (sheet?.attacks ?? []).filter((attack) => attack.inventoryIndex && attack.inventoryIndex === itemIndex);

// The item an attack is linked to, or null (standalone, or its item is gone).
export const linkedItemFor = (sheet, attack) =>
  attack?.inventoryIndex ? ((sheet?.equipment ?? []).find((item) => item.index === attack.inventoryIndex) ?? null) : null;

// Hidden from Actions: linked to a weapon that's in the inventory but not
// equipped. Its setup is kept, and equipping the weapon brings it back.
export function isAttackPutAway(sheet, attack) {
  const item = linkedItemFor(sheet, attack);
  return Boolean(item && !item.wielded);
}

// Standalone attacks that look like this weapon: the same name, or made
// with the same weapon type ("Wisteria's Kiss" attack, Longbow item).
export function findMatchingAttacks(sheet, item) {
  return (sheet?.attacks ?? []).filter(
    (attack) =>
      !attack.inventoryIndex &&
      (sameText(attack.name, item.name) ||
        (item.baseWeapon && sameText(attack.name, item.baseWeapon)) ||
        (attack.baseWeapon && (sameText(attack.baseWeapon, item.name) || sameText(attack.baseWeapon, item.baseWeapon)))),
  );
}

// What QuestKeeper works out for an attack with this weapon (both ways for
// proficiency, as elsewhere: the item's own P counts too). weapon: the SRD
// weapon, or null when unknown (then nothing is worked out).
function workedNumbersFor(sheet, attackLike, weapon, item) {
  if (!weapon) return [];
  const names = (sheet?.proficiencies ?? []).map((proficiency) => proficiency.name);
  const lists = item?.proficient ? [[...names, weapon.name]] : [names, [...names, weapon.name]];
  return lists.map((proficiencyNames) =>
    getWeaponAttackMath({
      weapon,
      scores: sheet?.abilityScores,
      proficiencyNames,
      proficiencyBonus: getProficiencyBonus(sheet?.level ?? 1),
      magicBonus: attackWeaponFor(attackLike, () => null).magicBonus,
      fightingStyles: getFightingStyles(sheet?.features),
    }),
  );
}

// The weapon an attack-like thing names, by name: "Longbow" for a renamed
// one or a "+1 Longbow".
const weaponNameOf = (attackLike) =>
  splitMagicWeaponName(String(attackLike?.baseWeapon ?? "").trim() || attackLike?.name).baseName;

// A new attack linked to an inventory weapon, with its numbers worked out
// when QuestKeeper knows the weapon. weaponDetailsFor(name): SRD details,
// null for a weapon that isn't in the SRD, or undefined while its details are
// still loading. Then the attack is marked numbersPending and its numbers
// are filled in as soon as they load (fillPendingAttacks), so a new player
// never has to repair a new attack.
export function createLinkedAttack(sheet, item, weaponDetailsFor = () => null) {
  const facts = weaponFactsOf(item);
  const draft = { name: item.name, ...facts };
  const { weapon } = attackWeaponFor(draft, weaponDetailsFor);
  const loading = !weapon && weaponDetailsFor(weaponNameOf(draft)) === undefined;
  // Trained only if the Proficiencies list or the item's own P says so.
  const [math] = workedNumbersFor(sheet, draft, weapon, item);
  return {
    ...createAttack({
      name: item.name,
      toHit: math ? math.toHit : 0,
      damage: math ? math.damage : "",
      damageType: weapon?.damage?.damage_type?.name ?? "",
      notes: weapon ? describeWeaponNotes(weapon, item.quantity ?? 1) : "",
      baseWeapon: facts.baseWeapon ?? "",
      magicBonus: facts.magicBonus ?? null,
      isMagic: Boolean(facts.isMagic),
      extraDamage: facts.extraDamage ?? [],
    }),
    inventoryIndex: item.index,
    ...(loading ? { numbersPending: true } : {}),
  };
}

// Fills in the numbers of attacks marked numbersPending once their weapon's
// details have loaded: to hit, damage, damage type and notes, worked out as
// for a new attack. One whose weapon turns out not to be in the SRD (a
// homebrew weapon) just loses the mark; its numbers are the player's to type.
// Returns the same sheet when nothing changed, so it's safe to run often.
export function fillPendingAttacks(sheet, weaponDetailsFor = () => undefined) {
  let changed = false;
  const attacks = (sheet?.attacks ?? []).map((attack) => {
    if (!attack.numbersPending) return attack;
    const details = weaponDetailsFor(weaponNameOf(attack));
    if (details === undefined) return attack;
    changed = true;
    const next = { ...attack };
    delete next.numbersPending;
    const { weapon } = attackWeaponFor(attack, weaponDetailsFor);
    if (!weapon) return next;
    const [math] = workedNumbersFor(sheet, attack, weapon, linkedItemFor(sheet, attack));
    return {
      ...next,
      toHit: math.toHit,
      damage: math.damage,
      damageType: attack.damageType || (weapon.damage?.damage_type?.name ?? ""),
      notes: attack.notes || describeWeaponNotes(weapon, linkedItemFor(sheet, attack)?.quantity ?? 1),
    };
  });
  return changed ? { ...sheet, attacks } : sheet;
}

const withItem = (sheet, itemIndex, updates) => ({
  ...sheet,
  equipment: updateEquipmentItem(sheet.equipment, itemIndex, updates),
});

// Equips a weapon. choice says what to do with its attacks:
//   "auto"   linked attacks come back; with none, a matching standalone
//            attack needs the player's choice (returned as needsChoice), or
//            a new linked attack is made when nothing matches
//   "link:<attack index>"  link that standalone attack (its numbers are kept)
//   "new"    make a new linked attack
//   "none"   just equip it
// Returns { sheet, needsChoice?: [matching attacks] }; with needsChoice the
// sheet is unchanged.
export function equipWeapon(sheet, itemIndex, weaponDetailsFor = () => null, choice = "auto") {
  const item = (sheet?.equipment ?? []).find((entry) => entry.index === itemIndex);
  if (!item) return { sheet };
  const equipped = withItem(sheet, itemIndex, { wielded: true });
  if (choice === "none") return { sheet: equipped };
  if (choice.startsWith("link:")) return { sheet: linkAttack(equipped, choice.slice(5), itemIndex) };
  if (choice === "auto") {
    if (linkedAttacksFor(sheet, itemIndex).length > 0) return { sheet: equipped };
    const matches = findMatchingAttacks(sheet, item);
    if (matches.length > 0) return { sheet, needsChoice: matches };
  }
  return { sheet: { ...equipped, attacks: [...(equipped.attacks ?? []), createLinkedAttack(equipped, item, weaponDetailsFor)] } };
}

// Puts a weapon away: its linked attacks are hidden, never deleted.
export const unequipWeapon = (sheet, itemIndex) => withItem(sheet, itemIndex, { wielded: false });

// Is a weapon fact empty (nothing set up): missing, 0, false, "" or [].
const isEmptyFact = (value) =>
  value === undefined || value === null || value === "" || value === 0 || value === false || (Array.isArray(value) && value.length === 0);

// Links a standalone attack to an item. Facts the item doesn't have yet are
// filled from the attack (so an attack set up first, like a +2 bow, teaches
// the item its +2, and the bonus is never lost); after that they're shared.
// A +N read from the attack's name counts as its magic bonus. Numbers are kept.
export function linkAttack(sheet, attackIndex, itemIndex) {
  const item = (sheet?.equipment ?? []).find((entry) => entry.index === itemIndex);
  const attack = (sheet?.attacks ?? []).find((entry) => entry.index === attackIndex);
  if (!item || !attack) return sheet;
  const attackFacts = { ...attack, magicBonus: attackWeaponFor(attack, () => null).magicBonus };
  const fromAttack = {};
  WEAPON_FACT_KEYS.forEach((key) => {
    if (isEmptyFact(item[key]) && !isEmptyFact(attackFacts[key])) fromAttack[key] = attackFacts[key];
  });
  const next = Object.keys(fromAttack).length ? withItem(sheet, itemIndex, fromAttack) : sheet;
  // Empty facts aren't written onto an attack that never had them, so an
  // older attack with a +2 typed into its numbers can still be spotted (the
  // "out of date" notice offers to mark it +2 rather than take it off).
  const facts = Object.fromEntries(
    Object.entries(weaponFactsOf({ ...item, ...fromAttack })).filter(
      ([key, value]) => !(isEmptyFact(value) && attack[key] === undefined),
    ),
  );
  return { ...next, attacks: updateAttack(next.attacks, attackIndex, { ...facts, inventoryIndex: itemIndex }) };
}

// Unlinks an attack: it becomes standalone, with everything it had.
export function unlinkAttack(sheet, attackIndex) {
  return {
    ...sheet,
    attacks: (sheet?.attacks ?? []).map((attack) => {
      if (attack.index !== attackIndex) return attack;
      const copy = { ...attack };
      delete copy.inventoryIndex;
      return copy;
    }),
  };
}

// After a linked weapon changes (edited in Inventory, or its facts edited on
// one of its attacks), its attacks follow. For each linked attack:
//   - the facts (weapon type, magic, extra damage) are copied over
//   - the name follows only if it was the item's old name
//   - to hit and damage are worked out again only if they still matched
//     what was worked out before (never for "Keep mine" attacks, or numbers
//     the player typed); otherwise the "out of date" notice offers it
// before: the item as it was. skipAttack: the attack the change came from
// (its own numbers were just saved by the player).
export function syncLinkedAttacks(sheet, itemIndex, before, weaponDetailsFor = () => null, { skipAttack = null } = {}) {
  const item = (sheet?.equipment ?? []).find((entry) => entry.index === itemIndex);
  if (!item) return sheet;
  const facts = weaponFactsOf(item);
  const attacks = (sheet.attacks ?? []).map((attack) => {
    if (attack.inventoryIndex !== itemIndex) return attack;
    const next = { ...attack, ...facts };
    if (!item.baseWeapon) delete next.baseWeapon;
    if (before && sameText(attack.name, before.name)) next.name = item.name;
    if (attack.index === skipAttack || attack.manual) return next;
    const { weapon: oldWeapon } = attackWeaponFor(attack, weaponDetailsFor);
    const { weapon } = attackWeaponFor(next, weaponDetailsFor);
    // Which way it matched (trained or not) is kept for the new numbers.
    const matched = workedNumbersFor(sheet, attack, oldWeapon, before ?? item).findIndex(
      (math) => math.toHit === Number(attack.toHit) && math.damage === attack.damage,
    );
    if (matched === -1) return next;
    // A new weapon type whose details are still loading: filled in on arrival.
    if (!weapon && weaponDetailsFor(weaponNameOf(next)) === undefined) return { ...next, numbersPending: true };
    if (!weapon) return next;
    const options = workedNumbersFor(sheet, next, weapon, item);
    const fresh = options[Math.min(matched, options.length - 1)];
    return { ...next, toHit: fresh.toHit, damage: fresh.damage };
  });
  return { ...sheet, attacks };
}

// The facts edited on a linked attack go back to its item, then to the
// item's other attacks, so the weapon is described once.
export function shareAttackFacts(sheet, attackIndex, weaponDetailsFor = () => null) {
  const attack = (sheet?.attacks ?? []).find((entry) => entry.index === attackIndex);
  const item = linkedItemFor(sheet, attack);
  if (!item) return sheet;
  const updates = {};
  WEAPON_FACT_KEYS.forEach((key) => {
    updates[key] = attack[key];
  });
  if (!attack.baseWeapon) updates.baseWeapon = undefined;
  const next = withItem(sheet, item.index, updates);
  return syncLinkedAttacks(next, item.index, item, weaponDetailsFor, { skipAttack: attackIndex });
}

// Removing an inventory item never removes what's set up from it: its
// attacks stay on the Actions tab and its charges stay on the Resources tab,
// each unlinked.
export function removeEquipmentKeepingAttacks(sheet, itemIndex) {
  const unlinked = linkedAttacksFor(sheet, itemIndex).reduce((next, attack) => unlinkAttack(next, attack.index), sheet);
  return {
    ...unlinked,
    equipment: removeEquipmentItem(unlinked.equipment, itemIndex),
    ...(unlinked.resources ? { resources: unlinkItemResources(unlinked.resources, itemIndex) } : {}),
  };
}

// --- An item's charges --------------------------------------------------------------
//
// A magic item's charges (a wand's 3) are an ordinary resource with
// itemIndex set to the item. There's only ever one copy: the Inventory row
// and the Resources tab both show and change that same resource. Items with
// no charges have no resource and are unchanged.

const unlinkItemResources = (resources, itemIndex) =>
  resources.map((resource) => {
    if (resource.itemIndex !== itemIndex) return resource;
    const copy = { ...resource };
    delete copy.itemIndex;
    return copy;
  });

// The resource holding this item's charges, or null.
export const itemChargesFor = (sheet, item) =>
  (sheet?.resources ?? []).find((resource) => item?.index && resource.itemIndex === item.index) ?? null;

// Resources not tied to any item, which an item could take over (keeping
// the charges already used).
export const unlinkedResources = (sheet) => (sheet?.resources ?? []).filter((resource) => !resource.itemIndex);

// Sets up an item's charges from the item editor:
//   charges: { max, resetOn, regain, linkResourceId }
//   - linkResourceId: take over an existing resource (its charges left and
//     its settings stay as they are)
//   - max of 0 or blank: the item has no charges. A resource it had is
//     unlinked, never deleted (it stays on the Resources tab).
//   - otherwise the linked resource is created or updated; charges left are
//     kept (only cut down to a lower maximum).
// before: the item as it was, so a resource named after it follows a rename.
export function setItemCharges(sheet, item, charges = {}, before = null) {
  const resources = sheet?.resources ?? [];
  const existing = itemChargesFor(sheet, item);
  if (charges.linkResourceId) {
    const chosen = resources.find((resource) => resource.id === charges.linkResourceId && !resource.itemIndex);
    if (!chosen) return sheet;
    const freed = existing ? unlinkItemResources(resources, item.index) : resources;
    return {
      ...sheet,
      resources: freed.map((resource) => (resource.id === chosen.id ? { ...resource, itemIndex: item.index } : resource)),
    };
  }
  const max = Math.floor(Number(charges.max) || 0);
  if (max < 1) {
    return existing ? { ...sheet, resources: unlinkItemResources(resources, item.index) } : sheet;
  }
  const resetOn = RESET_ON.includes(charges.resetOn) ? charges.resetOn : "dawn";
  const regain = resetOn === "dawn" ? cleanRegain(charges.regain) : "";
  if (!existing) {
    const created = createResource({ name: item.name, max, resetOn, regain, itemIndex: item.index });
    return { ...sheet, resources: [...resources, created] };
  }
  const renamed = before && existing.name === before.name ? item.name : existing.name;
  return {
    ...sheet,
    resources: resources.map((resource) => {
      if (resource.id !== existing.id) return resource;
      const next = { ...resource, name: renamed, max, resetOn, current: Math.min(Number(resource.current) || 0, max) };
      if (regain) next.regain = regain;
      else delete next.regain;
      return next;
    }),
  };
}

// --- Magic item details ----------------------------------------------------------------
//
// Optional facts on an inventory item, all from the item editor's "Magic
// item details": rarity, itemType, requiresAttunement and attunementBy
// ("a ranger or druid"). Requiring attunement is separate from being
// attuned (the ★, item.attuned): an item's description saying "requires
// attunement" changes neither, and adding an item never attunes it.

export const ITEM_RARITIES = ["", "Common", "Uncommon", "Rare", "Very rare", "Legendary", "Artifact"];
export const ITEM_TYPES = [
  "",
  "Wondrous item",
  "Wand",
  "Staff",
  "Rod",
  "Ring",
  "Armor",
  "Weapon",
  "Potion",
  "Scroll",
];

// An item's own spell save DC or spell attack bonus (a wand that says "save
// DC 15"), from the editor: mode "" (not used), "fixed" with a number, or
// "mine" (the wielder's own, worked out live, so it follows level-ups).
// Saved as a number, "mine", or left off.
function cleanItemNumber(mode, value, { min, max }) {
  if (mode === "mine") return "mine";
  if (mode !== "fixed") return undefined;
  const number = Math.round(Number(value));
  return Number.isFinite(number) && String(value ?? "").trim() !== "" ? Math.max(min, Math.min(max, number)) : undefined;
}

// "+1" from the editor's bonus boxes, kept to 1 to 5; blank or 0 is none.
function cleanBonus(value) {
  const number = Math.round(Number(String(value ?? "").replace("+", "")));
  return Number.isFinite(number) && number > 0 ? Math.min(5, number) : undefined;
}

// The DC and spell attack an item uses: { saveDc, spellAttack }, each a
// number or null (not used). mine: the character's own { saveDc,
// spellAttack }, or null when they don't cast spells; then a "use mine"
// item shows nothing rather than a made-up number.
export function itemSpellNumbers(item, mine = null) {
  const pick = (value, own) => (value === "mine" ? (own ?? null) : typeof value === "number" ? value : null);
  return { saveDc: pick(item?.saveDc, mine?.saveDc), spellAttack: pick(item?.spellAttack, mine?.spellAttack) };
}

// --- Items that raise your spell save DC and spell attack ---------------------------
//
// A Moon Sickle, a Wand of the War Mage or an Amulet of the Devout adds to
// the wielder's own spell attack rolls and/or spell save DC. Such an item
// has spellAttackBonus and/or spellDcBonus (+1, +2...). It counts while it's
// attuned, or always for one that doesn't need attunement; unattune it and
// it stops. Two items do add up (the rules allow it; the DM can say no).

const itemBonusActive = (item) => (item?.requiresAttunement ? Boolean(item.attuned) : true);

// { dc, attack, sources: [{ name, dc, attack }] } from the items that count.
export function getItemSpellBonuses(sheet) {
  const sources = (sheet?.equipment ?? [])
    .filter(itemBonusActive)
    .map((item) => ({
      name: item.name,
      dc: Number(item.spellDcBonus) || 0,
      attack: Number(item.spellAttackBonus) || 0,
    }))
    .filter((source) => source.dc || source.attack);
  return {
    dc: sources.reduce((sum, source) => sum + source.dc, 0),
    attack: sources.reduce((sum, source) => sum + source.attack, 0),
    sources,
  };
}

// The character's spell save DC and spell attack, everything counted (the
// spellcasting ability, proficiency, and items above). One place, so the
// Spells tab, "Use mine" items, a summon's attack and the DM's card agree.
// null when the character has no spellcasting ability.
export function getSpellNumbers(sheet) {
  const ability = sheet?.class?.spellcastingAbility ?? getSpellcastingAbility(sheet?.class ?? null);
  if (!ability) return null;
  const score = sheet?.abilityScores?.[ability] ?? 10;
  const proficiency = getProficiencyBonus(sheet?.level ?? 1);
  const bonuses = getItemSpellBonuses(sheet);
  return {
    ability,
    saveDc: getSpellSaveDC(score, proficiency) + bonuses.dc,
    spellAttack: getSpellAttackModifier(score, proficiency) + bonuses.attack,
    bonuses,
  };
}

// The item's magic details tidied for saving: blank ones are left off, so
// a plain item (rope, torches) stays exactly as it was.
export function cleanMagicDetails(values = {}) {
  const rarity = ITEM_RARITIES.includes(values.rarity) ? values.rarity : "";
  const itemType = String(values.itemType ?? "").trim().slice(0, 40);
  const requiresAttunement = Boolean(values.requiresAttunement);
  const attunementBy = requiresAttunement ? String(values.attunementBy ?? "").trim().slice(0, 60) : "";
  return {
    rarity: rarity || undefined,
    itemType: itemType || undefined,
    requiresAttunement: requiresAttunement || undefined,
    attunementBy: attunementBy || undefined,
    saveDc: cleanItemNumber(values.saveDcMode, values.saveDcValue, { min: 1, max: 30 }),
    spellAttack: cleanItemNumber(values.attackMode, values.attackValue, { min: -5, max: 20 }),
    spellDcBonus: cleanBonus(values.spellDcBonus),
    spellAttackBonus: cleanBonus(values.spellAttackBonus),
  };
}

// One short line about an item: "Rare wand · Requires attunement by a
// ranger". Empty for a plain item.
export function describeMagicItem(item) {
  const kind = [item?.rarity, item?.itemType ? (item?.rarity ? item.itemType.toLowerCase() : item.itemType) : ""]
    .filter(Boolean)
    .join(" ");
  const attunement = item?.requiresAttunement
    ? `Requires attunement${item.attunementBy ? ` by ${item.attunementBy}` : ""}`
    : "";
  return [kind, attunement].filter(Boolean).join(" · ");
}

// Clicking a skill's badge steps through: not proficient -> proficient ->
// expertise -> not proficient.
export function cycleSkillProficiency(skills, expertise, skillIndex) {
  const isProficient = Boolean(skills?.[skillIndex]);
  const hasExpertise = Boolean(expertise?.[skillIndex]);
  const nextExpertise = { ...(expertise ?? {}) };

  if (!isProficient) {
    return {
      skills: { ...(skills ?? {}), [skillIndex]: true },
      skillExpertise: nextExpertise,
    };
  }

  if (!hasExpertise) {
    nextExpertise[skillIndex] = true;
    return { skills: { ...skills }, skillExpertise: nextExpertise };
  }

  delete nextExpertise[skillIndex];
  return {
    skills: { ...skills, [skillIndex]: false },
    skillExpertise: nextExpertise,
  };
}

export function toggleSkillProficiency(skills, skillIndex) {
  return { ...(skills ?? {}), [skillIndex]: !skills?.[skillIndex] };
}

// baseWeapon: the SRD weapon a renamed one is ("Longbow" for "Wisteria's
// Kiss"), so its numbers can still be worked out.
// magicBonus, isMagic and extraDamage are optional, so attacks saved before
// they existed still work: magicBonus is the weapon's +1/+2/+3 (counted in
// to hit and the weapon's own damage), isMagic marks a magic weapon with no
// bonus, and extraDamage is damage the weapon always adds in its own type
// ([{ dice: "1d4", type: "psychic", source: "Wisteria's Kiss", condition: "" }];
// one with a condition, like "vs undead", is only added when switched on).
export function createAttack({
  name,
  toHit,
  damage,
  damageType,
  notes,
  baseWeapon = "",
  magicBonus = null,
  isMagic = false,
  extraDamage = [],
}) {
  return {
    index: crypto.randomUUID(),
    name,
    toHit: Number(toHit) || 0,
    damage: damage || "",
    damageType: damageType || "",
    notes: notes || "",
    ...(baseWeapon ? { baseWeapon } : {}),
    ...(magicBonus !== null && magicBonus !== undefined ? { magicBonus } : {}),
    ...(isMagic ? { isMagic: true } : {}),
    ...(extraDamage.length > 0 ? { extraDamage } : {}),
  };
}

// The editor's Magic choice: not magic, magic with no bonus (a Flame Tongue),
// or a +1, +2 or +3 weapon. The bonus is added to to hit and the weapon's own
// damage, and the "out of date" check counts it.
export const MAGIC_OPTIONS = [
  { value: "", label: "Not magic" },
  { value: "0", label: "Magic, no bonus" },
  { value: "1", label: "Magic +1" },
  { value: "2", label: "Magic +2" },
  { value: "3", label: "Magic +3" },
];


// The editor's "Magic" choice ("" not magic, "0" magic with no bonus, "1" to
// "3" a +N weapon) as the fields saved on the attack. An empty choice also
// clears a bonus read from the name, so "No" always means no.
export function magicChoiceToFields(choice) {
  const text = String(choice ?? "");
  if (text === "") return { magicBonus: 0, isMagic: false };
  const bonus = Number(text);
  return { magicBonus: Number.isInteger(bonus) && bonus > 0 ? bonus : 0, isMagic: true };
}

// And back: what the editor's Magic choice shows for a saved attack.
export function magicChoiceFor(attack) {
  const { magicBonus } = attackWeaponFor(attack, () => null);
  if (magicBonus > 0) return String(magicBonus);
  return attack?.isMagic ? "0" : "";
}

// The extra damage rows from the editor, tidied for saving: rows with no
// dice are dropped, and the rest are trimmed.
export function cleanExtraDamage(rows = []) {
  return (Array.isArray(rows) ? rows : [])
    .map((row) => ({
      dice: String(row?.dice ?? "").replace(/\s+/g, ""),
      type: String(row?.type ?? "").trim().toLowerCase(),
      source: String(row?.source ?? "").trim(),
      condition: String(row?.condition ?? "").trim(),
    }))
    .filter((row) => row.dice);
}

export function removeAttack(attacks, index) {
  return (attacks ?? []).filter((attack) => attack.index !== index);
}

export function updateAttack(attacks, index, updates) {
  return (attacks ?? []).map((attack) =>
    attack.index === index ? { ...attack, ...updates } : attack,
  );
}

// source: where it came from when it was added from the SRD or homebrew
// ({ type: "race" | "subrace" | "class" | "subclass", id, key, level }).
// Typed-in features have none.
// choices: picks it asks for (see featureChoices.js), saved with it.
// A feature or feat for the sheet. A book option typed in on level-up keeps
// a link to where it's written up (web links only), never the book's text.
export function createFeat({ name, description, source = null, choices = null, link = "" }) {
  const safeLink = getSafeSpellLink(link);
  return {
    index: crypto.randomUUID(),
    name,
    description: description || "",
    ...(source ? { source } : {}),
    ...(choices?.length ? { choices } : {}),
    ...(safeLink ? { link: safeLink } : {}),
  };
}

export function removeFeat(feats, index) {
  return (feats ?? []).filter((feat) => feat.index !== index);
}

export function updateFeat(feats, index, updates) {
  return (feats ?? []).map((feat) =>
    feat.index === index ? { ...feat, ...updates } : feat,
  );
}

// A spell added by hand on the Spells tab. It can be an SRD spell or any typed
// name, with an optional link to where the book's text lives (never the text
// itself). "bonusSpell" marks one that doesn't count toward spells known,
// like a subclass's always-known spells.
export function addManualSpell(sheet, { name, level, notes, components, bonusSpell, link, facts = {} }) {
  const base = sheet.spellcasting ?? {
    type: sheet.class?.spellcastingType ?? "known",
    cantripsKnown: [],
    spellsKnown: [],
  };

  const numericLevel = Number(level);
  const entry = {
    index: crypto.randomUUID(),
    name,
    level: numericLevel,
    notes: notes || "",
    components: components || "",
    // School, casting time, duration, concentration, ritual (for sorting).
    ...facts,
    ...(bonusSpell ? { bonusSpell: true } : {}),
    ...(link ? { link } : {}),
    // A Wizard's new spell goes in the spellbook, not on the prepared list.
    ...(keepsSpellbook(sheet.class) && numericLevel > 0 && !bonusSpell ? { prepared: false } : {}),
  };

  if (numericLevel === 0) {
    return { ...base, cantripsKnown: [...base.cantripsKnown, entry] };
  }

  return { ...base, spellsKnown: [...base.spellsKnown, entry] };
}

// Only web links can be opened from a spell, so a typed "javascript:" can't run.
export function getSafeSpellLink(link) {
  const trimmed = String(link ?? "").trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : "";
}

export function removeSpell(spellcasting, listKey, index) {
  return {
    ...spellcasting,
    [listKey]: spellcasting[listKey].filter((spell) => spell.index !== index),
  };
}

export function updateSpell(spellcasting, listKey, index, updates) {
  const current = spellcasting[listKey].find((spell) => spell.index === index);
  if (!current) return spellcasting;

  const updated = {
    ...current,
    ...updates,
    level: Number(updates.level ?? current.level),
  };
  const targetListKey = updated.level === 0 ? "cantripsKnown" : "spellsKnown";

  const withoutOld = {
    ...spellcasting,
    [listKey]: spellcasting[listKey].filter((spell) => spell.index !== index),
  };

  return {
    ...withoutOld,
    [targetListKey]: [...withoutOld[targetListKey], updated],
  };
}

// Full-caster spell slot table (Bard, Cleric, Druid, Sorcerer, Wizard), by
// character level 1-20. Each row is slot counts for spell levels 1-9 in
// order. Half-casters reuse this same table (see getSpellSlotProgression)
// rather than needing their own - a half-caster's slots at level L exactly
// match this table's row at level ceil(L/2), verified against all 20 levels.
const FULL_CASTER_SLOT_TABLE = {
  1: [2, 0, 0, 0, 0, 0, 0, 0, 0],
  2: [3, 0, 0, 0, 0, 0, 0, 0, 0],
  3: [4, 2, 0, 0, 0, 0, 0, 0, 0],
  4: [4, 3, 0, 0, 0, 0, 0, 0, 0],
  5: [4, 3, 2, 0, 0, 0, 0, 0, 0],
  6: [4, 3, 3, 0, 0, 0, 0, 0, 0],
  7: [4, 3, 3, 1, 0, 0, 0, 0, 0],
  8: [4, 3, 3, 2, 0, 0, 0, 0, 0],
  9: [4, 3, 3, 3, 1, 0, 0, 0, 0],
  10: [4, 3, 3, 3, 2, 0, 0, 0, 0],
  11: [4, 3, 3, 3, 2, 1, 0, 0, 0],
  12: [4, 3, 3, 3, 2, 1, 0, 0, 0],
  13: [4, 3, 3, 3, 2, 1, 1, 0, 0],
  14: [4, 3, 3, 3, 2, 1, 1, 0, 0],
  15: [4, 3, 3, 3, 2, 1, 1, 1, 0],
  16: [4, 3, 3, 3, 2, 1, 1, 1, 0],
  17: [4, 3, 3, 3, 2, 1, 1, 1, 1],
  18: [4, 3, 3, 3, 3, 1, 1, 1, 1],
  19: [4, 3, 3, 3, 3, 2, 1, 1, 1],
  20: [4, 3, 3, 3, 3, 2, 2, 1, 1],
};

// Warlock Pact Magic: a handful of slots that are all the same spell level,
// which itself scales with character level - a completely different system
// from every other caster, but it still fits the existing 9-row
// {level, max} shape (only one row is ever nonzero).
const WARLOCK_PACT_MAGIC_TABLE = {
  1: { slots: 1, slotLevel: 1 },
  2: { slots: 2, slotLevel: 1 },
  3: { slots: 2, slotLevel: 2 },
  4: { slots: 2, slotLevel: 2 },
  5: { slots: 2, slotLevel: 3 },
  6: { slots: 2, slotLevel: 3 },
  7: { slots: 2, slotLevel: 4 },
  8: { slots: 2, slotLevel: 4 },
  9: { slots: 2, slotLevel: 5 },
  10: { slots: 2, slotLevel: 5 },
  11: { slots: 3, slotLevel: 5 },
  12: { slots: 3, slotLevel: 5 },
  13: { slots: 3, slotLevel: 5 },
  14: { slots: 3, slotLevel: 5 },
  15: { slots: 3, slotLevel: 5 },
  16: { slots: 3, slotLevel: 5 },
  17: { slots: 4, slotLevel: 5 },
  18: { slots: 4, slotLevel: 5 },
  19: { slots: 4, slotLevel: 5 },
  20: { slots: 4, slotLevel: 5 },
};

export function getSpellSlotProgression(classRef, level) {
  const clampedLevel = Math.max(1, Math.min(20, level));
  const emptyRows = () =>
    Array.from({ length: 9 }, (_, i) => ({ level: i + 1, max: 0 }));
  const { progression } = classRules(classRef);

  if (progression === "pact") {
    const { slots, slotLevel } = WARLOCK_PACT_MAGIC_TABLE[clampedLevel];
    return emptyRows().map((row) =>
      row.level === slotLevel ? { ...row, max: slots } : row,
    );
  }

  // Half casters: Paladins and Rangers from level 2; "half-early" (like the
  // Artificer) the same table but starting at level 1.
  if (progression === "half" || progression === "half-early") {
    if (progression === "half" && clampedLevel < 2) return emptyRows();
    const row = FULL_CASTER_SLOT_TABLE[Math.ceil(clampedLevel / 2)];
    return row.map((max, i) => ({ level: i + 1, max }));
  }

  if (progression === "full") {
    const row = FULL_CASTER_SLOT_TABLE[clampedLevel];
    return row.map((max, i) => ({ level: i + 1, max }));
  }

  return emptyRows();
}

// The highest spell level a class can cast at a character level, read from its
// slot table: a level 5 Wizard gets 3, a level 5 Paladin 2. 0 = cantrips only.
export function getMaxSpellLevel(classRef, level) {
  const withSlots = getSpellSlotProgression(classRef, level).filter((row) => row.max > 0);
  return withSlots.length ? withSlots[withSlots.length - 1].level : 0;
}

// When a class's own spellcasting hasn't started at this level (Paladins and
// Rangers get theirs at 2): { className, level }. Null when it already has,
// or when the class has no spell slots at all.
export function getSpellsStartAt(classRef, level) {
  if (getMaxSpellLevel(classRef, level) > 0) return null;
  for (let next = (level ?? 1) + 1; next <= 20; next += 1) {
    if (getMaxSpellLevel(classRef, next) > 0) {
      return { className: classRef?.name ?? "Your class", level: next };
    }
  }
  return null;
}

export function applySpellSlotProgression(spellcasting, classRef, level) {
  const progression = getSpellSlotProgression(classRef, level);
  const base = spellcasting ?? {
    type: getSpellcastingType(classRef) ?? "known",
    cantripsKnown: [],
    spellsKnown: [],
  };

  return {
    ...base,
    spellSlots: progression.map(({ level: slotLevel, max }) => ({
      level: slotLevel,
      max,
      current: max,
    })),
  };
}

function createDefaultSpellSlots() {
  return [1, 2, 3, 4, 5, 6, 7, 8, 9].map((level) => ({
    level,
    max: 0,
    current: 0,
  }));
}

export function getSpellSlots(spellcasting) {
  return spellcasting?.spellSlots ?? createDefaultSpellSlots();
}

export function setSpellSlot(spellcasting, level, field, value) {
  const base = spellcasting ?? {
    type: "known",
    cantripsKnown: [],
    spellsKnown: [],
  };
  const spellSlots = getSpellSlots(base);

  const updatedSlots = spellSlots.map((slot) =>
    slot.level === level ? { ...slot, [field]: Math.max(0, value) } : slot,
  );

  return { ...base, spellSlots: updatedSlots };
}

export function getInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

// ---------------------------------------------------------------------------
// Optional class features from Tasha's Cauldron of Everything (2014 rules).
// A table chooses each one on its own: a Ranger can take Favored Foe and keep
// Natural Explorer. They're off unless the player switches them on, and
// QuestKeeper keeps only their names, the numbers they change and a link to
// where they're written up, never the book's text.
const TASHAS_RANGER_LINK = "https://dnd5e.wikidot.com/ranger";

export const OPTIONAL_CLASS_FEATURES = {
  ranger: [
    {
      key: "favoredFoe",
      name: "Favored Foe",
      replaces: "Favored Enemy",
      link: TASHAS_RANGER_LINK,
      grants: [
        {
          level: 1,
          name: "Favored Foe",
          // Extra damage on a marked target, by Ranger level.
          damageByLevel: [[14, "1d8"], [6, "1d6"], [1, "1d4"]],
          note: "Needs concentration; once per turn",
          resource: { resetOn: "long", perProficiency: true },
        },
      ],
    },
    {
      key: "deftExplorer",
      name: "Deft Explorer",
      replaces: "Natural Explorer",
      link: TASHAS_RANGER_LINK,
      grants: [
        { level: 1, name: "Deft Explorer: Canny", expertise: 1, languages: 2 },
        { level: 6, name: "Deft Explorer: Roving", speed: 5, note: "Climbing and swimming speed equal to your walking speed" },
        {
          level: 10,
          name: "Deft Explorer: Tireless",
          resource: { resetOn: "long", perProficiency: true },
          note: "Action: gain 1d8 + Wisdom modifier temporary HP. A short rest removes 1 level of exhaustion",
          // A tap-to-roll for the temporary HP, with this character's Wisdom.
          roll: { label: "Tireless temporary HP", dice: "1d8", ability: "wisdom" },
        },
      ],
    },
    {
      key: "naturesVeil",
      name: "Nature's Veil",
      replaces: "Hide in Plain Sight",
      link: TASHAS_RANGER_LINK,
      grants: [
        {
          level: 10,
          name: "Nature's Veil",
          note: "Bonus action: invisible until the start of your next turn",
          resource: { resetOn: "long", perProficiency: true },
        },
      ],
    },
    {
      key: "primalAwareness",
      name: "Primal Awareness",
      replaces: "Primeval Awareness",
      link: TASHAS_RANGER_LINK,
      grants: [
        {
          level: 3,
          name: "Primal Awareness",
          note: "Each of its spells can be cast once per long rest without a slot",
        },
      ],
      // Always known; they don't count toward spells known. Components are
      // given so book spells like Beast Sense (not in the SRD) aren't blank.
      spells: [
        { level: 3, name: "Speak with Animals", spellLevel: 1, components: "V, S" },
        { level: 5, name: "Beast Sense", spellLevel: 2, components: "S" },
        { level: 9, name: "Speak with Plants", spellLevel: 3, components: "V, S" },
        { level: 13, name: "Locate Creature", spellLevel: 4, components: "V, S, M" },
        { level: 17, name: "Commune with Nature", spellLevel: 5, components: "V, S" },
      ],
      // A free cast of each spell per long rest, tracked as one pool.
      freeCasts: "Primal Awareness free casts",
    },
  ],
};

export function getOptionalClassFeatures(characterClass) {
  return OPTIONAL_CLASS_FEATURES[characterClass?.id] ?? [];
}

const sameName = (a, b) => String(a ?? "").trim().toLowerCase() === String(b ?? "").trim().toLowerCase();
const startsWithName = (name, prefix) =>
  String(name ?? "").trim().toLowerCase().startsWith(String(prefix).toLowerCase());

// True when a switched-on option replaces this feature: Favored Foe replaces
// every "Favored Enemy (n types)", so none of them are added or asked about.
export function isReplacedByOption(sheet, featureName) {
  return getOptionalClassFeatures(sheet?.class).some(
    (option) => sheet?.optionalFeatures?.[option.key] && startsWithName(featureName, option.replaces),
  );
}

// The Favored Foe die (or any grant's damage) at a level: "1d6" at 6.
export function getGrantDamage(grant, level) {
  return grant?.damageByLevel?.find(([from]) => level >= from)?.[1] ?? "";
}

// Adds one option's grants and spells for levels from..to (inclusive) to the
// sheet: the features (name and link only), resources, speed, a languages
// reminder and an Expertise pick. Used when switching an option on (levels
// 1 to the current level) and on each level-up (just that level).
function addOptionGains(sheet, option, from, to) {
  let next = { ...sheet };
  const have = (name) => (next.features ?? []).some((feature) => sameName(feature.name, name));
  const proficiency = getProficiencyBonus(to);

  option.grants
    .filter((grant) => grant.level >= from && grant.level <= to && !have(grant.name))
    .forEach((grant) => {
      const choices = grant.expertise
        ? [
            {
              key: "expertise_skill",
              label: "Expertise skill",
              choose: grant.expertise,
              // Expertise needs proficiency; skills already doubled stay
              // pickable so one set by hand can be given this source.
              options: SKILLS.filter((skill) => next.skills?.[skill.index]).map((skill) => skill.index),
              picked: [],
              grantsExpertise: true,
            },
          ]
        : null;
      next.features = [
        ...(next.features ?? []),
        {
          ...createFeat({ name: grant.name, description: "", choices, link: option.link }),
          // How much speed this feature added (Roving: 5), so switching it off
          // takes back exactly that and nothing the player typed.
          ...(grant.speed ? { speedBonus: grant.speed } : {}),
        },
      ];
      if (grant.resource) {
        next.resources = [
          ...(next.resources ?? []),
          {
            ...createResource({ name: grant.name, max: proficiency, resetOn: grant.resource.resetOn }),
            perProficiency: true,
          },
        ];
      }
      // The sheet's speed lives in combat.speed (the Speed box).
      if (grant.speed) {
        next.combat = {
          ...(next.combat ?? {}),
          speed: (Number(next.combat?.speed) || 30) + grant.speed,
        };
      }
      if (grant.languages) {
        const reminder = `Choose ${grant.languages} more (${grant.name.replace(/^.*: /, "")})`;
        next.languages = [String(next.languages ?? "").trim(), reminder].filter(Boolean).join("\n");
      }
    });

  const spellsKnown = next.spellcasting?.spellsKnown ?? [];
  const newSpells = (option.spells ?? [])
    .filter((spell) => spell.level >= from && spell.level <= to)
    .filter((spell) => !spellsKnown.some((known) => sameName(known.name, spell.name)))
    .map((spell) => ({
      index: crypto.randomUUID(),
      name: spell.name,
      level: spell.spellLevel,
      notes: "",
      components: spell.components ?? "",
      // Locked like a racial cantrip: shown as "From Primal Awareness", and
      // never offered in a level-up swap.
      locked: true,
      grantedBy: option.name,
      acquiredAtLevel: spell.level,
    }));
  if (newSpells.length > 0) {
    const base = next.spellcasting ?? { type: "known", cantripsKnown: [], spellsKnown: [] };
    next.spellcasting = { ...base, spellsKnown: [...(base.spellsKnown ?? []), ...newSpells] };
  }
  return syncFreeCasts(next, option);
}

// Primal Awareness: each of its spells can be cast once per long rest
// without a slot, so each gets its own 1/1 resource ("Beast Sense (free
// cast)"), added when the spell arrives and never twice. Sheets from before
// had one shared pool ("Primal Awareness free casts" 3/3); it's turned into
// the per-spell ones here, with any casts already used kept used (the
// earliest spells take them; the player can tap a pip to move one). A pool
// the player chose to keep ("Keep mine") just grows with the spells instead.
const freeCastName = (spellName) => `${spellName} (free cast)`;

function syncFreeCasts(sheet, option) {
  if (!option.freeCasts) return sheet;
  const spells = (sheet.spellcasting?.spellsKnown ?? [])
    .filter((spell) => spell.grantedBy === option.name)
    .sort((a, b) => (a.acquiredAtLevel ?? 0) - (b.acquiredAtLevel ?? 0));
  const resources = sheet.resources ?? [];
  const pool = resources.find((resource) => resource.name === option.freeCasts);

  if (pool?.keepShared) {
    if (pool.max === spells.length || spells.length === 0) return sheet;
    const grown = { ...pool, max: spells.length, current: Math.min(spells.length, pool.current + (spells.length - pool.max)) };
    return { ...sheet, resources: resources.map((resource) => (resource === pool ? grown : resource)) };
  }

  const tracked = new Set(
    resources.filter((resource) => resource.freeCastFor).map((resource) => resource.freeCastFor.toLowerCase()),
  );
  let spent = pool ? Math.max(0, (pool.max ?? 0) - (pool.current ?? 0)) : 0;
  const added = spells
    .filter((spell) => !tracked.has(spell.name.toLowerCase()))
    .map((spell) => {
      const used = spent > 0;
      if (used) spent -= 1;
      return {
        ...createResource({ name: freeCastName(spell.name), max: 1, resetOn: "long" }),
        current: used ? 0 : 1,
        freeCastFor: spell.name,
        grantedBy: option.name,
      };
    });
  if (added.length === 0 && !pool) return sheet;
  return { ...sheet, resources: [...resources.filter((resource) => resource !== pool), ...added] };
}

// For the sheet's "out of date" notice: a shared free-cast pool from before
// that can be split into one per spell. used: the spells that will start
// used, so nothing already spent comes back.
export function getFreeCastsToSplit(sheet) {
  return getOptionalClassFeatures(sheet?.class)
    .filter((option) => option.freeCasts && sheet.optionalFeatures?.[option.key])
    .flatMap((option) => {
      const pool = (sheet.resources ?? []).find((resource) => resource.name === option.freeCasts);
      if (!pool || pool.keepShared) return [];
      const split = syncFreeCasts(sheet, option).resources.filter(
        (resource) => resource.grantedBy === option.name && resource.freeCastFor,
      );
      return [
        {
          key: option.key,
          poolName: pool.name,
          pool: { current: pool.current, max: pool.max },
          spells: split.map((resource) => resource.freeCastFor),
          used: split.filter((resource) => resource.current === 0).map((resource) => resource.freeCastFor),
        },
      ];
    });
}

// Update: split the shared pools. keep: leave them shared (and don't ask again).
export function applyFreeCastsSplit(sheet, { keep = false } = {}) {
  const options = getOptionalClassFeatures(sheet?.class).filter(
    (option) => option.freeCasts && sheet.optionalFeatures?.[option.key],
  );
  if (keep) {
    const names = new Set(options.map((option) => option.freeCasts));
    return {
      ...sheet,
      resources: (sheet.resources ?? []).map((resource) =>
        names.has(resource.name) ? { ...resource, keepShared: true } : resource,
      ),
    };
  }
  return options.reduce((next, option) => syncFreeCasts(next, option), sheet);
}

// What switching an option on or off would do, for the confirm message.
export function describeOptionSwitch(sheet, key, turnOn) {
  const option = getOptionalClassFeatures(sheet?.class).find((item) => item.key === key);
  if (!option) return { remove: [], add: [] };
  const level = sheet.level ?? 1;
  if (turnOn) {
    return {
      remove: (sheet.features ?? [])
        .filter((feature) => startsWithName(feature.name, option.replaces))
        .map((feature) => feature.name),
      add: [
        ...option.grants.filter((grant) => grant.level <= level).map((grant) => grant.name),
        ...(option.spells ?? []).filter((spell) => spell.level <= level).map((spell) => `${spell.name} (spell)`),
      ],
    };
  }
  const grantNames = option.grants.map((grant) => grant.name);
  return {
    remove: [
      ...(sheet.features ?? []).filter((feature) => grantNames.some((name) => sameName(feature.name, name))).map((feature) => feature.name),
      ...(sheet.spellcasting?.spellsKnown ?? [])
        .filter((spell) => spell.grantedBy === option.name)
        .map((spell) => `${spell.name} (spell)`),
    ],
    add: [],
  };
}

// Switches an option on (the features it replaces come off, its own go on
// up to the current level) or off (its features, spells, resources and speed
// come off; the original features go back with "Add from my class and
// race"). The sheet page asks the player first.
export function switchOptionalFeature(sheet, key, turnOn) {
  const option = getOptionalClassFeatures(sheet?.class).find((item) => item.key === key);
  if (!option) return sheet;
  const optionalFeatures = { ...(sheet.optionalFeatures ?? {}), [key]: turnOn };

  if (turnOn) {
    const kept = {
      ...sheet,
      optionalFeatures,
      features: (sheet.features ?? []).filter((feature) => !startsWithName(feature.name, option.replaces)),
    };
    return addOptionGains(kept, option, 1, sheet.level ?? 1);
  }

  const grantNames = option.grants.map((grant) => grant.name);
  const isGrant = (name) => grantNames.some((grantName) => sameName(name, grantName));
  // Only speed the feature really added comes off (see speedBonus).
  const hadSpeed = (sheet.features ?? [])
    .filter((feature) => isGrant(feature.name))
    .reduce((total, feature) => total + (Number(feature.speedBonus) || 0), 0);
  return {
    ...withoutStraySpeed(sheet),
    optionalFeatures,
    features: (sheet.features ?? []).filter((feature) => !isGrant(feature.name)),
    // Its resources go too: the features', the per-spell free casts and
    // an older shared pool.
    resources: (sheet.resources ?? []).filter(
      (resource) =>
        !isGrant(resource.name) &&
        resource.name !== option.freeCasts &&
        resource.grantedBy !== option.name,
    ),
    ...(hadSpeed
      ? { combat: { ...sheet.combat, speed: (Number(sheet.combat?.speed) || 30) - hadSpeed } }
      : {}),
    ...(sheet.spellcasting
      ? {
          spellcasting: {
            ...sheet.spellcasting,
            spellsKnown: (sheet.spellcasting.spellsKnown ?? []).filter((spell) => spell.grantedBy !== option.name),
          },
        }
      : {}),
  };
}

// On a level-up: what each switched-on option grants at exactly this level,
// and resources that grow with proficiency (Favored Foe's uses) catch up.
export function applyOptionalFeatureLevel(sheet, level) {
  let next = sheet;
  getOptionalClassFeatures(sheet?.class)
    .filter((option) => sheet.optionalFeatures?.[option.key])
    .forEach((option) => {
      next = addOptionGains(next, option, level, level);
    });
  const proficiency = getProficiencyBonus(level);
  if ((next.resources ?? []).some((resource) => resource.perProficiency && resource.max !== proficiency)) {
    next = {
      ...next,
      resources: next.resources.map((resource) =>
        resource.perProficiency && resource.max !== proficiency
          ? { ...resource, max: proficiency, current: Math.min(proficiency, resource.current + (proficiency - resource.max)) }
          : resource,
      ),
    };
  }
  return next;
}

// A pick on a feature that grants Expertise (Canny): the skill is doubled and
// the feature is saved as where the Expertise came from, so it's never
// guessed from the number. A skill doubled by hand before keeps its Expertise.
export function applyExpertiseChoices(sheet, featureIndex, choices) {
  const feature = (sheet.features ?? []).find((item) => item.index === featureIndex);
  const grants = (choices ?? []).filter((choice) => choice.grantsExpertise);
  if (!feature || grants.length === 0) return sheet;
  const before = new Set(
    (feature.choices ?? []).filter((choice) => choice.grantsExpertise).flatMap((choice) => choice.picked ?? []).filter(Boolean),
  );
  const after = new Set(grants.flatMap((choice) => choice.picked ?? []).filter(Boolean));
  const skillExpertise = { ...(sheet.skillExpertise ?? {}) };
  const expertiseSources = { ...(sheet.expertiseSources ?? {}) };
  after.forEach((skill) => {
    skillExpertise[skill] = true;
    expertiseSources[skill] = feature.name;
  });
  // A changed pick: the old skill loses the Expertise this feature gave it.
  before.forEach((skill) => {
    if (!after.has(skill) && expertiseSources[skill] === feature.name) {
      delete skillExpertise[skill];
      delete expertiseSources[skill];
    }
  });
  return { ...sheet, skillExpertise, expertiseSources };
}

// ---------------------------------------------------------------------------
// A subclass's bonus spells (from the player's homebrew subclass: Fey
// Wanderer Magic's Charm Person at 3, Misty Step at 5...). They're always
// known, never count toward spells known and can't be swapped out.
// bonusSpells: [{ name, level (class level), spellLevel }].

const knownSpellNamed = (sheet, name) =>
  [...(sheet?.spellcasting?.cantripsKnown ?? []), ...(sheet?.spellcasting?.spellsKnown ?? [])].find(
    (spell) => sameName(spell.name, name),
  );

// The bonus spells due by `level` that aren't on the sheet in any form.
// One already there (typed by hand, or added before) is never doubled.
export function subclassSpellsToGrant(sheet, bonusSpells = [], level = sheet?.level ?? 1) {
  return (bonusSpells ?? []).filter(
    (spell) => spell.level <= level && !knownSpellNamed(sheet, spell.name),
  );
}

// Bonus spells already on the sheet as regular spells (added by hand before
// this existed), which wrongly count toward spells known. Only changed if
// the player says so.
export function subclassSpellsCountedByHand(sheet, bonusSpells = [], level = sheet?.level ?? 1) {
  return (bonusSpells ?? [])
    .filter((spell) => spell.level <= level)
    .map((spell) => knownSpellNamed(sheet, spell.name))
    .filter((spell) => spell && countsTowardSpellsKnown(spell));
}

// Adds the due bonus spells, each saying where it came from: the feature
// named on the homebrew spell ("Fey Reinforcements") or else the subclass.
// Ones marked as a free cast also get their own 1/1 long-rest resource.
export function addSubclassSpells(sheet, bonusSpells, level, source) {
  const due = subclassSpellsToGrant(sheet, bonusSpells, level);
  if (due.length === 0) return addSubclassFreeCasts(sheet, bonusSpells, level, source);
  const base = sheet.spellcasting ?? { type: "known", cantripsKnown: [], spellsKnown: [] };
  const entries = due.map((spell) => ({
    index: crypto.randomUUID(),
    name: spell.name,
    level: spell.spellLevel,
    notes: "",
    components: "",
    locked: true,
    grantedBy: spell.source || source,
    acquiredAtLevel: spell.level,
  }));
  return addSubclassFreeCasts(
    {
      ...sheet,
      spellcasting: {
        ...base,
        cantripsKnown: [...(base.cantripsKnown ?? []), ...entries.filter((spell) => spell.level === 0)],
        spellsKnown: [...(base.spellsKnown ?? []), ...entries.filter((spell) => spell.level > 0)],
      },
    },
    bonusSpells,
    level,
    source,
  );
}

// The free casts that bonus spells due by `level` give but the sheet doesn't
// track yet (the spell was added before the subclass said so). Only for
// spells that are on the sheet; never twice.
export function subclassFreeCastsToAdd(sheet, bonusSpells = [], level = sheet?.level ?? 1) {
  const tracked = new Set(
    (sheet?.resources ?? [])
      .filter((resource) => resource.freeCastFor)
      .map((resource) => resource.freeCastFor.toLowerCase()),
  );
  return (bonusSpells ?? []).filter(
    (spell) =>
      spell.freeCast &&
      spell.level <= level &&
      knownSpellNamed(sheet, spell.name) &&
      !tracked.has(spell.name.toLowerCase()),
  );
}

export function addSubclassFreeCasts(sheet, bonusSpells, level, source) {
  const due = subclassFreeCastsToAdd(sheet, bonusSpells, level);
  if (due.length === 0) return sheet;
  const added = due.map((spell) => ({
    ...createResource({
      name: freeCastName(spell.name),
      max: 1,
      resetOn: "long",
      notes: "Cast it once without using a spell slot; back after a long rest.",
    }),
    freeCastFor: spell.name,
    grantedBy: spell.source || source,
  }));
  return { ...sheet, resources: [...(sheet.resources ?? []), ...added] };
}

// "Mark as from Fey Wanderer": the hand-added copies stop counting toward
// spells known, and are locked like the ones QuestKeeper adds.
export function markSpellsGrantedBy(sheet, spellIndexes, source) {
  const marking = new Set(spellIndexes);
  const mark = (list) =>
    (list ?? []).map((spell) =>
      marking.has(spell.index) ? { ...spell, locked: true, grantedBy: source } : spell,
    );
  return {
    ...sheet,
    spellcasting: {
      ...sheet.spellcasting,
      cantripsKnown: mark(sheet.spellcasting?.cantripsKnown),
      spellsKnown: mark(sheet.spellcasting?.spellsKnown),
    },
  };
}

// ---------------------------------------------------------------------------
// Initiative. It used to be saved once at creation as the Dexterity modifier
// and never updated, so a higher Dexterity didn't show. Now, on "auto", it's
// the Dexterity modifier plus any bonus the player has (Alert's +5, a magic
// item), saved as combat.initiativeBonus and kept on top of later changes.
// "manual" keeps a number the player chose not to have worked out. Older
// sheets have neither: they follow along once their saved number matches
// Dexterity, and otherwise the sheet offers an update (never changing it on
// its own).

const dexterityModifier = (sheet) => getAbilityModifier(sheet?.abilityScores?.dexterity ?? 10);

// What Initiative works out to on auto: Dexterity plus the bonus.
export function getWorkedInitiative(sheet) {
  return dexterityModifier(sheet) + (Number(sheet?.combat?.initiativeBonus) || 0);
}

function withInitiative(sheet, initiative, extra = {}) {
  return { ...sheet, ...extra, combat: { ...sheet.combat, initiative, ...(extra.combat ?? {}) } };
}

// Keeps a saved Initiative in step with Dexterity as the sheet changes.
// before: the sheet just before this change (for older sheets, a saved
// number that matched the old Dexterity follows the new one).
export function withAutoInitiative(before, next) {
  if (!next?.combat || next.initiativeMode === "manual") return next;
  const saved = Number(next.combat.initiative) || 0;

  if (next.initiativeMode === "auto") {
    const worked = getWorkedInitiative(next);
    return saved === worked ? next : withInitiative(next, worked);
  }

  // An older sheet: it starts following only when its number was the
  // Dexterity modifier and Dexterity has now changed.
  const wasDexterity = before && Number(before.combat?.initiative) === dexterityModifier(before);
  if (wasDexterity && dexterityModifier(before) !== dexterityModifier(next)) {
    return withInitiative(next, dexterityModifier(next), {
      initiativeMode: "auto",
      combat: { initiativeBonus: 0 },
    });
  }
  return next;
}

// A number typed in the Init box (Edit stats). On auto (or an older sheet)
// the difference from Dexterity is kept as a bonus, so it still follows
// Dexterity later; on manual it's kept as it is.
export function setTypedInitiative(sheet, typed) {
  const value = Number(typed) || 0;
  if (sheet.initiativeMode === "manual") return withInitiative(sheet, value);
  return withInitiative(sheet, value, {
    initiativeMode: "auto",
    combat: { initiativeBonus: value - dexterityModifier(sheet) },
  });
}

// For the "out of date" notice: a saved Initiative that isn't what it works
// out to (an older sheet's stale number, like +3 with Dexterity 20).
export function getStaleInitiative(sheet) {
  if (!sheet?.combat || sheet.initiativeMode === "manual") return null;
  const saved = Number(sheet.combat.initiative) || 0;
  const worked = sheet.initiativeMode === "auto" ? getWorkedInitiative(sheet) : dexterityModifier(sheet);
  return saved === worked ? null : { saved, worked };
}

// Update: Initiative goes on auto from Dexterity. keep: the player's number
// stays and isn't asked about again (manual).
export function applyInitiativeUpdate(sheet, { keep = false } = {}) {
  if (keep) return { ...sheet, initiativeMode: "manual" };
  const bonus = sheet.initiativeMode === "auto" ? Number(sheet.combat?.initiativeBonus) || 0 : 0;
  return withInitiative(sheet, dexterityModifier(sheet) + bonus, {
    initiativeMode: "auto",
    combat: { initiativeBonus: bonus },
  });
}

// ---------------------------------------------------------------------------
// "Something new to look at" for the Tasha's options: an option the
// character could use now (they have the feature it replaces, or have
// reached its level) that they haven't switched on or off, and haven't looked
// at yet. Opening the options marks those as seen (optionalFeaturesSeen), so
// the dot goes away whether or not they switch; one that becomes useful
// later (Nature's Veil at level 10) shows the dot again then.
export function getNewOptionalFeatures(sheet) {
  const seen = new Set(sheet?.optionalFeaturesSeen ?? []);
  return getOptionalClassFeatures(sheet?.class).filter((option) => {
    if (sheet.optionalFeatures?.[option.key] !== undefined || seen.has(option.key)) return false;
    const hasReplaced = (sheet.features ?? []).some((feature) => startsWithName(feature.name, option.replaces));
    const reached = option.grants.some((grant) => grant.level <= (sheet.level ?? 1));
    return hasReplaced || reached;
  });
}

export function markOptionalFeaturesSeen(sheet) {
  const fresh = getNewOptionalFeatures(sheet).map((option) => option.key);
  if (fresh.length === 0) return sheet;
  return { ...sheet, optionalFeaturesSeen: [...(sheet.optionalFeaturesSeen ?? []), ...fresh] };
}

// The name a companion goes into a fight under (see companionFight on the character sheet page).
export function companionFightName(creature) {
  return (creature.name || "").trim() || "Companion";
}

// The sheet with one companion's current HP set to hp, or the very same sheet
// if it already has that number. A summon at 0 HP ends, as its spell says.
export function withCompanionCurrentHp(sheet, creature, hp) {
  const summonInfo = getSummonInfo(companionView(sheet, creature));
  if (summonInfo) {
    if (!summonInfo.present || Number(summonInfo.hp?.current) === hp) return sheet;
    return updateCompanion(sheet, creature.id, (view) => applySummonAction(view, "hp", { value: hp }));
  }
  const hitPoints = creature.hitPoints ?? {};
  const max = Number(hitPoints.max) || 0;
  const value = max > 0 ? Math.min(hp, max) : hp;
  if (Number(hitPoints.current) === value) return sheet;
  return updateCompanion(sheet, creature.id, (view) => ({
    ...view,
    companionCreature: { ...view.companionCreature, hitPoints: { ...hitPoints, current: value } },
  }));
}

// The colour of every health bar: green from 75% up, red at 20% or less, and
// orange in between. percent is how full the bar is, 0 to 100.
export function hpBarColor(percent) {
  if (percent >= 75) return "var(--qk-moss)";
  if (percent <= 20) return "var(--qk-danger)";
  return "var(--qk-warning)";
}
