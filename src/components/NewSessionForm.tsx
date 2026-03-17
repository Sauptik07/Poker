"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CHIP_TO_DOLLAR, BUY_IN_CHIPS } from "@/lib/constants";

interface Player {
  id: string;
  name: string;
  group_id: string;
  created_at: string;
}

interface PlayerEntry {
  playerId: string;
  playerName: string;
  buyInChips: number;
  addonChips: number;
  finalChips: string;
}

export default function NewSessionForm({
  existingPlayers,
}: {
  existingPlayers: Player[];
}) {
  const router = useRouter();
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [note, setNote] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [entries, setEntries] = useState<Map<string, PlayerEntry>>(new Map());
  const [newPlayerName, setNewPlayerName] = useState("");
  const [addedPlayers, setAddedPlayers] = useState<
    { tempId: string; name: string }[]
  >([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const allPlayers = [
    ...existingPlayers.map((p) => ({ id: p.id, name: p.name, isNew: false })),
    ...addedPlayers.map((p) => ({ id: p.tempId, name: p.name, isNew: true })),
  ];

  function togglePlayer(id: string, name: string) {
    const next = new Set(selectedIds);
    const nextEntries = new Map(entries);

    if (next.has(id)) {
      next.delete(id);
      nextEntries.delete(id);
    } else {
      if (next.size >= 10) return;
      next.add(id);
      nextEntries.set(id, {
        playerId: id,
        playerName: name,
        buyInChips: BUY_IN_CHIPS,
        addonChips: 0,
        finalChips: "",
      });
    }

    setSelectedIds(next);
    setEntries(nextEntries);
  }

  function addNewPlayer() {
    const name = newPlayerName.trim();
    if (!name) return;
    if (allPlayers.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      setError(`Player "${name}" already exists`);
      return;
    }
    const tempId = `new-${Date.now()}`;
    setAddedPlayers([...addedPlayers, { tempId, name }]);
    setNewPlayerName("");
    // Auto-select the new player
    togglePlayer(tempId, name);
    // Since togglePlayer uses stale closure, manually do it:
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.add(tempId);
      return next;
    });
    setEntries((prev) => {
      const next = new Map(prev);
      next.set(tempId, {
        playerId: tempId,
        playerName: name,
        buyInChips: BUY_IN_CHIPS,
        addonChips: 0,
        finalChips: "",
      });
      return next;
    });
  }

  function updateEntry(
    id: string,
    field: keyof Pick<PlayerEntry, "buyInChips" | "addonChips" | "finalChips">,
    value: string
  ) {
    setEntries((prev) => {
      const next = new Map(prev);
      const entry = next.get(id);
      if (!entry) return prev;
      if (field === "finalChips") {
        next.set(id, { ...entry, finalChips: value });
      } else {
        next.set(id, { ...entry, [field]: parseInt(value) || 0 });
      }
      return next;
    });
  }

  function getNetDollars(entry: PlayerEntry): number {
    const final = parseInt(entry.finalChips) || 0;
    return (final - entry.buyInChips - entry.addonChips) * CHIP_TO_DOLLAR;
  }

  function formatDollars(amount: number): string {
    const sign = amount >= 0 ? "+" : "";
    return `${sign}$${amount.toFixed(2)}`;
  }

  // Chip balance validation
  const activeEntries = Array.from(entries.values());
  const totalFinal = activeEntries.reduce(
    (sum, e) => sum + (parseInt(e.finalChips) || 0),
    0
  );
  const totalBuyInAndAddon = activeEntries.reduce(
    (sum, e) => sum + e.buyInChips + e.addonChips,
    0
  );
  const isBalanced = activeEntries.length > 0 && totalFinal === totalBuyInAndAddon;
  const allFilled = activeEntries.every((e) => e.finalChips !== "");

  async function handleSubmit() {
    if (!isBalanced || !allFilled) return;
    setSubmitting(true);
    setError("");

    try {
      const payload = {
        date,
        note: note || null,
        entries: activeEntries.map((e) => {
          const isNew = e.playerId.startsWith("new-");
          return {
            playerId: isNew ? null : e.playerId,
            playerName: e.playerName,
            buyInChips: e.buyInChips,
            addonChips: e.addonChips,
            finalChips: parseInt(e.finalChips),
            netDollars: Math.round(getNetDollars(e) * 100) / 100,
          };
        }),
      };

      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create session");
      }

      router.push("/leaderboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Date and note */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded border border-gray-300 dark:border-gray-700 bg-transparent px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">
            Note (optional)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Friday night game"
            className="w-full rounded border border-gray-300 dark:border-gray-700 bg-transparent px-3 py-2"
          />
        </div>
      </div>

      {/* Player selection */}
      <div>
        <label className="block text-sm font-medium mb-2">
          Select Players ({selectedIds.size}/10)
        </label>
        <div className="flex flex-wrap gap-2 mb-3">
          {allPlayers.map((p) => (
            <button
              key={p.id}
              onClick={() => togglePlayer(p.id, p.name)}
              className={`px-3 py-1 rounded-full text-sm border transition-colors ${
                selectedIds.has(p.id)
                  ? "bg-green-600 text-white border-green-600"
                  : "border-gray-300 dark:border-gray-700 hover:border-green-500"
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={newPlayerName}
            onChange={(e) => setNewPlayerName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addNewPlayer()}
            placeholder="Add new player..."
            className="flex-1 rounded border border-gray-300 dark:border-gray-700 bg-transparent px-3 py-2 text-sm"
          />
          <button
            onClick={addNewPlayer}
            className="px-4 py-2 rounded bg-gray-200 dark:bg-gray-800 text-sm font-medium hover:bg-gray-300 dark:hover:bg-gray-700"
          >
            Add
          </button>
        </div>
      </div>

      {/* Per-player entries */}
      {activeEntries.length > 0 && (
        <div>
          <h2 className="text-sm font-medium mb-3">Chip Counts</h2>
          <div className="space-y-3">
            {activeEntries.map((entry) => (
              <div
                key={entry.playerId}
                className="p-4 rounded-lg border border-gray-200 dark:border-gray-800"
              >
                <div className="font-medium mb-2">{entry.playerName}</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">
                      Buy-in Chips
                    </label>
                    <input
                      type="number"
                      value={entry.buyInChips}
                      onChange={(e) =>
                        updateEntry(entry.playerId, "buyInChips", e.target.value)
                      }
                      className="w-full rounded border border-gray-300 dark:border-gray-700 bg-transparent px-2 py-1 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">
                      Add-on Chips
                    </label>
                    <input
                      type="number"
                      value={entry.addonChips}
                      onChange={(e) =>
                        updateEntry(entry.playerId, "addonChips", e.target.value)
                      }
                      className="w-full rounded border border-gray-300 dark:border-gray-700 bg-transparent px-2 py-1 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">
                      Final Chips
                    </label>
                    <input
                      type="number"
                      value={entry.finalChips}
                      onChange={(e) =>
                        updateEntry(entry.playerId, "finalChips", e.target.value)
                      }
                      placeholder="Enter final count"
                      className="w-full rounded border border-gray-300 dark:border-gray-700 bg-transparent px-2 py-1 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">
                      Net P&L
                    </label>
                    <div
                      className={`px-2 py-1 text-sm font-medium ${
                        getNetDollars(entry) >= 0
                          ? "text-green-600"
                          : "text-red-500"
                      }`}
                    >
                      {entry.finalChips
                        ? formatDollars(getNetDollars(entry))
                        : "—"}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chip balance validation */}
      {activeEntries.length > 0 && (
        <div
          className={`p-3 rounded text-sm ${
            !allFilled
              ? "bg-gray-100 dark:bg-gray-900 text-gray-500"
              : isBalanced
                ? "bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-400"
                : "bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-400"
          }`}
        >
          {!allFilled
            ? "Enter final chip counts for all players"
            : isBalanced
              ? "Chips are balanced"
              : `Chip mismatch: Final total (${totalFinal}) ≠ Buy-in + Add-on total (${totalBuyInAndAddon}). Difference: ${totalFinal - totalBuyInAndAddon}`}
        </div>
      )}

      {error && (
        <div className="p-3 rounded bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Submit */}
      <button
        onClick={handleSubmit}
        disabled={!isBalanced || !allFilled || submitting || activeEntries.length === 0}
        className="w-full py-3 rounded-lg bg-green-600 text-white font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {submitting ? "Saving..." : "Save Session"}
      </button>
    </div>
  );
}
