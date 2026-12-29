'use strict';
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const { execFileSync, spawn } = require('node:child_process');
const mount = require('./panel.cjs');

const TESTED_VERSION = '26.1218.6710.0';
const PKG_NAME = 'OpenAI.Codex';
const PKG_FAMILY = 'OpenAI.Codex_2p2nqsd0c76g0';
const DEFAULT_CONFIG = [94, 100, 72, 64, 78, 14]; // [wallAlpha, bright, card, side, composer, blur]
const SHELL_SELECTOR = '[data-app-shell-frame],[data-app-shell-main-pane],[data-transcript-key]';

const readAsset = f => fs.readFileSync(path.join(__dirname, f));
let cachedWallpaperUri = null;
function wallpaperUri() {
  if (!cachedWallpaperUri) {
    cachedWallpaperUri = 'data:image/png;base64,' + readAsset('wallpaper.png').toString('base64');
  }
  return cachedWallpaperUri;
}

function normalizeConfig(input) {
  if (!Array.isArray(input)) throw Error('Invalid settings');
  let cfg;
  if (input.length === 4) {
    // Legacy 4-value compatibility: [card, side, blur, tint]
    const [card, side, blur, tint] = input;
    cfg = [Math.max(20, Math.min(100, 100 - tint)), 100, card, side, card, blur];
  } else if (input.length === 6) {
    cfg = input;
  } else {
    throw Error('Invalid settings');
  }
  const [wallAlpha, bright, card, side, composer, blur] = cfg;
  if (
    !cfg.every(Number.isFinite) ||
    wallAlpha < 20 || wallAlpha > 100 ||
    bright < 60 || bright > 120 ||
    card < 35 || card > 100 ||
    side < 30 || side > 100 ||
    composer < 35 || composer > 100 ||
    blur < 0 || blur > 32
  ) {
    throw Error('Invalid settings');
  }
  return cfg;
}

function theme(input) {
  const [wallAlpha, bright, card, side, composer, blur] = normalizeConfig(input);
  const userAlpha = Math.min(0.95, Number((card / 100 + 0.12).toFixed(2)));
  return readAsset('theme.css')
    .toString('utf8')
    .replaceAll('WALL_ALPHA', (wallAlpha / 100).toFixed(2))
    .replaceAll('BRIGHT', (bright / 100).toFixed(2))
    .replaceAll('CARD_ALPHA', (card / 100).toFixed(2))
    .replaceAll('USER_ALPHA', userAlpha.toFixed(2))
    .replaceAll('SIDE_ALPHA', (side / 100).toFixed(2))
    .replaceAll('COMPOSER_ALPHA', (composer / 100).toFixed(2))
    .replaceAll('BLUR_PX', blur + 'px')
    .replace('WALLPAPER_URI', wallpaperUri());
}

const sleep = t => new Promise(r => setTimeout(r, t));

function ps(command) {
  return execFileSync(
    path.join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe'),
    ['-NoProfile', '-NonInteractive', '-Command', command],
    { windowsHide: true, timeout: 12000, encoding: 'utf8' }
  ).trim();
}

function getPackageInfo() {
  const raw = ps(
    `$p=Get-AppxPackage -Name ${PKG_NAME} | Where-Object {$_.PackageFamilyName -eq "${PKG_FAMILY}" -and $_.SignatureKind -eq "Store"} | Select-Object -First 1; if($p){@{Name=$p.Name;Version=$p.Version;InstallLocation=$p.InstallLocation;PackageFamilyName=$p.PackageFamilyName} | ConvertTo-Json -Compress}`
  );
  if (!raw) return null;
  try {
    const info = JSON.parse(raw);
    if (!info || !info.InstallLocation || !path.isAbsolute(info.InstallLocation)) return null;
    return info;
  } catch {
    return null;
  }
}

function checkEnvironment() {
  const pkg = getPackageInfo();
  const exe = pkg ? path.join(pkg.InstallLocation, 'app', 'ChatGPT.exe') : null;
  const exeExists = Boolean(exe && fs.existsSync(exe));
  const themeExists = fs.existsSync(path.join(__dirname, 'theme.css'));
  let wallExists = false;
  try {
    const wall = path.join(__dirname, 'wallpaper.png');
    if (fs.statSync(wall).size <= 12 * 1024 * 1024) {
      wallExists = readAsset('wallpaper.png').subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
    }
  } catch { /* First use requires local wallpaper selection. */ }
  const procCountRaw = ps('(Get-Process ChatGPT -ErrorAction SilentlyContinue | Measure-Object).Count');
  const procCount = Number(procCountRaw) || 0;
  return {
    ok: Boolean(pkg && exeExists && themeExists && wallExists),
    nodeVersion: process.version,
    packageName: pkg ? pkg.Name : null,
    packageFamilyName: pkg ? pkg.PackageFamilyName : null,
    packageVersion: pkg ? pkg.Version : null,
    testedVersion: TESTED_VERSION,
    versionMatchesTested: Boolean(pkg && pkg.Version === TESTED_VERSION),
    installLocation: pkg ? pkg.InstallLocation : null,
    exePath: exe,
    exeExists,
    assetsOk: themeExists && wallExists,
    chatgptRunning: procCount > 0,
    chatgptProcessCount: procCount
  };
}

