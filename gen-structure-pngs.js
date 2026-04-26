// Run once: node gen-structure-pngs.js
const zlib = require('zlib');
const fs   = require('fs');
const path = require('path');

/* ── PNG writer ─────────────────────────────────────────────────────────── */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function writePNG(pixels, w, h, outPath) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8bpc RGBA
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0; // filter: None
    for (let x = 0; x < w; x++) {
      const p = pixels[y * w + x];
      const i = y * (w * 4 + 1) + 1 + x * 4;
      raw[i] = p[0]; raw[i+1] = p[1]; raw[i+2] = p[2]; raw[i+3] = p[3];
    }
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  function chunk(type, data) {
    const t   = Buffer.from(type, 'ascii');
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crc]);
  }
  fs.writeFileSync(outPath, Buffer.concat([
    Buffer.from([137,80,78,71,13,10,26,10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]));
  console.log('  created:', path.basename(outPath));
}

/* ── canvas helpers ─────────────────────────────────────────────────────── */
const S = 48;
const TR = [0,0,0,0];
function canvas() { return Array.from({ length: S*S }, () => [...TR]); }
function px(g, x, y, c) {
  x=Math.round(x); y=Math.round(y);
  if (x>=0&&x<S&&y>=0&&y<S) g[y*S+x]=[c[0],c[1],c[2],c[3]??255];
}
function rect(g, x0,y0,x1,y1, c) {
  x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);
  for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++) px(g,x,y,c);
}
function circ(g, cx,cy,r, c) {
  for (let y=Math.floor(cy-r-1);y<=Math.ceil(cy+r+1);y++)
    for (let x=Math.floor(cx-r-1);x<=Math.ceil(cx+r+1);x++)
      if ((x-cx)**2+(y-cy)**2<=r*r) px(g,x,y,c);
}
function line(g, x0,y0,x1,y1, c, thick=1) {
  const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy)||1,h=Math.floor(thick/2);
  for (let t=0;t<=1;t+=0.4/len) {
    const x=Math.round(x0+dx*t),y=Math.round(y0+dy*t);
    for (let ty=-h;ty<=h;ty++) for (let tx=-h;tx<=h;tx++) px(g,x+tx,y+ty,c);
  }
}

/* ── icons ──────────────────────────────────────────────────────────────── */

function makeWindTurbine() {
  const g = canvas();
  const CX=24, HUB_Y=14, BLADE=15;
  // pole
  rect(g, CX-1,HUB_Y,CX+2,44, [180,180,192,255]);
  // 3 blades (270°=up, 30°=lower-right, 150°=lower-left)
  [[270],[30],[150]].forEach(([d]) => {
    const r=d*Math.PI/180;
    line(g, CX,HUB_Y, CX+Math.cos(r)*BLADE, HUB_Y+Math.sin(r)*BLADE, [230,230,245,255], 3);
  });
  // hub
  circ(g, CX,HUB_Y, 4, [200,200,215,255]);
  circ(g, CX,HUB_Y, 2, [255,255,255,255]);
  return g;
}

function makeDam() {
  const g = canvas();
  // reservoir left
  rect(g, 0,14,16,47, [35,80,165,255]);
  rect(g, 1,20,13,21, [55,105,190,255]);
  rect(g, 2,28,12,29, [55,105,190,255]);
  rect(g, 1,36,13,37, [55,105,190,255]);
  // dam body (slightly tapered: wider at bottom)
  rect(g, 17,8,33,47, [122,115,104,255]);
  // top walkway
  rect(g, 16,5,34,9, [148,140,128,255]);
  // horizontal joints
  for (let y=12;y<47;y+=7) rect(g, 18,y,32,y+1, [95,88,78,255]);
  // gate openings
  rect(g, 19,35,22,47, [28,68,145,255]);
  rect(g, 28,35,31,47, [28,68,145,255]);
  // downstream water
  rect(g, 34,40,47,47, [48,108,192,255]);
  return g;
}

