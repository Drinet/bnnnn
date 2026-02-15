let extractedData = null;
let selectedSite = 'unibet';

function formatBettingData(data) {
  if (!data || !data.players || data.players.length === 0) {
    return 'No betting data found';
  }

  let output = '';
  let currentMap = null;

  data.players.forEach((player, index) => {
    if (player.map !== currentMap) {
      if (currentMap !== null) {
        output += '\n\n';
      }
      currentMap = player.map;
      output += `${player.map}\n`;
      output += '═'.repeat(60) + '\n\n';
    }

    output += `${player.name}\n`;
    output += '─'.repeat(60) + '\n';

    player.bets.forEach(bet => {
      const betDisplay = `${bet.type} ${bet.threshold}`.padEnd(20);
      output += `  ${betDisplay} ${bet.odds.toFixed(2)}\n`;
    });

    output += '\n';
  });

  return output;
}

document.addEventListener('DOMContentLoaded', () => {
  const extractBtn = document.getElementById('extractBtn');
  const copyBtn = document.getElementById('copyBtn');
  const siteSelect = document.getElementById('siteSelect');
  const output = document.getElementById('output');
  const status = document.getElementById('status');

  siteSelect.addEventListener('change', (e) => {
    selectedSite = e.target.value;
    extractedData = null;
    copyBtn.disabled = true;
    output.textContent = '';
    showStatus(`Switched to ${e.target.value.toUpperCase()}`, 'info');
  });

  extractBtn.addEventListener('click', extractOdds);
  copyBtn.addEventListener('click', copyToClipboard);
});

async function extractOdds() {
  const extractBtn = document.getElementById('extractBtn');
  const copyBtn = document.getElementById('copyBtn');
  const output = document.getElementById('output');
  const status = document.getElementById('status');

  extractBtn.disabled = true;
  extractBtn.textContent = 'Extracting...';

  showStatus('Scrolling through page to load all content...', 'info');

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: scrollToLoadAll,
    });

    await new Promise(resolve => setTimeout(resolve, 2000));

    showStatus(`Extracting betting data from ${selectedSite.toUpperCase()}...`, 'info');

    const extractFunction = selectedSite === 'unibet' ? extractBettingDataUnibet : extractBettingDataThunderPicks;

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractFunction,
    });

    if (results && results[0] && results[0].result) {
      extractedData = results[0].result;

      if (extractedData.total_bets && extractedData.total_bets > 0) {
        output.textContent = formatBettingData(extractedData);
        copyBtn.disabled = false;
        showStatus(`Successfully extracted ${extractedData.total_bets} bets for ${extractedData.total_players} players from ${selectedSite.toUpperCase()}!`, 'success');
      } else {
        output.textContent = 'No betting data found on this page';
        showStatus('No betting data found on this page', 'error');
      }
    } else {
      showStatus('Failed to extract data from page', 'error');
      output.textContent = '';
    }
  } catch (error) {
    showStatus('Error: ' + error.message, 'error');
    output.textContent = '';
    console.error('Extraction error:', error);
  } finally {
    extractBtn.disabled = false;
    extractBtn.textContent = 'Extract Odds';
  }
}

function scrollToLoadAll() {
  return new Promise((resolve) => {
    let scrollAttempts = 0;
    let lastHeight = document.body.scrollHeight;
    const distance = 800;
    const scrollDelay = 300;
    const maxAttempts = 50;

    const timer = setInterval(() => {
      const currentHeight = document.body.scrollHeight;

      window.scrollBy(0, distance);
      scrollAttempts++;

      if (window.scrollY + window.innerHeight >= currentHeight - 100 || scrollAttempts >= maxAttempts) {
        if (currentHeight === lastHeight || scrollAttempts >= maxAttempts) {
          clearInterval(timer);
          window.scrollTo(0, 0);
          setTimeout(resolve, 1000);
        } else {
          lastHeight = currentHeight;
        }
      }
    }, scrollDelay);
  });
}

