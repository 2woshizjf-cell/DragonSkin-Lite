'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

test('render local wallpaper without connecting to the desktop app', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dragon-test-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  for (const f of ['launch.cjs', 'panel.cjs', 'theme.css']) {
    fs.copyFileSync(path.join(__dirname, f), path.join(dir, f));
  }
  const {theme, DEFAULT_CONFIG, target} = require(path.join(dir, 'launch.cjs'));
  assert.throws(() => theme(DEFAULT_CONFIG), /ENOENT/);
  const pixel = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  fs.writeFileSync(path.join(dir, 'wallpaper.png'), Buffer.from(pixel, 'base64'));
  const css = theme(DEFAULT_CONFIG);
  assert.ok(css.includes('data:image/png;base64,' + pixel));
  assert.ok(css.includes('/* Material layers */'));
  assert.doesNotMatch(css, /WALLPAPER_URI|CARD_ALPHA|BLUR_PX|SIDE_ALPHA|COMPOSER_ALPHA|WALL_ALPHA|USER_ALPHA|BRIGHT/);
  assert.throws(() => theme([94,100,72,64,78,99]), /Invalid settings/);
  assert.equal(target({type:'page', url:'app://-/index.html'}), true);
  for (const url of ['https://example.org', 'app://-/widget', 'app://-/devtools']) {
    assert.equal(target({type:'page', url}), false);
  }
});
