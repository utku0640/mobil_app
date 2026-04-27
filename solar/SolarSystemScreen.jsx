import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View, Text, Pressable, Modal, Animated, Easing,
  Dimensions, StyleSheet, TouchableOpacity, Image,
} from 'react-native';
import Svg, {
  Defs, RadialGradient, Stop, Circle, G,
  Ellipse, ClipPath, Path,
} from 'react-native-svg';
import { ORES } from '../ores/oreData';
import PlanetDetail from '../planet/PlanetDetail';
import EarthDetail from '../planet/EarthDetail';
import MarsDetail from '../planet/MarsDetail';

const { width: W, height: H } = Dimensions.get('window');

const PLANET_IMAGES = {
  mercury: require('../assets/gezegenler/merkür_.png'),
  venus:   require('../assets/gezegenler/venüs.png'),
  earth:   require('../assets/gezegenler/dünya_.png'),
  mars:    require('../assets/gezegenler/mars.png'),
  jupiter: require('../assets/gezegenler/jüpiter_.png'),
  saturn:  require('../assets/gezegenler/satürn.png'),
  uranus:  require('../assets/gezegenler/uranüs_.png'),
  neptune: require('../assets/gezegenler/neptün.png'),
};
const SC    = Math.min(W, H) / 375;
const SUN_X = W / 2;
const SUN_Y = H / 2;
const SUN_R = Math.round(30 * SC);
const TILT  = 0.42;
const DEPTH = 0.18;

const MAX_R  = Math.round(Math.min(W * 0.40, (H * 0.80) / (2 * TILT)));
const PSIZES = [12, 17, 18, 14, 29, 23, 20, 18];

function orb(base) { return Math.round(MAX_R * base / 172); }
function psz(i)    { return Math.round(PSIZES[i] * SC); }

function project(orbitR, angleDeg) {
  const a = angleDeg * (Math.PI / 180);
  const sinA = Math.sin(a);
  return {
    x:     SUN_X + orbitR * Math.cos(a),
    y:     SUN_Y + orbitR * sinA * TILT,
    depth: sinA,
    scale: 1 + sinA * DEPTH,
  };
}

const PLANETS = [
  {
    id: 'mercury', name: 'Merkür', emoji: '🪨',
    color: '#888888', highlight: '#e8e8e8', shadow: '#202020', atmo: '#aaaaaa',
    size: psz(0), orbitR: orb(50), period: 12000, startAngle: 20, ring: false,
  },
  {
    id: 'venus', name: 'Venüs', emoji: '🌕',
    color: '#d4a030', highlight: '#fff8b0', shadow: '#5a3800', atmo: '#e8b840',
    size: psz(1), orbitR: orb(68), period: 19000, startAngle: 80, ring: false, retrograde: true,
  },
  {
    id: 'earth', name: 'Dünya', emoji: '🌍',
    color: '#1a6ab0', highlight: '#90d8ff', shadow: '#040e28', atmo: '#3080d0',
    size: psz(2), orbitR: orb(86), period: 26000, startAngle: 150, ring: false,
  },
  {
    id: 'mars', name: 'Mars', emoji: '🔴',
    color: '#bb2c10', highlight: '#ff7040', shadow: '#400800', atmo: '#d84020',
    size: psz(3), orbitR: orb(104), period: 34000, startAngle: 220, ring: false,
  },
  {
    id: 'jupiter', name: 'Jüpiter', emoji: '🟠',
    color: '#c07040', highlight: '#ffe8a0', shadow: '#3a1000', atmo: '#d08050',
    size: psz(4), orbitR: orb(124), period: 44000, startAngle: 300, ring: false,
  },
  {
    id: 'saturn', name: 'Satürn', emoji: '🪐',
    color: '#c8a030', highlight: '#fff0a0', shadow: '#4a3200', atmo: '#d8b040',
    size: psz(5), orbitR: orb(144), period: 56000, startAngle: 50, ring: true,
  },
  {
    id: 'uranus', name: 'Uranüs', emoji: '🔵',
    color: '#30b0b0', highlight: '#b0ffff', shadow: '#041818', atmo: '#50d0d0',
    size: psz(6), orbitR: orb(160), period: 66000, startAngle: 130, ring: false,
  },
  {
    id: 'neptune', name: 'Neptün', emoji: '💙',
    color: '#1030a8', highlight: '#5070ff', shadow: '#020614', atmo: '#2040c0',
    size: psz(7), orbitR: orb(172), period: 76000, startAngle: 250, ring: false,
  },
];

