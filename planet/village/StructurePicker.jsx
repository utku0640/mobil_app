import React, { useRef, useMemo } from 'react';
import { View, Text, Image, StyleSheet, ScrollView, TouchableOpacity, PanResponder } from 'react-native';
import { STRUCTURES, STRUCTURE_LABELS, STRUCTURE_COSTS, STRUCTURE_MAX } from './tileData';
import { ORES } from '../../ores/oreData';
import STRUCTURE_ASSETS from './structureAssets';

const ORE_EMOJI = Object.fromEntries(ORES.map(o => [o.id, o.emoji]));

const ITEMS = [
  { id: STRUCTURES.OIL_WELL,     label: STRUCTURE_LABELS.oil_well,     cost: STRUCTURE_COSTS.oil_well,     max: STRUCTURE_MAX.oil_well     },
  { id: STRUCTURES.WIND_TURBINE, label: STRUCTURE_LABELS.wind_turbine, cost: STRUCTURE_COSTS.wind_turbine, max: STRUCTURE_MAX.wind_turbine },
  { id: STRUCTURES.DAM,          label: STRUCTURE_LABELS.dam,          cost: STRUCTURE_COSTS.dam,          max: STRUCTURE_MAX.dam          },
  { id: STRUCTURES.REFINERY,     label: STRUCTURE_LABELS.refinery,     cost: STRUCTURE_COSTS.refinery,     max: STRUCTURE_MAX.refinery     },
  { id: STRUCTURES.THERMAL,      label: STRUCTURE_LABELS.thermal,      cost: STRUCTURE_COSTS.thermal,      max: STRUCTURE_MAX.thermal      },
];

function canAfford(amounts, cost) {
  return Object.entries(cost).every(([id, need]) => (amounts[id] || 0) >= need);
}

function PickerItem({ item, amounts, structureCounts, onSelect, onDragStart, onDragMove, onDragEnd }) {
  const affordable = canAfford(amounts, item.cost);
  const placed     = structureCounts[item.id] || 0;
  const atMax      = placed >= item.max;
  const available  = affordable && !atMax;

  const isDragging = useRef(false);

  // PanResponder only activates on horizontal movement → lets ScrollView scroll vertically
  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onStartShouldSetPanResponderCapture: () => false,
    onMoveShouldSetPanResponder: (e, gs) =>
      available && Math.abs(gs.dx) > Math.abs(gs.dy) && Math.abs(gs.dx) > 8,
    onMoveShouldSetPanResponderCapture: () => false,
    onPanResponderGrant: (e) => {
      isDragging.current = true;
      onDragStart?.(item.id, e.nativeEvent.pageX, e.nativeEvent.pageY);
    },
    onPanResponderMove: (e) => {
      onDragMove?.(e.nativeEvent.pageX, e.nativeEvent.pageY);
    },
    onPanResponderRelease: (e) => {
      if (isDragging.current) onDragEnd?.(e.nativeEvent.pageX, e.nativeEvent.pageY);
      isDragging.current = false;
    },
    onPanResponderTerminate: (e) => {
      if (isDragging.current) onDragEnd?.(e.nativeEvent.pageX, e.nativeEvent.pageY);
      isDragging.current = false;
    },
  }), [available, item.id, onDragStart, onDragMove, onDragEnd]);

  return (
    <View style={[styles.btn, !available && styles.btnLocked]} {...panResponder.panHandlers}>
      <TouchableOpacity
        style={styles.btnInner}
        onPress={() => available && onSelect?.(item.id)}
        activeOpacity={available ? 0.7 : 1}
      >
        <Image
          source={STRUCTURE_ASSETS[item.id]}
          style={[styles.thumbnail, !available && styles.dimImg]}
          resizeMode="contain"
        />
        <View style={{ flex: 1 }}>
          <View style={styles.labelRow}>
            <Text style={[styles.label, !available && styles.dimText]}>{item.label}</Text>
            <Text style={[styles.countBadge, atMax && styles.countBadgeMax]}>
              {placed}/{item.max}
            </Text>
          </View>
          <View style={styles.costRow}>
            {Object.entries(item.cost).map(([id, need]) => {
              const has = (amounts[id] || 0) >= need;
              return (
                <Text key={id} style={[styles.costItem, has ? styles.costMet : styles.costUnmet]}>
                  {ORE_EMOJI[id]} {need}
                </Text>
              );
            })}
          </View>
          {atMax && <Text style={styles.maxTxt}>Limit doldu</Text>}
        </View>
      </TouchableOpacity>
    </View>
  );
}

export default function StructurePicker({ onSelect, amounts = {}, structureCounts = {}, onDragStart, onDragMove, onDragEnd }) {
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.heading}>YAPI SEÇ</Text>
      <Text style={styles.hint}>Sürükle veya dokun → yerleştir</Text>
      {ITEMS.map(item => (
        <PickerItem
          key={item.id}
          item={item}
          amounts={amounts}
          structureCounts={structureCounts}
          onSelect={onSelect}
          onDragStart={onDragStart}
          onDragMove={onDragMove}
          onDragEnd={onDragEnd}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  container: {
    paddingVertical: 14,
    paddingHorizontal: 10,
    gap: 7,
  },
  heading: {
    color: '#00aaff',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 2,
    textAlign: 'center',
  },
  hint: {
    color: '#336699',
    fontSize: 9,
    textAlign: 'center',
    lineHeight: 13,
    marginBottom: 4,
  },
  btn: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#0044ff33',
    backgroundColor: '#050f24',
    overflow: 'hidden',
  },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  btnLocked:    { opacity: 0.55 },
  thumbnail:    { width: 36, height: 36, borderRadius: 6 },
  dimImg:       { opacity: 0.5 },
  labelRow:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label:        { color: '#4477aa', fontSize: 11, fontWeight: '600', flex: 1 },
  dimText:      { opacity: 0.5 },
  countBadge: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#00aaff',
    backgroundColor: '#001a33',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
    overflow: 'hidden',
  },
  countBadgeMax: { color: '#ff4444', backgroundColor: '#1a0000' },
  costRow:  { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 3 },
  costItem: { fontSize: 9, fontWeight: '600' },
  costMet:   { color: '#44cc66' },
  costUnmet: { color: '#cc4444' },
  maxTxt:    { color: '#ff6644', fontSize: 9, marginTop: 2, fontStyle: 'italic' },
});
