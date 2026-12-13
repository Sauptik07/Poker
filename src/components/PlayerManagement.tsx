"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { MAX_PLAYERS } from "@/lib/constants";
import Avatar from "@/components/ui/Avatar";
import Money from "@/components/ui/Money";

export interface RosterPlayer {
  id: string;
  name: string;
  color: number;
  totalSessions: number;
  totalNet: number;
  hasEntries: boolean;
}

export default function PlayerManagement({ initialPlayers }: { initialPlayers: RosterPlayer[] }) {
  const router = useRouter();
  const [players, setPlayers] = useState(initialPlayers);
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const full = players.length >= MAX_PLAYERS;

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
      setPlayers((prev) => [...prev, { id: data.id, name: data.name, color: prev.length, totalSessions: 0, totalNet: 0, hasEntries: false }]);
      router.refresh();
    } catch {
      setError("Failed to add player");
    } finally {
      setLoading(false);
    }
  }

  async function renamePlayer(id: string) {
    if (!editName.trim() || loading) return;
    const current = players.find((p) => p.id === id);
    if (current && current.name === editName.trim()) {
      setEditingId(null);
      return;
    }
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
      setPlayers((prev) => prev.map((p) => (p.id === id ? { ...p, name: data.name } : p)));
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
      {error && <div className="mb-3 rounded-xl border border-loss-400/30 bg-loss-500/10 p-3 text-sm text-loss-400">{error}</div>}

      <form onSubmit={addPlayer} className="mb-4 flex gap-2">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder={full ? `Roster full (${MAX_PLAYERS} max)` : "New player name"}
          className="input"
          disabled={full}
        />
        <button type="submit" disabled={!newName.trim() || loading || full} className="btn-gold !px-4 !py-2.5 text-sm">
          <Plus size={16} strokeWidth={3} /> Add
        </button>
      </form>

      <div className="space-y-2">
        <AnimatePresence initial={false}>
          {players.map((player) => (
            <motion.div
              key={player.id}
              layout
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 40, height: 0 }}
              className="flex items-center gap-3 rounded-xl border border-white/5 bg-black/20 p-2.5"
            >
              <Avatar name={player.name} color={player.color} size={34} />
              <div className="min-w-0 flex-1">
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
                    className="input !py-1.5"
                  />
                ) : (
                  <>
                    <p className="truncate text-sm font-semibold">{player.name}</p>
                    <p className="text-[11px] text-white/40">
                      {player.totalSessions} session{player.totalSessions !== 1 ? "s" : ""} · <Money value={player.totalNet} />
                    </p>
                  </>
                )}
              </div>
              <button
                onClick={() => {
                  setEditingId(player.id);
                  setEditName(player.name);
                }}
                className="rounded-lg p-2 text-white/40 hover:bg-white/5 hover:text-white"
                title="Rename"
              >
                <Pencil size={15} />
              </button>
              <button
                onClick={() => deletePlayer(player.id, player.name)}
                disabled={player.hasEntries}
                title={player.hasEntries ? "Players with session history can't be deleted" : "Delete player"}
                className="rounded-lg p-2 text-loss-400/70 hover:bg-loss-500/10 hover:text-loss-400 disabled:cursor-not-allowed disabled:opacity-20"
              >
                <Trash2 size={15} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
