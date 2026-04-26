import React, {
  useRef, useState, useCallback, useMemo, useImperativeHandle, useEffect,
} from 'react';
import { View, Text, StyleSheet, Image as RNImage, Animated } from 'react-native';
import Svg, {
  G, Path,
  Defs, Pattern, Image as SvgImage,
} from 'react-native-svg';
import {
  COLS, ROWS, HW, HH,
  CANVAS_W, CANVAS_H,
  cartToIso,
  topFacePath, leftFacePath, rightFacePath,
} from './isoUtils';
import { TILE_COLORS, TILE_TYPES } from './tileData';

// Tile type → SVG pattern fill ID — tanımlama component dışında
const TILE_PATTERN_FILL = {
  [TILE_TYPES.GRASS]: 'url(#grassPat)',
  [TILE_TYPES.WATER]: 'url(#waterPat)',
  [TILE_TYPES.DIRT]:  'url(#dirtPat)',
};
import { STRUCTURE_URIS } from './structureAssets';
import OilWellLayer, { modelReady } from './OilWellLayer';
import { Asset } from 'expo-asset';

const TEX = {
  grass: RNImage.resolveAssetSource(require('../../assets/grass.png')).uri,
  water: RNImage.resolveAssetSource(require('../../assets/water.png')).uri,
  dirt:  RNImage.resolveAssetSource(require('../../assets/dirt.png')).uri,
};

const IMG_SIZE = 40;
const W3D      = IMG_SIZE * 2;
const HALF     = W3D / 2;

const PATTERNS_DEF = [
  { id: 'grassPat', uri: TEX.grass },
  { id: 'waterPat', uri: TEX.water },
  { id: 'dirtPat',  uri: TEX.dirt  },
];

const StaticSvg = React.memo(function StaticSvg({ tilePaths, structElems }) {
  return (
    <Svg width={CANVAS_W} height={CANVAS_H}>
      <Defs>
        {PATTERNS_DEF.map(({ id, uri }) => (
          <Pattern key={id} id={id} x={0} y={0} width={64} height={64} patternUnits="userSpaceOnUse">
            <SvgImage href={uri} x={0} y={0} width={64} height={64} preserveAspectRatio="xMidYMid slice" />
          </Pattern>
        ))}
      </Defs>
      <G>
        {tilePaths}
        {structElems}
      </G>
    </Svg>
  );
});

function touchDist(t0, t1) {
  return Math.hypot(t1.pageX - t0.pageX, t1.pageY - t0.pageY);
}
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function clampPan(px, py, zoom, cw, ch) {
  const BLEED = 30;
  const gw    = CANVAS_W * zoom;
  const gh    = CANVAS_H * zoom;
  return {
    x: gw <= cw ? (cw - gw) / 2 : clamp(px, -(gw - cw) - BLEED, BLEED),
    y: gh <= ch ? (ch - gh) / 2  : clamp(py, -(gh - ch) - BLEED, BLEED),
  };
}

