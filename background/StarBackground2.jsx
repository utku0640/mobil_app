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
      background: #020815;
      width: 100vw; height: 100vh;
      overflow: hidden;
    }

    /* Fütüristik grid */
    .grid {
      position: absolute; inset: 0;
      background-image:
        linear-gradient(rgba(0,255,255,0.04) 1px, transparent 1px),
        linear-gradient(90deg, rgba(0,255,255,0.04) 1px, transparent 1px);
      background-size: 50px 50px;
      animation: gridShift 20s linear infinite;
    }
    @keyframes gridShift {
      from { background-position: 0 0; }
      to   { background-position: 50px 50px; }
    }

    /* Tarama çizgisi */
    .scanline {
      position: absolute; left: 0; width: 100%; height: 3px;
      background: linear-gradient(90deg, transparent 0%, rgba(0,255,200,0.5) 50%, transparent 100%);
      animation: scan 8s linear infinite;
    }
    @keyframes scan {
      from { top: -3px; opacity: 0.8; }
      to   { top: 100vh; opacity: 0; }
    }

    /* Yıldızlar */
    .star {
      position: absolute; border-radius: 50%;
      animation: twinkle ease-in-out infinite;
    }
    @keyframes twinkle {
      0%,100% { opacity: 1; transform: scale(1); }
      50%     { opacity: 0.05; transform: scale(0.3); }
    }

    /* Kayan yıldız çizgisi */
    .streak {
      position: absolute;
      height: 1px;
      border-radius: 1px;
      animation: shoot linear infinite;
      opacity: 0;
    }
    @keyframes shoot {
      0%  { opacity: 0; transform: translateX(0) scaleX(0.2); }
      10% { opacity: 1; }
      80% { opacity: 0.8; }
      100%{ opacity: 0; transform: translateX(350px) scaleX(1); }
    }

    /* Nebula */
    .nebula {
      position: absolute; border-radius: 50%;
      filter: blur(55px); opacity: 0.07;
      animation: npulse ease-in-out infinite;
    }
    @keyframes npulse {
      0%,100% { transform: scale(1);   opacity: 0.07; }
      50%     { transform: scale(1.2); opacity: 0.14; }
    }

    /* Parçacık */
    .particle {
      position: absolute; border-radius: 50%;
      animation: pfloat linear infinite;
      opacity: 0;
    }
    @keyframes pfloat {
      0%  { opacity: 0; transform: translate(0,0) scale(1); }
      15% { opacity: 1; }
      85% { opacity: 0.7; }
      100%{ opacity: 0; transform: translate(var(--tx), var(--ty)) scale(0.3); }
    }

  </style>
</head>
<body>
<script>
  var W = window.innerWidth;
  var H = window.innerHeight;

  // Grid
  var grid = document.createElement('div');
  grid.className = 'grid';
  document.body.appendChild(grid);

  // Nebula
  [{c:'#2244ff',x:8,y:15,s:240,d:9},{c:'#ff2266',x:65,y:65,s:180,d:12},{c:'#00ffcc',x:55,y:5,s:160,d:7}].forEach(function(o){
    var n = document.createElement('div');
    n.className = 'nebula';
    n.style.background = o.c;
    n.style.width = o.s + 'px';
    n.style.height = o.s + 'px';
    n.style.left = o.x + '%';
    n.style.top = o.y + '%';
    n.style.animationDuration = o.d + 's';
    document.body.appendChild(n);
  });

  // Yıldızlar
  var sc = ['#fff','#cce8ff','#ffe8aa','#ffcccc','#ccffee','#eeddff'];
  for (var i = 0; i < 260; i++) {
    var s = document.createElement('div');
    s.className = 'star';
    var sz = Math.random() * 2.8 + 0.3;
    var c  = sc[Math.floor(Math.random() * sc.length)];
    s.style.width  = sz + 'px';
    s.style.height = sz + 'px';
    s.style.left   = Math.random() * 100 + '%';
    s.style.top    = Math.random() * 100 + '%';
    s.style.background = c;
    s.style.boxShadow  = '0 0 ' + (sz * 3) + 'px ' + c;
    s.style.animationDuration = (Math.random() * 2 + 0.6) + 's';
    s.style.animationDelay    = (Math.random() * 4) + 's';
    document.body.appendChild(s);
  }

  // Kayan yıldız çizgileri
  function spawnStreak() {
    var el = document.createElement('div');
    el.className = 'streak';
    var w   = Math.random() * 80 + 30;
    var dur = Math.random() * 2 + 1;
    el.style.width    = w + 'px';
    el.style.top      = Math.random() * 100 + '%';
    el.style.left     = (Math.random() * 70) + '%';
    el.style.background = 'linear-gradient(90deg, transparent, rgba(255,255,255,0.9))';
    el.style.animationDuration = dur + 's';
    el.style.animationDelay   = '0s';
    document.body.appendChild(el);
    setTimeout(function(){ el.remove(); }, dur * 1000 + 500);
  }
  for (var k = 0; k < 5; k++) setTimeout(spawnStreak, Math.random() * 4000);
  setInterval(spawnStreak, 1800);

  // Tarama çizgisi
  var scan = document.createElement('div');
  scan.className = 'scanline';
  scan.style.animationDuration = '8s';
  document.body.appendChild(scan);

  // Parçacıklar
  function spawnParticle() {
    var p = document.createElement('div');
    p.className = 'particle';
    var ang = Math.random() * Math.PI * 2;
    var dist = 200 + Math.random() * 500;
    p.style.setProperty('--tx', Math.cos(ang) * dist + 'px');
    p.style.setProperty('--ty', Math.sin(ang) * dist + 'px');
    var sz  = Math.random() * 1.8 + 0.4;
    var dur = Math.random() * 3 + 1.5;
    p.style.width  = sz + 'px';
    p.style.height = sz + 'px';
    p.style.left   = (35 + Math.random() * 30) + '%';
    p.style.top    = (25 + Math.random() * 50) + '%';
    p.style.background = '#ffffff';
    p.style.animationDuration = dur + 's';
    document.body.appendChild(p);
    setTimeout(function(){ p.remove(); }, dur * 1100);
  }
  for (var j = 0; j < 12; j++) setTimeout(spawnParticle, Math.random() * 3000);
  setInterval(spawnParticle, 350);
</script>
</body>
</html>
`;

export default function StarBackground2() {
  return (
    <WebView
      source={{ html }}
      style={StyleSheet.absoluteFill}
      scrollEnabled={false}
      pointerEvents="none"
    />
  );
}
