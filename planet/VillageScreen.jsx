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

const PICKER_W = 164;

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

// ─────────────────────────────────────────────────────────────────────────────

export default function VillageScreen({ visible, onClose, amounts, grid }) {
  const { tileTypes, structures, placeTile, placeFree, removeStructure, moveStructure, structureCounts } = grid;

  // ── Picker panel ──────────────────────────────────────────────────────────
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedStructure, setSelected] = useState(null);
  const pickerAnim = useRef(new Animated.Value(PICKER_W)).current;

  const openPicker = useCallback(() => {
    setPickerOpen(true);
    Animated.spring(pickerAnim, { toValue: 0, useNativeDriver: true, bounciness: 5 }).start();
  }, [pickerAnim]);

  const closePicker = useCallback(() => {
    Animated.timing(pickerAnim, { toValue: PICKER_W, duration: 180, useNativeDriver: true })
      .start(() => setPickerOpen(false));
  }, [pickerAnim]);

  const togglePicker = useCallback(() => (pickerOpen ? closePicker() : openPicker()), [pickerOpen, openPicker, closePicker]);

  // ── Drag state ────────────────────────────────────────────────────────────
  const gridCanvasRef   = useRef(null);
  const bodyRef         = useRef(null);
  const bodyLayout      = useRef({ x: 0, y: 0 });
  const draggingIdRef   = useRef(null);
  const lastHlKey       = useRef('');
  const ghostPos        = useRef(new Animated.ValueXY({ x: -200, y: -200 })).current;
  const [draggingStructure, setDraggingStructure] = useState(null);
  const [pickedUpStructure, setPickedUp]          = useState(null);
  const pickedUpFromRef  = useRef(null);
  const pendingDropStruct = useRef(null);

  const measureBody = useCallback(() => {
    bodyRef.current?.measureInWindow((x, y) => {
      bodyLayout.current = { x, y };
    });
  }, []);

  const handleBodyLayout = useCallback(() => { measureBody(); }, [measureBody]);

  const handleViewportChange = useCallback(({ panX, panY, zoom }) => {
    // kept for future use; WebView manages its own accurate state
  }, []);

  // ── Grid highlight — delegate to WebView ──────────────────────────────────
  const updateHighlight = useCallback((pageX, pageY) => {
    const { x: bx, y: by } = bodyLayout.current;
    gridCanvasRef.current?.hlFromBodyPos(pageX - bx, pageY - by);
  }, []);

  // ── Drag callbacks (passed to StructurePicker) ────────────────────────────
  const handleDragStart = useCallback((structureId, pageX, pageY) => {
    if (pickedUpStructure && pickedUpFromRef.current) {
      placeFree(pickedUpFromRef.current.row, pickedUpFromRef.current.col, pickedUpStructure);
      pickedUpFromRef.current = null;
      setPickedUp(null);
    }
    draggingIdRef.current = structureId;
    setDraggingStructure(structureId);
    ghostPos.setValue({ x: pageX - 25, y: pageY - 50 });
    closePicker();
  }, [ghostPos, closePicker, pickedUpStructure, placeFree]);

  const handleDragMove = useCallback((pageX, pageY) => {
    ghostPos.setValue({ x: pageX - 25, y: pageY - 50 });
    updateHighlight(pageX, pageY);
  }, [ghostPos, updateHighlight]);

  const handleDragEnd = useCallback((pageX, pageY) => {
    const structId = draggingIdRef.current;
    pendingDropStruct.current = structId;
    draggingIdRef.current = null;
    const { x: bx, y: by } = bodyLayout.current;
    gridCanvasRef.current?.dropFromBodyPos(pageX - bx, pageY - by);
    gridCanvasRef.current?.setHighlight(null, null);
    lastHlKey.current = '';
    setDraggingStructure(null);
    ghostPos.setValue({ x: -200, y: -200 });
  }, [ghostPos]);

  // ── Tap-to-place / tap-to-move ────────────────────────────────────────────
  const handlePickerSelect = useCallback((structureId) => {
    if (pickedUpStructure && pickedUpFromRef.current) {
      placeFree(pickedUpFromRef.current.row, pickedUpFromRef.current.col, pickedUpStructure);
      pickedUpFromRef.current = null;
      setPickedUp(null);
    }
    setSelected(structureId);
    closePicker();
  }, [closePicker, pickedUpStructure, placeFree]);

  const handleCancel = useCallback(() => {
    if (pickedUpStructure && pickedUpFromRef.current) {
      placeFree(pickedUpFromRef.current.row, pickedUpFromRef.current.col, pickedUpStructure);
      pickedUpFromRef.current = null;
    }
    setSelected(null);
    setPickedUp(null);
  }, [pickedUpStructure, placeFree]);

  const handleGridDrop = useCallback((fromRow, fromCol, toRow, toCol) => {
    moveStructure(fromRow, fromCol, toRow, toCol);
  }, [moveStructure]);

  const handlePickerDrop = useCallback((row, col) => {
    const structId = pendingDropStruct.current;
    pendingDropStruct.current = null;
    if (!structId) return;
    placeTile(row, col, structId);
  }, [placeTile]);

  const handleTileTap = useCallback((row, col) => {
    if (pickedUpStructure) {
      const ok = placeFree(row, col, pickedUpStructure);
      if (ok) { setPickedUp(null); pickedUpFromRef.current = null; }
      return;
    }
    if (!selectedStructure) return;
    const ok = placeTile(row, col, selectedStructure);
    if (ok) setSelected(null);
  }, [selectedStructure, pickedUpStructure, placeTile, placeFree]);

  // ── Reset on close ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!visible) {
      pickerAnim.setValue(PICKER_W);
      setPickerOpen(false);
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
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { onClose(); return true; });
    return () => sub.remove();
  }, [visible, onClose]);

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(measureBody, 200);
    return () => clearTimeout(t);
  }, [visible, measureBody]);

  useEffect(() => {
    const placing = !!(selectedStructure || pickedUpStructure);
    gridCanvasRef.current?.setPlacingMode(placing);
  }, [selectedStructure, pickedUpStructure]);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onShow={measureBody}>
      <View style={styles.root}>
        <TechBackground />

        {/* IsoGrid — covers entire screen */}
        <View ref={bodyRef} style={StyleSheet.absoluteFill} onLayout={handleBodyLayout}>
          <IsoGridCanvas
            ref={gridCanvasRef}
            tileTypes={tileTypes}
            structures={structures}
            onTileTap={handleTileTap}
            onGridDrop={handleGridDrop}
            onViewportChange={handleViewportChange}
            onPickerDrop={handlePickerDrop}
          />
        </View>

        {/* Selection bar (tap-to-place indicator) */}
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

        {/* Top bar overlay */}
        <View style={styles.topBar} pointerEvents="box-none">
          <View pointerEvents="none">
            <Text style={styles.titleSub}>SETTLEMENT · CLASS-IV</Text>
            <Text style={styles.title}>NOVA BASE</Text>
          </View>
          <View style={styles.topRight}>
            <TouchableOpacity
              onPress={togglePicker}
              style={[styles.iconBtn, pickerOpen && styles.iconBtnActive]}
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

        {/* Picker backdrop — dismisses panel on outside tap */}
        {pickerOpen && (
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={closePicker}
          />
        )}

        {/* Slide-in structure picker panel */}
        <Animated.View
          style={[styles.pickerPanel, { transform: [{ translateX: pickerAnim }] }]}
          pointerEvents={pickerOpen ? 'box-none' : 'none'}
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

        {/* Drag ghost image — must be last (highest layer) */}
        {draggingStructure && (
          <Animated.Image
            source={STRUCTURE_ASSETS[draggingStructure]}
            style={[styles.ghost, ghostPos.getLayout()]}
            resizeMode="contain"
            pointerEvents="none"
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#010c1e',
  },

  // Top overlay bar
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  topRight:  { flexDirection: 'row', alignItems: 'center', gap: 6 },
  titleSub:  { color: '#1a4d6e', fontSize: 8, letterSpacing: 2.5, fontWeight: '600', marginBottom: 1 },
  title:     { color: '#00c6ff', fontSize: 13, fontWeight: '800', letterSpacing: 4, textShadowColor: '#0088ff', textShadowRadius: 8 },
  iconBtn: {
    width: 28, height: 28, borderRadius: 7, borderWidth: 1,
    borderColor: '#0044aa44', alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(4,15,36,0.82)',
  },
  iconBtnActive: {
    borderColor: '#0088ff',
    backgroundColor: 'rgba(7,30,58,0.95)',
    shadowColor: '#0088ff', shadowOpacity: 0.7, shadowRadius: 6, elevation: 4,
  },
  iconBtnTxt: { fontSize: 13, color: '#1e5577' },

  // Slide-in picker panel
  pickerPanel: {
    position: 'absolute', top: 0, bottom: 0, right: 0,
    width: PICKER_W,
    backgroundColor: 'rgba(2,10,28,0.97)',
    borderLeftWidth: 1, borderLeftColor: '#0044ff33',
    shadowColor: '#001166', shadowOpacity: 0.9, shadowRadius: 14, elevation: 14,
  },

  // Selection bar
  selectionBar: {
    position: 'absolute',
    bottom: 14,
    left: 16,
    right: 16,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0,8,24,0.92)',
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
    opacity: 0.88,
    borderRadius: 8,
  },
});
