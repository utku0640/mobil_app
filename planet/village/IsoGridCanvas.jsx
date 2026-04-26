import React, {
  useRef, useEffect, useImperativeHandle, useCallback,
} from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { COLS, ROWS, TILE_W, TILE_H, TILE_DEPTH } from './isoUtils';
import { STRUCTURE_URIS } from './structureAssets';

function buildHtml(tileTypes, structures) {
  const tw = TILE_W, th = TILE_H, td = TILE_DEPTH;
  const hw = tw / 2, hh = th / 2;
  const offX = (ROWS - 1) * hw + hw;
  const offY = th;
  const canvasW = (COLS + ROWS) * hw + tw;
  const canvasH = (COLS + ROWS) * hh + th + td + 20;
  const tilesJson   = JSON.stringify(tileTypes);
  const structsJson = JSON.stringify(structures);
  const urisJson    = JSON.stringify(STRUCTURE_URIS);

  return `<!DOCTYPE html><html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>*{margin:0;padding:0}html,body{width:100%;height:100%;overflow:hidden;background:#010c1e}canvas{display:block;touch-action:none}</style>
</head><body><canvas id="c"></canvas>
<script>
const COLS=${COLS},ROWS=${ROWS},HW=${hw},HH=${hh},TD=${td};
const OX=${offX},OY=${offY},CW=${canvasW},CH=${canvasH};
const CLR={
  grass:{t:'#8b6e4e',l:'#5c3a28',r:'#7a5238'},
  water:{t:'#5aa8e0',l:'#2a6eb5',r:'#3a8fd0'},
  dirt :{t:'#d4aa70',l:'#a07840',r:'#c09050'},
  ice  :{t:'#ddeeff',l:'#a8c8e8',r:'#c0d8f0'}
};
const cv=document.getElementById('c');
const cx=cv.getContext('2d');
cv.width=window.innerWidth;cv.height=window.innerHeight;

let tiles=${tilesJson};
let structs=${structsJson};
const uris=${urisJson};
let imgs={};
let pending=Object.keys(uris).length;
if(pending===0){render();}
else{Object.entries(uris).forEach(([id,uri])=>{
  const img=new Image();
  img.onload=img.onerror=()=>{if(--pending<=0)render();};
  img.src=uri;imgs[id]=img;
});}

let panX=0,panY=0,zoom=1;
const fz=Math.min(cv.width/CW,cv.height/CH)*0.92;
zoom=Math.max(0.15,Math.min(1,fz));
panX=(cv.width -CW*zoom)/2;
panY=(cv.height-CH*zoom)/2;
window.addEventListener('resize',function(){
  var w=window.innerWidth,h=window.innerHeight;
  if(!w||!h||( w===cv.width&&h===cv.height))return;
  cv.width=w;cv.height=h;
  var rfz=Math.min(w/CW,h/CH)*0.92;
  zoom=Math.max(0.15,Math.min(1,rfz));
  panX=(w-CW*zoom)/2;panY=(h-CH*zoom)/2;
  render();
  if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type:'viewport',panX,panY,zoom}));
});

function c2i(col,row){return{x:(col-row)*HW+OX,y:(col+row)*HH+OY};}
function i2c(sx,sy){
  const ix=sx-OX,iy=sy-OY-HH,a=ix/HW,b=iy/HH;
  return{col:Math.round((a+b)/2),row:Math.round((b-a)/2)};
}
function drawTile(col,row,type){
  const{x,y}=c2i(col,row);
  const c=CLR[type]||CLR.grass;
  cx.fillStyle=c.t;
  cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+HW,y+HH);cx.lineTo(x,y+HH*2);cx.lineTo(x-HW,y+HH);cx.closePath();cx.fill();
  cx.fillStyle=c.l;
  cx.beginPath();cx.moveTo(x-HW,y+HH);cx.lineTo(x,y+HH*2);cx.lineTo(x,y+HH*2+TD);cx.lineTo(x-HW,y+HH+TD);cx.closePath();cx.fill();
  cx.fillStyle=c.r;
  cx.beginPath();cx.moveTo(x+HW,y+HH);cx.lineTo(x,y+HH*2);cx.lineTo(x,y+HH*2+TD);cx.lineTo(x+HW,y+HH+TD);cx.closePath();cx.fill();
}
function drawStructure(col,row,id){
  const img=imgs[id];
  if(!img||!img.naturalWidth)return;
  const{x,y}=c2i(col,row);
  const sz=${tw};
  cx.drawImage(img,x-sz/2,y+HH-sz,sz,sz);
}
let hl=null;
function render(){
  cx.clearRect(0,0,cv.width,cv.height);
  cx.save();
  cx.translate(panX,panY);
  cx.scale(zoom,zoom);
  for(let d=0;d<=(ROWS-1)+(COLS-1);d++){
    const rMin=Math.max(0,d-(COLS-1)),rMax=Math.min(ROWS-1,d);
    for(let r=rMin;r<=rMax;r++){const c=d-r;drawTile(c,r,tiles[r][c]);}
  }
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){if(structs[r][c])drawStructure(c,r,structs[r][c]);}
  if(hl){
    const{x,y}=c2i(hl.col,hl.row);
    cx.fillStyle='rgba(0,255,200,0.25)';
    cx.strokeStyle='#00ffcc';cx.lineWidth=1.5/zoom;
    cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+HW,y+HH);cx.lineTo(x,y+HH*2);cx.lineTo(x-HW,y+HH);cx.closePath();
    cx.fill();cx.stroke();
  }
  if(gridDrag){
    const gi=imgs[gridDrag.structId];
    if(gi&&gi.naturalWidth){
      const wx=(gridDrag.curX-panX)/zoom,wy=(gridDrag.curY-panY)/zoom;
      cx.globalAlpha=0.85;cx.drawImage(gi,wx-${tw}/2,wy-${tw},${tw},${tw});cx.globalAlpha=1;
    }
  }
  cx.restore();
}
render();
setTimeout(function(){
  var w=window.innerWidth,h=window.innerHeight;
  if(w&&h&&(w!==cv.width||h!==cv.height)){
    cv.width=w;cv.height=h;
    var rfz=Math.min(w/CW,h/CH)*0.92;
    zoom=Math.max(0.15,Math.min(1,rfz));
    panX=(w-CW*zoom)/2;panY=(h-CH*zoom)/2;
    render();
  }
  if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type:'viewport',panX,panY,zoom}));
},80);

// ── Touch ─────────────────────────────────────────────────────────────────────
let mode='idle',prevMidX=0,prevMidY=0,prevDist=0,tapStart=null;
const TAP=10;
let lpTimer=null,lpCell=null,lpStartX=0,lpStartY=0;
let gridDrag=null;
function cancelLP(){clearTimeout(lpTimer);lpTimer=null;lpCell=null;}
function cancelGridDrag(){if(gridDrag){structs[gridDrag.fromRow][gridDrag.fromCol]=gridDrag.structId;gridDrag=null;hl=null;render();}}
cv.addEventListener('touchstart',e=>{
  e.preventDefault();
  const ts=e.touches;
  cancelLP();
  if(ts.length===1){
    mode='pan';prevMidX=ts[0].clientX;prevMidY=ts[0].clientY;
    tapStart={x:ts[0].clientX,y:ts[0].clientY};
    lpStartX=ts[0].clientX;lpStartY=ts[0].clientY;
    const lp=i2c((ts[0].clientX-panX)/zoom,(ts[0].clientY-panY)/zoom);
    if(lp.row>=0&&lp.row<ROWS&&lp.col>=0&&lp.col<COLS){
      lpCell=lp;
      lpTimer=setTimeout(function(){
        if(!lpCell)return;
        const lpc=lpCell;lpCell=null;tapStart=null;
        const sid=structs[lpc.row][lpc.col];
        if(sid){
          gridDrag={structId:sid,fromRow:lpc.row,fromCol:lpc.col,curX:lpStartX,curY:lpStartY};
          structs[lpc.row][lpc.col]=null;hl=null;render();
          window.ReactNativeWebView.postMessage(JSON.stringify({type:'gridDragStart',row:lpc.row,col:lpc.col,structId:sid}));
        }
      },1000);
    }
  }else{
    cancelGridDrag();
    mode='pinch';tapStart=null;
    prevMidX=(ts[0].clientX+ts[1].clientX)/2;prevMidY=(ts[0].clientY+ts[1].clientY)/2;
    prevDist=Math.hypot(ts[1].clientX-ts[0].clientX,ts[1].clientY-ts[0].clientY);
  }
},{passive:false});
cv.addEventListener('touchmove',e=>{
  e.preventDefault();
  const ts=e.touches;
  if(ts.length===1&&mode==='pan'){
    if(gridDrag){
      gridDrag.curX=ts[0].clientX;gridDrag.curY=ts[0].clientY;
      const lp=i2c((ts[0].clientX-panX)/zoom,(ts[0].clientY-panY)/zoom);
      hl=(lp.row>=0&&lp.row<ROWS&&lp.col>=0&&lp.col<COLS&&structs[lp.row][lp.col]===null)?{row:lp.row,col:lp.col}:null;
      render();
    }else{
      const dx=ts[0].clientX-prevMidX,dy=ts[0].clientY-prevMidY;
      panX+=dx;panY+=dy;
      prevMidX=ts[0].clientX;prevMidY=ts[0].clientY;
      if(tapStart&&Math.hypot(ts[0].clientX-tapStart.x,ts[0].clientY-tapStart.y)>TAP){tapStart=null;cancelLP();}
      if(placing){const lp=i2c((ts[0].clientX-panX)/zoom,(ts[0].clientY-panY)/zoom);hl=(lp.row>=0&&lp.row<ROWS&&lp.col>=0&&lp.col<COLS)?{row:lp.row,col:lp.col}:null;}
      render();
    }
  }else if(ts.length>=2){
    cancelGridDrag();
    mode='pinch';tapStart=null;
    const mx=(ts[0].clientX+ts[1].clientX)/2,my=(ts[0].clientY+ts[1].clientY)/2;
    const dist=Math.hypot(ts[1].clientX-ts[0].clientX,ts[1].clientY-ts[0].clientY);
    if(prevDist>0){
      const nz=Math.max(0.15,Math.min(3,zoom*dist/prevDist));
      panX=mx-(mx-panX)*(nz/zoom);panY=my-(my-panY)*(nz/zoom);zoom=nz;
    }
    panX+=mx-prevMidX;panY+=my-prevMidY;
    prevDist=dist;prevMidX=mx;prevMidY=my;
    render();
  }
},{passive:false});
cv.addEventListener('touchend',e=>{
  e.preventDefault();
  const rem=e.touches;
  if(rem.length===0){
    if(gridDrag){
      const t=e.changedTouches[0];
      const lp=i2c((t.clientX-panX)/zoom,(t.clientY-panY)/zoom);
      const gd=gridDrag;gridDrag=null;hl=null;
      const ok=lp.row>=0&&lp.row<ROWS&&lp.col>=0&&lp.col<COLS&&structs[lp.row][lp.col]===null;
      if(ok){
        structs[lp.row][lp.col]=gd.structId;
        window.ReactNativeWebView.postMessage(JSON.stringify({type:'gridDrop',fromRow:gd.fromRow,fromCol:gd.fromCol,toRow:lp.row,toCol:lp.col,structId:gd.structId}));
      }else{
        structs[gd.fromRow][gd.fromCol]=gd.structId;
      }
      render();mode='idle';tapStart=null;cancelLP();
      window.ReactNativeWebView.postMessage(JSON.stringify({type:'viewport',panX,panY,zoom}));
      return;
    }
    if(tapStart&&mode==='pan'){
      const t=e.changedTouches[0];
      if(Math.hypot(t.clientX-tapStart.x,t.clientY-tapStart.y)<=TAP){
        const{col,row}=i2c((t.clientX-panX)/zoom,(t.clientY-panY)/zoom);
        if(row>=0&&row<ROWS&&col>=0&&col<COLS)
          window.ReactNativeWebView.postMessage(JSON.stringify({type:'tap',row,col}));
      }
    }
    mode='idle';tapStart=null;cancelLP();
  }else if(rem.length===1){
    mode='pan';prevMidX=rem[0].clientX;prevMidY=rem[0].clientY;tapStart=null;cancelLP();
  }
  window.ReactNativeWebView.postMessage(JSON.stringify({type:'viewport',panX,panY,zoom}));
},{passive:false});

// ── RN → WebView API ──────────────────────────────────────────────────────────
let placing=false;
window.placeStructure=function(r,c,id){structs[r][c]=id||null;render();};
window.setHighlight=function(r,c){hl=(r===null)?null:{row:r,col:c};render();};
window.setPlacingMode=function(v){placing=v;if(!v){hl=null;render();}};
window.setHLFromBody=function(bx,by){
  var lp=i2c((bx-panX)/zoom,(by-panY)/zoom);
  hl=(lp.row>=0&&lp.row<ROWS&&lp.col>=0&&lp.col<COLS)?{row:lp.row,col:lp.col}:null;
  render();
};
window.dropFromBody=function(bx,by){
  var lp=i2c((bx-panX)/zoom,(by-panY)/zoom);
  if(lp.row>=0&&lp.row<ROWS&&lp.col>=0&&lp.col<COLS&&tiles[lp.row][lp.col]!=='water'&&tiles[lp.row][lp.col]!=='ice'&&structs[lp.row][lp.col]===null)
    window.ReactNativeWebView.postMessage(JSON.stringify({type:'pickerDrop',row:lp.row,col:lp.col}));
};
</script></body></html>`;
}

