import React from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

const html = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      background: radial-gradient(ellipse at center, #0d1b3e 0%, #050510 70%);
      width: 100vw;
      height: 100vh;
      overflow: hidden;
    }

    .star {
      position: absolute;
      border-radius: 50%;
      animation: twinkle ease-in-out infinite;
    }

    @keyframes twinkle {
      0%, 100% { opacity: 1;   transform: scale(1); }
      50%       { opacity: 0.15; transform: scale(0.4); }
    }

    .drifter {
      position: absolute;
      border-radius: 50%;
      animation: drift linear infinite;
    }

    @keyframes drift {
      from { transform: translateX(-20px) translateY(0px); opacity: 0; }
      10%  { opacity: 1; }
      90%  { opacity: 0.8; }
      to   { transform: translateX(110vw) translateY(var(--dy)); opacity: 0; }
    }

    .nebula {
      position: absolute;
      border-radius: 50%;
      filter: blur(40px);
      opacity: 0.06;
      animation: pulse ease-in-out infinite;
    }

    @keyframes pulse {
      0%, 100% { transform: scale(1); opacity: 0.06; }
      50%       { transform: scale(1.2); opacity: 0.10; }
    }
  </style>
</head>
<body>
<script>
  const colors = ['#ffffff', '#ffe9b0', '#b0d4ff', '#ffd0d0', '#c8ffea'];

  // Nebula lekeleri
  const nebulaColors = ['#4466ff', '#ff6644', '#44ffcc'];
  nebulaColors.forEach((c, i) => {
    const n = document.createElement('div');
    n.className = 'nebula';
    n.style.background = c;
    n.style.width  = (180 + i * 60) + 'px';
    n.style.height = (180 + i * 60) + 'px';
    n.style.left   = (15 + i * 30) + '%';
    n.style.top    = (10 + i * 25) + '%';
    n.style.animationDuration = (8 + i * 3) + 's';
    n.style.animationDelay   = (i * 2) + 's';
    document.body.appendChild(n);
  });

  // Sabit parlayan yıldızlar
  for (let i = 0; i < 200; i++) {
    const s = document.createElement('div');
    s.className = 'star';
    const size  = Math.random() * 2.8 + 0.5;
    const color = colors[Math.floor(Math.random() * colors.length)];
    s.style.width    = size + 'px';
    s.style.height   = size + 'px';
    s.style.left     = Math.random() * 100 + '%';
    s.style.top      = Math.random() * 100 + '%';
    s.style.background = color;
    s.style.boxShadow  = '0 0 ' + (size * 2) + 'px ' + color;
    s.style.animationDuration = (Math.random() * 4 + 2) + 's';
    s.style.animationDelay   = (Math.random() * 6)     + 's';
    document.body.appendChild(s);
  }

  // Yavaşça süzülen (kayan yıldız) yıldızlar
  function spawnDrifter() {
    const s = document.createElement('div');
    s.className = 'drifter';
    const size  = Math.random() * 1.5 + 0.8;
    const color = colors[Math.floor(Math.random() * colors.length)];
    const dy    = (Math.random() * 60 - 30) + 'px';
    s.style.setProperty('--dy', dy);
    s.style.width    = size + 'px';
    s.style.height   = size + 'px';
    s.style.left     = '-20px';
    s.style.top      = Math.random() * 100 + '%';
    s.style.background = color;
    s.style.boxShadow  = '0 0 4px ' + color;
    const dur = Math.random() * 18 + 12;
    s.style.animationDuration = dur + 's';
    s.style.animationDelay   = '0s';
    document.body.appendChild(s);
    setTimeout(() => s.remove(), dur * 1000);
  }

  // İlk grup
  for (let i = 0; i < 8; i++) {
    setTimeout(spawnDrifter, Math.random() * 10000);
  }
  // Sürekli yeni kayan yıldız
  setInterval(spawnDrifter, 2500);
</script>
</body>
</html>
`;

export default function StarBackground() {
  return (
    <WebView
      source={{ html }}
      style={StyleSheet.absoluteFill}
      scrollEnabled={false}
      pointerEvents="none"
    />
  );
}
