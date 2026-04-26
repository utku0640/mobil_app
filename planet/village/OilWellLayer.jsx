import React, { forwardRef, useImperativeHandle, useRef, useCallback, useEffect } from 'react';
import { StyleSheet, PixelRatio } from 'react-native';
import { GLView } from 'expo-gl';
import { Renderer, loadAsync } from 'expo-three';
import { Asset } from 'expo-asset';
import * as THREE from 'three';

// Pre-register the asset with Metro (static require) but don't load yet
const GLB_MODULE = require('../../assets/Meshy_AI_Industrial_Plant_with_0424190442_texture.glb');

let _modelReadyResolve;
// IsoGrid subscribes to this to know when the model is ready
export const modelReady = new Promise(res => { _modelReadyResolve = res; });

function buildModel(gltf) {
  const model = gltf.scene.clone(true);
  const box   = new THREE.Box3().setFromObject(model);
  model.position.sub(box.getCenter(new THREE.Vector3()));
  model.position.x -= 0.1;
  model.position.y += 0.3;
  model.scale.setScalar(2.94 / box.getSize(new THREE.Vector3()).length());
  model.rotation.y = Math.PI * -17 / 180;
  return model;
}

const OilWellLayer = forwardRef(function OilWellLayer({ style }, ref) {
  const wellsRef    = useRef([]);
  const renderFnRef = useRef(null);
  const rafRef      = useRef(null);

  const schedule = useCallback(() => {
    if (!renderFnRef.current || rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      renderFnRef.current();
    });
  }, []);

  useImperativeHandle(ref, () => ({
    sendWells: (wells) => {
      wellsRef.current = wells;
      schedule();
    },
  }), [schedule]);

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  const onContextCreate = useCallback(async (gl) => {
    const renderer = new Renderer({ gl, alpha: true });
    renderer.setSize(gl.drawingBufferWidth, gl.drawingBufferHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.autoClear = false;

    const scene = new THREE.Scene();
    const cam   = new THREE.PerspectiveCamera(40, 1, 0.1, 1000);
    cam.position.set(2, 2.5, 4);
    cam.lookAt(0, 0.5, 0);
    scene.add(new THREE.AmbientLight(0xffffff, 1));
    const dl = new THREE.DirectionalLight(0xffeebb, 1.8);
    dl.position.set(5, 10, 5);
    scene.add(dl);

    try {
      await Asset.fromModule(GLB_MODULE).downloadAsync();
      const gltf = await loadAsync(GLB_MODULE);
      _modelReadyResolve(true);
      scene.add(buildModel(gltf));

      const dpr = PixelRatio.get();
      const cH  = gl.drawingBufferHeight;

      function renderAll() {
        renderer.clear();
        const wells = wellsRef.current;
        if (!wells.length) { gl.endFrameEXP(); return; }

        renderer.setScissorTest(true);
        for (const w of wells) {
          const px = Math.round(w.x * dpr);
          const ps = Math.round(w.size * dpr);
          const py = cH - Math.round((w.y + w.size) * dpr);
          if (ps < 4) continue;
          renderer.setScissor(px, py, ps, ps);
          renderer.setViewport(px, py, ps, ps);
          renderer.render(scene, cam);
        }
        renderer.setScissorTest(false);
        gl.endFrameEXP();
      }

      renderFnRef.current = renderAll;
      renderAll();
      schedule();
    } catch (e) {
      console.error('OilWellLayer GLB load error:', e);
      _modelReadyResolve(true); // unblock IsoGrid even on failure
    }
  }, [schedule]);

  return (
    <GLView
      style={[styles.gl, style]}
      onContextCreate={onContextCreate}
    />
  );
});

export default OilWellLayer;

const styles = StyleSheet.create({
  gl: { flex: 1, backgroundColor: 'transparent' },
});
