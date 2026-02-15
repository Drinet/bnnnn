# Betting Odds Extractor - Chrome Extension

A Chrome extension that extracts betting odds and bet names from betting websites and displays them as JSON for easy copying.

## Features

- Extract betting odds organized by player names
- Automatically parses Over/Under bets with thresholds
- Display data in clean, formatted text
- One-click copy to clipboard
- Smart player detection and grouping
- Sorted output for easy reading
- Beautiful, modern UI

## Installation Instructions

### Step 1: Create an Icon

1. Open `create-icon.html` in your browser
2. Right-click on the canvas and select "Save image as..."
3. Save it as `icon.png` in the extension folder

### Step 2: Load the Extension in Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (toggle in the top right corner)
3. Click "Load unpacked"
4. Select the `extension` folder
5. The extension should now appear in your extensions list

### Step 3: Pin the Extension

1. Click the puzzle piece icon in Chrome's toolbar
2. Find "Betting Odds Extractor" in the list
3. Click the pin icon to pin it to your toolbar

## How to Use

1. Navigate to any betting website
2. Click the extension icon in your Chrome toolbar
3. Click "Extract Odds" button
4. The extension will scan the page and extract all betting odds
5. Click "Copy JSON" to copy the data to your clipboard
6. Paste the JSON wherever you need it

## Output Format

The extension displays betting data organized by player:

```
Alexis
────────────────────────────────────────────────────────────
  Over 4.5             1.47
  Over 5.5             1.85
  Over 6.5             2.50

B1t
────────────────────────────────────────────────────────────
  Over 8.5             1.56
  Over 9.5             1.87
  Over 10.5            2.30

HooXi
────────────────────────────────────────────────────────────
  Over 5.5             1.57
  Over 6.5             1.98
  Over 7.5             2.63
```

The data is automatically:
- Grouped by player name
- Sorted alphabetically by player
- Sorted by bet type (Over before Under) and threshold
- Formatted with consistent spacing for easy reading

## Supported Betting Types

This extension works best with player-based betting markets (e.g., CS:GO, Dota 2). It uses smart algorithms to:
- Detect player names automatically
- Parse Over/Under bets with thresholds (e.g., "Over 4.5")
- Extract odds correctly (handles formats like "Over4.51.47" → "Over 4.5" with odds "1.47")
- Filter duplicate entries
- Group and sort data logically

## Troubleshooting

**No data extracted?**
- Make sure the page has fully loaded
- Try scrolling down to load more bets
- Some sites may use dynamic loading - wait a few seconds and try again

**Duplicate bets showing?**
- The extension filters duplicates automatically
- If you see duplicates, they likely have slightly different names or odds

**Extension not appearing?**
- Make sure you've enabled Developer mode
- Check that the icon.png file exists in the extension folder
- Try reloading the extension

## Privacy

This extension:
- Only runs when you click the "Extract Odds" button
- Does NOT send any data to external servers
- Does NOT collect or store any personal information
- Only accesses the current page's betting data

## Support

For issues or feature requests, please check the extension files or modify the code as needed.