function canvasOf(p) {
  return p.ring
    ? { w: Math.round(p.size * 2.55 + 20), h: p.size + 20 }
    : { w: p.size + 20, h: p.size + 20 };
}

const STARS = Array.from({ length: 130 }, (_, i) => ({
  key: i,
  left: ((i * 7919) % 1000) / 1000 * W,
  top:  ((i * 6271) % 1000) / 1000 * H,
  size: ((i * 3)    % 22)   / 10 + 0.4,
  opacity: ((i * 7) % 10)   / 10 * 0.6 + 0.3,
}));

// ─── Güneş SVG (statik, React.memo — performanslı) ───────────────────────────
// Işık demetleri: tabanda geniş, uçta ince üçgen şekli
const BEAMS = [
  { deg: 18,  len: 1.20, bw: 0.055, op: 0.28 },
  { deg: 54,  len: 0.88, bw: 0.042, op: 0.20 },
  { deg: 90,  len: 1.45, bw: 0.065, op: 0.32 },
  { deg: 126, len: 1.00, bw: 0.048, op: 0.22 },
  { deg: 162, len: 1.30, bw: 0.060, op: 0.30 },
  { deg: 198, len: 0.80, bw: 0.038, op: 0.18 },
  { deg: 234, len: 1.10, bw: 0.052, op: 0.26 },
  { deg: 270, len: 0.95, bw: 0.045, op: 0.21 },
  { deg: 306, len: 1.25, bw: 0.058, op: 0.29 },
  { deg: 342, len: 0.92, bw: 0.044, op: 0.20 },
];

const SUN_PAD  = SUN_R * 1.6;
const SUN_SIZE = Math.round((SUN_R + SUN_PAD) * 2);
const SUN_HALF = SUN_SIZE / 2;