function extractBettingDataUnibet() {
  function isVisibleElement(element) {
    if (!element.offsetParent && element.offsetWidth === 0 && element.offsetHeight === 0) {
      return false;
    }
    const style = window.getComputedStyle(element);
    return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
  }

  function isValidOdds(odds) {
    return !isNaN(odds) && odds >= 1.01 && odds <= 50;
  }

  function getCleanText(element) {
    return element ? element.textContent.trim() : '';
  }

  function getElementYPosition(element) {
    const rect = element.getBoundingClientRect();
    return rect.top + window.scrollY;
  }

  function isValidPlayerName(text) {
    const sportCategories = /^(Over|Under|Map|Total|Match|Headshots|Players|by|the|Baseball|Basketball|Bowling|Chess|Cricket|Darts|Esports|Futsal|Golf|Handball|Motorsports|Politics|Snooker|Soccer|Tennis|Trot|Bandy|Badminton|Boxing|Cycling|Diving|Field|Hockey|Ice|Lacrosse|MMA|Rugby|Volleyball|Waterpolo|Badminton|American|Aussie|Arena|League|Kabaddi|Netball|Hurling|Camogie|Handball|Floorball|Sepak|Takraw)$/i;

    return text &&
           text.length > 0 &&
           text.length < 30 &&
           !text.match(/\d+\.\d{2}/) &&
           !text.match(sportCategories) &&
           !text.match(/^\d+$/) &&
           text.match(/^[a-zA-Z0-9]+$/);
  }

  console.log('Starting extraction...');

  const playerElements = [];
  const allElements = Array.from(document.querySelectorAll('*'));

  allElements.forEach(element => {
    if (!isVisibleElement(element)) return;

    const text = getCleanText(element);

    if (text && text.length >= 2 && text.length <= 15) {
      if (isValidPlayerName(text)) {
        const hasOnlyTextNode = Array.from(element.childNodes).every(
          node => node.nodeType === Node.TEXT_NODE || (node.nodeType === Node.ELEMENT_NODE && !getCleanText(node))
        );

        if (hasOnlyTextNode || element.children.length === 0) {
          playerElements.push({
            name: text,
            element: element,
            yPosition: getElementYPosition(element)
          });
        }
      }
    }
  });

  playerElements.sort((a, b) => a.yPosition - b.yPosition);
  console.log('Found potential players:', playerElements.map(p => p.name));

  const mapHeaders = [];
  allElements.forEach(element => {
    if (!isVisibleElement(element)) return;
    const text = getCleanText(element);
    const mapMatch = text.match(/^(Map\s+\d+)/i);
    if (mapMatch) {
      mapHeaders.push({
        name: mapMatch[1],
        element: element,
        yPosition: getElementYPosition(element)
      });
    }
  });

  mapHeaders.sort((a, b) => a.yPosition - b.yPosition);
  console.log('Found maps:', mapHeaders.map(m => m.name));

  function findPlayerForElement(element) {
    const elementY = getElementYPosition(element);

    let closestPlayer = null;
    let minDistance = Infinity;

    for (let i = 0; i < playerElements.length; i++) {
      const player = playerElements[i];
      const distance = elementY - player.yPosition;

      if (distance >= 0 && distance < minDistance) {
        minDistance = distance;
        closestPlayer = player.name;
      }
    }

    return closestPlayer;
  }

  function findMapForElement(element) {
    const elementY = getElementYPosition(element);

    let closestMap = 'Map 1';
    let minDistance = Infinity;

    for (let i = 0; i < mapHeaders.length; i++) {
      const map = mapHeaders[i];
      const distance = elementY - map.yPosition;

      if (distance >= 0 && distance < minDistance) {
        minDistance = distance;
        closestMap = map.name;
      }
    }

    return closestMap;
  }

  const betsMap = new Map();
  const processedElements = new Set();

  allElements.forEach(element => {
    if (!isVisibleElement(element)) return;
    if (processedElements.has(element)) return;

    const text = getCleanText(element);
    if (!text || text.length > 50) return;

    const betMatch = text.match(/(Over|Under)\s*(\d+\.?\d*)\s*(\d+\.\d{2})/i);

    if (betMatch) {
      const type = betMatch[1].charAt(0).toUpperCase() + betMatch[1].slice(1).toLowerCase();
      const threshold = parseFloat(betMatch[2]);
      const odds = parseFloat(betMatch[3]);

      if (isValidOdds(odds) && !isNaN(threshold) && threshold > 0) {
        processedElements.add(element);

        const playerName = findPlayerForElement(element);
        const mapName = findMapForElement(element);

        if (playerName) {
          const key = `${mapName}|${playerName}|${type}|${threshold}|${odds}`;

          if (!betsMap.has(key)) {
            betsMap.set(key, {
              map: mapName,
              player: playerName,
              type: type,
              threshold: threshold,
              odds: odds
            });
            console.log(`Found: ${playerName} - ${type} ${threshold} @ ${odds}`);
          }
        }
      }
    }
  });

  const allBets = Array.from(betsMap.values());
  console.log('Total unique bets extracted:', allBets.length);

  const mapGroups = {};
  allBets.forEach(bet => {
    if (!mapGroups[bet.map]) {
      mapGroups[bet.map] = {};
    }
    if (!mapGroups[bet.map][bet.player]) {
      mapGroups[bet.map][bet.player] = [];
    }
    mapGroups[bet.map][bet.player].push({
      type: bet.type,
      threshold: bet.threshold,
      odds: bet.odds
    });
  });

  const players = [];
  Object.keys(mapGroups).sort().forEach(mapName => {
    const playerMap = mapGroups[mapName];
    Object.keys(playerMap).sort().forEach(playerName => {
      const bets = playerMap[playerName].sort((a, b) => {
        if (a.threshold !== b.threshold) {
          return a.threshold - b.threshold;
        }
        return a.type === 'Over' ? -1 : 1;
      });

      players.push({
        map: mapName,
        name: playerName,
        bets: bets
      });
    });
  });

  return {
    extracted_at: new Date().toISOString(),
    url: window.location.href,
    site: 'unibet',
    total_players: players.length,
    total_bets: allBets.length,
    players: players
  };
}

