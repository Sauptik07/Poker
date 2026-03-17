-- Players table
CREATE TABLE players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  group_id text NOT NULL DEFAULT 'default',
  created_at timestamptz DEFAULT now(),
  UNIQUE(name, group_id)
);

-- Sessions table
CREATE TABLE sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id text NOT NULL DEFAULT 'default',
  date date NOT NULL DEFAULT CURRENT_DATE,
  note text,
  created_at timestamptz DEFAULT now()
);

-- Session entries table
CREATE TABLE session_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES players(id),
  buy_in_chips integer NOT NULL DEFAULT 2250,
  addon_chips integer NOT NULL DEFAULT 0,
  final_chips integer NOT NULL,
  net_dollars numeric(10,2) NOT NULL,
  UNIQUE(session_id, player_id)
);

-- Settlements table
CREATE TABLE settlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  from_player_id uuid NOT NULL REFERENCES players(id),
  to_player_id uuid NOT NULL REFERENCES players(id),
  amount numeric(10,2) NOT NULL,
  is_settled boolean NOT NULL DEFAULT false
);

-- Indexes
CREATE INDEX idx_session_entries_session_id ON session_entries(session_id);
CREATE INDEX idx_settlements_session_id ON settlements(session_id);
CREATE INDEX idx_players_group_id ON players(group_id);

-- Enable Row Level Security
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE settlements ENABLE ROW LEVEL SECURITY;

-- Permissive policies for anon key (will be scoped by group_id later)
CREATE POLICY "Allow all access to players" ON players FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to sessions" ON sessions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to session_entries" ON session_entries FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to settlements" ON settlements FOR ALL USING (true) WITH CHECK (true);
