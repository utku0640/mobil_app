import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  View, Text, Modal, TouchableOpacity, BackHandler,
  Animated, StyleSheet, Image,
} from 'react-native';
import Svg, { Defs, Pattern, Line, Rect, Circle, RadialGradient, Stop } from 'react-native-svg';
import IsoGridCanvas from './village/IsoGridCanvas';
import StructurePicker from './village/StructurePicker';
import STRUCTURE_ASSETS from './village/structureAssets';
import { STRUCTURE_LABELS } from './village/tileData';
import { OFFSET_X, OFFSET_Y, HW, HH, ROWS, COLS } from './village/isoUtils';

const DRAWER_W = 148;

// ── Tech grid background ──────────────────────────────────────────────────────
const TechBackground = React.memo(() => (
  <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none">
    <Defs>
      <Pattern id="smallGrid" width={24} height={24} patternUnits="userSpaceOnUse">
        <Line x1="0" y1="0" x2="24" y2="0"  stroke="#0a2244" strokeWidth="0.4" />
        <Line x1="0" y1="0" x2="0"  y2="24" stroke="#0a2244" strokeWidth="0.4" />
      </Pattern>
      <Pattern id="largeGrid" width={120} height={120} patternUnits="userSpaceOnUse">
        <Rect width="120" height="120" fill="url(#smallGrid)" />
        <Line x1="0" y1="0" x2="120" y2="0"  stroke="#0d2e5a" strokeWidth="0.8" />
        <Line x1="0" y1="0" x2="0"   y2="120" stroke="#0d2e5a" strokeWidth="0.8" />
      </Pattern>
      <RadialGradient id="vignette" cx="50%" cy="50%" r="70%">
        <Stop offset="0%"   stopColor="#010c20" stopOpacity="0" />
        <Stop offset="100%" stopColor="#000408" stopOpacity="0.85" />
      </RadialGradient>
    </Defs>
    <Rect width="100%" height="100%" fill="#010c1e" />
    <Rect width="100%" height="100%" fill="url(#largeGrid)" />
    <Rect width="100%" height="100%" fill="url(#vignette)" />
    {[
      [12,12],[60,36],[108,72],[156,24],[48,96],[192,48],
      [84,120],[132,60],[168,108],[24,84],[96,12],[144,132],
    ].map(([cx, cy], i) => (
      <Circle key={i} cx={`${(cx / 200) * 100}%`} cy={`${(cy / 150) * 100}%`}
        r={1.2} fill="#1a4a88" opacity={0.6} />
    ))}
  </Svg>
));

// Convert screen coords → grid (col, row) given current WebView viewport
function screenToGrid(pageX, pageY, bodyX, bodyY, panX, panY, zoom) {
  const canvasX = (pageX - bodyX - panX) / zoom;
  const canvasY = (pageY - bodyY - panY) / zoom;
  const ix = canvasX - OFFSET_X;
  const iy = canvasY - OFFSET_Y - HH;
  const a  = ix / HW;
  const b  = iy / HH;
  return {
    col: Math.round((a + b) / 2),
    row: Math.round((b - a) / 2),
  };
}

// ─────────────────────────────────────────────────────────────────────────────

