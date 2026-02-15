import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface Outcome {
  name: string;
  price: number;
  bookmaker: string;
  stake?: number;
  return?: number;
}

interface ArbitrageResult {
  event: string;
  league: string;
  sport: string;
  date: string;
  market_type: string;
  market_info?: string;
  profit_percentage: number;
  total_stake: number;
  net_profit: number;
  outcomes: Outcome[];
}

interface Odd {
  key?: string;
  title?: string;
  bookmaker_key?: string;
  bookmaker_title?: string;
  markets: Array<{
    key: string;
    outcomes: Array<{
      name: string;
      price: number;
    }>;
  }>;
}

interface SportEvent {
  id: string;
  sport_key: string;
  league_key: string;
  commence_time: string;
  home_team: string;
  away_team: string;
  bookmakers: Odd[];
}

const ESPORTS_LEAGUES = [
  "esports_lol",
  "esports_cs2",
  "esports_dota2",
  "esports_valorant",
  "esports_starcraft",
  "esports_rainbow_six",
  "esports_call_of_duty",
];

const TRADITIONAL_SPORTS = [
  "soccer_argentina_primera_division",
  "soccer_australia_a_league",
  "soccer_austria_bundesliga",
  "soccer_belgium_first_div",
  "soccer_brazil_campeonato",
  "soccer_chile_primera",
  "soccer_denmark_superliga",
  "soccer_epl",
  "soccer_finland_veikkausliiga",
  "soccer_france_ligue1",
  "soccer_france_ligue2",
  "soccer_germany_bundesliga",
  "soccer_germany_bundesliga_2",
  "soccer_germany_3_liga",
  "soccer_greece_super_league",
  "soccer_netherlands_eredivisie",
  "soccer_italy_serie_a",
  "soccer_italy_serie_b",
  "soccer_mexico_liga_profesional",
  "soccer_norway_eliteserien",
  "soccer_poland_ekstraklasa",
  "soccer_portugal_primeira_liga",
  "soccer_romania_liga_1",
  "soccer_russia_premier_league",
  "soccer_spain_la_liga",
  "soccer_spain_segunda_division",
  "soccer_sweden_allsvenskan",
  "soccer_switzerland_super_league",
  "soccer_turkey_super_lig",
  "soccer_ukraine_premier_league",
  "soccer_usa_mls",
  "soccer_bahrain_1",
  "soccer_uae_1",
  "soccer_saudi_arabia_1",
  "soccer_china_super_league",
  "soccer_japan_j_league",
  "soccer_south_korea_k_league_1",
  "soccer_hong_kong_first_division",
  "soccer_thailand_1",
  "soccer_vietnam_v_league_1",
  "soccer_indonesia_liga_1",
  "soccer_malaysia_super_league",
  "soccer_singapore_premier_league",
  "soccer_india_super_league",
  "american_football_nfl",
  "basketball_nba",
  "baseball_mlb",
  "ice_hockey_nhl",
];

const ALL_LEAGUES = [...ESPORTS_LEAGUES, ...TRADITIONAL_SPORTS];

async function fetchOddsForSport(apiKey: string, sportKey: string): Promise<SportEvent[]> {
  try {
    const markets = "h2h,spreads,totals";
    const response = await fetch(
      `https://api.the-odds-api.com/v4/sports/${sportKey}/odds?apiKey=${apiKey}&regions=eu,us&oddsFormat=decimal&markets=${markets}`,
      {
        method: "GET",
        headers: { "Accept": "application/json" },
      }
    );

    if (!response.ok) {
      return [];
    }

    const data = await response.json();

    if (data && data.length > 0) {
      console.log(`Fetched ${data.length} events for ${sportKey}`);
      if (data[0].bookmakers && data[0].bookmakers.length > 0) {
        console.log(`Markets available:`, data[0].bookmakers[0].markets?.map((m: any) => m.key).join(", "));
      }
    }

    return data || [];
  } catch (error) {
    console.error(`Error fetching ${sportKey}:`, error);
    return [];
  }
}