const SunSVG = React.memo(function SunSVG({ r }) {
  const pad = r * 1.6;
  const size = (r + pad) * 2;
  const cx = size / 2;
  const cy = size / 2;

  // Üçgen ışık demetleri: tabanda geniş, uçta ince
  const beams = BEAMS.map(({ deg, len, bw, op }) => {
    const rad    = deg * Math.PI / 180;
    const perp   = rad + Math.PI / 2;
    const base   = r + 2;
    const tip    = r + r * len;
    const hw     = r * bw;
    const bx     = cx + Math.cos(rad) * base;
    const by     = cy + Math.sin(rad) * base;
    const tx     = cx + Math.cos(rad) * tip;
    const ty     = cy + Math.sin(rad) * tip;
    const p1x    = bx + Math.cos(perp) * hw;
    const p1y    = by + Math.sin(perp) * hw;
    const p2x    = bx - Math.cos(perp) * hw;
    const p2y    = by - Math.sin(perp) * hw;
    return { d: `M${p1x.toFixed(1)},${p1y.toFixed(1)} L${tx.toFixed(1)},${ty.toFixed(1)} L${p2x.toFixed(1)},${p2y.toFixed(1)} Z`, op };
  });

  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id="sCoronaOuter" cx="50%" cy="50%" r="50%">
          <Stop offset="20%" stopColor="#FF8800" stopOpacity="0" />
          <Stop offset="50%" stopColor="#FF5500" stopOpacity="0.18" />
          <Stop offset="78%" stopColor="#FF2200" stopOpacity="0.08" />
          <Stop offset="100%" stopColor="#FF0000" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="sCorona" cx="50%" cy="50%" r="50%">
          <Stop offset="30%" stopColor="#FF8000" stopOpacity="0" />
          <Stop offset="50%" stopColor="#FF6600" stopOpacity="0.28" />
          <Stop offset="70%" stopColor="#FF4400" stopOpacity="0.14" />
          <Stop offset="100%" stopColor="#FF0000" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="sChrom" cx="50%" cy="50%" r="50%">
          <Stop offset="84%" stopColor="#FF6644" stopOpacity="0.16" />
          <Stop offset="93%" stopColor="#FF5533" stopOpacity="0.52" />
          <Stop offset="100%" stopColor="#FF8800" stopOpacity="0.96" />
        </RadialGradient>
        <RadialGradient id="sPhoto" cx="36%" cy="30%" r="74%">
          <Stop offset="0%"   stopColor="#ffffff" stopOpacity="1" />
          <Stop offset="7%"   stopColor="#fffef0" stopOpacity="1" />
          <Stop offset="14%"  stopColor="#fff8c0" stopOpacity="1" />
          <Stop offset="26%"  stopColor="#FFE840" stopOpacity="1" />
          <Stop offset="46%"  stopColor="#FFBE00" stopOpacity="1" />
          <Stop offset="68%"  stopColor="#FF8200" stopOpacity="1" />
          <Stop offset="84%"  stopColor="#E54000" stopOpacity="1" />
          <Stop offset="100%" stopColor="#BC2000" stopOpacity="1" />
        </RadialGradient>
        <RadialGradient id="sLimb" cx="50%" cy="50%" r="50%">
          <Stop offset="42%" stopColor="#000" stopOpacity="0.04" />
          <Stop offset="68%" stopColor="#000" stopOpacity="0.22" />
          <Stop offset="88%" stopColor="#000" stopOpacity="0.50" />
          <Stop offset="100%" stopColor="#000" stopOpacity="0.64" />
        </RadialGradient>
        <ClipPath id="sSun">
          <Circle cx={cx} cy={cy} r={r} />
        </ClipPath>
      </Defs>

      {/* Dış korona */}
      <Circle cx={cx} cy={cy} r={r + pad * 0.88} fill="url(#sCoronaOuter)" />
      <Circle cx={cx} cy={cy} r={r + pad * 0.60} fill="url(#sCorona)" />

      {/* Işık demetleri — güneşin arkasında, chromosphere'in önünde */}
      {beams.map(({ d, op }, i) => (
        <Path key={i} d={d} fill={`rgba(255,230,140,${op})`} />
      ))}

      {/* Chromosphere halkası */}
      <Circle cx={cx} cy={cy} r={r + 5.5} fill="url(#sChrom)" />

      {/* Fotosfer */}
      <Circle cx={cx} cy={cy} r={r} fill="url(#sPhoto)" />

      {/* Limb kararması */}
      <Circle cx={cx} cy={cy} r={r} fill="url(#sLimb)" />

      {/* Granülasyon dokusu */}
      <G clipPath="url(#sSun)">
        {[
          [-0.30,-0.42, 1.8],[  0.12,-0.52, 1.4],[ 0.46,-0.28, 1.2],
          [ 0.52, 0.08, 1.6],[ 0.38, 0.44, 1.3],[ 0.02, 0.54, 1.5],
          [-0.38, 0.36, 1.7],[-0.52,-0.04, 1.2],[ 0.18,-0.18, 2.0],
          [-0.14, 0.20, 1.8],[ 0.30,-0.04, 1.4],[-0.06,-0.34, 1.6],
          [ 0.54,-0.12, 1.0],[-0.42, 0.52, 1.3],[ 0.22, 0.30, 1.5],
          [-0.28, 0.02, 1.1],[ 0.42, 0.22, 1.7],[-0.16,-0.56, 1.0],
          [ 0.04, 0.10, 2.2],[-0.46,-0.22, 1.4],[ 0.34,-0.38, 1.3],
          [-0.02, 0.40, 1.6],[ 0.58, 0.30, 0.9],[-0.38,-0.40, 1.5],
        ].map(([dx, dy, gs], i) => (
          <Ellipse key={i}
            cx={cx + r * dx} cy={cy + r * dy}
            rx={r * 0.068 * gs} ry={r * 0.048 * gs}
            fill="rgba(255,252,190,0.11)"
          />
        ))}
      </G>

      {/* Güneş lekesi grubu 1 — büyük aktif bölge */}
      <G clipPath="url(#sSun)">
        <Ellipse cx={cx+r*0.26} cy={cy-r*0.20} rx={r*0.19} ry={r*0.13} fill="rgba(0,0,0,0.22)" />
        <Ellipse cx={cx+r*0.26} cy={cy-r*0.20} rx={r*0.09} ry={r*0.065} fill="rgba(0,0,0,0.56)" />
        <Ellipse cx={cx+r*0.42} cy={cy-r*0.14} rx={r*0.08} ry={r*0.055} fill="rgba(0,0,0,0.20)" />
        <Ellipse cx={cx+r*0.42} cy={cy-r*0.14} rx={r*0.036} ry={r*0.025} fill="rgba(0,0,0,0.50)" />
        {/* Penumbra parlaklığı */}
        <Ellipse cx={cx+r*0.18} cy={cy-r*0.26} rx={r*0.08} ry={r*0.05} fill="rgba(255,220,100,0.12)" />
      </G>

      {/* Güneş lekesi grubu 2 */}
      <G clipPath="url(#sSun)">
        <Ellipse cx={cx-r*0.34} cy={cy+r*0.28} rx={r*0.15} ry={r*0.11} fill="rgba(0,0,0,0.22)" />
        <Ellipse cx={cx-r*0.34} cy={cy+r*0.28} rx={r*0.07} ry={r*0.05} fill="rgba(0,0,0,0.54)" />
        <Ellipse cx={cx-r*0.20} cy={cy+r*0.34} rx={r*0.065} ry={r*0.045} fill="rgba(0,0,0,0.18)" />
        <Ellipse cx={cx-r*0.20} cy={cy+r*0.34} rx={r*0.030} ry={r*0.021} fill="rgba(0,0,0,0.46)" />
      </G>

      {/* Güneş lekesi grubu 3 — küçük */}
      <G clipPath="url(#sSun)">
        <Ellipse cx={cx+r*0.06} cy={cy-r*0.40} rx={r*0.11} ry={r*0.08} fill="rgba(0,0,0,0.18)" />
        <Ellipse cx={cx+r*0.06} cy={cy-r*0.40} rx={r*0.050} ry={r*0.035} fill="rgba(0,0,0,0.48)" />
        <Ellipse cx={cx-r*0.07} cy={cy-r*0.48} rx={r*0.058} ry={r*0.040} fill="rgba(0,0,0,0.14)" />
      </G>

      {/* Güneş lekesi grubu 4 */}
      <G clipPath="url(#sSun)">
        <Ellipse cx={cx-r*0.22} cy={cy-r*0.08} rx={r*0.16} ry={r*0.11} fill="rgba(0,0,0,0.19)" />
        <Ellipse cx={cx-r*0.22} cy={cy-r*0.08} rx={r*0.076} ry={r*0.054} fill="rgba(0,0,0,0.54)" />
      </G>

      {/* Parlaklık vurgusu (specular highlight) */}
      <Ellipse cx={cx-r*0.23} cy={cy-r*0.32}
        rx={r*0.30} ry={r*0.21}
        fill="rgba(255,255,255,0.15)"
        clipPath="url(#sSun)"
      />
      <Ellipse cx={cx-r*0.10} cy={cy-r*0.46}
        rx={r*0.18} ry={r*0.12}
        fill="rgba(255,255,220,0.09)"
        clipPath="url(#sSun)"
      />
    </Svg>
  );
});

