/*
  # Create Sports Odds and Arbitrage Tracking System
  
  1. New Tables
    - `bookmakers` - Track Unibet, Stake, and other sportsbooks
    - `events` - Store sports events/matches
    - `event_odds` - Store odds for each event at each bookmaker
    - `arbitrage_opportunities` - Store detected arbitrage opportunities
    - `discord_webhooks` - Store Discord webhook URLs for alerts
  
  2. Security
    - Enable RLS on all tables
    - Add policies for secure data access
*/

CREATE TABLE IF NOT EXISTS bookmakers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

INSERT INTO bookmakers (name) VALUES ('Unibet'), ('Stake') 
ON CONFLICT (name) DO NOTHING;

CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sport text NOT NULL,
  league text NOT NULL,
  team_a text NOT NULL,
  team_b text NOT NULL,
  event_date timestamptz NOT NULL,
  api_event_id text UNIQUE NOT NULL,
  last_updated timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS event_odds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  bookmaker_id uuid NOT NULL REFERENCES bookmakers(id) ON DELETE CASCADE,
  market_type text NOT NULL,
  team_a_odds numeric NOT NULL,
  team_b_odds numeric NOT NULL,
  draw_odds numeric,
  fetched_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS arbitrage_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  bookmaker_a_id uuid NOT NULL REFERENCES bookmakers(id),
  bookmaker_b_id uuid NOT NULL REFERENCES bookmakers(id),
  market_type text NOT NULL,
  team text NOT NULL,
  bookmaker_a_odds numeric NOT NULL,
  bookmaker_b_odds numeric NOT NULL,
  arbitrage_percentage numeric NOT NULL,
  profit_margin numeric NOT NULL,
  detected_at timestamptz DEFAULT now(),
  discord_notified boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS discord_webhooks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_url text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_events_sport_league ON events(sport, league);
CREATE INDEX idx_events_api_event_id ON events(api_event_id);
CREATE INDEX idx_event_odds_event_id ON event_odds(event_id);
CREATE INDEX idx_event_odds_bookmaker_id ON event_odds(bookmaker_id);
CREATE INDEX idx_arbitrage_event_id ON arbitrage_opportunities(event_id);
CREATE INDEX idx_arbitrage_notified ON arbitrage_opportunities(discord_notified);

ALTER TABLE bookmakers ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_odds ENABLE ROW LEVEL SECURITY;
ALTER TABLE arbitrage_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE discord_webhooks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to events"
  ON events FOR SELECT
  TO authenticated, anon
  USING (true);

CREATE POLICY "Allow public read access to odds"
  ON event_odds FOR SELECT
  TO authenticated, anon
  USING (true);

CREATE POLICY "Allow public read access to arbitrage"
  ON arbitrage_opportunities FOR SELECT
  TO authenticated, anon
  USING (true);

CREATE POLICY "Allow public read access to bookmakers"
  ON bookmakers FOR SELECT
  TO authenticated, anon
  USING (true);