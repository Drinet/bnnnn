import fs from 'fs';

const size = 128;
const canvas = `
<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" fill="url(#grad)" rx="20"/>
  <text x="50%" y="45%" text-anchor="middle" font-size="56" font-weight="bold" fill="white" font-family="Arial">$</text>
  <text x="50%" y="75%" text-anchor="middle" font-size="24" font-weight="bold" fill="white" font-family="Arial">ODDS</text>
</svg>
`.trim();

fs.writeFileSync('icon.svg', canvas);
console.log('Icon generated! Convert icon.svg to icon.png using an online converter or image editor.');
console.log('Or just rename icon.svg to icon.png for basic functionality.');
