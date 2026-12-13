-- Payments ledger: records real money that changed hands.
-- Outstanding balance per player = Σ session net + Σ payments sent − Σ payments received.
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id text NOT NULL DEFAULT 'default',
  from_player_id uuid NOT NULL REFERENCES players(id),
  to_player_id uuid NOT NULL REFERENCES players(id),
  amount numeric(10,2) NOT NULL CHECK (amount > 0),
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (from_player_id <> to_player_id)
);

CREATE INDEX IF NOT EXISTS idx_payments_group_id ON payments(group_id);
CREATE INDEX IF NOT EXISTS idx_payments_from ON payments(from_player_id);
CREATE INDEX IF NOT EXISTS idx_payments_to ON payments(to_player_id);

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to payments" ON payments FOR ALL USING (true) WITH CHECK (true);

-- Backfill: every legacy settlement already marked settled becomes a payment,
-- so balances carry over exactly.
INSERT INTO payments (group_id, from_player_id, to_player_id, amount, note, created_at)
SELECT s.group_id, st.from_player_id, st.to_player_id, st.amount, 'Backfilled from legacy settlement', now()
FROM settlements st
JOIN sessions s ON s.id = st.session_id
WHERE st.is_settled = true AND st.amount > 0;

-- Live updates on the Settle Up page.
ALTER PUBLICATION supabase_realtime ADD TABLE payments;
