import React, { useState, useRef, useEffect } from 'react';
import {
  View, Pressable, StyleSheet,
  Dimensions, Animated, Easing,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Stop, Circle, Ellipse, G, ClipPath } from 'react-native-svg';
import VillageScreen from './VillageScreen';
import useVillageGrid from './village/useVillageGrid';

const { width: W, height: H } = Dimensions.get('window');
const SIZE = 220;
const LEFT = Math.max(0, W * 0.28 - SIZE / 2);
const R = SIZE / 2;

function EarthSVG() {
  return (
    <Svg width={SIZE} height={SIZE}>
      <Defs>
        <RadialGradient id="eAtmo" cx="50%" cy="50%" r="50%">
          <Stop offset="60%" stopColor="#3080d0" stopOpacity="0" />
          <Stop offset="100%" stopColor="#3080d0" stopOpacity="0.7" />
        </RadialGradient>
        <RadialGradient id="eSurface" cx="34%" cy="28%" r="72%">
          <Stop offset="0%"   stopColor="#90d8ff" stopOpacity="1" />
          <Stop offset="38%"  stopColor="#1a6ab0" stopOpacity="1" />
          <Stop offset="100%" stopColor="#040e28" stopOpacity="1" />
        </RadialGradient>
        <RadialGradient id="eShadow" cx="76%" cy="76%" r="58%">
          <Stop offset="0%"   stopColor="#000" stopOpacity="0.52" />
          <Stop offset="100%" stopColor="#000" stopOpacity="0" />
        </RadialGradient>
        <ClipPath id="eClip">
          <Circle cx={R} cy={R} r={R - 4} />
        </ClipPath>
      </Defs>

      <Circle cx={R} cy={R} r={R + 6} fill="url(#eAtmo)" />
      <Circle cx={R} cy={R} r={R - 4} fill="url(#eSurface)" />

      <G clipPath="url(#eClip)">
        <Ellipse cx={R - 0.06 * R} cy={R + 0.18 * R} rx={0.22 * R} ry={0.33 * R} fill="#2a8a26" opacity={0.72} />
        <Ellipse cx={R - 0.34 * R} cy={R - 0.04 * R} rx={0.19 * R} ry={0.30 * R} fill="#2a8a26" opacity={0.66} />
        <Ellipse cx={R + 0.24 * R} cy={R - 0.14 * R} rx={0.32 * R} ry={0.23 * R} fill="#338828" opacity={0.62} />
        <Ellipse cx={R + 0.32 * R} cy={R + 0.30 * R} rx={0.17 * R} ry={0.14 * R} fill="#2a8a26" opacity={0.58} />
        <Ellipse cx={R - 0.12 * R} cy={R - 0.34 * R} rx={0.14 * R} ry={0.10 * R} fill="#2a8a26" opacity={0.54} />
        <Ellipse cx={R - 0.18 * R} cy={R - 0.36 * R} rx={0.48 * R} ry={0.10 * R} fill="white" opacity={0.24} />
        <Ellipse cx={R + 0.22 * R} cy={R + 0.42 * R} rx={0.38 * R} ry={0.09 * R} fill="white" opacity={0.20} />
        <Ellipse cx={R} cy={R - 0.80 * R} rx={0.44 * R} ry={0.18 * R} fill="white" opacity={0.82} />
        <Ellipse cx={R} cy={R + 0.83 * R} rx={0.34 * R} ry={0.14 * R} fill="white" opacity={0.64} />
      </G>

      <Circle cx={R} cy={R} r={R - 4} fill="url(#eShadow)" />
      <Circle cx={R} cy={R} r={R + 1} fill="none" stroke="rgba(80,160,255,0.55)" strokeWidth={3} />
      <Ellipse cx={R - 0.28 * R} cy={R - 0.32 * R} rx={0.24 * R} ry={0.18 * R} fill="white" opacity={0.20} />
    </Svg>
  );
}

export default function Planet({ amounts, spendOres }) {
  const insets = useSafeAreaInsets();
  const top = Math.max(0, (H - insets.top - insets.bottom) / 2 - SIZE / 2) + insets.top;

  const [visible, setVisible] = useState(false);
  const grid = useVillageGrid({ amounts, spendOres });
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.04, duration: 2500, useNativeDriver: true, easing: Easing.inOut(Easing.sin) }),
        Animated.timing(pulse, { toValue: 1,    duration: 2500, useNativeDriver: true, easing: Easing.inOut(Easing.sin) }),
      ])
    ).start();
  }, [pulse]);

  return (
    <>
      <Pressable
        style={[styles.container, { left: LEFT, top }]}
        onPress={() => setVisible(true)}
      >
        <Animated.View style={{ transform: [{ scale: pulse }] }}>
          <EarthSVG />
        </Animated.View>
      </Pressable>

      <VillageScreen
        visible={visible}
        onClose={() => setVisible(false)}
        amounts={amounts}
        spendOres={spendOres}
        grid={grid}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', width: SIZE, height: SIZE },
});