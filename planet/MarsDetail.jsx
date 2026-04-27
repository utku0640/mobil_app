import React, { useState, useCallback, useRef } from 'react';
import {
  View, Image, Modal, TouchableOpacity, Text,
  StyleSheet, Dimensions, ScrollView, Pressable, Animated,
} from 'react-native';

const { width: W, height: H } = Dimensions.get('window');

const TOOLBAR_H = 88;

const STRUCTURES = [
  { id: 'oil_well',     name: 'Maden Ocağı',    image: require('../assets/structures/oil_well.png') },
  { id: 'refinery',     name: 'Rafineri',        image: require('../assets/structures/refinery.png') },
  { id: 'thermal',      name: 'Termik Santral',  image: require('../assets/structures/thermal.png') },
  { id: 'wind_turbine', name: 'Rüzgar Türbini',  image: require('../assets/structures/wind_turbine.png') },
  { id: 'dam',          name: 'Depo',            image: require('../assets/structures/dam.png') },
];

// Mars yüzeyi slot konumları — harita üzerinde oran olarak (0-1)
const SLOTS = [
  // Olympus Mons bölgesi (kuzey batı)
  { id: 'om1', cx: 0.12, cy: 0.22 },
  { id: 'om2', cx: 0.18, cy: 0.34 },
  // Tharsis platosu
  { id: 'th1', cx: 0.26, cy: 0.28 },
  { id: 'th2', cx: 0.30, cy: 0.44 },
  { id: 'th3', cx: 0.22, cy: 0.50 },
  // Valles Marineris (orta uzun kanyon)
  { id: 'vm1', cx: 0.40, cy: 0.48 },
  { id: 'vm2', cx: 0.50, cy: 0.46 },
  { id: 'vm3', cx: 0.60, cy: 0.50 },
  // Elysium bölgesi (kuzey doğu)
  { id: 'el1', cx: 0.68, cy: 0.24 },
  { id: 'el2', cx: 0.74, cy: 0.36 },
  // Hellas Planitia (büyük krater, güney)
  { id: 'hp1', cx: 0.70, cy: 0.68 },
  { id: 'hp2', cx: 0.76, cy: 0.78 },
  // Güney kutup bölgesi
  { id: 'sp1', cx: 0.46, cy: 0.80 },
  { id: 'sp2', cx: 0.54, cy: 0.86 },
  // Kuzey ova
  { id: 'np1', cx: 0.38, cy: 0.16 },
  { id: 'np2', cx: 0.56, cy: 0.14 },
];

const SLOT_SIZE = 34;

