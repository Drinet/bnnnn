# Betting Odds Extractor - Chrome Extension

## What It Does

This Chrome extension extracts betting odds and bet names from any betting website and displays them as formatted JSON that you can copy to your clipboard.

## Extension Files

### Core Files
- `manifest.json` - Extension configuration and permissions
- `popup.html` - The UI that appears when you click the extension
- `popup.css` - Styling for the popup interface
- `popup.js` - Logic for extracting data and handling user interactions
- `content.js` - Background script (minimal, for logging)

### Assets
- `icon.png` - Extension icon (generated from SVG)
- `icon.svg` - Vector version of the icon

### Documentation
- `README.md` - Complete documentation with features and troubleshooting
- `INSTALL.md` - Quick installation guide
- `test-page.html` - Test page to verify the extension works

### Utilities
- `create-icon.html` - Browser-based icon generator
- `generate-icon.js` - Node script to generate SVG icon

## How to Install

1. **Generate Icon** (already done):
   ```bash
   cd extension
   node generate-icon.js
   ```

2. **Load Extension in Chrome**:
   - Open Chrome
   - Go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `extension` folder

3. **Pin to Toolbar** (optional):
   - Click the puzzle icon in Chrome
   - Find "Betting Odds Extractor"
   - Click the pin icon

## How to Use

1. Visit any betting website
2. Click the extension icon
3. Click "Extract Odds"
4. Review the extracted data
5. Click "Copy JSON"
6. Paste the data wherever you need it

## Testing

Open `test-page.html` in Chrome to test the extension on a sample betting page with mock odds.

## Features

- Extracts bet names and odds automatically
- Formats data as clean JSON
- One-click copy to clipboard
- Works on any betting site
- Beautiful gradient UI
- Real-time extraction status
- Duplicate filtering
- No external servers or data collection

## JSON Output Format

```json
{
  "extracted_at": "2026-02-11T12:00:00.000Z",
  "url": "https://betting-site.com",
  "total_bets": 10,
  "bets": [
    {
      "name": "Team A to win",
      "odds": 1.68,
      "raw_text": "Team A 1.68"
    }
  ]
}
```

## Privacy & Security

- No data is sent to any servers
- Only runs when you click the button
- No tracking or analytics
- Open source and fully transparent

## Ready to Use

The extension is fully functional and ready to install. Just follow the installation steps above!