function makeOilWell() {
  const g = canvas();
  const CX=24;
  // ground
  rect(g, 0,43,47,47, [45,34,20,255]);
  // derrick legs
  line(g, CX,4, 10,43, [152,94,36,255], 3);
  line(g, CX,4, 38,43, [152,94,36,255], 3);
  // cross braces
  line(g, 13,31,35,31, [152,94,36,255], 2);
  line(g, 17,19,31,19, [152,94,36,255], 2);
  // pump base
  rect(g, 7,40,19,46, [58,58,64,255]);
  // pump body
  rect(g, 8,33,16,41, [68,68,74,255]);
  // pump arm (horizontal)
  rect(g, 6,30,28,33, [54,54,60,255]);
  // well pipe
  rect(g, CX-1,43,CX+1,47, [28,28,28,255]);
  return g;
}

function makeRefinery() {
  const g = canvas();
  // ground
  rect(g, 0,44,47,47, [38,38,38,255]);
  // pipe header (horizontal)
  rect(g, 0,33,47,35, [70,70,82,255]);
  // 4 towers with different heights: [x, topY, w]
  [[4,5,8],[15,14,7],[26,8,8],[37,19,7]].forEach(([x,top,w]) => {
    rect(g, x,top,x+w-1,44, [106,106,118,255]);
    rect(g, x-1,top-4,x+w,top, [126,126,138,255]); // cap
    rect(g, x+2,top+5,x+w-3,top+9, [76,76,88,255]); // detail window
    rect(g, x+2,top+13,x+w-3,top+17, [76,76,88,255]);
  });
  // smoke (semi-transparent)
  circ(g, 7,1, 3, [205,205,205,130]);
  circ(g, 29,2, 3, [205,205,205,130]);
  return g;
}

function makeThermal() {
  const g = canvas();
  // ground
  rect(g, 0,44,47,47, [34,34,28,255]);
  // main building
  rect(g, 5,35,42,44, [80,76,70,255]);
  // building windows
  rect(g, 9,38,14,42, [140,175,220,160]);
  rect(g, 20,38,25,42, [140,175,220,160]);
  rect(g, 32,38,37,42, [140,175,220,160]);

  // cooling towers (hyperboloid shape)
  function coolingTower(cx) {
    const TOP=6, BOT=44, topW=8, midW=4.5, botW=11;
    const midY=(TOP+BOT)/2;
    for (let y=TOP;y<=BOT;y++) {
      const t=y<=midY ? (y-TOP)/(midY-TOP) : (y-midY)/(BOT-midY);
      const w=y<=midY ? topW+(midW-topW)*t : midW+(botW-midW)*t;
      rect(g, cx-w/2, y, cx+w/2, y, [108,100,92,255]);
    }
    // safety stripes
    [12,20,28].forEach(y => {
      const t=(y-6)/(44-6);
      const w=t<=0.5 ? topW+(midW-topW)*2*t : midW+(botW-midW)*(2*t-1);
      rect(g, cx-w/2,y, cx+w/2,y+1, [195,55,48,255]);
    });
  }
  coolingTower(13);
  coolingTower(35);

  // chimney between towers
  rect(g, 22,8,26,35, [86,80,76,255]);
  rect(g, 21,5,27,9, [95,88,84,255]);
  // smoke
  circ(g, 24,2, 4, [192,192,192,140]);
  circ(g, 27,0, 2, [192,192,192,100]);
  return g;
}

/* ── main ───────────────────────────────────────────────────────────────── */
const outDir = path.join(__dirname, 'assets', 'structures');
fs.mkdirSync(outDir, { recursive: true });
console.log('Generating structure PNGs →', outDir);
[
  ['wind_turbine.png', makeWindTurbine()],
  ['dam.png',          makeDam()],
  ['oil_well.png',     makeOilWell()],
  ['refinery.png',     makeRefinery()],
  ['thermal.png',      makeThermal()],
].forEach(([name, pixels]) => writePNG(pixels, S, S, path.join(outDir, name)));
console.log('Done!');