export default function VillageScreen({ visible, onClose, amounts, grid }) {
  const { tileTypes, structures, placeTile, placeFree, removeStructure, moveStructure, structureCounts } = grid;

  // ── Drawer ────────────────────────────────────────────────────────────────
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedStructure, setSelected] = useState(null);
  const slideAnim = useRef(new Animated.Value(DRAWER_W)).current;

  const openDrawer = useCallback(() => {
    setDrawerOpen(true);
    Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, bounciness: 5 }).start();
  }, [slideAnim]);

  const closeDrawer = useCallback(() => {
    Animated.timing(slideAnim, { toValue: DRAWER_W, duration: 180, useNativeDriver: true })
      .start(() => setDrawerOpen(false));
  }, [slideAnim]);

  const toggleDrawer = useCallback(() => (drawerOpen ? closeDrawer() : openDrawer()), [drawerOpen, openDrawer, closeDrawer]);

  // ── Drag state ────────────────────────────────────────────────────────────
  const gridCanvasRef  = useRef(null);
  const bodyRef        = useRef(null);
  const bodyLayout     = useRef({ x: 0, y: 0 });
  const viewport       = useRef({ panX: 0, panY: 0, zoom: 1 });
  const draggingIdRef  = useRef(null);
  const lastHlKey      = useRef('');
  const ghostPos       = useRef(new Animated.ValueXY({ x: -200, y: -200 })).current;
  const [draggingStructure, setDraggingStructure] = useState(null);
  const [pickedUpStructure, setPickedUp]          = useState(null);
  const pickedUpFromRef = useRef(null); // {row, col} of original position

  const measureBody = useCallback(() => {
    bodyRef.current?.measureInWindow((x, y) => {
      if (x !== 0 || y !== 0) bodyLayout.current = { x, y };
    });
  }, []);

  const handleBodyLayout = useCallback(() => { measureBody(); }, [measureBody]);

  const handleViewportChange = useCallback(({ panX, panY, zoom }) => {
    viewport.current = { panX, panY, zoom };
  }, []);

  // ── Grid highlight helper ─────────────────────────────────────────────────
  const updateHighlight = useCallback((pageX, pageY) => {
    const { x: bx, y: by } = bodyLayout.current;
    const { panX, panY, zoom } = viewport.current;
    const { col, row } = screenToGrid(pageX, pageY, bx, by, panX, panY, zoom);
    const key = `${row},${col}`;
    if (key === lastHlKey.current) return;
    lastHlKey.current = key;
    if (row >= 0 && row < ROWS && col >= 0 && col < COLS) {
      gridCanvasRef.current?.setHighlight(row, col);
    } else {
      gridCanvasRef.current?.setHighlight(null, null);
    }
  }, []);

  // ── Drag callbacks (passed to StructurePicker) ────────────────────────────
  const handleDragStart = useCallback((structureId, pageX, pageY) => {
    // Return any picked-up structure to its original spot before starting a new drag
    if (pickedUpStructure && pickedUpFromRef.current) {
      placeFree(pickedUpFromRef.current.row, pickedUpFromRef.current.col, pickedUpStructure);
      pickedUpFromRef.current = null;
      setPickedUp(null);
    }
    draggingIdRef.current = structureId;
    setDraggingStructure(structureId);
    ghostPos.setValue({ x: pageX - 25, y: pageY - 50 });
    closeDrawer();
  }, [ghostPos, closeDrawer, pickedUpStructure, placeFree]);

  const handleDragMove = useCallback((pageX, pageY) => {
    ghostPos.setValue({ x: pageX - 25, y: pageY - 50 });
    updateHighlight(pageX, pageY);
  }, [ghostPos, updateHighlight]);

  const handleDragEnd = useCallback((pageX, pageY) => {
    const structId = draggingIdRef.current;
    let row = -1, col = -1;

    // Primary: use the last highlighted tile tracked during drag
    if (lastHlKey.current) {
      const parts = lastHlKey.current.split(',');
      row = parseInt(parts[0], 10);
      col = parseInt(parts[1], 10);
    }
    // Fallback: recompute from screen coords
    if ((row < 0 || row >= ROWS || col < 0 || col >= COLS) &&
        (bodyLayout.current.x !== 0 || bodyLayout.current.y !== 0)) {
      const { x: bx, y: by } = bodyLayout.current;
      const { panX, panY, zoom } = viewport.current;
      const res = screenToGrid(pageX, pageY, bx, by, panX, panY, zoom);
      row = res.row; col = res.col;
    }

    if (structId && row >= 0 && row < ROWS && col >= 0 && col < COLS) {
      placeTile(row, col, structId);
    }
    gridCanvasRef.current?.setHighlight(null, null);
    lastHlKey.current = '';
    draggingIdRef.current = null;
    setDraggingStructure(null);
    ghostPos.setValue({ x: -200, y: -200 });
  }, [ghostPos, placeTile]);

  // ── Tap-to-place / tap-to-move ────────────────────────────────────────────
  const handlePickerSelect = useCallback((structureId) => {
    // Cancel any in-progress move
    if (pickedUpStructure && pickedUpFromRef.current) {
      placeFree(pickedUpFromRef.current.row, pickedUpFromRef.current.col, pickedUpStructure);
      pickedUpFromRef.current = null;
      setPickedUp(null);
    }
    setSelected(structureId);
    closeDrawer();
  }, [closeDrawer, pickedUpStructure, placeFree]);

  const handleCancel = useCallback(() => {
    // Put structure back if it was picked up from the grid
    if (pickedUpStructure && pickedUpFromRef.current) {
      placeFree(pickedUpFromRef.current.row, pickedUpFromRef.current.col, pickedUpStructure);
      pickedUpFromRef.current = null;
    }
    setSelected(null);
    setPickedUp(null);
  }, [pickedUpStructure, placeFree]);

  // Long press on a placed structure → pick it up for moving
  const handleTileLongPress = useCallback((row, col) => {
    const existing = structures[row][col];
    if (!existing) return;
    // Return any currently held picked-up structure to its original spot
    if (pickedUpStructure && pickedUpFromRef.current) {
      placeFree(pickedUpFromRef.current.row, pickedUpFromRef.current.col, pickedUpStructure);
    }
    removeStructure(row, col);
    setPickedUp(existing);
    setSelected(null);
    pickedUpFromRef.current = { row, col };
  }, [structures, pickedUpStructure, placeFree, removeStructure]);

  const handleGridDrop = useCallback((fromRow, fromCol, toRow, toCol) => {
    moveStructure(fromRow, fromCol, toRow, toCol);
  }, [moveStructure]);

  const handleTileTap = useCallback((row, col) => {
    // Place a picked-up structure on the empty tile (free — already paid)
    if (pickedUpStructure) {
      const ok = placeFree(row, col, pickedUpStructure);
      if (ok) {
        setPickedUp(null);
        pickedUpFromRef.current = null;
      }
      return;
    }
    // Place a newly bought structure from the picker
    if (!selectedStructure) return;
    const ok = placeTile(row, col, selectedStructure);
    if (ok) setSelected(null);
  }, [selectedStructure, pickedUpStructure, placeTile, placeFree]);

  // ── Reset on close ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!visible) {
      slideAnim.setValue(DRAWER_W);
      setDrawerOpen(false);
      setSelected(null);
      setDraggingStructure(null);
      setPickedUp(null);
      draggingIdRef.current = null;
      pickedUpFromRef.current = null;
      ghostPos.setValue({ x: -200, y: -200 });
      lastHlKey.current = '';
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  // Re-measure body position after modal fade-in animation
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(measureBody, 200);
    return () => clearTimeout(t);
  }, [visible, measureBody]);

  // Tell WebView to show hover highlight when placing/moving a structure
  useEffect(() => {
    const placing = !!(selectedStructure || pickedUpStructure);
    gridCanvasRef.current?.setPlacingMode(placing);
  }, [selectedStructure, pickedUpStructure]);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>

        {/* Floating ghost image — positioned in full-screen overlay coordinates */}
        {draggingStructure && (
          <Animated.Image
            source={STRUCTURE_ASSETS[draggingStructure]}
            style={[styles.ghost, ghostPos.getLayout()]}
            resizeMode="contain"
            pointerEvents="none"
          />
        )}

        <View style={styles.modal}>
          <TechBackground />

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={styles.accentBar} />
              <View>
                <Text style={styles.titleSub}>SETTLEMENT · CLASS-IV</Text>
                <Text style={styles.title}>NOVA BASE</Text>
              </View>
            </View>
            <View style={styles.headerRight}>
              <TouchableOpacity
                onPress={toggleDrawer}
                style={[styles.iconBtn, drawerOpen && styles.iconBtnActive]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.iconBtnTxt}>⚙</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={onClose}
                style={styles.iconBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={[styles.iconBtnTxt, { fontSize: 11, color: '#3a7799' }]}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Body */}
          <View ref={bodyRef} style={styles.body} onLayout={handleBodyLayout}>
            <IsoGridCanvas
              ref={gridCanvasRef}
              tileTypes={tileTypes}
              structures={structures}
              onTileTap={handleTileTap}
              onGridDrop={handleGridDrop}
              onViewportChange={handleViewportChange}
            />

            {/* Drawer backdrop */}
            {drawerOpen && (
              <TouchableOpacity
                style={StyleSheet.absoluteFill}
                activeOpacity={1}
                onPress={closeDrawer}
              />
            )}

            {/* Slide-in structure picker */}
            <Animated.View
              style={[styles.drawer, { transform: [{ translateX: slideAnim }] }]}
              pointerEvents={drawerOpen ? 'box-none' : 'none'}
            >
              <StructurePicker
                onSelect={handlePickerSelect}
                amounts={amounts}
                structureCounts={structureCounts}
                onDragStart={handleDragStart}
                onDragMove={handleDragMove}
                onDragEnd={handleDragEnd}
              />
            </Animated.View>

            {/* Tap-to-place / tap-to-move indicator */}
            {(selectedStructure || pickedUpStructure) && !draggingStructure && (
              <View style={[styles.selectionBar, pickedUpStructure && styles.selectionBarMove]}>
                <Image
                  source={STRUCTURE_ASSETS[pickedUpStructure || selectedStructure]}
                  style={styles.selectionImg}
                  resizeMode="contain"
                />
                <Text style={styles.selectionTxt}>
                  {STRUCTURE_LABELS[pickedUpStructure || selectedStructure]}
                </Text>
                <Text style={styles.selectionHint}>
                  {pickedUpStructure ? '— Yeni kareye dokun' : '— Kareye dokun'}
                </Text>
                <TouchableOpacity onPress={handleCancel} style={styles.cancelBtn}>
                  <Text style={styles.cancelTxt}>✕</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,2,10,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modal: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#0033aa55',
    shadowColor: '#0055ff',
    shadowOpacity: 0.5,
    shadowRadius: 30,
    elevation: 30,
    width: '98%',
    height: '94%',
    overflow: 'hidden',
    backgroundColor: '#010c1e',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  titleRow:  { flexDirection: 'row', alignItems: 'center', gap: 8 },
  accentBar: { width: 3, height: 28, borderRadius: 2, backgroundColor: '#0077ff', shadowColor: '#0099ff', shadowOpacity: 1, shadowRadius: 8, elevation: 4 },
  titleSub:  { color: '#1a4d6e', fontSize: 8, letterSpacing: 2.5, fontWeight: '600', marginBottom: 1 },
  title:     { color: '#00c6ff', fontSize: 13, fontWeight: '800', letterSpacing: 4, textShadowColor: '#0088ff', textShadowRadius: 8 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconBtn: {
    width: 26, height: 26, borderRadius: 6, borderWidth: 1,
    borderColor: '#0044aa44', alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(4,15,36,0.7)',
  },
  iconBtnActive: { borderColor: '#0088ff', backgroundColor: 'rgba(7,30,58,0.9)', shadowColor: '#0088ff', shadowOpacity: 0.7, shadowRadius: 6, elevation: 4 },
  iconBtnTxt: { fontSize: 13, color: '#1e5577' },
  divider: { height: 1, backgroundColor: '#0033aa33' },
  body: { flex: 1, position: 'relative' },

  // Drawer
  drawer: {
    position: 'absolute', top: 0, bottom: 0, right: 0,
    width: DRAWER_W,
    backgroundColor: 'rgba(2,10,28,0.96)',
    borderLeftWidth: 1, borderLeftColor: '#0044ff33',
    shadowColor: '#001166', shadowOpacity: 0.9, shadowRadius: 14, elevation: 12,
  },

  // Selection bar (tap-to-place fallback)
  selectionBar: {
    position: 'absolute',
    bottom: 14,
    left: 16,
    right: 16,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0,8,24,0.90)',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#00ffcc55',
    paddingHorizontal: 10,
    shadowColor: '#00ffcc',
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 10,
  },
  selectionBarMove: { borderColor: '#ffaa0055', shadowColor: '#ffaa00' },
  selectionImg:  { width: 30, height: 30 },
  selectionTxt:  { color: '#00ffcc', fontSize: 12, fontWeight: '700' },
  selectionHint: { color: '#336655', fontSize: 11, flex: 1 },
  cancelBtn: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(255,40,40,0.15)',
    borderWidth: 1, borderColor: '#ff444466',
    alignItems: 'center', justifyContent: 'center',
  },
  cancelTxt: { color: '#ff6655', fontSize: 14, fontWeight: 'bold' },

  // Drag ghost
  ghost: {
    position: 'absolute',
    width: 50,
    height: 50,
    zIndex: 9999,
    opacity: 0.88,
    borderRadius: 8,
  },
});