function extractBettingDataThunderPicks() {
  console.log('Starting ThunderPicks extraction...');

  function isVisibleElement(element) {
    if (!element.offsetParent && element.offsetWidth === 0 && element.offsetHeight === 0) {
      return false;
    }
    const style = window.getComputedStyle(element);
    return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
  }

  function getCleanText(element) {
    return element ? element.textContent.trim() : '';
  }

  function isValidOdds(odds) {
    return !isNaN(odds) && odds >= 1.01 && odds <= 100;
  }

  function isValidThreshold(threshold) {
    return !isNaN(threshold) && threshold >= 0 && threshold <= 100;
  }

  function getElementPosition(element) {
    const rect = element.getBoundingClientRect();
    return {
      x: rect.left + window.scrollX,
      y: rect.top + window.scrollY,
      centerX: rect.left + rect.width / 2
    };
  }

  const allElements = Array.from(document.querySelectorAll('*'));
  const betsMap = new Map();
  const playerHeaders = [];

  allElements.forEach(element => {
    if (!isVisibleElement(element)) return;
    const text = getCleanText(element);

    const playerHeaderMatch = text.match(/Player\s+([a-zA-Z0-9_]+)\s+-\s+.*?\s+-\s+(Map\s+\d+)/i);
    if (playerHeaderMatch) {
      playerHeaders.push({
        name: playerHeaderMatch[1],
        map: playerHeaderMatch[2],
        element: element,
        position: getElementPosition(element),
        fullText: text
      });
    }
  });

  console.log('Found player headers:', playerHeaders.map(p => `${p.name} - ${p.map}`));

  const screenCenterX = window.innerWidth / 2;

  allElements.forEach(element => {
    if (!isVisibleElement(element)) return;
    const text = getCleanText(element);

    if (text.length > 2 && text.length < 30 && /^\d+\.\d{2}$/.test(text)) {
      const odds = parseFloat(text);
      if (!isValidOdds(odds)) return;

      let thresholdElement = null;
      let searchElement = element;
      let searchDepth = 0;

      while (!thresholdElement && searchDepth < 15) {
        if (!searchElement) break;

        const siblings = searchElement.parentElement ? Array.from(searchElement.parentElement.children) : [];
        for (const sibling of siblings) {
          const siblingText = getCleanText(sibling);
          if (/^\d+\.5$/.test(siblingText)) {
            thresholdElement = sibling;
            break;
          }
        }

        if (!thresholdElement) {
          const searchText = getCleanText(searchElement);
          const thresholdMatch = searchText.match(/(\d+\.5)/);
          if (thresholdMatch && searchText.length < 20) {
            const threshold = parseFloat(thresholdMatch[1]);
            if (isValidThreshold(threshold)) {
              const position = getElementPosition(element);
              const type = position.centerX < screenCenterX ? 'Over' : 'Under';

              let closestHeader = null;
              let minDistance = Infinity;

              for (const header of playerHeaders) {
                const distance = position.y - header.position.y;
                if (distance > 0 && distance < minDistance && distance < 1500) {
                  minDistance = distance;
                  closestHeader = header;
                }
              }

              if (closestHeader) {
                const key = `${closestHeader.map}|${closestHeader.name}|${type}|${threshold}|${odds}`;
                if (!betsMap.has(key)) {
                  betsMap.set(key, {
                    map: closestHeader.map,
                    player: closestHeader.name,
                    type: type,
                    threshold: threshold,
                    odds: odds
                  });
                  console.log(`Found: ${closestHeader.name} - ${type} ${threshold} @ ${odds} on ${closestHeader.map}`);
                }
              }
              return;
            }
          }
        }

        searchElement = searchElement.parentElement;
        searchDepth++;
      }

      if (thresholdElement) {
        const threshold = parseFloat(getCleanText(thresholdElement));
        if (isValidThreshold(threshold)) {
          const position = getElementPosition(element);
          const type = position.centerX < screenCenterX ? 'Over' : 'Under';

          let closestHeader = null;
          let minDistance = Infinity;

          for (const header of playerHeaders) {
            const distance = position.y - header.position.y;
            if (distance > 0 && distance < minDistance && distance < 1500) {
              minDistance = distance;
              closestHeader = header;
            }
          }

          if (closestHeader) {
            const key = `${closestHeader.map}|${closestHeader.name}|${type}|${threshold}|${odds}`;
            if (!betsMap.has(key)) {
              betsMap.set(key, {
                map: closestHeader.map,
                player: closestHeader.name,
                type: type,
                threshold: threshold,
                odds: odds
              });
              console.log(`Found: ${closestHeader.name} - ${type} ${threshold} @ ${odds} on ${closestHeader.map}`);
            }
          }
        }
      }
    }
  });

  const allBets = Array.from(betsMap.values());
  console.log('Total unique bets extracted:', allBets.length);

  const mapGroups = {};
  allBets.forEach(bet => {
    if (!mapGroups[bet.map]) {
      mapGroups[bet.map] = {};
    }
    if (!mapGroups[bet.map][bet.player]) {
      mapGroups[bet.map][bet.player] = [];
    }
    mapGroups[bet.map][bet.player].push({
      type: bet.type,
      threshold: bet.threshold,
      odds: bet.odds
    });
  });

  const players = [];
  Object.keys(mapGroups).sort().forEach(mapName => {
    const playerMap = mapGroups[mapName];
    Object.keys(playerMap).sort().forEach(playerName => {
      const playerBets = playerMap[playerName].sort((a, b) => {
        if (a.threshold !== b.threshold) {
          return a.threshold - b.threshold;
        }
        return a.type === 'Over' ? -1 : 1;
      });

      players.push({
        map: mapName,
        name: playerName,
        bets: playerBets
      });
    });
  });

  return {
    extracted_at: new Date().toISOString(),
    url: window.location.href,
    site: 'thunderpicks',
    total_players: players.length,
    total_bets: allBets.length,
    players: players
  };
}

function copyToClipboard() {
  const copyBtn = document.getElementById('copyBtn');
  const status = document.getElementById('status');

  if (!extractedData) {
    showStatus('No data to copy', 'error');
    return;
  }

  const formattedText = formatBettingData(extractedData);

  navigator.clipboard.writeText(formattedText).then(() => {
    const originalText = copyBtn.textContent;
    copyBtn.textContent = 'Copied!';
    showStatus('Betting data copied to clipboard!', 'success');

    setTimeout(() => {
      copyBtn.textContent = originalText;
    }, 2000);
  }).catch(err => {
    showStatus('Failed to copy: ' + err.message, 'error');
  });
}

function showStatus(message, type) {
  const status = document.getElementById('status');
  status.textContent = message;
  status.className = `status ${type}`;
}
