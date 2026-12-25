import { build } from 'esbuild'
import fs from 'node:fs'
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
