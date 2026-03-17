"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MAX_PLAYERS } from "@/lib/constants";

interface PlayerWithStats {
  id: string;
  name: string;
  totalSessions: number;
  totalNet: number;
  hasEntries: boolean;
}

export default function PlayerManagement({
  initialPlayers,
}: {
  initialPlayers: PlayerWithStats[];
}) {
  const router = useRouter();
  const [players, setPlayers] = useState(initialPlayers);
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function addPlayer(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || loading) return;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }
      setNewName("");
      router.refresh();
      setPlayers((prev) => [
        ...prev,
        { ...data, totalSessions: 0, totalNet: 0, hasEntries: false },
      ]);
    } catch {
      setError("Failed to add player");
    } finally {
      setLoading(false);
    }
  }

  async function renamePlayer(id: string) {
    if (!editName.trim() || loading) return;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch(`/api/players/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }
      setEditingId(null);
      setPlayers((prev) =>
        prev.map((p) => (p.id === id ? { ...p, name: data.name } : p))
      );
      router.refresh();
    } catch {
      setError("Failed to rename player");
    } finally {
      setLoading(false);
    }
  }

  async function deletePlayer(id: string, name: string) {
    if (!confirm(`Delete player "${name}"? This cannot be undone.`)) return;
    setError(null);

    const original = players;
    setPlayers((prev) => prev.filter((p) => p.id !== id));

    try {
      const res = await fetch(`/api/players/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error);
        setPlayers(original);
        return;
      }
      router.refresh();
    } catch {
      setError("Failed to delete player");
      setPlayers(original);
    }
  }

  return (
    <div>
      {error && (
        <div className="mb-4 p-3 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-lg text-sm">
          {error}
        </div>
      )}

      <form onSubmit={addPlayer} className="flex gap-2 mb-6">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New player name"
          className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-sm"
          disabled={players.length >= MAX_PLAYERS}
        />
        <button
          type="submit"
          disabled={!newName.trim() || loading || players.length >= MAX_PLAYERS}
          className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Add
        </button>
      </form>

      {players.length >= MAX_PLAYERS && (
        <p className="text-sm text-amber-600 dark:text-amber-400 mb-4">
          Maximum of {MAX_PLAYERS} players reached.
        </p>
      )}

      {players.length === 0 ? (
        <p className="text-gray-500 text-sm">
          No players yet. Add one above to get started.
        </p>
      ) : (
        <div className="space-y-2">
          {players.map((player) => (
            <div
              key={player.id}
              className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-800 rounded-lg"
            >
              <div className="flex-1 min-w-0">
                {editingId === player.id ? (
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onBlur={() => renamePlayer(player.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") renamePlayer(player.id);
                      if (e.key === "Escape") setEditingId(null);
                    }}
                    autoFocus
                    className="px-2 py-1 border border-gray-300 dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-sm w-full max-w-xs"
                  />
                ) : (
                  <button
                    onClick={() => {
                      setEditingId(player.id);
                      setEditName(player.name);
                    }}
                    className="font-medium text-sm hover:underline text-left"
                    title="Click to rename"
                  >
                    {player.name}
                  </button>
                )}
                <div className="text-xs text-gray-500 mt-0.5">
                  {player.totalSessions} session{player.totalSessions !== 1 ? "s" : ""}
                  {" | "}
                  <span
                    className={
                      player.totalNet >= 0
                        ? "text-green-600"
                        : "text-red-500"
                    }
                  >
                    {player.totalNet >= 0 ? "+" : ""}$
                    {player.totalNet.toFixed(2)}
                  </span>
                </div>
              </div>

              <button
                onClick={() => deletePlayer(player.id, player.name)}
                disabled={player.hasEntries}
                title={
                  player.hasEntries
                    ? "Cannot delete a player with session history"
                    : "Delete player"
                }
                className="ml-3 px-3 py-1.5 text-xs border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