async function fetchAllOdds(apiKey: string): Promise<SportEvent[]> {
  const allEvents: SportEvent[] = [];

  for (const league of ALL_LEAGUES) {
    const events = await fetchOddsForSport(apiKey, league);
    allEvents.push(...events);
  }

  return allEvents;
}

function calculateArbitrageForMarket(
  bookmakers: Odd[],
  marketKey: string,
  marketIdentifier?: string
): ArbitrageResult | null {
  if (bookmakers.length < 2) return null;

  const outcomes: Map<string, Outcome> = new Map();

  for (const bookmaker of bookmakers) {
    const bookmakerName = bookmaker.title || bookmaker.key || "Unknown";

    for (const market of bookmaker.markets) {
      if (market.key !== marketKey) continue;

      let marketInfo = "";
      if (marketKey === "totals" && market.outcomes[0]) {
        const point = (market.outcomes[0] as any).point;
        if (point !== undefined) {
          marketInfo = `Total ${point}`;
        }
      } else if (marketKey === "spreads" && market.outcomes[0]) {
        const point = (market.outcomes[0] as any).point;
        if (point !== undefined) {
          marketInfo = `Spread ${point}`;
        }
      }

      if (marketIdentifier && marketInfo !== marketIdentifier) continue;

      for (const outcome of market.outcomes) {
        const key = outcome.name;
        const current = outcomes.get(key);

        if (!current || current.price < outcome.price) {
          outcomes.set(key, {
            name: outcome.name,
            price: outcome.price,
            bookmaker: bookmakerName,
          });
        }
      }
    }
  }

  if (outcomes.size < 2) return null;

  const outcomeArray = Array.from(outcomes.values());
  const impliedProbability = outcomeArray.reduce((sum, o) => sum + 1 / o.price, 0);

  if (impliedProbability >= 1) return null;

  const profitMargin = (1 - impliedProbability) * 100;
  if (profitMargin < 0.5) return null;

  const totalStake = 100;
  const netProfit = totalStake * (profitMargin / 100);

  const stakes: { [key: string]: number } = {};
  for (const outcome of outcomeArray) {
    stakes[outcome.name] = (totalStake / outcome.price) * impliedProbability;
  }

  const normalizer = totalStake / Object.values(stakes).reduce((a, b) => a + b, 0);
  for (const key in stakes) {
    stakes[key] *= normalizer;
  }

  const resultsWithStakes = outcomeArray.map((o) => ({
    ...o,
    stake: Math.round(stakes[o.name] * 100) / 100,
    return: Math.round(stakes[o.name] * o.price * 100) / 100,
  }));

  return {
    market_type: marketKey,
    market_info: marketIdentifier,
    profit_percentage: profitMargin,
    total_stake: totalStake,
    net_profit: netProfit,
    outcomes: resultsWithStakes,
  } as any;
}

function calculateAllArbitrages(bookmakers: Odd[]): ArbitrageResult[] {
  const results: ArbitrageResult[] = [];

  const h2hArb = calculateArbitrageForMarket(bookmakers, "h2h");
  if (h2hArb) results.push(h2hArb);

  const totalPoints = new Set<string>();
  const spreadPoints = new Set<string>();

  for (const bookmaker of bookmakers) {
    for (const market of bookmaker.markets) {
      if (market.key === "totals" && market.outcomes[0]) {
        const point = (market.outcomes[0] as any).point;
        if (point !== undefined) {
          totalPoints.add(`Total ${point}`);
        }
      } else if (market.key === "spreads" && market.outcomes[0]) {
        const point = (market.outcomes[0] as any).point;
        if (point !== undefined) {
          spreadPoints.add(`Spread ${point}`);
        }
      }
    }
  }

  for (const totalPoint of totalPoints) {
    const arb = calculateArbitrageForMarket(bookmakers, "totals", totalPoint);
    if (arb) results.push(arb);
  }

  for (const spreadPoint of spreadPoints) {
    const arb = calculateArbitrageForMarket(bookmakers, "spreads", spreadPoint);
    if (arb) results.push(arb);
  }

  return results;
}

