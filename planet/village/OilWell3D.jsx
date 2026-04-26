import React, { useMemo, useState, useEffect } from 'react';
import { StyleSheet, ScrollView } from 'react-native';
import { WebView } from 'react-native-webview';
import { Asset } from 'expo-asset';

const glbAsset = Asset.fromModule(
  require('../../assets/Meshy_AI_Industrial_Plant_with_0424190442_texture.glb')
);

export default function OilWell3D({ width = 120, height = 120, borderRadius = 0, style }) {
  const [glbUri, setGlbUri] = useState(null);

  useEffect(() => {
    glbAsset.downloadAsync().then(() => setGlbUri(glbAsset.uri));
  }, []);

  const baseUrl = useMemo(() => {
    if (!glbUri) return 'http://localhost';
    const m = glbUri.match(/^(https?:\/\/[^/]+)/);
    return m ? m[1] : 'http://localhost';
  }, [glbUri]);

  const html = useMemo(() => {
    if (!glbUri) return '<html><body style="background:transparent;margin:0"></body></html>';

    const safeUri = JSON.stringify(glbUri);
    return `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:100%;height:100%;background:transparent;overflow:hidden}
canvas{position:absolute;top:0;left:0}
#info{position:absolute;top:2px;left:2px;color:#0ff;font-size:8px;font-family:monospace;pointer-events:none;z-index:10}
</style>
<script type="importmap">
{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170/examples/jsm/"}}
</scr` + `ipt>
</head><body>
<div id="info"></div>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const info  = document.getElementById('info');
const KEY   = ${safeUri};
const CACHE = 'ow-glb-v1';

async function loadGlb() {
  if ('caches' in window) {
    try {
      const cache  = await caches.open(CACHE);
      const cached = await cache.match(KEY);
      if (cached) return cached.arrayBuffer();
    } catch(_) {}
  }

  const res = await fetch(KEY);
  if (!res.ok) throw new Error('HTTP ' + res.status);

  const total  = parseInt(res.headers.get('content-length') || '0');
  const reader = res.body.getReader();
  const chunks = [];
  let received = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    const mb = (received / 1048576).toFixed(1);
    info.textContent = total
      ? mb + ' / ' + (total / 1048576).toFixed(1) + ' MB'
      : mb + ' MB...';
  }

  const full = new Uint8Array(received);
  let off = 0;
  for (const c of chunks) { full.set(c, off); off += c.length; }

  if ('caches' in window) {
    try {
      const cache = await caches.open(CACHE);
      await cache.put(KEY, new Response(full.buffer, {
        headers: { 'Content-Type': 'model/gltf-binary' }
      }));
    } catch(_) {}
  }

  return full.buffer;
}

(async () => {
  try {
    const w = document.documentElement.clientWidth;
    const h = document.documentElement.clientHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(window.devicePixelRatio || 1);
    renderer.setSize(w, h);
    renderer.setClearColor(0x000000, 0);
    document.body.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const cam   = new THREE.PerspectiveCamera(40, w / h, 0.1, 1000);
    cam.position.set(2, 2.5, 4);
    cam.lookAt(0, 0.5, 0);
    scene.add(new THREE.AmbientLight(0xffffff, 1));
    const dl = new THREE.DirectionalLight(0xffeebb, 1.8);
    dl.position.set(5, 10, 5);
    scene.add(dl);

    const buf = await loadGlb();

    new GLTFLoader().parse(buf, '', gltf => {
      info.remove();
      const m   = gltf.scene;
      const box = new THREE.Box3().setFromObject(m);
      m.position.sub(box.getCenter(new THREE.Vector3()));
      m.position.x -= 0.1;
      m.position.y += 0.3;
      m.scale.setScalar(2.94 / box.getSize(new THREE.Vector3()).length());
      m.rotation.y = Math.PI * -17 / 180;
      scene.add(m);
      renderer.render(scene, cam);
    }, e => { info.textContent = 'err: ' + String(e).slice(0, 60); });

  } catch(e) { info.textContent = 'err: ' + String(e).slice(0, 80); }
})();
</scr` + `ipt>
</body></html>`;
  }, [glbUri]);

  return (
    // ScrollView wrapper clips the WebView on Android (overflow:hidden doesn't work on native views)
    <ScrollView
      scrollEnabled={false}
      style={{ width, height, borderRadius, overflow: 'hidden' }}
      contentContainerStyle={{ width, height }}
    >
      <WebView
        style={[{ width, height, backgroundColor: 'transparent', borderRadius }, style]}
        source={{ html, baseUrl }}
        originWhitelist={['*']}
        backgroundColor="transparent"
        scrollEnabled={false}
        scalesPageToFit={false}
        javaScriptEnabled
        domStorageEnabled
        mixedContentMode="always"
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wv: { backgroundColor: 'transparent' },
});