const IsoGridCanvas = React.memo(React.forwardRef(function IsoGridCanvas(
  { tileTypes, structures, onTileTap, onViewportChange, onGridDrop, onPickerDrop },
  ref,
) {
  const webRef     = useRef(null);
  const htmlRef    = useRef(buildHtml(tileTypes, structures));
  const prevStrRef = useRef(structures);

  // Sync structure changes imperatively — no re-render needed
  useEffect(() => {
    if (!webRef.current) return;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const prev = prevStrRef.current[r][c];
        const next = structures[r][c];
        if (prev !== next) {
          const val = next ? `"${next}"` : 'null';
          webRef.current.injectJavaScript(`window.placeStructure(${r},${c},${val});true;`);
        }
      }
    }
    prevStrRef.current = structures;
  }, [structures]);

  useImperativeHandle(ref, () => ({
    setHighlight: (row, col) => {
      const r = row === null ? 'null' : row;
      const c = col === null ? 'null' : col;
      webRef.current?.injectJavaScript(`window.setHighlight(${r},${c});true;`);
    },
    setPlacingMode: (v) => {
      webRef.current?.injectJavaScript(`window.setPlacingMode(${v});true;`);
    },
    hlFromBodyPos: (bx, by) => {
      webRef.current?.injectJavaScript(`window.setHLFromBody(${bx},${by});true;`);
    },
    dropFromBodyPos: (bx, by) => {
      webRef.current?.injectJavaScript(`window.dropFromBody(${bx},${by});true;`);
    },
    resize: () => {
      webRef.current?.injectJavaScript(
        `(function(){` +
        `cv.width=window.innerWidth;cv.height=window.innerHeight;` +
        `var rfz=Math.min(cv.width/CW,cv.height/CH)*0.92;` +
        `zoom=Math.max(0.15,Math.min(1,rfz));` +
        `panX=(cv.width-CW*zoom)/2;panY=(cv.height-CH*zoom)/2;` +
        `render();})();true;`
      );
    },
  }), []);

  const onMessage = useCallback((e) => {
    try {
      const msg = JSON.parse(e.nativeEvent.data);
      if (msg.type === 'tap') onTileTap?.(msg.row, msg.col);
      else if (msg.type === 'gridDrop') onGridDrop?.(msg.fromRow, msg.fromCol, msg.toRow, msg.toCol);
      else if (msg.type === 'pickerDrop') onPickerDrop?.(msg.row, msg.col);
      else if (msg.type === 'viewport') onViewportChange?.(msg);
    } catch (_) {}
  }, [onTileTap, onViewportChange, onGridDrop, onPickerDrop]);

  return (
    <WebView
      ref={webRef}
      source={{ html: htmlRef.current }}
      style={styles.web}
      scrollEnabled={false}
      onMessage={onMessage}
      javaScriptEnabled
      originWhitelist={['*']}
      allowFileAccess
      allowUniversalAccessFromFileURLs
      mixedContentMode="always"
      renderToHardwareTextureAndroid
    />
  );
}));

export default IsoGridCanvas;

const styles = StyleSheet.create({
  web: { flex: 1, backgroundColor: 'transparent' },
});