// ─── Gezegen PNG görüntüsü ────────────────────────────────────────────────────
const PlanetImage = React.memo(function PlanetImage({ planet }) {
  const cv = canvasOf(planet);
  return (
    <Image
      source={PLANET_IMAGES[planet.id]}
      style={{ width: cv.w, height: cv.h }}
      resizeMode="contain"
    />
  );
});

// Memoized statik katmanlar (her 33ms'de yeniden render olmasın)
const StarLayer = React.memo(function StarLayer() {
  return (
    <>
      {STARS.map(s => (
        <View key={s.key} style={{
          position: 'absolute', left: s.left, top: s.top,
          width: s.size, height: s.size, borderRadius: s.size,
          backgroundColor: '#fff', opacity: s.opacity,
        }} />
      ))}
    </>
  );
});

const OrbitRings = React.memo(function OrbitRings() {
  return (
    <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
      {PLANETS.map(p => (
        <Ellipse key={p.id + 'o'}
          cx={SUN_X} cy={SUN_Y}
          rx={p.orbitR} ry={p.orbitR * TILT}
          fill="none"
          stroke="rgba(255,255,255,0.09)"
          strokeWidth={1}
        />
      ))}
    </Svg>
  );
});

export default function SolarSystemScreen({ visible, onClose, amounts }) {
  const [time, setTime]           = useState(0);
  const [selectedPlanet, setSelectedPlanet] = useState(null);
  const startTime  = useRef(Date.now());
  const sunScale   = useRef(new Animated.Value(1)).current;
  const sunRotation = useRef(new Animated.Value(0)).current;

  const handleClosePlanet = useCallback(() => {
    setSelectedPlanet(null);
  }, []);

  useEffect(() => {
    const scaleAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(sunScale, { toValue: 1.10, duration: 2200, useNativeDriver: true, easing: Easing.inOut(Easing.sin) }),
        Animated.timing(sunScale, { toValue: 1,    duration: 2200, useNativeDriver: true, easing: Easing.inOut(Easing.sin) }),
      ])
    );
    const rotateAnim = Animated.loop(
      Animated.timing(sunRotation, { toValue: 360, duration: 130000, useNativeDriver: true, easing: Easing.linear })
    );
    scaleAnim.start();
    rotateAnim.start();
    return () => { scaleAnim.stop(); rotateAnim.stop(); };
  }, [sunScale, sunRotation]);

  useEffect(() => {
    if (!visible) { startTime.current = Date.now(); setTime(0); return; }
    const id = setInterval(() => setTime(Date.now() - startTime.current), 33);
    return () => clearInterval(id);
  }, [visible]);

  const planetNodes = useMemo(() => {
    return [...PLANETS]
      .map(planet => {
        const angleDeg = planet.startAngle + (time / planet.period) * 360 * (planet.retrograde ? -1 : 1);
        const pos = project(planet.orbitR, angleDeg);
        return { planet, pos };
      })
      .sort((a, b) => a.pos.depth - b.pos.depth)
      .map(({ planet, pos }) => {
        const cv     = canvasOf(planet);
        const scaled = pos.scale;
        const hw     = cv.w / 2 * scaled;
        const hh     = cv.h / 2 * scaled;
        return (
          <React.Fragment key={planet.id}>
            <Pressable
              onPress={() => setSelectedPlanet(planet)}
              hitSlop={16}
              style={{
                position: 'absolute',
                left: pos.x - hw,
                top:  pos.y - hh,
                transform: [{ scale: scaled }],
              }}
            >
              <PlanetImage planet={planet} />
            </Pressable>

            <View pointerEvents="none" style={{
              position: 'absolute',
              left: pos.x - 32,
              top:  pos.y + planet.size / 2 * scaled + 8,
              width: 64, alignItems: 'center',
            }}>
              <Text style={styles.planetLabel}>{planet.name}</Text>
            </View>
          </React.Fragment>
        );
      });
  }, [time]);

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent>
      <View style={styles.screen}>

        <StarLayer />

        <OrbitRings />

        {/* Arka derinlik sisi */}
        <View pointerEvents="none" style={{
          position: 'absolute', left: 0, right: 0, top: 0,
          height: H * 0.28,
          backgroundColor: 'rgba(0,0,20,0.28)',
        }} />

        {/* Güneş dış parlaklık — native pulse */}
        <Animated.View pointerEvents="none" style={{
          position: 'absolute',
          left: SUN_X - SUN_R * 2.8, top: SUN_Y - SUN_R * 2.8,
          width: SUN_R * 5.6, height: SUN_R * 5.6,
          borderRadius: SUN_R * 2.8,
          backgroundColor: 'rgba(255,140,0,0.11)',
          transform: [{ scale: sunScale }],
        }} />

        {/* Güneş SVG — detaylı, yavaşça dönen */}
        <Animated.View pointerEvents="none" style={{
          position: 'absolute',
          left: SUN_X - SUN_HALF,
          top:  SUN_Y - SUN_HALF,
          transform: [{
            rotate: sunRotation.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'] }),
          }],
        }}>
          <SunSVG r={SUN_R} />
        </Animated.View>

        {planetNodes}

        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <Text style={styles.closeTxt}>✕</Text>
        </TouchableOpacity>

        {selectedPlanet && selectedPlanet.id === 'earth' && (
          <EarthDetail
            visible={true}
            onClose={handleClosePlanet}
          />
        )}
        {selectedPlanet && selectedPlanet.id === 'mars' && (
          <MarsDetail
            visible={true}
            onClose={handleClosePlanet}
          />
        )}
        {selectedPlanet && selectedPlanet.id !== 'earth' && selectedPlanet.id !== 'mars' && (
          <PlanetDetail
            planet={selectedPlanet}
            amounts={amounts}
            visible={true}
            onClose={handleClosePlanet}
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#020815' },
  planetLabel: {
    color: 'rgba(255,255,255,0.38)',
    fontSize: Math.round(8 * SC),
    textAlign: 'center',
  },
  closeBtn: {
    position: 'absolute', top: 14, right: 16,
    width: 32, height: 32, borderRadius: 16,
    borderWidth: 1, borderColor: '#00ffcc55',
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  closeTxt: { color: '#00ffcc', fontSize: 14, fontWeight: 'bold' },
});
