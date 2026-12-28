// Expo SPA output uses the default entry template instead of app/+html.tsx.
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
const file='dist/index.html';
let html=readFileSync(file,'utf8');
const head=[
 ['rel="manifest"','<link rel="manifest" href="/manifest.json">'],
 ['rel="icon"','<link rel="icon" type="image/svg+xml" href="/favicon.svg">'],
 ['name="description"','<meta name="description" content="Discover radio, official live broadcasts, and public-domain movies from around the world.">'],
 ['property="og:title"','<meta property="og:title" content="FreeView — entertainment without borders">'],
 ['property="og:description"','<meta property="og:description" content="Explore worldwide media and free entertainment.">']
].filter(([marker])=>!html.includes(marker)).map(([,tag])=>tag).join('\n');
if(!html.includes('</head>'))throw new Error('Expo did not produce an HTML head');
if(!existsSync('dist/manifest.json')||!existsSync('dist/favicon.svg'))throw new Error('Missing FreeView web assets');
if(head)html=html.replace('</head>',head+'\n</head>');
writeFileSync(file,html);
console.log('Validated FreeView web entry, favicon and manifest.');
