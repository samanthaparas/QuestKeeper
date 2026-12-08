// The list used all over the character sheet (spells, inventory, attacks,
// features, resources): rows you can add, edit and remove, with optional
// Sort and Show menus, group headings, a lock for spells, and an "Edit"
// toggle that keeps the pencil and trash buttons out of the way in play.
// Spells and inventory also get favourites: a ♡ on each row, and favourite
// rows pinned to the top under "♥ Favourites" whatever the Sort. (A heart,
// not a star: the inventory's ☆/★ already means attuned.)

import { Fragment, useState, useId } from "react";
import RulesText from "../RulesText/RulesText";
import "../../pages/CharacterSheetPage/CharacterSheetPage.css";
import Button from "../Button/Button";
import ControlIcon from "../ControlIcon/ControlIcon";
import { matchesFind, useFindQuery } from "../../utils/findContext";

function formatNotesLines(notes) {
  return (notes ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function createEmptyValues(fields) {
  return fields.reduce((acc, field) => {
    acc[field.key] = field.defaultValue ?? (field.type === "checkbox" ? false : "");
    return acc;
  }, {});
}

// A field's hint sits under the row of inputs, not inside it, so a long hint
// can't push the other boxes around. Only the first line shows; any further
// lines (like the to-hit breakdown) open from a "How is this worked out?"
// toggle so the form stays tidy.
function FieldHint({ text }) {
  const [summary, ...details] = String(text).split("\n");

  return (
    <div className="character-sheet__field-hint">
      <p className="character-sheet__field-hint-summary">{summary}</p>
      {details.length > 0 && (
        <details className="character-sheet__field-hint-details">
          <summary>How is this worked out?</summary>
          <ul>
            {details.map((line) => (
              <li key={line}>{line.replace(/^•\s*/, "")}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function EditableItemField({ field, value, onChange, values }) {
  // A tick box with its label beside it (a spell's "Doesn't count toward
  // spells known"). Its value is true or false, not text.
  if (field.type === "checkbox") {
    return (
      <label className="character-sheet__resource-form-check">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
        />
        {field.label}
      </label>
    );
  }

  if (field.type === "select") {
    return (
      <select
        className="character-sheet__resource-form-select"
        aria-label={field.label ?? field.placeholder}
        title={field.label ?? field.placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {field.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }

  const className = `character-sheet__resource-form-input${
    field.width ? ` character-sheet__resource-form-input--${field.width}` : ""
  }`;

  return (
    <>
      <input
        type={field.type}
        className={className}
        placeholder={field.placeholder}
        // A placeholder vanishes once you type and screen readers may skip
        // it, so the box carries its own name (a caption above it already
        // names it).
        aria-label={field.caption ? undefined : (field.label ?? field.placeholder)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        // A box that isn't needed right now (the max, when it follows the
        // proficiency bonus).
        disabled={field.disabledWhen?.(values) ?? false}
        min={field.type === "number" ? field.min : undefined}
        list={field.datalistId}
        autoComplete="off"
      />
      {field.datalistId && value && (
        <button
          type="button"
          className="character-sheet__resource-remove"
          onClick={() => onChange("")}
        >
          Clear
        </button>
      )}
      {field.datalistId && (
        <datalist id={field.datalistId}>
          {field.datalistOptions.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
      )}
    </>
  );
}

// Pencil and trash-can buttons: small, so long rows stay calm. The full
// "Edit Longsword" is read out to screen readers and shown on hover.
const ICON_PATHS = {
  edit: "M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4",
  remove: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v6M14 11v6",
};

function IconButton({ kind, label, onClick }) {
  return (
    <button
      type="button"
      className={`character-sheet__icon-button character-sheet__icon-button--${kind}`}
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
        <path
          d={ICON_PATHS[kind]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

// The Sort and Show choices are remembered per list in this browser (a
// convenience only: if storage is blocked, the list just starts on its
// first options).
function readListView(viewKey) {
  if (!viewKey) return {};
  try {
    return JSON.parse(window.localStorage.getItem(`qk-list-view:${viewKey}`)) ?? {};
  } catch {
    return {};
  }
}

function saveListView(viewKey, view) {
  if (!viewKey) return;
  try {
    window.localStorage.setItem(`qk-list-view:${viewKey}`, JSON.stringify(view));
  } catch {
    // Storage blocked (private window): the choice just isn't remembered.
  }
}

const byName = (a, b) =>
  String(a?.name ?? "").localeCompare(String(b?.name ?? ""), undefined, { sensitivity: "base" });

function EditableItemList({
  title,
  items,
  getItemId,
  fields,
  formatPrimaryLabel,
  emptyText,
  addButtonLabel,
  onAdd,
  onUpdate,
  onRemove,
  extraRowContent,
  columns,
  isNameClickable,
  onNameClick,
  rowAction = null,
  // Something to open right under one row (the attack panel after tapping
  // Attack), so it appears where the player is looking. Returns null for
  // every other row.
  rowPanel = null,
  footer = null,
  // Small controls shown under an item's name (see renderPrimaryCell).
  primaryExtra = null,
  // A small decorative picture right before an item's name (a weapon's
  // icon on the Actions tab), or null for none.
  primaryIcon = null,
  // What Remove asks before removing (inventory weapons say their attacks
  // stay); the plain "can't be undone" question if not given.
  removeConfirmText = null,
  // Optional locking (used for spells): a locked row hides Edit and Remove
  // until it is unlocked, so it can't be changed by accident.
  isLocked = null,
  onToggleLock = null,
  // Equipment: the pencil and trash buttons stay hidden (rows stay one calm
  // line on a phone) until "Edit" is tapped beside Add.
  hasEditToggle = false,
  // The inventory: no pencil and trash on the rows at all. Instead each
  // row's own content (extraRowContent) gets startEdit() and
  // requestRemove() and offers Edit and Delete itself (under Manage).
  // Other lists keep their pencil and trash as before.
  rowActionsInContent = false,
  // Called with the item's id when its inline editor closes (Save or
  // Cancel), so the list can put focus back where the player was.
  onEditClose = null,
  // Asks before throwing away typed changes (in the inline editor or the
  // Add form) when another edit or Add is started.
  protectUnsavedEdits = false,
  // The toggle's words ("Edit spells"); "Edit" if not given.
  editToggleLabel = "Edit",
  // Something before the name on each row (a spell's level pill).
  leadingContent = null,
  // Sort and Show (filter) choices above the list. The first of each is the
  // default. sortOptions: [{ key, label, compare(a, b), groupOf(item) }]:
  // compare orders the rows (ties go A to Z by name), and groupOf, when
  // given, puts a small heading over each group ("Long rest"), with
  // groupIconOf(item)'s picture before it when given. Without
  // compare the rows stay in the order given. filterOptions: [{ key,
  // label, match(item) }], after a built-in "All"; ones nothing matches
  // aren't offered. viewKey remembers the choices for this list.
  sortOptions = null,
  filterOptions = null,
  // A small decorative picture for the chosen Show filter, beside the
  // select (never inside it: native options can't show pictures
  // everywhere). filterIconFor(key) gets "" for All; null for none.
  filterIconFor = null,
  viewKey = null,
  // Favourites (spells and inventory): isFavorite(item) and
  // onToggleFavorite(item). When given, each row has a ♡ to favourite it,
  // favourites are pinned at the top under "♥ Favourites" whatever the Sort,
  // and Show gets a "♥ Favourites" choice.
  isFavorite = null,
  onToggleFavorite = null,
  // Table layout (lists with columns): the name column's and the trailing
  // buttons column's widths, so a list can share one aligned grid (the
  // attacks: Weapon, To hit, Damage). The defaults are the older layout.
  primaryWidth = "minmax(220px, 1fr)",
  actionsWidth = "140px",
  // One quiet line under the heading ("Roll to hit first..."), shown only
  // when there's something on the list.
  intro = null,
  // Something just above the rows (the Resources list's quiet column
  // headings), shown only while there are rows to show.
  listHeader = null,
  // The heading's level: 2 for a tab's own list, 3 inside a card (a
  // companion's attacks sit under its name).
  headingLevel = 2,
  // An extra class on the section (the attacks restyle their table).
  sectionClassName = "",
  // The words on the notes toggle under a name; the attacks use the
  // shorter "Details" so it fits beside "How it adds up".
  detailsLabels = { show: "▸ Show details", hide: "▾ Hide details" },
  // A compact header (the attacks): something right after the title (a
  // "Companions ↓" jump), something at the end of the Sort/Show row (a
  // "How attacks work" disclosure), and what the Edit and Add buttons show
  // (a pencil with "Edit"; "+ Add weapon"). The Edit button keeps
  // editToggleLabel ("Edit attacks") as its name for screen readers.
  headerExtra = null,
  controlsExtra = null,
  editToggleContent = null,
  addButtonContent = null,
}) {
  const Heading = `h${headingLevel}`;
  const primaryField = fields[0];
  const textareaField = fields.find((field) => field.type === "textarea");
  // A "custom" field draws its own editor (a weapon's extra damage rows, a
  // preview) under the row of boxes: render({ value, onChange, values }).
  const customFields = fields.filter((field) => field.type === "custom");
  const formFields = fields.filter((field) => field.type !== "textarea" && field.type !== "custom");
  const formId = useId();

  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [values, setValues] = useState(() => createEmptyValues(fields));
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [isEditMode, setIsEditMode] = useState(false);
  const showRowButtons = (!hasEditToggle || isEditMode) && !rowActionsInContent;
  // The form's values when it opened, to tell whether anything was typed.
  const [formStart, setFormStart] = useState(null);

  const [view, setView] = useState(() => readListView(viewKey));
  function chooseView(changes) {
    const next = { ...view, ...changes };
    setView(next);
    saveListView(viewKey, next);
  }
  const allFilters = isFavorite
    ? [{ key: "favorites", label: "♥ Favourites", match: (item) => isFavorite(item) }, ...(filterOptions ?? [])]
    : (filterOptions ?? []);
  const availableFilters = allFilters.filter((option) => items.some(option.match));
  const sort = sortOptions?.find((option) => option.key === view.sort) ?? sortOptions?.[0] ?? null;
  // A remembered filter that matches nothing now (the last potion was drunk)
  // quietly goes back to All.
  const filter = availableFilters.find((option) => option.key === view.filter) ?? null;
  const chosen = filter ? items.filter(filter.match) : items;
  // The tab's Find box narrows the list by name. A row being edited stays put.
  const query = useFindQuery();
  const filtered = query
    ? chosen.filter((item) => getItemId(item) === editingId || matchesFind(query, item[primaryField.key]))
    : chosen;
  const sorted = sort?.compare
    ? [...filtered].sort((a, b) => sort.compare(a, b) || byName(a, b))
    : filtered;
  // Starred rows first, keeping the Sort order within each part.
  const pinned = isFavorite && filter?.key !== "favorites" ? sorted.filter((item) => isFavorite(item)) : [];
  const unpinned = pinned.length > 0 ? sorted.filter((item) => !isFavorite(item)) : sorted;
  const shownItems = [...pinned, ...unpinned];
  // The group heading to put before each row that starts a new group.
  const groupHeadings = new Map();
  if (pinned.length > 0) {
    groupHeadings.set(getItemId(pinned[0]), "♥ Favourites");
    // Without the Sort's own groups, the rest still gets a heading of its own.
    if (!sort?.groupOf && unpinned.length > 0) groupHeadings.set(getItemId(unpinned[0]), "Everything else");
  }
  // A small decorative picture before a group's heading, when the Sort
  // gives one (groupIconOf: the inventory's category icons). Only a
  // picture: the heading's words and the grouping stay the same.
  const groupIcons = new Map();
  if (sort?.groupOf) {
    let last = null;
    unpinned.forEach((item) => {
      const group = sort.groupOf(item);
      if (group !== last) {
        groupHeadings.set(getItemId(item), group);
        if (sort.groupIconOf) groupIcons.set(getItemId(item), sort.groupIconOf(item));
      }
      last = group;
    });
  }
  // A heading's words, with its picture before them when it has one.
  const headingContent = (id) =>
    groupIcons.get(id) ? (
      <>
        {groupIcons.get(id)}
        <span>{groupHeadings.get(id)}</span>
      </>
    ) : (
      groupHeadings.get(id)
    );
  const hasControls = items.length > 1 && ((sortOptions?.length ?? 0) > 1 || availableFilters.length > 0);

  // notify: an inline edit was saved or cancelled (tell onEditClose).
  function resetForm(options) {
    const closing = options?.notify === true ? editingId : null;
    setValues(createEmptyValues(fields));
    setEditingId(null);
    setIsAdding(false);
    setFormStart(null);
    if (closing && onEditClose) onEditClose(closing);
  }

  // Before starting another edit or Add: OK to throw away what's typed?
  // Asks only when something was actually changed (protectUnsavedEdits).
  function confirmDiscard() {
    if (!protectUnsavedEdits || (!editingId && !isAdding)) return true;
    if (formStart && JSON.stringify(values) === JSON.stringify(formStart)) return true;
    const what = editingId ? `your changes to "${getLabel(items.find((entry) => getItemId(entry) === editingId) ?? {})}"` : "the item you were adding";
    return window.confirm(`Discard ${what}? They haven't been saved.`);
  }

  // Edit from a row's own content (rowActionsInContent).
  function startEdit(item) {
    if (getItemId(item) === editingId) return true;
    if (!confirmDiscard()) return false;
    handleEdit(item);
    return true;
  }

  function handleFieldChange(key, value) {
    const nextValues = { ...values, [key]: value };
    setValues((prev) => ({ ...prev, [key]: value }));

    const field = fields.find((f) => f.key === key);
    if (field?.getAutofill) {
      // The other boxes come too, so a weapon's magic bonus can be counted.
      Promise.resolve(field.getAutofill(value, nextValues)).then((autofill) => {
        if (autofill) {
          setValues((prev) => ({ ...prev, ...autofill }));
        }
      });
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!String(values[primaryField.key] ?? "").trim()) return;

    if (editingId) {
      onUpdate(editingId, values);
    } else {
      onAdd(values);
    }

    resetForm({ notify: true });
  }

  function handleEdit(item) {
    const nextValues = fields.reduce((acc, field) => {
      if (field.fromItem) acc[field.key] = field.fromItem(item);
      else if (field.type === "checkbox") acc[field.key] = Boolean(item[field.key]);
      else acc[field.key] = item[field.key] != null ? String(item[field.key]) : "";
      return acc;
    }, {});
    setValues(nextValues);
    setFormStart(nextValues);
    setEditingId(getItemId(item));
    // Editing happens in the item's own row (see renderForm), so the
    // add form at the top stays closed.
    setIsAdding(false);
  }

  function getLabel(item) {
    return formatPrimaryLabel
      ? formatPrimaryLabel(item)
      : item[primaryField.key];
  }

  function handleRemoveClick(item, id) {
    const question = removeConfirmText?.(item) ?? `Remove "${getLabel(item)}"? This can't be undone.`;
    if (window.confirm(question)) {
      onRemove(id);
      return true;
    }
    return false;
  }

  function handleUnlockClick(item) {
    if (
      window.confirm(
        `Unlock "${getLabel(item)}"? You'll be able to edit or remove it again.`,
      )
    ) {
      onToggleLock(item);
    }
  }

  function toggleExpanded(id) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  // The add/edit form. inline: it's editing one item and sits in that
  // item's row, with its own Save and Cancel, so nobody has to scroll up.
  function renderForm({ inline = false } = {}) {
    return (
      <form
        id={inline ? undefined : formId}
        className={`character-sheet__attack-form${inline ? " character-sheet__attack-form--inline" : ""}`}
        onSubmit={handleSubmit}
      >
        <div className="character-sheet__resource-form">
          {formFields.map((field) =>
            // caption: a short label shown above the box, so the example
            // inside can stay short and never gets cut off.
            field.caption ? (
              <label key={field.key} className="character-sheet__labeled-box">
                <span>{field.caption}</span>
                <EditableItemField
                  field={field}
                  value={values[field.key]}
                  onChange={(value) => handleFieldChange(field.key, value)}
                  values={values}
                />
              </label>
            ) : (
              <EditableItemField
                key={field.key}
                field={field}
                value={values[field.key]}
                onChange={(value) => handleFieldChange(field.key, value)}
                values={values}
              />
            ),
          )}
        </div>

        {formFields
          .map((field) => field.getHint?.(values))
          .filter(Boolean)
          .map((hint) => (
            <FieldHint key={hint} text={hint} />
          ))}

        {customFields.map((field) => (
          <Fragment key={field.key}>
            {field.render({
              value: values[field.key],
              values,
              onChange: (value) => handleFieldChange(field.key, value),
            })}
          </Fragment>
        ))}

        {textareaField && (
          <textarea
            className="character-sheet__textarea"
            placeholder={textareaField.placeholder}
            aria-label={textareaField.label ?? textareaField.placeholder}
            value={values[textareaField.key]}
            onChange={(e) =>
              handleFieldChange(textareaField.key, e.target.value)
            }
            rows={3}
          />
        )}

        {/* Editing in place: Save and Cancel sit right under the fields. */}
        {inline && (
          <div className="character-sheet__inline-form-actions">
            <Button variant="secondary" onClick={() => resetForm({ notify: true })}>
              Cancel
            </Button>
            <Button type="submit">Save Changes</Button>
          </div>
        )}
      </form>
    );
  }

  function renderPrimaryCell(item, id, notes) {
    const isExpanded = expandedIds.has(id);

    const starred = Boolean(isFavorite?.(item));
    const icon = primaryIcon?.(item) ?? null;
    const label = isNameClickable?.(item) ? (
      <button
        type="button"
        className="character-sheet__srd-link character-sheet__item-label"
        aria-haspopup="dialog"
        onClick={() => onNameClick(item)}
      >
        {getLabel(item)}
      </button>
    ) : (
      <span className="character-sheet__item-label">{getLabel(item)}</span>
    );
    return (
      <span className="character-sheet__resource-name">
        {onToggleFavorite && (
          <button
            type="button"
            className={`character-sheet__favorite${starred ? " character-sheet__favorite--on" : ""}`}
            aria-pressed={starred}
            aria-label={`Favourite ${getLabel(item)}`}
            title={starred ? "Unpin from the top" : "Pin to the top as a favourite"}
            onClick={() => onToggleFavorite(item)}
          >
            {/* A drawn heart (the same on every device): an outline, filled
                in when it's a favourite. */}
            <ControlIcon name="favorite" filled={starred} />
          </button>
        )}
        {/* The name, with its picture before it when there is one. The two
            stay on one line and a long name wraps beside the picture. */}
        {icon ? (
          <span className="character-sheet__item-title">
            {icon}
            {label}
          </span>
        ) : (
          label
        )}
        {notes && (
          <button
            type="button"
            className="character-sheet__details-toggle"
            aria-expanded={isExpanded}
            onClick={() => toggleExpanded(id)}
          >
            {isExpanded ? detailsLabels.hide : detailsLabels.show}
          </button>
        )}
        {/* A line of small controls under the name (an attack's
            Sharpshooter and "How it adds up"), kept with the item. */}
        {primaryExtra?.(item)}
        {notes && isExpanded && (
          <ul className="character-sheet__attacks-notes-list">
            {formatNotesLines(notes).map((line, i) => (
              // Rules words in the notes explain themselves on hover.
              <li key={i}>
                <RulesText text={line} />
              </li>
            ))}
          </ul>
        )}
      </span>
    );
  }

  // Passed as a CSS variable (not an inline grid-template-columns) so the
  // stylesheet can still re-flow the rows on phones.
  const columnStyle = columns
    ? {
        "--item-columns": `${primaryWidth} ${columns.map((col) => col.width).join(" ")} ${actionsWidth}`,
      }
    : undefined;

  return (
    <section className={`character-sheet__section ${sectionClassName}`.trim()}>
      <div className="character-sheet__section-header-row">
        <span className="character-sheet__section-heading-group">
          <Heading className="character-sheet__section-title">{title}</Heading>
          {headerExtra}
        </span>
        <div className="character-sheet__section-header-actions">
          {isAdding && (
            <Button variant="secondary" onClick={resetForm}>
              Cancel
            </Button>
          )}
          {hasEditToggle && items.length > 0 && !isAdding && (
            <Button
              variant="secondary"
              aria-pressed={isEditMode}
              aria-label={!isEditMode && editToggleContent ? editToggleLabel : undefined}
              onClick={() => setIsEditMode((on) => !on)}
            >
              {isEditMode ? "Done" : (editToggleContent ?? editToggleLabel)}
            </Button>
          )}
          {isAdding ? (
            <Button type="submit" form={formId}>
              {addButtonLabel}
            </Button>
          ) : (
            <Button
              onClick={() => {
                if (!confirmDiscard()) return;
                resetForm();
                setIsAdding(true);
                setFormStart(createEmptyValues(fields));
              }}
            >
              {addButtonContent ?? addButtonLabel}
            </Button>
          )}
        </div>
      </div>

      {intro && items.length > 0 && <p className="character-sheet__list-intro">{intro}</p>}

      {/* Adding a new one: the form opens at the top, by the Add button. */}
      {isAdding && renderForm()}

      {(hasControls || (controlsExtra && items.length > 0)) && (
        <div className="character-sheet__list-controls">
          {hasControls && (sortOptions?.length ?? 0) > 1 && (
            <label className="character-sheet__list-control">
              Sort
              <select
                aria-label={`Sort ${title}`}
                value={sort.key}
                onChange={(event) => chooseView({ sort: event.target.value })}
              >
                {sortOptions.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          {hasControls && availableFilters.length > 0 && (
            <label className="character-sheet__list-control">
              Show
              {filterIconFor?.(filter?.key ?? "")}
              <select
                aria-label={`Show ${title}`}
                value={filter?.key ?? ""}
                onChange={(event) => chooseView({ filter: event.target.value })}
              >
                <option value="">All</option>
                {availableFilters.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          {(filter || query) && (
            <span className="character-sheet__list-count">
              {shownItems.length} of {items.length}
            </span>
          )}
          {controlsExtra}
        </div>
      )}

      {items.length === 0 ? (
        <p className="character-sheet__empty-prompt">{emptyText}</p>
      ) : columns ? (
        // The columns are on the table too, so a list can line every row up
        // on one shared grid (CSS subgrid; see the attacks' styles).
        <div className="character-sheet__attacks-table" style={columnStyle}>
          <div className="character-sheet__attacks-header" style={columnStyle}>
            <span>{primaryField.label ?? ""}</span>
            {columns.map((col) => (
              // A column can carry a small hint under its heading ("Roll
              // after a hit").
              <span key={col.key}>
                {col.label}
                {col.hint && <span className="character-sheet__column-hint">{col.hint}</span>}
              </span>
            ))}
            <span></span>
          </div>
          {shownItems.map((item) => {
            const id = getItemId(item);
            const notes = textareaField ? item[textareaField.key] : "";
            const heading = groupHeadings.get(id);

            const panel = rowPanel ? rowPanel(item) : null;
            // Being edited: the form takes this row's place.
            if (id === editingId) {
              return (
                <Fragment key={id}>
                  {heading && <p className="character-sheet__list-group">{headingContent(id)}</p>}
                  <div className="character-sheet__inline-edit">{renderForm({ inline: true })}</div>
                </Fragment>
              );
            }
            return (
              <Fragment key={id}>
              {heading && <p className="character-sheet__list-group">{headingContent(id)}</p>}
              {/* With something open under it (the attack panel), the row and
                  the panel share one box: the row loses its bottom edge and
                  the panel carries on from it. */}
              <div
                className={`character-sheet__attacks-row${panel ? " character-sheet__attacks-row--open" : ""}`}
                style={columnStyle}
              >
                {renderPrimaryCell(item, id, notes)}
                {columns.map((col) => (
                  <span
                    className="character-sheet__attacks-cell"
                    data-label={col.hint ? `${col.label} · ${col.hint}` : col.label}
                    key={col.key}
                  >
                    {col.format ? col.format(item) : item[col.key]}
                  </span>
                ))}
                <span className="character-sheet__attacks-actions">
                  {rowAction && (
                    <button
                      type="button"
                      className="character-sheet__row-action"
                      aria-pressed={rowAction.isActive ? rowAction.isActive(item) : undefined}
                      onClick={() => rowAction.onClick(item)}
                    >
                      {rowAction.icon && <span aria-hidden="true">{rowAction.icon} </span>}
                      {rowAction.label}
                    </button>
                  )}
                  {/* With an Edit toggle, the pencil and trash wait for it. */}
                  {showRowButtons && (
                    <>
                      <IconButton kind="edit" label={`Edit ${getLabel(item)}`} onClick={() => handleEdit(item)} />
                      <IconButton kind="remove" label={`Remove ${getLabel(item)}`} onClick={() => handleRemoveClick(item, id)} />
                    </>
                  )}
                </span>
              </div>
              {panel && <div className="character-sheet__row-panel character-sheet__row-panel--joined">{panel}</div>}
              </Fragment>
            );
          })}
        </div>
      ) : (
        <>
        {listHeader && shownItems.length > 0 && listHeader}
        <ul className="character-sheet__resource-list">
          {shownItems.map((item) => {
            const id = getItemId(item);
            const notes = textareaField ? item[textareaField.key] : "";
            const heading = groupHeadings.get(id);
            const headingRow = heading && (
              <li className="character-sheet__list-group">
                {headingContent(id)}
              </li>
            );

            // Being edited: the form takes this row's place.
            if (id === editingId) {
              return (
                <Fragment key={id}>
                  {headingRow}
                  <li className="character-sheet__inline-edit">{renderForm({ inline: true })}</li>
                </Fragment>
              );
            }

            return (
              <Fragment key={id}>
              {headingRow}
              <li className="character-sheet__resource-row">
                {leadingContent && leadingContent(item)}
                {renderPrimaryCell(item, id, notes)}

                {extraRowContent &&
                  extraRowContent(item, {
                    isEditMode,
                    startEdit: () => startEdit(item),
                    requestRemove: () => handleRemoveClick(item, id),
                  })}

                {/* With an Edit toggle, Lock/Unlock, the pencil and the trash
                    only show while editing, so rows stay calm in play. */}
                {showRowButtons && (
                  <span className="character-sheet__attacks-actions">
                    {isLocked?.(item) ? (
                      // Locked: no trash, but its details can still be
                      // corrected (a feature's spell with missing components)
                      // without unlocking or losing where it came from.
                      <>
                        {onToggleLock && (
                          <button
                            type="button"
                            className="character-sheet__resource-remove"
                            onClick={() => handleUnlockClick(item)}
                          >
                            Unlock
                          </button>
                        )}
                        <IconButton kind="edit" label={`Edit ${getLabel(item)}`} onClick={() => handleEdit(item)} />
                      </>
                    ) : (
                      <>
                        {onToggleLock && (
                          <button
                            type="button"
                            className="character-sheet__resource-remove"
                            aria-label={`Lock ${getLabel(item)}`}
                            onClick={() => onToggleLock(item)}
                          >
                            Lock
                          </button>
                        )}
                        <IconButton kind="edit" label={`Edit ${getLabel(item)}`} onClick={() => handleEdit(item)} />
                        <IconButton kind="remove" label={`Remove ${getLabel(item)}`} onClick={() => handleRemoveClick(item, id)} />
                      </>
                    )}
                  </span>
                )}
              </li>
              {/* Something opened under this row (a spell's cast panel). */}
              {rowPanel && rowPanel(item) && <li className="character-sheet__row-panel">{rowPanel(item)}</li>}
              </Fragment>
            );
          })}
        </ul>
        </>
      )}

      {/* The Find box matches nothing on this list. */}
      {items.length > 0 && shownItems.length === 0 && query && (
        <p className="character-sheet__empty-prompt">
          No match for &ldquo;{query}&rdquo; in {title}
          {filter ? ` (showing ${filter.label} only)` : ""}.
        </p>
      )}

      {/* Show picked something nothing on the list is right now. */}
      {items.length > 0 && shownItems.length === 0 && !query && (
        <p className="character-sheet__empty-prompt">
          Nothing to show for &ldquo;{filter?.label}&rdquo;.{" "}
          <button type="button" className="character-sheet__lookup-retry" onClick={() => chooseView({ filter: "" })}>
            Show all
          </button>
        </p>
      )}

      {footer}
    </section>
  );
}

export default EditableItemList;