const IsoGrid = React.memo(React.forwardRef(function IsoGrid({ tileTypes, structures }, ref) {
  const [highlightTile, setHighlightTile] = useState(null);
  const [dlLoaded, setDlLoaded] = useState(0);
  const [dlTotal,  setDlTotal]  = useState(0);
  const [dlDone,   setDlDone]   = useState(false);
  const panAnim  = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const zoomAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const panRef       = useRef({ x: 0, y: 0 });
  const zoomRef      = useRef(1);
  const containerSize = useRef({ width: 0, height: 0 });
  const structuresRef = useRef(structures);
  const layerRef = useRef(null);

  // Mark done when the GLB model finishes parsing (or fails)
  useEffect(() => {
    modelReady.then(() => {
      Animated.timing(fadeAnim, { toValue: 0, duration: 500, useNativeDriver: true })
        .start(() => setDlDone(true));
    });
  }, []);

  // XHR progress — reads the bundled asset to show MB counter
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const asset = Asset.fromModule(
          require('../../assets/Meshy_AI_Industrial_Plant_with_0424190442_texture.glb')
        );
        await asset.downloadAsync();
        const uri = asset.localUri || asset.uri;
        if (!uri) return;
        await new Promise((resolve) => {
          const xhr = new XMLHttpRequest();
          xhr.open('GET', uri);
          xhr.responseType = 'arraybuffer';
          xhr.onprogress = (e) => {
            if (cancelled) return;
            setDlLoaded(e.loaded);
            setDlTotal(e.total || 0);
          };
          xhr.onload  = resolve;
          xhr.onerror = resolve;
          xhr.send();
        });
      } catch (_) {}
    })();
    return () => { cancelled = true; };
  }, []);

  useImperativeHandle(ref, () => ({
    getPanZoom:      () => ({ pan: panRef.current, zoom: zoomRef.current }),
    updateHighlight: (tile) => setHighlightTile(tile),
  }));

  const wrapX = useRef(Animated.add(
    panAnim.x,
    Animated.add(-(CANVAS_W / 2), Animated.multiply(zoomAnim, CANVAS_W / 2)),
  )).current;
  const wrapY = useRef(Animated.add(
    panAnim.y,
    Animated.add(-(CANVAS_H / 2), Animated.multiply(zoomAnim, CANVAS_H / 2)),
  )).current;

  // Send current oil well positions to the single WebView layer
  const sendWells = useCallback(() => {
    if (!layerRef.current) return;
    const pan  = panRef.current;
    const zoom = zoomRef.current;
    const structs = structuresRef.current;
    const wells = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (structs[r][c] !== 'oil_well') continue;
        const { x, y } = cartToIso(c, r);
        const svgL = x - HALF;
        const svgT = y + HH - HALF - 20;
        wells.push({
          x:    pan.x + svgL * zoom,
          y:    pan.y + svgT * zoom,
          size: W3D * zoom,
        });
      }
    }
    layerRef.current.sendWells(wells);
  }, []);

  // Keep structuresRef current and resend when structures change
  useEffect(() => {
    structuresRef.current = structures;
    sendWells();
  }, [structures, sendWells]);

  // Listen to pan/zoom changes and forward to the WebView layer
  useEffect(() => {
    const pid = panAnim.addListener(sendWells);
    const zid = zoomAnim.addListener(sendWells);
    return () => {
      panAnim.removeListener(pid);
      zoomAnim.removeListener(zid);
    };
  }, [sendWells]);

  const onLayout = useCallback(({ nativeEvent: { layout } }) => {
    containerSize.current = { width: layout.width, height: layout.height };
    // İlk açılışta haritanın tamamı ekrana sığacak kadar küçük zoom
    const fitZoom = clamp(
      Math.min(layout.width / CANVAS_W, layout.height / CANVAS_H) * 0.92,
      0.15, 1
    );
    zoomRef.current = fitZoom;
    zoomAnim.setValue(fitZoom);
    const cw = CANVAS_W * fitZoom;
    const ch = CANVAS_H * fitZoom;
    const init = {
      x: (layout.width  - cw) / 2,
      y: (layout.height - ch) / 2,
    };
    panRef.current = init;
    panAnim.setValue(init);
  }, []);

  const g = useRef({
    mode: 'idle',
    startPageX: 0, startPageY: 0,
    startPanX: 0, startPanY: 0,
    moved: false,
    pinchInitDist: 0,
    pinchInitZoom: 1,
  });

  const onTouchStart = useCallback((e) => {
    const t = e.nativeEvent.touches;
    const s = g.current;
    if (t.length === 1) {
      s.mode       = 'pan';
      s.startPageX = t[0].pageX;
      s.startPageY = t[0].pageY;
      s.startPanX  = panRef.current.x;
      s.startPanY  = panRef.current.y;
      s.moved      = false;
    } else if (t.length >= 2) {
      s.mode          = 'pinch';
      s.pinchInitDist = touchDist(t[0], t[1]);
      s.pinchInitZoom = zoomRef.current;
      s.moved         = true;
    }
  }, []);

  const onTouchMove = useCallback((e) => {
    const t = e.nativeEvent.touches;
    const s = g.current;
    const { width: cw, height: ch } = containerSize.current;

    if (t.length >= 2) {
      if (s.mode !== 'pinch') {
        s.mode          = 'pinch';
        s.pinchInitDist = touchDist(t[0], t[1]);
        s.pinchInitZoom = zoomRef.current;
        s.moved         = true;
        return;
      }
      if (s.pinchInitDist < 1) return;
      const nz      = clamp(s.pinchInitZoom * (touchDist(t[0], t[1]) / s.pinchInitDist), 0.15, 3.0);
      const clamped = clampPan(panRef.current.x, panRef.current.y, nz, cw, ch);
      zoomRef.current = nz;
      panRef.current  = clamped;
      zoomAnim.setValue(nz);
      panAnim.setValue(clamped);
      return;
    }

    if (s.mode !== 'pan') return;
    const dx = t[0].pageX - s.startPageX;
    const dy = t[0].pageY - s.startPageY;
    if (Math.hypot(dx, dy) > 4) s.moved = true;

    const next = clampPan(s.startPanX + dx, s.startPanY + dy, zoomRef.current, cw, ch);
    panRef.current = next;
    panAnim.setValue(next);
  }, []);

  const onTouchEnd = useCallback((e) => {
    const remaining = e.nativeEvent.touches;
    const s = g.current;
    if (s.mode === 'pinch' && remaining.length === 1) {
      s.mode       = 'pan';
      s.startPageX = remaining[0].pageX;
      s.startPageY = remaining[0].pageY;
      s.startPanX  = panRef.current.x;
      s.startPanY  = panRef.current.y;
      s.moved      = false;
    } else if (remaining.length === 0) {
      s.mode  = 'idle';
      s.moved = false;
    }
  }, []);

  const tilePaths = useMemo(() => {
    const elems = [];
    // Derinlik seviyesi (col+row) artan sırada çiz → painter's algorithm doğru
    for (let d = 0; d <= (ROWS - 1) + (COLS - 1); d++) {
      const rMin = Math.max(0, d - (COLS - 1));
      const rMax = Math.min(ROWS - 1, d);

      // Aynı derinlikte kare tipine göre path string'lerini birleştir
      const groups = {};
      for (let r = rMin; r <= rMax; r++) {
        const c = d - r;
        const { x, y } = cartToIso(c, r);
        const type = tileTypes[r][c];
        if (!groups[type]) groups[type] = { top: [], left: [], right: [] };
        const g = groups[type];
        g.top.push(topFacePath(x, y));
        g.left.push(leftFacePath(x, y));
        g.right.push(rightFacePath(x, y));
      }

      for (const [type, g] of Object.entries(groups)) {
        const col = TILE_COLORS[type];
        elems.push(
          <React.Fragment key={`d${d}${type}`}>
            <Path d={g.top.join(' ')}   fill={TILE_PATTERN_FILL[type]} stroke={col.stroke} strokeWidth={0.5} />
            <Path d={g.left.join(' ')}  fill={col.left}                stroke={col.stroke} strokeWidth={0.5} />
            <Path d={g.right.join(' ')} fill={col.right}               stroke={col.stroke} strokeWidth={0.5} />
          </React.Fragment>
        );
      }
    }
    return elems;
  }, [tileTypes]);

  const structElems = useMemo(() => {
    const elems = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const s = structures[r][c];
        if (!s || s === 'oil_well') continue;
        const { x, y } = cartToIso(c, r);
        const uri = STRUCTURE_URIS[s];
        if (!uri) continue;
        elems.push(
          <SvgImage
            key={`s-${r}-${c}`}
            href={uri}
            x={x - IMG_SIZE / 2}
            y={y + HH - IMG_SIZE}
            width={IMG_SIZE}
            height={IMG_SIZE}
            preserveAspectRatio="xMidYMid meet"
          />
        );
      }
    }
    return elems;
  }, [structures]);

  const tileHighlight = useMemo(() => {
    if (!highlightTile) return null;
    const { row, col } = highlightTile;
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return null;
    const { x, y } = cartToIso(col, row);
    return (
      <Path d={topFacePath(x, y)} fill="rgba(255,255,255,0.30)" stroke="#fff" strokeWidth={1.5} />
    );
  }, [highlightTile]);

  return (
    <View collapsable={false} style={styles.gridArea} onLayout={onLayout}>
      <Animated.View
        style={[
          styles.svgWrapper,
          { transform: [{ translateX: wrapX }, { translateY: wrapY }, { scale: zoomAnim }] },
        ]}
      >
        <StaticSvg tilePaths={tilePaths} structElems={structElems} />
        <Svg
          width={CANVAS_W}
          height={CANVAS_H}
          style={styles.highlightOverlay}
          pointerEvents="none"
        >
          {tileHighlight}
        </Svg>

      </Animated.View>

      {/* Single WebView renders all oil wells — loads GLB once, no re-download */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <OilWellLayer ref={layerRef} style={{ flex: 1 }} />
      </View>

      {/* GLB loading progress bar */}
      {!dlDone && (
        <Animated.View style={[styles.progressOverlay, { opacity: fadeAnim }]} pointerEvents="none">
          <Text style={styles.progressTitle}>3D MODEL YÜKLENİYOR</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, {
              width: dlTotal > 0
                ? `${Math.min(100, (dlLoaded / dlTotal) * 100)}%`
                : '8%',
            }]} />
          </View>
          <Text style={styles.progressSub}>
            {dlTotal > 0
              ? `${(dlLoaded / 1048576).toFixed(1)} / ${(dlTotal / 1048576).toFixed(1)} MB`
              : dlLoaded > 0
                ? `${(dlLoaded / 1048576).toFixed(1)} MB…`
                : 'hazırlanıyor…'}
          </Text>
        </Animated.View>
      )}

      <View
        style={StyleSheet.absoluteFill}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      />
    </View>
  );
}));

export default IsoGrid;

const styles = StyleSheet.create({
  gridArea:         { flex: 1, overflow: 'hidden' },
  svgWrapper:       { position: 'absolute', width: CANVAS_W, height: CANVAS_H },
  highlightOverlay: { position: 'absolute', top: 0, left: 0 },
  progressOverlay: {
    position: 'absolute',
    bottom: 20,
    left: '15%',
    right: '15%',
    alignItems: 'center',
    backgroundColor: 'rgba(0,4,14,0.88)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0044aa44',
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  progressTitle: {
    color: '#2a6a99',
    fontSize: 8,
    letterSpacing: 2,
    fontWeight: '700',
    marginBottom: 6,
  },
  progressTrack: {
    width: '100%',
    height: 3,
    backgroundColor: '#050f1e',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#00aaff',
    borderRadius: 2,
    shadowColor: '#00ccff',
    shadowOpacity: 1,
    shadowRadius: 6,
  },
  progressSub: {
    color: '#1a4a66',
    fontSize: 8,
    marginTop: 5,
    fontFamily: 'monospace',
  },
});
