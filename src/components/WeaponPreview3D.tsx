import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildViewmodelWeapon } from '../engine/models';
import type { WeaponId } from '../game/types';

interface WeaponPreview3DProps {
  weaponId: WeaponId;
  skinId?: string | null;
  className?: string;
}

export const WeaponPreview3D: React.FC<WeaponPreview3DProps> = ({
  weaponId,
  skinId,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const weaponGroupRef = useRef<THREE.Group | null>(null);
  const pivotRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(200, container.clientWidth || 320);
    const height = Math.max(120, container.clientHeight || 180);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.85);
    const key = new THREE.DirectionalLight(0xfff1d6, 1.8);
    key.position.set(2.5, 3.2, 2.2);
    const rim = new THREE.DirectionalLight(0x60a5fa, 0.9);
    rim.position.set(-2.5, 1.5, -2.5);
    scene.add(hemi, key, rim);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.05, 20);
    camera.position.set(0, 0.14, 0.88);
    camera.lookAt(0, 0, 0);

    const pivot = new THREE.Group();
    scene.add(pivot);
    pivotRef.current = pivot;

    let frameId = 0;
    let disposed = false;
    let angle = -0.65;
    let lastTime = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      angle += dt * 0.72;
      pivot.rotation.y = angle;
      pivot.rotation.x = Math.sin(angle * 0.8) * 0.08 + 0.08;
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const ro = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = Math.max(160, container.clientWidth);
      const h = Math.max(100, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    tick();

    return () => {
      disposed = true;
      ro.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      pivotRef.current = null;
      weaponGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const pivot = pivotRef.current;
    if (!pivot) return;

    if (weaponGroupRef.current) {
      pivot.remove(weaponGroupRef.current);
      weaponGroupRef.current = null;
    }

    const { group } = buildViewmodelWeapon(weaponId, skinId, { includeArms: false });
    // Center bounding box cleanly inside showcase camera
    const box = new THREE.Box3().setFromObject(group);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    group.position.sub(center);
    const maxDim = Math.max(size.x, size.y, size.z, 0.2);
    const scale = 0.62 / maxDim;
    const wrapper = new THREE.Group();
    wrapper.scale.setScalar(scale);
    wrapper.rotation.y = Math.PI * 0.5;
    wrapper.add(group);
    pivot.add(wrapper);
    weaponGroupRef.current = wrapper;
  }, [weaponId, skinId]);

  return (
    <div
      ref={mountRef}
      className={`relative w-full h-full overflow-hidden rounded bg-[#0c1118] border border-white/10 ${className}`}
    />
  );
};
