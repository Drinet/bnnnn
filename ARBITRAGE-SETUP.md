# Sports Arbitrage Scanner - Setup Guide

## What Was Built

A real-time arbitrage opportunity scanner that:
- Fetches odds from The Odds API (with access to Unibet, Stake, and other bookmakers)
- Detects arbitrage opportunities (discrepancies in odds between sportsbooks)
- Sends instant Discord alerts when opportunities are found
- Stores all data in Supabase for tracking and analysis

## API Configuration

Your API key has been noted: `a8dc81c407965c01b58c8a0a21c93a9d`

**NEXT STEP 1: Add API Key to Supabase Secrets**

Go to your Supabase dashboard:
1. Navigate to `Settings` → `Edge Functions` → `Secrets`
2. Add a new secret:
   - **Name:** `ODDS_API_KEY`
   - **Value:** `a8dc81c407965c01b58c8a0a21c93a9d`
3. Save

This makes the API key available to your edge function securely.

## Discord Integration Setup

**NEXT STEP 2: Create Discord Webhook**

1. Go to your Discord server
2. Go to channel settings → Integrations → Webhooks
3. Click "New Webhook"
4. Name it "Arbitrage Scanner"
5. Copy the webhook URL

**NEXT STEP 3: Add Webhook to Database**

Run this SQL query in your Supabase dashboard (SQL Editor):

```sql
INSERT INTO discord_webhooks (webhook_url)
VALUES ('https://discord.com/api/webhooks/1472332910672613442/6-Lrvn6CeQpYoMEl_QxKNGVTJwt2Rujk-x_xkjwzOmdWixt5j9HMhEmBNuLxaM2Fh3Rr');
```

Replace `YOUR_WEBHOOK_URL_HERE` with the webhook URL you copied.

## How It Works

### Current Implementation

The edge function:
1. Calls The Odds API with your API key
2. Fetches live odds from all available bookmakers (Unibet, Stake, etc.)
3. Calculates arbitrage percentage for each match
4. If arbitrage > 1%, sends Discord alert with:
   - Match details (teams, time, league)
   - Arbitrage percentage (your profit margin)
   - Available bookmakers

### API Credit Usage

- **1 request** = scan all live events + odds from all bookmakers
- Your 500 credits = up to 500 scans per month
- **Recommended:** Run every 6 hours = ~120 scans/month

## Running the Scanner

### Manual Scan (Test)

Call the edge function manually:

```bash
curl -X GET "https://[YOUR_SUPABASE_URL]/functions/v1/scan_odds_and_detect_arbitrage"
```

### Scheduled Scans (Production)

**NEXT STEP 4: Set Up Scheduler**

Option A: **Use an external cron service** (easiest)
- Use `cron-job.org` or `easycron.com`
- Set to call your edge function every 6 hours
- URL: `https://[YOUR_SUPABASE_URL]/functions/v1/scan_odds_and_detect_arbitrage`

Option B: **Use a Discord bot** (if you have one running)
- Add a scheduled command that calls the edge function
- See `DISCORD-BOT-GUIDE.md` for integration

## What Happens When Arbitrage is Found

When the scanner detects an opportunity:

1. **Discord Alert Sent** with:
   - Match name and league
   - Event time
   - Arbitrage percentage (your profit)
   - Available bookmakers

2. **Data Stored** in Supabase:
   - Event details
   - Odds from each bookmaker
   - Arbitrage opportunity details
   - Alert status

## Important Notes

### API Limitations

The Odds API free tier includes:
- 500 requests/month
- Access to major bookmakers (includes Unibet, Stake, and ~50 others)
- Decimal odds format
- Real-time data (5-10 minute delay)

### Arbitrage Percentage

- **> 2%** = Clear profit opportunity
- **1-2%** = Minimal profit after accounting for fees
- **< 1%** = No profit

### Expanding to All Sports

Currently scanning: EPL (English Premier League)

To scan other sports/leagues:

In the edge function, change this line:
```typescript
const response = await fetch(
  `https://api.the-odds-api.com/v4/sports/soccer_epl/odds?...`
);
```

Available sports keys:
- `soccer_epl` - English Premier League
- `soccer_la_liga` - Spanish La Liga
- `soccer_bundesliga` - German Bundesliga
- `soccer_serie_a` - Italian Serie A
- `soccer_fifa_world_cup` - World Cup
- `american_football_nfl` - NFL
- `basketball_nba` - NBA
- And 100+ more...

To scan multiple sports simultaneously:
```typescript
const sports = ['soccer_epl', 'soccer_la_liga', 'soccer_bundesliga'];
const allOdds = [];
for (const sport of sports) {
  const odds = await fetchOdds(apiKey, sport);
  allOdds.push(...odds);
}
```

## Database Schema

### Tables Created

- **bookmakers** - Sportsbook names (Unibet, Stake, etc.)
- **events** - Match/event details
- **event_odds** - Odds for each event at each bookmaker
- **arbitrage_opportunities** - Detected arbitrage opportunities
- **discord_webhooks** - Your Discord webhook URLs

All tables include indexes for fast querying and RLS policies for security.

## Troubleshooting

### No Alerts in Discord?
1. Verify webhook URL is correct in database
2. Check Supabase logs for edge function errors
3. Ensure `ODDS_API_KEY` secret is set
4. Test manual scan: call the edge function directly

### "API key not configured" Error?
- Add `ODDS_API_KEY` to Supabase secrets (see Step 1 above)

### No arbitrage found?
- Markets may not have discrepancies (rare but happens)
- Try different sports/leagues
- Check The Odds API dashboard to verify API key is valid

### High API Credit Usage?
- Reduce scan frequency (every 8-12 hours instead of 6)
- Scan fewer sports/leagues
- Consider upgrading to paid plan when you find consistent profits

## Next Steps Summary

1. **Add API Key** → Supabase Secrets (Settings → Edge Functions)
2. **Create Discord Webhook** → Discord server webhooks
3. **Add Webhook to DB** → SQL query in Supabase
4. **Set Up Scheduler** → cron-job.org or Discord bot
5. **Monitor Discord** → Alerts will appear when arbitrage found
6. **Expand to More Sports** → Edit edge function to add more leagues

## Monitoring Dashboard

View your arbitrage history in Supabase:
- Go to `Supabase` → `SQL Editor`
- Query: `SELECT * FROM arbitrage_opportunities ORDER BY detected_at DESC;`
- See all detected opportunities, profit margins, and which sportsbooks

Good luck with your arbitrage hunting!
