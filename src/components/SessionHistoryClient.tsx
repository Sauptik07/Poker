"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface SessionEntry {
  player_name: string;
  net_dollars: number;
  buy_in_chips: number;
  addon_chips: number;
  final_chips: number;
}

interface Session {
  id: string;
  date: string;
  note: string | null;
  entries: SessionEntry[];
}

export default function SessionHistoryClient({
  initialSessions,
}: {
  initialSessions: Session[];
}) {
  const router = useRouter();
  const [sessions, setSessions] = useState(initialSessions);

  async function deleteSession(id: string, date: string) {
    if (
      !confirm(
        `Delete session from ${date}? This will also remove all entries and settlements for this session.`
      )
    )
      return;

    const original = sessions;
    setSessions((prev) => prev.filter((s) => s.id !== id));

    try {
      const res = await fetch(`/api/sessions/${id}`, { method: "DELETE" });
      if (!res.ok) {
        setSessions(original);
      } else {
        router.refresh();
      }
    } catch {
      setSessions(original);
    }
  }

  if (sessions.length === 0) {
    return (
      <p className="text-gray-500 text-sm">
        No sessions recorded yet. Start a new session to see history here.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {sessions.map((session) => {
        const sorted = [...session.entries].sort(
          (a, b) => b.net_dollars - a.net_dollars
        );
        return (
          <div
            key={session.id}
            className="border border-gray-200 dark:border-gray-800 rounded-lg p-4"
          >
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-semibold text-sm">
                  {new Date(session.date + "T00:00:00").toLocaleDateString(
                    "en-US",
                    {
                      weekday: "short",
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    }
                  )}
                </h3>
                {session.note && (
                  <p className="text-xs text-gray-500 mt-0.5">
                    {session.note}
                  </p>
                )}
              </div>
              <button
                onClick={() => deleteSession(session.id, session.date)}
                className="px-3 py-1.5 text-xs border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              >
                Delete
              </button>
            </div>

            <div className="space-y-1">
              {sorted.map((entry, idx) => (
                <div
                  key={idx}
                  className="flex justify-between text-sm py-1 border-b border-gray-100 dark:border-gray-900 last:border-0"
                >
                  <span>{entry.player_name}</span>
                  <span
                    className={`font-mono ${
                      entry.net_dollars >= 0
                        ? "text-green-600"
                        : "text-red-500"
                    }`}
                  >
                    {entry.net_dollars >= 0 ? "+" : ""}$
                    {entry.net_dollars.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-2 text-xs text-gray-400">
              {session.entries.length} player
              {session.entries.length !== 1 ? "s" : ""}
            </div>
          </div>
        );
      })}
    </div>
  );
}