export default function MarsDetail({ visible, onClose }) {
  const [selected, setSelected] = useState(null);
  const [placed, setPlaced] = useState({});
  const [toolbarOpen, setToolbarOpen] = useState(false);
  const toolbarAnim = useRef(new Animated.Value(TOOLBAR_H)).current;

  const openToolbar = useCallback(() => {
    setToolbarOpen(true);
    Animated.spring(toolbarAnim, { toValue: 0, useNativeDriver: true, bounciness: 5 }).start();
  }, [toolbarAnim]);

  const closeToolbar = useCallback(() => {
    Animated.timing(toolbarAnim, { toValue: TOOLBAR_H, duration: 180, useNativeDriver: true })
      .start(() => setToolbarOpen(false));
  }, [toolbarAnim]);

  const toggleToolbar = useCallback(
    () => (toolbarOpen ? closeToolbar() : openToolbar()),
    [toolbarOpen, openToolbar, closeToolbar],
  );

  const handleSlotPress = useCallback((slotId) => {
    if (selected) {
      setPlaced(prev => {
        if (prev[slotId] === selected) {
          const next = { ...prev };
          delete next[slotId];
          return next;
        }
        return { ...prev, [slotId]: selected };
      });
    } else if (placed[slotId]) {
      setPlaced(prev => {
        const next = { ...prev };
        delete next[slotId];
        return next;
      });
    }
  }, [selected, placed]);

  const toggleStructure = useCallback((id) => {
    setSelected(prev => (prev === id ? null : id));
  }, []);

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent>
      <View style={styles.container}>

        {/* Harita arka planı — tam ekran */}
        <Image
          source={require('../assets/mars_harita.png')}
          style={styles.map}
          resizeMode="stretch"
        />

        {/* Yarı saydam üst örtü */}
        <View style={styles.mapOverlay} pointerEvents="none" />

        {/* Yapı slotları */}
        {SLOTS.map(slot => {
          const structId = placed[slot.id];
          const structData = structId ? STRUCTURES.find(s => s.id === structId) : null;
          const isHighlighted = selected && !structId;
          return (
            <Pressable
              key={slot.id}
              onPress={() => handleSlotPress(slot.id)}
              style={[
                styles.slot,
                {
                  left: slot.cx * W - SLOT_SIZE / 2,
                  top:  slot.cy * H - SLOT_SIZE / 2,
                },
                isHighlighted && styles.slotHighlight,
                structId && styles.slotFilled,
              ]}
            >
              {structData ? (
                <Image source={structData.image} style={styles.slotImg} resizeMode="contain" />
              ) : (
                <Text style={styles.slotPlus}>+</Text>
              )}
            </Pressable>
          );
        })}

        {/* Kapat butonu */}
        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <Text style={styles.closeTxt}>✕</Text>
        </TouchableOpacity>

        {/* Yapı Seç toggle butonu */}
        <TouchableOpacity
          style={[styles.fabBtn, toolbarOpen && styles.fabBtnActive]}
          onPress={toggleToolbar}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.fabTxt}>🏗</Text>
        </TouchableOpacity>

        {/* Kaydırmalı yapı seçici panel */}
        <Animated.View
          style={[styles.toolbar, { transform: [{ translateY: toolbarAnim }] }]}
          pointerEvents={toolbarOpen ? 'box-none' : 'none'}
        >
          <Text style={styles.toolbarLabel}>Yapı Seç</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.toolbarItems}
          >
            {STRUCTURES.map(s => (
              <TouchableOpacity
                key={s.id}
                onPress={() => toggleStructure(s.id)}
                style={[
                  styles.toolbarItem,
                  selected === s.id && styles.toolbarItemSelected,
                ]}
                activeOpacity={0.75}
              >
                <Image source={s.image} style={styles.toolbarItemImg} resizeMode="contain" />
                <Text style={[
                  styles.toolbarItemName,
                  selected === s.id && styles.toolbarItemNameSelected,
                ]}>
                  {s.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          {selected && (
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setSelected(null)}>
              <Text style={styles.cancelTxt}>İptal</Text>
            </TouchableOpacity>
          )}
        </Animated.View>

      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a0800',
  },
  map: {
    position: 'absolute',
    width: W,
    height: H,
    top: 0,
    left: 0,
  },
  mapOverlay: {
    position: 'absolute',
    width: W,
    height: H,
    top: 0,
    left: 0,
    backgroundColor: 'rgba(20,4,0,0.22)',
  },
  slot: {
    position: 'absolute',
    width: SLOT_SIZE,
    height: SLOT_SIZE,
    borderRadius: SLOT_SIZE / 2,
    backgroundColor: 'rgba(0,0,0,0.50)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,160,80,0.40)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotHighlight: {
    borderColor: '#ff6633',
    backgroundColor: 'rgba(255,80,20,0.25)',
  },
  slotFilled: {
    borderColor: 'rgba(255,220,80,0.70)',
    backgroundColor: 'rgba(0,0,0,0.60)',
  },
  slotPlus: {
    color: 'rgba(255,160,80,0.70)',
    fontSize: 20,
    lineHeight: 24,
    marginTop: -2,
  },
  slotImg: {
    width: SLOT_SIZE - 6,
    height: SLOT_SIZE - 6,
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    left: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderWidth: 1,
    borderColor: '#ff663355',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  closeTxt: {
    color: '#ff8855',
    fontSize: 16,
    fontWeight: 'bold',
  },
  fabBtn: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(22,6,0,0.88)',
    borderWidth: 1.5,
    borderColor: '#ff663355',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#ff6633',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 30,
  },
  fabBtnActive: {
    borderColor: '#ff6633',
    backgroundColor: 'rgba(255,80,20,0.18)',
    shadowOpacity: 0.6,
  },
  fabTxt: { fontSize: 20 },
  toolbar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: TOOLBAR_H,
    backgroundColor: 'rgba(22,6,0,0.92)',
    borderTopWidth: 1,
    borderTopColor: '#ff663333',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 10,
    zIndex: 20,
  },
  toolbarLabel: {
    color: '#ff8855',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    minWidth: 44,
  },
  toolbarItems: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  toolbarItem: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 70,
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(255,100,40,0.08)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,120,60,0.20)',
  },
  toolbarItemSelected: {
    backgroundColor: 'rgba(255,80,20,0.20)',
    borderColor: '#ff6633',
  },
  toolbarItemImg: {
    width: 38,
    height: 38,
  },
  toolbarItemName: {
    color: 'rgba(220,160,120,0.85)',
    fontSize: 8,
    textAlign: 'center',
    marginTop: 2,
  },
  toolbarItemNameSelected: {
    color: '#ff8855',
    fontWeight: '700',
  },
  cancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,60,60,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,80,80,0.50)',
  },
  cancelTxt: {
    color: '#ff6060',
    fontSize: 12,
    fontWeight: '600',
  },
});