async function sendDiscordAlert(
  webhookUrl: string,
  event: SportEvent,
  arbitrage: ArbitrageResult
): Promise<void> {
  if (!webhookUrl || arbitrage.profit_percentage < 0.5) return;

  const eventTime = new Date(event.commence_time).toLocaleString();
  const outcomeLines = arbitrage.outcomes
    .map((o) => `${(o.name || "Unknown").padEnd(20)} | ${(o.bookmaker || "Unknown").padEnd(20)} | ${o.price.toFixed(2).padEnd(6)} | $${(o.stake || 0).toFixed(2).padEnd(8)} | $${(o.return || 0).toFixed(2)}`)
    .join("\n");

  const impliedProb = (1 / (1 + arbitrage.profit_percentage / 100)) * 100;

  const marketType = arbitrage.market_type === "h2h" ? "Match Winner" :
                     arbitrage.market_type === "totals" ? "Totals" :
                     arbitrage.market_type === "spreads" ? "Spread" : arbitrage.market_type;

  const marketLine = arbitrage.market_info ? `${marketType} (${arbitrage.market_info})` : marketType;

  const sportDisplay = event.sport_key.includes("esports")
    ? event.sport_key.replace("esports_", "").toUpperCase()
    : event.sport_key.replace("soccer_", "").toUpperCase();

  const description = `\`\`\`
EVENT: ${event.home_team} vs ${event.away_team}
SPORT: ${sportDisplay}
LEAGUE: ${event.league_key}
MARKET: ${marketLine}
DATE: ${eventTime}

PROFIT: ${arbitrage.profit_percentage.toFixed(2)}%
Total Implied Probability: ${impliedProb.toFixed(4)}%

OUTCOME              | BOOKMAKER            | ODDS   | STAKE    | RETURN
---------------------+----------------------+--------+----------+--------
${outcomeLines}

TOTAL STAKE: $${arbitrage.total_stake.toFixed(2)}
NET PROFIT: $${arbitrage.net_profit.toFixed(2)}
\`\`\``;

  const embed = {
    title: `${sportDisplay} ARBITRAGE: ${arbitrage.profit_percentage.toFixed(2)}% PROFIT`,
    description: description,
    color: event.sport_key.includes("esports") ? 0xFF6B00 : 0x00FF00,
    timestamp: new Date().toISOString(),
  };

  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ embeds: [embed] }),
    });
  } catch (error) {
    console.error("Discord webhook error:", error);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get("ODDS_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "API key not configured" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseKey) {
      return new Response(
        JSON.stringify({ error: "Supabase not configured" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const allEvents = await fetchAllOdds(apiKey);

    let arbitrageCount = 0;
    const results = [];

    for (const event of allEvents) {
      const arbitrages = calculateAllArbitrages(event.bookmakers);

      for (const arbitrage of arbitrages) {
        if (arbitrage.profit_percentage > 0.5) {
          arbitrageCount++;

          const marketLabel = arbitrage.market_info
            ? `${arbitrage.market_type} (${arbitrage.market_info})`
            : arbitrage.market_type;

          results.push({
            match: `${event.home_team} vs ${event.away_team}`,
            sport: event.sport_key,
            league: event.league_key,
            market: marketLabel,
            profit: arbitrage.profit_percentage.toFixed(2) + "%",
            net_profit: "$" + arbitrage.net_profit.toFixed(2),
            outcomes: arbitrage.outcomes,
          });

          const { data: webhooks } = await supabase
            .from("discord_webhooks")
            .select("webhook_url");

          if (webhooks) {
            for (const webhook of webhooks) {
              await sendDiscordAlert(webhook.webhook_url, event, arbitrage);
            }
          }
        }
      }
    }

    return new Response(
      JSON.stringify({
        message: "Scan completed",
        total_events: allEvents.length,
        arbitrage_found: arbitrageCount,
        results: results,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Function error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
