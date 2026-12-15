const fs = require('node:fs');
const path = require('node:path');
const file = path.join('www', 'index.html');
let html = fs.readFileSync(file, 'utf8');
const anchor = '<script>\n"use strict";';
if (!html.includes(anchor)) throw new Error('Main application script anchor not found in www/index.html');
html = html.replace(anchor, '<script src="./native-bridge.js"></script>\n' + anchor);
fs.writeFileSync(file, html);
