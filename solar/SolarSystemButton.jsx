import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import SolarSystemScreen from './SolarSystemScreen';

const iconHtml = `
<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=52,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { background:transparent; width:52px; height:52px; display:flex; align-items:center; justify-content:center; overflow:hidden; }
  .wrap { position:relative; width:52px; height:52px; display:flex; align-items:center; justify-content:center; }
  
  /* Güneş — geliştirilmiş gradient ve glow */
  .sun {
    position:absolute;
    width:12px;
    height:12px;
    background:radial-gradient(circle at 35% 30%, #ffffd0 0%, #FFE030 20%, #FFB800 40%, #FF8800 65%, #E03800 85%, #B01800 100%);
    border-radius:50%;
    box-shadow:
      0 0 3px #FFD020,
      0 0 8px #FFB000,
      0 0 16px rgba(255,180,0,0.6),
      0 0 24px rgba(255,120,0,0.3),
      inset -2px -2px 4px rgba(0,0,0,0.2);
  }
  
  /* Güneş corona pulse animasyonu */
  .sun-corona {
    position:absolute;
    width:18px;
    height:18px;
    top:50%;
    left:50%;
    transform:translate(-50%, -50%);
    border-radius:50%;
    background:radial-gradient(circle, rgba(255,180,0,0.4), rgba(255,120,0,0.1) 70%, transparent);
    animation: coronaPulse 3s ease-in-out infinite;
  }
  
  /* Yörüngeler — daha görünür */
  .o1 { position:absolute; width:20px; height:20px; border:1.5px solid rgba(255,255,255,0.32); border-radius:50%; animation:orb 2.2s linear infinite; }
  .o2 { position:absolute; width:30px; height:30px; border:1px solid rgba(255,255,255,0.24); border-radius:50%; animation:orb 4s linear infinite; }
  .o3 { position:absolute; width:42px; height:42px; border:1px solid rgba(255,255,255,0.18); border-radius:50%; animation:orb 7s linear infinite; }
  
  /* Gezegenler — canlı renkler */
  .p1 { position:absolute; top:-3px; left:calc(50% - 3px); width:6px; height:6px; background:#4aa0ff; border-radius:50%; box-shadow:0 0 3px #4aa0ff, 0 0 6px rgba(74,160,255,0.6); }
  .p2 { position:absolute; top:-4px; left:calc(50% - 4px); width:8px; height:8px; background:#d88855; border-radius:50%; box-shadow:0 0 4px #d88855, 0 0 8px rgba(216,136,85,0.5); }
  .p3 { position:absolute; top:-3.5px; left:calc(50% - 3.5px); width:7px; height:7px; background:#e8d060; border-radius:50%; box-shadow:0 0 3px #e8d060, 0 0 7px rgba(232,208,96,0.5); }
  
  @keyframes orb { from { transform:rotate(0deg); } to { transform:rotate(360deg); } }
  @keyframes coronaPulse {
    0%, 100% { box-shadow: 0 0 4px rgba(255,180,0,0.4), 0 0 8px rgba(255,120,0,0.1); }
    50% { box-shadow: 0 0 8px rgba(255,180,0,0.6), 0 0 12px rgba(255,120,0,0.3); }
  }
</style>
</head>
<body>
<div class="wrap">
  <div class="sun-corona"></div>
  <div class="sun"></div>
  <div class="o1"><div class="p1"></div></div>
  <div class="o2"><div class="p2"></div></div>
  <div class="o3"><div class="p3"></div></div>
</div>
</body>
</html>
`;

export default function SolarSystemButton({ amounts }) {
  const [visible, setVisible] = useState(false);

  return (
    <>
      <Pressable style={styles.button} onPress={() => setVisible(true)}>
        <View pointerEvents="none" style={styles.iconWrap}>
          <WebView
            source={{ html: iconHtml }}
            style={styles.icon}
            scrollEnabled={false}
            scalesPageToFit={false}
            backgroundColor="transparent"
          />
        </View>
        <Text style={styles.label}>Güneş Sistemi</Text>
      </Pressable>

      <SolarSystemScreen
        visible={visible}
        onClose={() => setVisible(false)}
        amounts={amounts}
      />
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    bottom: 18,
    right: 18,
    width: 108,
    alignItems: 'center',
    backgroundColor: 'rgba(2, 8, 21, 0.88)',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#00ffcc55',
    paddingBottom: 10,
    paddingTop: 4,
    shadowColor: '#00ffcc',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
  iconWrap: {
    width: 52,
    height: 52,
  },
  icon: {
    width: 52,
    height: 52,
    backgroundColor: 'transparent',
  },
  label: {
    color: '#00ffcc',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginTop: -2,
  },
});
