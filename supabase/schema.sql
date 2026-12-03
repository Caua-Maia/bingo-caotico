-- Bingo Caótico — projeto dedicado: ucfrduavyetakibzxccw (região sa-east-1)
-- Não usar o projeto "Soluções, Ideias, IAs..." (sncenrdjoxbbzvlxyrcj).

CREATE TABLE IF NOT EXISTS public.bingo_rooms (
  code text PRIMARY KEY CHECK (char_length(code) <= 16 AND code ~ '^[A-Z0-9]+$'),
  host_id text NOT NULL,
  auto_draw boolean NOT NULL DEFAULT false,
  drawn_numbers jsonb NOT NULL DEFAULT '[]'::jsonb,
  winner jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bingo_players (
  room_code text NOT NULL REFERENCES public.bingo_rooms(code) ON DELETE CASCADE,
  player_id text NOT NULL,
  name text NOT NULL,
  faltam int NOT NULL DEFAULT 5,
  power_cards jsonb NOT NULL DEFAULT '[]'::jsonb,
  effects jsonb NOT NULL DEFAULT '{}'::jsonb,
  alert jsonb,
  PRIMARY KEY (room_code, player_id)
);

ALTER TABLE public.bingo_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bingo_players ENABLE ROW LEVEL SECURITY;

CREATE POLICY "bingo_rooms_select" ON public.bingo_rooms FOR SELECT USING (true);
CREATE POLICY "bingo_rooms_insert" ON public.bingo_rooms FOR INSERT WITH CHECK (true);
CREATE POLICY "bingo_rooms_update" ON public.bingo_rooms FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "bingo_players_select" ON public.bingo_players FOR SELECT USING (true);
CREATE POLICY "bingo_players_insert" ON public.bingo_players FOR INSERT WITH CHECK (true);
CREATE POLICY "bingo_players_update" ON public.bingo_players FOR UPDATE USING (true) WITH CHECK (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.bingo_rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE public.bingo_players;