/* Sloth Canopy Wallpaper — fully client-side, deterministic via seed */

const $ = (id) => document.getElementById(id);
const canvas = $('c');
const ctx = canvas.getContext('2d', { alpha: false });

const palettes = {
  "Moss & Mango": ["#0b1a13", "#123224", "#1f5a3f", "#7fe2b7", "#f8d26a"],
  "Night Fern": ["#050907", "#0b1210", "#143022", "#2d7a52", "#a6ffd7"],
  "Rainy Canopy": ["#061017", "#0d2230", "#163f4a", "#4aa6a8", "#d3fff7"],
  "Dawn Banana Leaf": ["#1b0f12", "#3a1a1a", "#5b3a2a", "#2f6a49", "#ffd59b"],
  "Cocoa Grove": ["#0d0a08", "#221612", "#4b2f24", "#3e6d4a", "#f0d7b9"],
  "Cloud Jungle": ["#0b1010", "#0f1d1b", "#1f3a34", "#7cc7b5", "#e9f7f2"],
};

function mulberry32(a) {
  return function() {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
}

function hashToSeed(str){
  let h = 2166136261;
  for (let i=0;i<str.length;i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function clamp(n, a, b){ return Math.max(a, Math.min(b, n)); }

function parseState(){
  const url = new URL(location.href);
  const seed = url.searchParams.get('s') || `${Date.now()}-${Math.random()}`;
  const pal = url.searchParams.get('p') || Object.keys(palettes)[0];
  const ratio = url.searchParams.get('r') || '16:9';
  const sl = url.searchParams.get('sl') || '0';
  return { seed, pal, ratio, slothSeed: sl };
}

function setState(partial){
  const url = new URL(location.href);
  const next = { ...parseState(), ...partial };
  url.searchParams.set('s', next.seed);
  url.searchParams.set('p', next.pal);
  url.searchParams.set('r', next.ratio);
  url.searchParams.set('sl', next.slothSeed);
  history.replaceState(null, '', url);
  return next;
}

function setCanvasRatio(ratio){
  const [w,h] = ratio.split(':').map(Number);
  const baseW = 1200;
  const baseH = Math.round(baseW * (h / w));
  canvas.width = baseW;
  canvas.height = baseH;
}

function fillBackground(rng, pal){
  const [c0,c1,c2,c3,c4] = pal;
  // gradient
  const g = ctx.createLinearGradient(0,0, canvas.width, canvas.height);
  g.addColorStop(0, c1);
  g.addColorStop(.55, c2);
  g.addColorStop(1, c0);
  ctx.fillStyle = g;
  ctx.fillRect(0,0,canvas.width,canvas.height);

  // vignette
  const vg = ctx.createRadialGradient(canvas.width*.5, canvas.height*.45, 10, canvas.width*.5, canvas.height*.45, Math.max(canvas.width,canvas.height)*.7);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,.45)');
  ctx.fillStyle = vg;
  ctx.fillRect(0,0,canvas.width,canvas.height);

  // subtle color fog
  ctx.globalAlpha = .22;
  for (let i=0;i<6;i++){
    const x = rng()*canvas.width;
    const y = rng()*canvas.height;
    const r = (0.18 + rng()*0.55) * Math.max(canvas.width, canvas.height);
    const gg = ctx.createRadialGradient(x,y, 0, x,y, r);
    gg.addColorStop(0, c4);
    gg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gg;
    ctx.fillRect(0,0,canvas.width,canvas.height);
  }
  ctx.globalAlpha = 1;
}

function blob(rng, x, y, radius, color, alpha){
  const pts = 16;
  ctx.beginPath();
  for (let i=0;i<=pts;i++){
    const a = (i/pts) * Math.PI*2;
    const wob = 0.72 + rng()*0.55;
    const rr = radius * wob;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i===0) ctx.moveTo(px,py);
    else ctx.lineTo(px,py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawLeaves(rng, pal){
  const [c0,c1,c2,c3,c4] = pal;
  const n = 26;
  for (let i=0;i<n;i++){
    const x = rng()*canvas.width;
    const y = rng()*canvas.height;
    const r = (0.06 + rng()*0.22) * Math.min(canvas.width, canvas.height);
    const col = [c2,c3,c1,c4][Math.floor(rng()*4)];
    blob(rng, x, y, r, col, 0.11 + rng()*0.16);
  }
}

function drawVines(rng, pal){
  const [c0,c1,c2,c3,c4] = pal;
  ctx.lineWidth = Math.max(2, Math.round(canvas.width/400));
  ctx.lineCap = 'round';
  ctx.globalAlpha = .18;
  ctx.strokeStyle = c3;
  const vines = 10;
  for (let v=0; v<vines; v++){
    const startX = rng()*canvas.width;
    let x = startX;
    let y = -20;
    ctx.beginPath();
    ctx.moveTo(x,y);
    const steps = 14 + Math.floor(rng()*10);
    for (let i=0;i<steps;i++){
      x += (rng()-.5) * canvas.width * 0.08;
      y += canvas.height / steps;
      x = clamp(x, -40, canvas.width+40);
      ctx.quadraticCurveTo(x + (rng()-.5)*20, y - 20, x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawGrain(rng){
  const img = ctx.getImageData(0,0,canvas.width,canvas.height);
  const d = img.data;
  const amount = 18;
  for (let i=0;i<d.length;i+=4){
    const n = (rng()*2-1) * amount;
    d[i] = clamp(d[i] + n, 0, 255);
    d[i+1] = clamp(d[i+1] + n, 0, 255);
    d[i+2] = clamp(d[i+2] + n, 0, 255);
  }
  ctx.putImageData(img,0,0);
}

function drawHiddenSloth(rng, pal, slothSeed){
  const [c0,c1,c2,c3,c4] = pal;
  const srng = mulberry32(hashToSeed(slothSeed));

  // position & size relative to canvas
  const s = (0.06 + srng()*0.08) * Math.min(canvas.width, canvas.height);
  const x = (0.10 + srng()*0.80) * canvas.width;
  const y = (0.14 + srng()*0.72) * canvas.height;
  const rot = (srng()-.5) * 0.35;

  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(rot);

  ctx.globalAlpha = 0.18; // hidden, but findable
  ctx.fillStyle = c4;
  ctx.strokeStyle = c0;
  ctx.lineWidth = Math.max(1, Math.round(s/20));

  // simple “sloth blob” silhouette
  ctx.beginPath();
  ctx.ellipse(0,0, s*0.75, s*0.55, 0, 0, Math.PI*2);
  ctx.fill();

  // face mask
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = c2;
  ctx.beginPath();
  ctx.ellipse(-s*0.18, -s*0.05, s*0.22, s*0.18, 0, 0, Math.PI*2);
  ctx.ellipse(s*0.18, -s*0.05, s*0.22, s*0.18, 0, 0, Math.PI*2);
  ctx.fill();

  // tiny eyes
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(-s*0.18, -s*0.06, Math.max(1, s*0.03), 0, Math.PI*2);
  ctx.arc(s*0.18, -s*0.06, Math.max(1, s*0.03), 0, Math.PI*2);
  ctx.fill();

  ctx.restore();
  ctx.globalAlpha = 1;

  return { x, y, s };
}

function render(){
  const st = parseState();
  setCanvasRatio(st.ratio);

  const pal = palettes[st.pal] || palettes[Object.keys(palettes)[0]];
  const rng = mulberry32(hashToSeed(st.seed));

  fillBackground(rng, pal);
  drawLeaves(rng, pal);
  drawVines(rng, pal);
  drawGrain(rng);

  const sl = drawHiddenSloth(rng, pal, st.slothSeed);

  const hintOn = $('showSlothHint').checked;
  const hint = $('hint');
  if (hintOn){
    hint.style.display = 'block';
    hint.textContent = `Sloth hint: look near x≈${Math.round(sl.x)} y≈${Math.round(sl.y)} (he’s shy).`;
  } else {
    hint.style.display = 'none';
  }
}

function downloadPNG(){
  const st = parseState();
  const pal = palettes[st.pal] || palettes[Object.keys(palettes)[0]];
  const ratio = st.ratio;

  const outW = Number($('size').value);
  const [rw,rh] = ratio.split(':').map(Number);
  const outH = Math.round(outW * (rh/rw));

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const octx = out.getContext('2d', { alpha:false });

  // render at export size
  const prev = { w: canvas.width, h: canvas.height };

  // temporary render using same code but with swapped globals
  const saved = { canvas, ctx };
  // Not worth meta-programming; just draw directly:
  const rng = mulberry32(hashToSeed(st.seed));

  // background
  const [c0,c1,c2,c3,c4] = pal;
  const g = octx.createLinearGradient(0,0, outW, outH);
  g.addColorStop(0, c1);
  g.addColorStop(.55, c2);
  g.addColorStop(1, c0);
  octx.fillStyle = g;
  octx.fillRect(0,0,outW,outH);

  const vg = octx.createRadialGradient(outW*.5, outH*.45, 10, outW*.5, outH*.45, Math.max(outW,outH)*.7);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,.45)');
  octx.fillStyle = vg;
  octx.fillRect(0,0,outW,outH);

  octx.globalAlpha = .22;
  for (let i=0;i<6;i++){
    const x = rng()*outW;
    const y = rng()*outH;
    const r = (0.18 + rng()*0.55) * Math.max(outW, outH);
    const gg = octx.createRadialGradient(x,y, 0, x,y, r);
    gg.addColorStop(0, c4);
    gg.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = gg;
    octx.fillRect(0,0,outW,outH);
  }
  octx.globalAlpha = 1;

  // leaves blobs
  function oBlob(x,y,radius,color,alpha){
    const pts=16;
    octx.beginPath();
    for (let i=0;i<=pts;i++){
      const a=(i/pts)*Math.PI*2;
      const wob=0.72 + rng()*0.55;
      const rr=radius*wob;
      const px=x+Math.cos(a)*rr;
      const py=y+Math.sin(a)*rr;
      if(i===0) octx.moveTo(px,py); else octx.lineTo(px,py);
    }
    octx.closePath();
    octx.globalAlpha=alpha;
    octx.fillStyle=color;
    octx.fill();
    octx.globalAlpha=1;
  }
  for (let i=0;i<26;i++){
    const x=rng()*outW;
    const y=rng()*outH;
    const r=(0.06 + rng()*0.22) * Math.min(outW,outH);
    const col=[c2,c3,c1,c4][Math.floor(rng()*4)];
    oBlob(x,y,r,col,0.11 + rng()*0.16);
  }

  // vines
  octx.lineWidth = Math.max(2, Math.round(outW/400));
  octx.lineCap = 'round';
  octx.globalAlpha = .18;
  octx.strokeStyle = c3;
  for (let v=0; v<10; v++){
    let x = rng()*outW;
    let y = -20;
    octx.beginPath();
    octx.moveTo(x,y);
    const steps = 14 + Math.floor(rng()*10);
    for (let i=0;i<steps;i++){
      x += (rng()-.5) * outW * 0.08;
      y += outH / steps;
      x = clamp(x, -40, outW+40);
      octx.quadraticCurveTo(x + (rng()-.5)*20, y - 20, x, y);
    }
    octx.stroke();
  }
  octx.globalAlpha = 1;

  // grain
  const img = octx.getImageData(0,0,outW,outH);
  const d = img.data;
  const amount = 18;
  for (let i=0;i<d.length;i+=4){
    const n = (rng()*2-1) * amount;
    d[i] = clamp(d[i] + n, 0, 255);
    d[i+1] = clamp(d[i+1] + n, 0, 255);
    d[i+2] = clamp(d[i+2] + n, 0, 255);
  }
  octx.putImageData(img,0,0);

  // hidden sloth at export size
  const srng = mulberry32(hashToSeed(st.slothSeed));
  const s = (0.06 + srng()*0.08) * Math.min(outW, outH);
  const sx = (0.10 + srng()*0.80) * outW;
  const sy = (0.14 + srng()*0.72) * outH;
  const rot = (srng()-.5) * 0.35;

  octx.save();
  octx.translate(sx,sy);
  octx.rotate(rot);
  octx.globalAlpha = 0.18;
  octx.fillStyle = c4;
  octx.beginPath();
  octx.ellipse(0,0, s*0.75, s*0.55, 0, 0, Math.PI*2);
  octx.fill();
  octx.globalAlpha = 0.16;
  octx.fillStyle = c2;
  octx.beginPath();
  octx.ellipse(-s*0.18, -s*0.05, s*0.22, s*0.18, 0, 0, Math.PI*2);
  octx.ellipse(s*0.18, -s*0.05, s*0.22, s*0.18, 0, 0, Math.PI*2);
  octx.fill();
  octx.globalAlpha = 0.22;
  octx.fillStyle = '#000';
  octx.beginPath();
  octx.arc(-s*0.18, -s*0.06, Math.max(1, s*0.03), 0, Math.PI*2);
  octx.arc(s*0.18, -s*0.06, Math.max(1, s*0.03), 0, Math.PI*2);
  octx.fill();
  octx.restore();
  octx.globalAlpha = 1;

  const a = document.createElement('a');
  a.download = `sloth-canopy-${st.pal.replace(/\s+/g,'-').toLowerCase()}-${hashToSeed(st.seed).toString(16).slice(0,6)}.png`;
  a.href = out.toDataURL('image/png');
  a.click();
}

function toast(text){
  const hint = $('hint');
  hint.style.display = 'block';
  hint.textContent = text;
  setTimeout(()=>{ if(!$('showSlothHint').checked) hint.style.display='none'; }, 1400);
}

function copyLink(){
  navigator.clipboard.writeText(location.href).then(()=>toast('Link copied. Slow and steady.'))
    .catch(()=>toast('Could not copy (clipboard blocked).'));
}

const LS_KEY = 'slothCanopy.saved.v1';

function loadSaved(){
  try{ return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); }catch{ return []; }
}
function saveSaved(list){ localStorage.setItem(LS_KEY, JSON.stringify(list)); }

function makeThumbUrl(state){
  // small preview uses same page state; the canvas draws on load
  const u = new URL(location.href);
  u.searchParams.set('s', state.seed);
  u.searchParams.set('p', state.pal);
  u.searchParams.set('r', state.ratio);
  u.searchParams.set('sl', state.slothSeed);
  return u.toString();
}

function renderSaved(){
  const wrap = $('saved');
  const list = loadSaved();
  wrap.innerHTML = '';
  if (!list.length){
    wrap.innerHTML = `<div class="small">Nothing saved yet. When you find a wallpaper that feels like a deep exhale, save it here.</div>`;
    return;
  }
  for (const item of list.slice().reverse()){
    const div = document.createElement('div');
    div.className = 'card';
    const img = document.createElement('img');
    img.className = 'thumb';
    img.alt = `Saved: ${item.pal}`;

    // Lazy snapshot: render via an offscreen iframe-ish approach is overkill.
    // Instead: use a lightweight thumbnail by embedding the state in hash and letting users click.
    // We’ll show a placeholder gradient thumb, but clicking loads the actual state.
    // (Premium polish: could cache thumbs as dataURLs; kept simple + robust.)
    img.src = 'assets/thumb-placeholder.png';

    const meta = document.createElement('div');
    meta.className = 'meta';
    const left = document.createElement('div');
    left.className = 'small';
    left.textContent = `${item.pal} · ${item.ratio}`;

    const go = document.createElement('button');
    go.className = 'secondary';
    go.textContent = 'Open';
    go.onclick = () => { location.href = makeThumbUrl(item); };

    meta.appendChild(left);
    meta.appendChild(go);

    div.appendChild(img);
    div.appendChild(meta);
    wrap.appendChild(div);
  }
}

function init(){
  // populate palettes
  const palSel = $('palette');
  palSel.innerHTML = '';
  for (const name of Object.keys(palettes)){
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    palSel.appendChild(opt);
  }

  const st = parseState();
  if (!st.slothSeed || st.slothSeed === '0'){
    setState({ slothSeed: `${Date.now()}-${Math.random()}` });
  }

  palSel.value = st.pal in palettes ? st.pal : Object.keys(palettes)[0];
  $('ratio').value = st.ratio;

  palSel.onchange = () => { setState({ pal: palSel.value }); render(); };
  $('ratio').onchange = () => { setState({ ratio: $('ratio').value }); render(); };

  $('random').onclick = () => { setState({ seed: `${Date.now()}-${Math.random()}` }); render(); };
  $('rerollSloth').onclick = () => { setState({ slothSeed: `${Date.now()}-${Math.random()}` }); render(); toast('Sloth moved. He’s practicing stealth.'); };
  $('download').onclick = () => downloadPNG();
  $('copyLink').onclick = () => copyLink();
  $('showSlothHint').onchange = () => render();

  $('save').onclick = () => {
    const st = parseState();
    const list = loadSaved();
    const item = { seed: st.seed, pal: st.pal, ratio: st.ratio, slothSeed: st.slothSeed, savedAt: Date.now() };
    list.push(item);
    saveSaved(list);
    renderSaved();
    toast('Saved to your grove.');
  };

  $('clear').onclick = () => {
    if (!confirm('Clear all saved wallpapers from this device?')) return;
    saveSaved([]);
    renderSaved();
    toast('Cleared. Fresh canopy.');
  };

  renderSaved();
  render();

  // service worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(()=>{});
  }
}

init();
