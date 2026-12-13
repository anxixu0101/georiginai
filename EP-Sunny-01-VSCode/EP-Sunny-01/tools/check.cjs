'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {readFileSync, readdirSync, statSync} = require('node:fs');
const path = require('node:path');
const {locate} = require('./preview.cjs');
const root = path.resolve(__dirname, '..', 'dist');
const read = name => readFileSync(path.join(root, name), 'utf8');
const html = read('index.html');
const resources = new Set();
for (const item of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (!/^(https?:|#|mailto:)/.test(item[1])) resources.add(item[1]);
}
for (const name of readdirSync(root)) {
  if(name.endsWith('.css')) {
    for (const match of read(name).matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
      if(!match[1].startsWith('data:')) resources.add(match[1]);
    }
  }
  if(name.endsWith('.js')) new vm.Script(read(name), {filename:name});
}
const page = read('page.js');
for (const hit of page.matchAll(/(?:src|href)="(assets\/[^"$]+)"/g)) resources.add(hit[1]);
for (const cover of ['acid','block']) resources.add('assets/games/'+cover+'-cover.png');
for (const name of resources) {
  assert.ok(statSync(path.join(root, name)).size, 'Missing or empty asset ' + name);
  assert.equal(locate('/'+name), path.join(root, name));
}
for(const query of ['/', '/?play=acid', '/?section=games', '/?play=camera', '/?play=block']) {
  assert.equal(locate(query), path.join(root, 'index.html'));
}
let last = -1;
for (const name of ['page.js','stroll.js','acid.js','camera.js','block.js','previews.js','site.js']) {
  const position = html.indexOf('src="'+name+'" defer');
  assert(position>last,'Check script order for '+name);
  last=position;
}
assert(!/\bmeadow\(|id="gallery"|class="dock"|data-reel-mode/.test(page), 'Check for design preview controls');
assert(page.includes('Join the Waitlist') && page.includes('Early bird spots are limited'), 'Waitlist copy changed');
assert(page.includes('BEP0GLvBCOI'), 'Check the YouTube link');
assert(!/mailto:|>Contact<|#contact/i.test(page), 'Do not restore the Contact link');
assert(page.includes('https://discord.gg/s8bqAQeaXa') && page.includes('Back to top'), 'Footer links missing');
assert(read('site.js').includes('if (!productionDomain)'), 'Check local signup handling');
console.log('PASS landing page · '+resources.size+' direct resources, script syntax, links and preview routes');
