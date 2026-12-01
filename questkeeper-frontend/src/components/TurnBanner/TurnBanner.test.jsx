import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TurnBanner from "./TurnBanner";
import { resolveDamageRequest, setMyAway } from "../../utils/tableStore";

vi.mock("../../utils/supabaseClient", () => ({ supabase: {} }));
vi.mock("../../utils/tableStore", () => ({
  resolveDamageRequest: vi.fn(),
  setMyAway: vi.fn(),
}));

function makeCombat(overrides = {}) {
  return {
    round: 2,
    now: { id: "c-kobold", name: "Kobold" },
    next: { id: "c-me", name: "Billie" },
    upcoming: [
      { id: "c-me", name: "Billie" },
      { id: "c-thorn", name: "Thorn" },
    ],
    myCombatant: { id: "c-me" },
    isMyTurn: false,
    latestEvent: { message: "Billie attacks Kobold with Dagger (rolled 15). That hits!" },
    damageRequests: [],
    refresh: vi.fn(),
    ...overrides,
  };
}

describe("TurnBanner", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lets the player end their own companion's turn", async () => {
    const endTurn = vi.fn().mockResolvedValue(undefined);
    const combat = makeCombat({
      now: { id: "c-fey", name: "Fey Spirit", kind: "ally", owner_id: "me" },
      isCompanionTurn: true,
      endTurn,
    });
    render(<TurnBanner combat={combat} onApplyDamage={vi.fn()} />);

    expect(screen.getByText("Your Fey Spirit's turn")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "End Fey Spirit's turn" }));
    expect(endTurn).toHaveBeenCalled();
  });

  it("renders nothing when there is no fight", () => {
    const { container } = render(<TurnBanner combat={null} onApplyDamage={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the round and whose turn it is, with the turn order and news under Details", async () => {
    render(<TurnBanner combat={makeCombat()} onApplyDamage={vi.fn()} />);

    expect(screen.getByText("Round 2")).toBeVisible();
    expect(screen.getByText("Kobold's turn")).toBeVisible();
    // Routine context waits under Details.
    expect(screen.getByText("You're up next, then Thorn")).not.toBeVisible();
    // The news is still in the live banner (read out), just not shown.
    expect(screen.getByText(/That hits!/)).toHaveClass("turn-banner__event--quiet");

    await userEvent.click(screen.getByRole("button", { name: /Details/ }));
    expect(screen.getByText("You're up next, then Thorn")).toBeVisible();
    expect(screen.getByText(/That hits!/)).not.toHaveClass("turn-banner__event--quiet");
  });

  it("tells the player who goes next to get ready, and no one else", () => {
    // makeCombat: Billie (me) is first in the "next" list.
    render(<TurnBanner combat={makeCombat()} onApplyDamage={vi.fn()} />);
    expect(screen.getByText("You're next")).toBeInTheDocument();
  });

  it("doesn't say get ready when the player is two turns away, or it's their turn", () => {
    const { unmount } = render(
      <TurnBanner
        combat={makeCombat({ next: { id: "c-thorn", name: "Thorn" }, upcoming: [{ id: "c-thorn", name: "Thorn" }, { id: "c-me", name: "Billie" }] })}
        onApplyDamage={vi.fn()}
      />,
    );
    expect(screen.queryByText("You're next")).not.toBeInTheDocument();
    unmount();

    render(<TurnBanner combat={makeCombat({ isMyTurn: true, now: { id: "c-me", name: "Billie" } })} onApplyDamage={vi.fn()} />);
    expect(screen.queryByText("You're next")).not.toBeInTheDocument();
  });

  it("shows how many attacks the current player has made this turn", () => {
    const combat = makeCombat({
      now: { id: "c-thorn", name: "Thorn", kind: "player", attacks_this_turn: 2 },
    });
    render(<TurnBanner combat={combat} onApplyDamage={vi.fn()} />);

    expect(screen.getByText(/Thorn has attacked 2 times this turn/)).toBeInTheDocument();
  });

  it("says 'You have' and uses the singular for your own first attack", () => {
    const combat = makeCombat({
      isMyTurn: true,
      now: { id: "c-me", name: "Billie", kind: "player", attacks_this_turn: 1 },
    });
    render(<TurnBanner combat={combat} onApplyDamage={vi.fn()} />);

    expect(screen.getByText(/You have attacked 1 time this turn/)).toBeInTheDocument();
  });

  it("shows no counter before anyone has attacked", () => {
    const combat = makeCombat({
      now: { id: "c-thorn", name: "Thorn", kind: "player", attacks_this_turn: 0 },
    });
    render(<TurnBanner combat={combat} onApplyDamage={vi.fn()} />);

    expect(screen.queryByText(/attacked/)).not.toBeInTheDocument();
  });

  it("says which table the fight is at", () => {
    render(
      <TurnBanner
        combat={makeCombat({ tableName: "Final Fight Practice", table: { id: "t-new" } })}
        onApplyDamage={vi.fn()}
      />,
    );

    expect(screen.getByText("Final Fight Practice")).toBeInTheDocument();
    expect(screen.queryByLabelText("Switch table")).not.toBeInTheDocument();
  });

  it("lets a player in combat at two tables switch between them", async () => {
    const switchTable = vi.fn();
    render(
      <TurnBanner
        combat={makeCombat({
          tableName: "Final Fight Practice",
          table: { id: "t-new" },
          switchTable,
          activeTables: [
            { id: "t-new", name: "Final Fight Practice" },
            { id: "t-old", name: "Sam's Silly Garden Chase" },
          ],
        })}
        onApplyDamage={vi.fn()}
      />,
    );

    await userEvent.selectOptions(screen.getByLabelText("Switch table"), "t-old");

    expect(switchTable).toHaveBeenCalledWith("t-old");
  });

  it("lets a player end their own turn, and only on their turn", async () => {
    const endTurn = vi.fn().mockResolvedValue(undefined);
    const { rerender } = render(
      <TurnBanner combat={makeCombat({ isMyTurn: false, endTurn })} onApplyDamage={vi.fn()} />,
    );
    expect(screen.queryByRole("button", { name: "End my turn" })).not.toBeInTheDocument();

    rerender(<TurnBanner combat={makeCombat({ isMyTurn: true, endTurn })} onApplyDamage={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "End my turn" }));

    expect(endTurn).toHaveBeenCalled();
  });

  it("shows why ending the turn failed", async () => {
    const endTurn = vi.fn().mockRejectedValue(new Error("It is not your turn"));
    render(<TurnBanner combat={makeCombat({ isMyTurn: true, endTurn })} onApplyDamage={vi.fn()} />);

    await userEvent.click(screen.getByRole("button", { name: "End my turn" }));

    expect(await screen.findByText("It is not your turn")).toBeInTheDocument();
  });

  it("celebrates your own turn", () => {
    render(
      <TurnBanner combat={makeCombat({ isMyTurn: true, myCombatant: { id: "c-me", name: "Pippa" } })} onApplyDamage={vi.fn()} />,
    );

    expect(screen.getByText("Your turn, Pippa")).toBeInTheDocument();
  });

  it("applies damage the DM posted, once", async () => {
    resolveDamageRequest.mockResolvedValue(5);
    const onApplyDamage = vi.fn();
    const combat = makeCombat({
      damageRequests: [{ id: "r1", source: "Kobold", amount: 5 }],
    });
    render(<TurnBanner combat={combat} onApplyDamage={onApplyDamage} />);

    expect(screen.getByText(/Kobold hits you for/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Apply 5 damage" }));

    expect(resolveDamageRequest).toHaveBeenCalledWith("r1", true);
    expect(onApplyDamage).toHaveBeenCalledWith(5);
    expect(combat.refresh).toHaveBeenCalled();
  });

  it("tells the player where the applied damage went", async () => {
    resolveDamageRequest.mockResolvedValue(5);
    const onApplyDamage = vi.fn().mockReturnValue("Applied 5 damage: 5 from temporary HP.");
    render(
      <TurnBanner
        combat={makeCombat({ damageRequests: [{ id: "r1", source: "Kobold", amount: 5 }] })}
        onApplyDamage={onApplyDamage}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Apply 5 damage" }));

    expect(await screen.findByText("Applied 5 damage: 5 from temporary HP.")).toBeInTheDocument();
  });

  it("tidies the applied-damage note away after 15 seconds", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    resolveDamageRequest.mockResolvedValue(14);
    const onApplyDamage = vi.fn().mockReturnValue("Applied 14 damage: 14 from HP.");
    render(
      <TurnBanner
        combat={makeCombat({ damageRequests: [{ id: "r1", source: "Shroom", amount: 14 }] })}
        onApplyDamage={onApplyDamage}
      />,
    );
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(screen.getByRole("button", { name: "Apply 14 damage" }));
    expect(await screen.findByText("Applied 14 damage: 14 from HP.")).toBeInTheDocument();

    try {
      act(() => vi.advanceTimersByTime(14000));
      expect(screen.getByText("Applied 14 damage: 14 from HP.")).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1000));
      expect(screen.queryByText("Applied 14 damage: 14 from HP.")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("dismisses damage without changing HP", async () => {
    resolveDamageRequest.mockResolvedValue(5);
    const onApplyDamage = vi.fn();
    render(
      <TurnBanner
        combat={makeCombat({ damageRequests: [{ id: "r1", source: "Kobold", amount: 5 }] })}
        onApplyDamage={onApplyDamage}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));

    expect(resolveDamageRequest).toHaveBeenCalledWith("r1", false);
    expect(onApplyDamage).not.toHaveBeenCalled();
  });

  it("does not lower HP if the server says it was already handled", async () => {
    resolveDamageRequest.mockRejectedValue(new Error("That damage was already handled"));
    const onApplyDamage = vi.fn();
    render(
      <TurnBanner
        combat={makeCombat({ damageRequests: [{ id: "r1", source: "Kobold", amount: 5 }] })}
        onApplyDamage={onApplyDamage}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Apply 5 damage" }));

    expect(onApplyDamage).not.toHaveBeenCalled();
    expect(await screen.findByText(/already handled/)).toBeInTheDocument();
  });

  it("shows damage news in red and healing news in green", () => {
    const { rerender } = render(
      <TurnBanner combat={makeCombat({ latestEvent: { message: "Vracien Marlowe takes 12 damage." } })} onApplyDamage={vi.fn()} />,
    );
    expect(screen.getByText("Vracien Marlowe takes 12 damage.")).toHaveClass("turn-banner__event--damage");

    rerender(<TurnBanner combat={makeCombat({ latestEvent: { message: "Ash looks healthier." } })} onApplyDamage={vi.fn()} />);
    expect(screen.getByText("Ash looks healthier.")).toHaveClass("turn-banner__event--healing");

    rerender(<TurnBanner combat={makeCombat()} onApplyDamage={vi.fn()} />);
    expect(screen.getByText(/That hits!/)).toHaveClass("turn-banner__event");
    expect(screen.getByText(/That hits!/)).not.toHaveClass("turn-banner__event--damage");
  });

  it("lets the player step away and return to play from the sheet", async () => {
    setMyAway.mockResolvedValue(undefined);
    const combat = makeCombat({ table: { id: "t1" } });
    const { rerender } = render(<TurnBanner combat={combat} onApplyDamage={vi.fn()} />);

    const stepAway = screen.getByRole("button", { name: "Step away" });
    expect(stepAway).toHaveAccessibleDescription("Step away skips your turns until you return to play.");
    await userEvent.click(stepAway);
    expect(setMyAway).toHaveBeenCalledWith("t1", true);
    expect(combat.refresh).toHaveBeenCalled();

    rerender(
      <TurnBanner combat={makeCombat({ table: { id: "t1" }, myCombatant: { id: "c-me", away: true } })} onApplyDamage={vi.fn()} />,
    );
    // Being away is never folded under Details, and neither is the way back.
    expect(screen.getByText("You're away: your turns are skipped until you return.")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Step away" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Return to play" }));
    expect(setMyAway).toHaveBeenCalledWith("t1", false);
  });

  it("shows a fallen enemy in green and a fallen friend in red", () => {
    const combatants = [
      { id: "c-bear", kind: "monster", name: "Brown Bear" },
      { id: "c-me", kind: "player", name: "Billie" },
    ];
    const { rerender } = render(
      <TurnBanner combat={makeCombat({ combatants, latestEvent: { message: "Brown Bear is down!" } })} onApplyDamage={vi.fn()} />,
    );
    expect(screen.getByText("Brown Bear is down!")).toHaveClass("turn-banner__event--victory");

    rerender(<TurnBanner combat={makeCombat({ combatants, latestEvent: { message: "Billie is down!" } })} onApplyDamage={vi.fn()} />);
    expect(screen.getByText("Billie is down!")).toHaveClass("turn-banner__event--damage");
  });
});


describe("TurnBanner's compact row", () => {
  it("keeps End my turn beside a Details toggle that opens the rest", async () => {
    render(
      <TurnBanner combat={makeCombat({ isMyTurn: true, endTurn: vi.fn().mockResolvedValue() })} onApplyDamage={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: "End my turn" })).toBeInTheDocument();
    const details = screen.getByRole("button", { name: /^Details/ });
    expect(details).toHaveAttribute("aria-expanded", "false");
    expect(details).toHaveAttribute("aria-controls", "turn-banner-details");
    await userEvent.click(details);
    expect(screen.getByRole("button", { name: /^Hide details/ })).toHaveAttribute("aria-expanded", "true");
    // The news is still in the banner (read out even while folded away).
    expect(screen.getByText(/Billie attacks Kobold with Dagger/)).toBeInTheDocument();
  });

  it("still shows damage to apply, whatever Details is set to", () => {
    render(
      <TurnBanner
        combat={makeCombat({ damageRequests: [{ id: "r1", source: "Goblin", amount: 5 }] })}
        onApplyDamage={vi.fn()}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Goblin hits you for 5!");
    expect(screen.getByRole("button", { name: "Apply 5 damage" })).toBeInTheDocument();
  });
});
