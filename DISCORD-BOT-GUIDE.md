# Discord Arbitrage Bot Integration Guide

Yes, integrating with a Discord bot for arbitrage betting is absolutely possible! Here's how it works:

## How It Works

1. Users scan betting odds from Unibet and Stake using the extension
2. The extension sends the data to a backend API (Supabase Edge Function)
3. The backend compares odds across bookmakers
4. When an arbitrage opportunity is found (where you can bet both Over and Under and guarantee profit), it posts an alert to Discord
5. Discord bot sends notifications to your server with the profitable bets

## What Is Arbitrage Betting?

Arbitrage betting is when you can bet on both outcomes (Over and Under) across different bookmakers and guarantee a profit regardless of the result.

Example:
- Unibet: Player Over 5.5 headshots at 2.10 odds
- Stake: Player Under 5.5 headshots at 2.05 odds

If the combined odds allow you to bet on both sides and guarantee profit, that's an arbitrage opportunity!

## Architecture

```
Chrome Extension -> Supabase Edge Function -> Supabase Database -> Discord Bot
                                                                  |
                                                           Discord Server
```

## Implementation Steps

### 1. Database Schema (Supabase)
Store extracted bets from both sites, compare them, and track arbitrage opportunities.

### 2. Edge Function
Create an endpoint that:
- Receives betting data from the extension
- Stores it in the database
- Runs arbitrage calculations
- Sends alerts to Discord via webhook when opportunities are found

### 3. Discord Webhook
Use Discord webhooks to send messages to a channel when arbitrage opportunities are detected.

### 4. Extension Updates
Add a button to send extracted data to your backend API.

## Arbitrage Calculation Formula

For a two-way arbitrage (Over/Under):

```
Arbitrage % = (1 / odds1) + (1 / odds2)
```

If the result is less than 1 (or 100%), you have an arbitrage opportunity!

Example:
- Over 5.5 at 2.10 odds: 1/2.10 = 0.476
- Under 5.5 at 2.05 odds: 1/2.05 = 0.488
- Total: 0.476 + 0.488 = 0.964 (96.4%)

This means you can guarantee a 3.6% profit!

## Next Steps

Would you like me to:
1. Set up the Supabase database schema for storing betting data?
2. Create the Edge Function for comparing odds and detecting arbitrage?
3. Add Discord webhook integration?
4. Update the extension to send data to the backend?

All of this is 100% possible and I can build it for you!
