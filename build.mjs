import { build } from 'esbuild'
import fs from 'node:fs'
import { createHash } from 'node:crypto'

// Keep the offline page self-contained and reject an accidental track change.
const track = fs.readFileSync('ping-an-ye.mp3')
if (createHash('sha256').update(track).digest('hex') !==
    'bd54700e945edb7f220c857558188b3d03d877705e29e490582bdb66d238e811')
  throw new Error('Unexpected MP3. Check ping-an-ye.mp3 before publishing.')
const result = await build({
  entryPoints: ['main.js'],
  bundle: true,
  loader: { '.webp': 'dataurl' },
  write: false,
  minify: true,
  legalComments: 'inline',
  target: 'es2020',
})
fs.mkdirSync('dist', { recursive: true })
const html = fs
  .readFileSync('index.html', 'utf8')
  .replace('<audio id="bgm"', () => '<audio id="bgm" src="data:audio/mpeg;base64,' + track.toString('base64') + '"')
  .replace('/*STYLE*/', () => fs.readFileSync('style.css', 'utf8'))
  .replace('/*BUNDLE*/', () => result.outputFiles[0].text)
const license =
  fs.readFileSync('node_modules/three/LICENSE', 'utf8') +
  '\nWorld Atlas (Natural Earth coastlines)\n' +
  fs.readFileSync('WORLD-ATLAS-LICENSE.txt', 'utf8')
fs.writeFileSync(
  'dist/index.html',
  html.replace('</head>', () => '<!-- Three.js\n' + license + '-->\n</head>'),
)