function target(t) {
  return (
    t &&
    t.type === 'page' &&
    typeof t.url === 'string' &&
    /^app:\/\/-\/(?:[?#]|index\.html|$|[a-z])/i.test(t.url) &&
    !/^app:\/\/-\/(?:devtools|widget|overlay|notification)/i.test(t.url)
  );
}

async function connect(port, id) {
  if (!/^[\w-]+$/.test(id)) throw Error('Invalid id');
  const ws = new WebSocket('ws://127.0.0.1:' + port + '/devtools/page/' + id);
  let seq = 0;
  const waiting = new Map();
  let sheet = null;
  let changed = false;

  ws.onerror = () => {};
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.method === 'DOM.documentUpdated') {
      changed = true;
      sheet = null;
    }
    if (m.id) waiting.get(m.id)?.(m);
  };

  await new Promise((ok, no) => {
    const t = setTimeout(() => { ws.close(); no(Error('timeout')); }, 4000);
    ws.onopen = () => { clearTimeout(t); ok(); };
    ws.onclose = () => { clearTimeout(t); no(Error('closed')); };
  });

  function send(method, params = {}) {
    return new Promise((ok, no) => {
      const cid = ++seq;
      const t = setTimeout(() => { waiting.delete(cid); no(Error('timeout')); }, 8000);
      waiting.set(cid, m => {
        clearTimeout(t);
        waiting.delete(cid);
        m.error ? no(Error(method)) : ok(m.result);
      });
      ws.send(JSON.stringify({ id: cid, method, params }));
    });
  }


  try{
    const {frameTree}=await send('Page.getFrameTree');
    if(!target({type:'page',url:frameTree.frame.url}))return false;
    const {executionContextId}=await send('Page.createIsolatedWorld',{frameId:frameTree.frame.id,worldName:'LavenderAppearance'});
    const res=await send('Runtime.callFunctionOn',{executionContextId,functionDeclaration:mount.toString(),arguments:[{value:theme(DEFAULT_CONFIG)},{value:wallpaperUri()}],returnByValue:true});
    if(res.exceptionDetails)throw Error('style');
    return res.result?.value==='ok';
  }finally{ws.close()}
}
function verifyLoopbackOwner(port, exe, expectedOwner) {
  const lines = execFileSync(
    path.join(process.env.SystemRoot, 'System32/netstat.exe'),
    ['-ano', '-p', 'TCP'],
    { windowsHide: true, encoding: 'ascii' }
  )
    .split(/\r?\n/)
    .map(l => l.trim().split(/\s+/))
    .filter(a => a[1]?.endsWith(':' + port) && a[3] === 'LISTENING');

  if (!lines.length) return { listening: false, owner: expectedOwner };
  if (lines.some(a => a[1] !== '127.0.0.1:' + port)) throw Error('unsafe');
  const pid = Number(lines[0][4]);
  if (!Number.isSafeInteger(pid)) throw Error('unsafe');
  if (!expectedOwner) {
    const procPath = ps(`(Get-Process -Id ${pid} -ErrorAction SilentlyContinue).Path`);
    if (!procPath || procPath.toLowerCase() !== exe.toLowerCase()) throw Error('unsafe');
    return { listening: true, owner: pid };
  }
  if (pid !== expectedOwner) throw Error('unsafe');
  return { listening: true, owner: pid };
}


async function main(){
 if(process.argv.includes('--check')){const status=checkEnvironment();console.log(JSON.stringify(status));return status.ok?0:2}
 if(!checkEnvironment().ok)return 2;
 if(ps('if(Get-Process ChatGPT -ErrorAction SilentlyContinue){"running"}'))return 3;
 let port,owner=null;
 const pkg=getPackageInfo(),exe=path.join(pkg.InstallLocation,'app','ChatGPT.exe');
  const srv = net.createServer();
  await new Promise((res, rej) => { srv.on('error', rej); srv.listen(0, '127.0.0.1', res); });
  port = srv.address().port;
  await new Promise(r => srv.close(r));

 const app=spawn(exe,['--remote-debugging-address=127.0.0.1','--remote-debugging-port='+port],{detached:true,stdio:'ignore',cwd:path.dirname(exe),windowsHide:false});
 app.once('error',()=>process.exit(4));app.unref();
 for(let j=0;j<36;j++){
   await sleep(700);
   const checked=verifyLoopbackOwner(port,exe,owner);if(!checked.listening)continue;
   owner=checked.owner;
   let list;
   try{list=await fetch('http://127.0.0.1:'+port+'/json/list',{redirect:'error',signal:AbortSignal.timeout(2000)}).then(r=>r.json())}catch{continue}
   for(const t of list.filter(target)){
     try{if(await connect(port,t.id))return 0}catch(e){if(e.message==='style')return 6}
   }
 }
 return owner?5:4;
}
module.exports={connect,target,theme,DEFAULT_CONFIG};
if(require.main===module)main().then(c=>process.exit(c)).catch(()=>process.exit(7));

