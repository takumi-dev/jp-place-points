// Build a dependency-free classic script from the compiled TypeScript modules.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const read = p => readFileSync(p, 'utf8');
const { version } = JSON.parse(read('package.json'));
if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error('Unsupported release version');
const names = [];
const code = ['data', 'index', 'boundaries', 'reverse'].map(name => {
  const module = read('dist/' + name + '.js');
  const stripped = module
    .replace(/^import .*$/gm, '')
    .replace(/^export (const|function|class) ([a-zA-Z_]\w*)/gm, (_, kind, symbol) => {
      if (name === 'index' || name === 'reverse') names.push(symbol);
      return kind + ' ' + symbol;
    });
  if (/^(?:import|export)\s/m.test(stripped)) throw Error('Unsupported module syntax in ' + name);
  return stripped;
}).join('\n');
if (/<\/script/i.test(code)) throw Error('Unsafe script terminator');
if (new Set(names).size !== names.length) throw Error('Duplicate browser export');
const header = '/*! jp-place-points v' + version + '\n' +
  (read('LICENSE') + '\n' + read('NOTICE.md')).replaceAll('*/', '* /') + ' */\n';
const script = header + '(() => {\n"use strict";\n' + code +
  '\nglobalThis.JpPlacePoints = Object.freeze({' + names.join(', ') + '});\n})();\n';
writeFileSync('dist/browser.js', script);
writeFileSync('dist/browser.d.ts', "declare global { var JpPlacePoints: typeof import('./index.js') & typeof import('./reverse.js'); }\nexport {};\n");
mkdirSync('docs/v' + version, { recursive: true });
writeFileSync('docs/v' + version + '/jp-place-points.js', script);
