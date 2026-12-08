// The "Find" box at the top of a character sheet tab. What's typed narrows the
// lists below it. The sheet gives each tab its own copy, so changing tabs
// starts with an empty box.
import { useState } from "react";
import { FindContext } from "../../utils/findContext";
import "./TabFind.css";

// label: what the box finds ("Find a spell by name"); null for a tab with
// nothing to search, which then has no box.
function TabFind({ label = null, children }) {
  const [query, setQuery] = useState("");

  return (
    <FindContext.Provider value={label ? query : ""}>
      {label && (
        <input
          type="search"
          className="tab-find"
          aria-label={label}
          placeholder={label}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      )}
      {children}
    </FindContext.Provider>
  );
}

export default TabFind;
