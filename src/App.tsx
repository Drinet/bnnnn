import { useState } from 'react';
import { Play } from 'lucide-react';

function App() {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  const runScan = async () => {
    setLoading(true);
    setError('');
    setResults(null);

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/scan_odds_and_detect_arbitrage`;
      const response = await fetch(apiUrl, {
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      setResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run scan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Arbitrage Scanner</h1>
          <p className="text-slate-600 mb-8">Detect profitable betting opportunities across sportsbooks</p>

          <button
            onClick={runScan}
            disabled={loading}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-3 rounded-lg font-medium transition-colors"
          >
            <Play size={20} />
            {loading ? 'Scanning...' : 'Run Scan'}
          </button>

          {error && (
            <div className="mt-8 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
              {error}
            </div>
          )}

          {results && (
            <div className="mt-8">
              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <p className="text-sm text-slate-600">Total Events</p>
                  <p className="text-2xl font-bold text-slate-900">{results.total_events}</p>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <p className="text-sm text-slate-600">Arbitrages Found</p>
                  <p className="text-2xl font-bold text-green-600">{results.arbitrage_found}</p>
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="text-xl font-bold text-slate-900">Opportunities</h2>
                {results.results?.map((item, idx) => (
                  <div key={idx} className="bg-gradient-to-r from-green-50 to-emerald-50 p-4 rounded-lg border border-green-200">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <p className="font-semibold text-slate-900">{item.match}</p>
                        <div className="flex gap-2 mt-1">
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">{item.sport}</span>
                          {item.market && (
                            <span className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded">{item.market}</span>
                          )}
                        </div>
                        <p className="text-sm text-slate-600 mt-2">League: {item.league}</p>
                        <p className="text-sm text-slate-600">Net Profit: {item.net_profit}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-green-600">{item.profit}</p>
                        <p className="text-xs text-slate-500">profit margin</p>
                      </div>
                    </div>
                    {item.outcomes && (
                      <div className="mt-3 pt-3 border-t border-green-200">
                        <p className="text-xs font-semibold text-slate-700 mb-2">Bookmakers:</p>
                        <div className="space-y-1">
                          {item.outcomes.map((outcome, odx) => (
                            <div key={odx} className="text-xs text-slate-700 flex justify-between">
                              <span><strong>{outcome.name}</strong> - {outcome.bookmaker}</span>
                              <span className="ml-2">{outcome.price.toFixed(2)} @ ${outcome.stake?.toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
