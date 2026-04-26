import React, { useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View, Text, Modal, StyleSheet, Animated, Easing,
  Dimensions, ScrollView, TouchableOpacity,
} from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { ORES } from '../ores/oreData';

const { width: W, height: H } = Dimensions.get('window');

// Statik yıldızlar - sadece bir kez oluşturulacak
const STARS = Array.from({ length: 150 }, (_, i) => ({
  key: i,
  x: ((i * 7919) % 1000) / 1000 * W,
  y: ((i * 6271) % 1000) / 1000 * H,
  r: ((i * 3) % 15) / 10 + 0.3,
  opacity: ((i * 7) % 10) / 10 * 0.7 + 0.2,
}));

// Yıldızlar background component
const StarBackground = React.memo(() => (
  <View style={StyleSheet.absoluteFill}>
    {STARS.map(star => (
      <View
        key={star.key}
        style={[
          styles.star,
          {
            left: star.x,
            top: star.y,
            width: star.r * 2,
            height: star.r * 2,
            borderRadius: star.r,
            opacity: star.opacity,
          },
        ]}
      />
    ))}
    <View style={styles.bgOverlay} />
  </View>
));

// Ores listesi component
const OresList = React.memo(({ amounts }) => {
  const oresList = useMemo(
    () =>
      ORES.map(ore => (
        <View key={ore.id} style={styles.oreItem}>
          <Text style={styles.oreItemEmoji}>{ore.emoji}</Text>
          <View style={styles.oreItemContent}>
            <Text style={styles.oreItemName}>{ore.name}</Text>
            <View style={styles.oreItemBar}>
              <View
                style={[
                  styles.oreItemBarFill,
                  {
                    width:
                      Math.min(100, (amounts[ore.id] / 200) * 100) + '%',
                  },
                ]}
              />
            </View>
          </View>
          <Text style={styles.oreItemAmount}>{amounts[ore.id]}</Text>
        </View>
      )),
    [amounts]
  );

  return (
    <ScrollView
      contentContainerStyle={styles.oresList}
      showsVerticalScrollIndicator={false}
      scrollEnabled={ORES.length > 6}
    >
      {oresList}
    </ScrollView>
  );
});

// Gezegen SVG component
const PlanetSVG = React.memo(({ planet }) => (
  <Svg width={300} height={300}>
    <Defs>
      <RadialGradient id="planet" cx="35%" cy="30%" r="70%">
        <Stop offset="0%" stopColor={planet.highlight} stopOpacity="1" />
        <Stop offset="40%" stopColor={planet.color} stopOpacity="1" />
        <Stop offset="100%" stopColor={planet.shadow} stopOpacity="1" />
      </RadialGradient>
      <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
        <Stop offset="70%" stopColor={planet.atmo} stopOpacity="0" />
        <Stop offset="100%" stopColor={planet.atmo} stopOpacity="0.3" />
      </RadialGradient>
    </Defs>
    <Circle cx="150" cy="150" r="140" fill="url(#glow)" />
    <Circle cx="150" cy="150" r="120" fill="url(#planet)" />
  </Svg>
));

function PlanetDetailComponent({ planet, amounts, visible, onClose }) {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleAnim.setValue(0);
      opacityAnim.setValue(0);
    }
  }, [visible, scaleAnim, opacityAnim]);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
      <View style={styles.container}>
        {/* Uzay arkaplanı */}
        <StarBackground />

        {/* Kapatma butonu - sol üst */}
        <TouchableOpacity
          style={styles.closeBtn}
          onPress={handleClose}
          activeOpacity={0.7}
        >
          <Text style={styles.closeTxt}>✕</Text>
        </TouchableOpacity>

        {/* Gezegen - ortada */}
        <Animated.View
          style={[
            styles.planetWrapper,
            {
              transform: [{ scale: scaleAnim }],
              opacity: opacityAnim,
            },
          ]}
        >
          <PlanetSVG planet={planet} />
        </Animated.View>

        {/* Madenler paneli - sağ üst */}
        <Animated.View
          style={[
            styles.oresPanel,
            {
              opacity: opacityAnim,
              transform: [
                {
                  translateY: opacityAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-50, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.orePanelHeader}>
            <Text style={styles.orePanelTitle}>{planet.name}</Text>
            <Text style={styles.orePanelSubtitle}>Madenler</Text>
          </View>

          <OresList amounts={amounts} />
        </Animated.View>
      </View>
    </Modal>
  );
}

export default React.memo(PlanetDetailComponent);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000510',
    justifyContent: 'center',
    alignItems: 'center',
  },
  star: {
    position: 'absolute',
    backgroundColor: '#fff',
  },
  bgOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000510',
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderWidth: 1.5,
    borderColor: '#00ffcc77',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  closeTxt: {
    color: '#00ffcc',
    fontSize: 20,
    fontWeight: 'bold',
  },
  planetWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  oresPanel: {
    position: 'absolute',
    top: 20,
    right: 20,
    width: 280,
    maxHeight: H * 0.7,
    backgroundColor: 'rgba(8, 13, 30, 0.95)',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#00ffcc44',
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: '#00ffcc',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 20,
  },
  orePanelHeader: {
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#00ffcc22',
  },
  orePanelTitle: {
    color: '#00ffcc',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  orePanelSubtitle: {
    color: '#00ffcc',
    fontSize: 12,
    opacity: 0.6,
    marginTop: 2,
  },
  oresList: {
    gap: 8,
  },
  oreItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 255, 200, 0.05)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#00ffcc15',
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  oreItemEmoji: {
    fontSize: 18,
  },
  oreItemContent: {
    flex: 1,
  },
  oreItemName: {
    color: '#aaccff',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 3,
  },
  oreItemBar: {
    height: 3,
    backgroundColor: '#ffffff15',
    borderRadius: 1.5,
    overflow: 'hidden',
  },
  oreItemBarFill: {
    height: '100%',
    backgroundColor: '#00ffcc',
  },
  oreItemAmount: {
    color: '#FFE082',
    fontSize: 12,
    fontWeight: 'bold',
  },
});
