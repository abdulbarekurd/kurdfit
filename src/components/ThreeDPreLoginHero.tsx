import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { useTr } from '../context/DialectContext';

function createKnurlTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    for (let i = -128; i < 256; i += 10) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 128);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + 128, 0);
      ctx.lineTo(i, 128);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const ThreeDPreLoginHero: React.FC = () => {
  const { tr } = useTr();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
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

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return;
    }

    const width = Math.max(280, container.clientWidth || 460);
    const height = Math.max(220, container.clientHeight || 280);

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 1.35, 6.2);
    camera.lookAt(0, 0.15, 0);

    // Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x67e8f9, 0x090d16, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(4, 6, 5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0002;
    }
    scene.add(keyLight);

    const rimLime = new THREE.PointLight(0xa3e635, 6.5, 16, 2);
    rimLime.position.set(-3.2, 1.8, 2.6);
    scene.add(rimLime);

    const rimCyan = new THREE.PointLight(0x22d3ee, 6.0, 16, 2);
    rimCyan.position.set(3.2, -0.5, 2.4);
    scene.add(rimCyan);

    // Textures & Shared Materials
    const knurlTex = createKnurlTexture();
    const disposables: Array<{ dispose: () => void }> = [knurlTex, envTarget];

    const matteObsidianMat = new THREE.MeshStandardMaterial({
      color: 0x0b1220,
      roughness: 0.72,
      metalness: 0.25,
    });
    const brushedSteelMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.28,
      metalness: 0.9,
      map: knurlTex,
    });
    const rubberPlateMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.82,
      metalness: 0.14,
    });
    const limeNeonMat = new THREE.MeshStandardMaterial({
      color: 0xa3e635,
      emissive: 0x65a30d,
      emissiveIntensity: 0.75,
      roughness: 0.22,
      metalness: 0.68,
    });
    const cyanNeonMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 0.72,
      roughness: 0.2,
      metalness: 0.72,
    });
    const emeraldCoreMat = new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      emissive: 0x047857,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.3,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });

    disposables.push(
      matteObsidianMat,
      brushedSteelMat,
      rubberPlateMat,
      limeNeonMat,
      cyanNeonMat,
      emeraldCoreMat
    );

    // Composite 3D Subject Group
    const heroRig = new THREE.Group();
    scene.add(heroRig);

    // 1. Sculpted Obsidian Podium + Glowing Inlay Ring (seated below barbell)
    const podiumGroup = new THREE.Group();
    podiumGroup.position.set(0, -1.38, 0);

    const baseGeo = new THREE.CylinderGeometry(1.75, 1.98, 0.26, 8);
    const baseMesh = new THREE.Mesh(baseGeo, matteObsidianMat);
    baseMesh.receiveShadow = !isSoftwareGl;
    podiumGroup.add(baseMesh);

    const upperDeckGeo = new THREE.CylinderGeometry(1.42, 1.65, 0.14, 8);
    const upperDeck = new THREE.Mesh(upperDeckGeo, matteObsidianMat);
    upperDeck.position.y = 0.2;
    upperDeck.receiveShadow = !isSoftwareGl;
    podiumGroup.add(upperDeck);

    const podiumRingGeo = new THREE.TorusGeometry(1.52, 0.032, 16, 48);
    const podiumRing = new THREE.Mesh(podiumRingGeo, cyanNeonMat);
    podiumRing.rotation.x = Math.PI / 2;
    podiumRing.position.y = 0.27;
    podiumGroup.add(podiumRing);

    heroRig.add(podiumGroup);
    disposables.push(baseGeo, upperDeckGeo, podiumRingGeo);

    // 2. Articulated Hero 3D Barbell / Athletic Dumbbell Assembly
    const dumbbellGroup = new THREE.Group();
    dumbbellGroup.position.set(0, 0.22, 0);

    const shaftGeo = new THREE.CylinderGeometry(0.11, 0.11, 2.75, 24);
    const shaftMesh = new THREE.Mesh(shaftGeo, brushedSteelMat);
    shaftMesh.rotation.z = Math.PI / 2;
    shaftMesh.castShadow = !isSoftwareGl;
    dumbbellGroup.add(shaftMesh);

    const gripCollarGeo = new THREE.CylinderGeometry(0.155, 0.155, 0.92, 24);
    const gripCollar = new THREE.Mesh(gripCollarGeo, matteObsidianMat);
    gripCollar.rotation.z = Math.PI / 2;
    dumbbellGroup.add(gripCollar);

    const centerGemGeo = new THREE.OctahedronGeometry(0.24, 0);
    const centerGem = new THREE.Mesh(centerGemGeo, emeraldCoreMat);
    dumbbellGroup.add(centerGem);

    const plateOuterGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.18, 28);
    const plateInnerGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.2, 28);
    const accentTrimGeo = new THREE.TorusGeometry(0.69, 0.028, 12, 36);
    const lockCollarGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.14, 6);

    [-1, 1].forEach((side) => {
      const pOuter = new THREE.Mesh(plateOuterGeo, rubberPlateMat);
      pOuter.rotation.z = Math.PI / 2;
      pOuter.position.x = side * 0.92;
      pOuter.castShadow = !isSoftwareGl;
      dumbbellGroup.add(pOuter);

      const pInner = new THREE.Mesh(plateInnerGeo, matteObsidianMat);
      pInner.rotation.z = Math.PI / 2;
      pInner.position.x = side * 1.14;
      pInner.castShadow = !isSoftwareGl;
      dumbbellGroup.add(pInner);

      const trim = new THREE.Mesh(accentTrimGeo, side === -1 ? limeNeonMat : cyanNeonMat);
      trim.rotation.y = Math.PI / 2;
      trim.position.x = side * 0.92;
      dumbbellGroup.add(trim);

      const lock = new THREE.Mesh(lockCollarGeo, brushedSteelMat);
      lock.rotation.z = Math.PI / 2;
      lock.position.x = side * 1.32;
      dumbbellGroup.add(lock);
    });

    heroRig.add(dumbbellGroup);
    disposables.push(
      shaftGeo,
      gripCollarGeo,
      centerGemGeo,
      plateOuterGeo,
      plateInnerGeo,
      accentTrimGeo,
      lockCollarGeo
    );

    // 3. Dual Keto Metabolic Gyro Rings + Orbiting Diamond Nodes
    const gyroRingOuterGeo = new THREE.TorusGeometry(1.72, 0.036, 16, 64);
    const gyroRingOuter = new THREE.Mesh(gyroRingOuterGeo, limeNeonMat);
    gyroRingOuter.position.set(0, 0.22, 0);
    gyroRingOuter.rotation.set(0.55, 0.25, 0);
    heroRig.add(gyroRingOuter);

    const gyroRingInnerGeo = new THREE.TorusGeometry(1.42, 0.028, 16, 64);
    const gyroRingInner = new THREE.Mesh(gyroRingInnerGeo, cyanNeonMat);
    gyroRingInner.position.set(0, 0.22, 0);
    gyroRingInner.rotation.set(-0.65, 0.4, 0.3);
    heroRig.add(gyroRingInner);

    const nodeGeo = new THREE.OctahedronGeometry(0.11, 0);
    const orbitingNodes: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const node = new THREE.Mesh(nodeGeo, i % 2 === 0 ? limeNeonMat : cyanNeonMat);
      const angle = (i / 6) * Math.PI * 2;
      node.position.set(Math.cos(angle) * 1.72, Math.sin(angle) * 1.72, 0);
      gyroRingOuter.add(node);
      orbitingNodes.push(node);
    }
    disposables.push(gyroRingOuterGeo, gyroRingInnerGeo, nodeGeo);

    // 4. Floating Cyber Energy Particle Field
    const particleCount = 72;
    const posArray = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      posArray[i * 3] = (Math.random() - 0.5) * 7.5;
      posArray[i * 3 + 1] = (Math.random() - 0.5) * 4.5;
      posArray[i * 3 + 2] = (Math.random() - 0.5) * 4.0;
    }
    const particlesGeo = new THREE.BufferGeometry();
    particlesGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    const particlesMat = new THREE.PointsMaterial({
      color: 0x67e8f9,
      size: 0.06,
      transparent: true,
      opacity: 0.78,
    });
    const particleSystem = new THREE.Points(particlesGeo, particlesMat);
    scene.add(particleSystem);
    disposables.push(particlesGeo, particlesMat);

    // Interactive Pointer / Touch Tilt
    let targetTiltX = 0;
    let targetTiltY = 0;
    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetTiltY = nx * 0.35;
      targetTiltX = ny * 0.22;
    };
    container.addEventListener('pointermove', handlePointerMove, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(280, container.clientWidth);
      const h = Math.max(220, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (gl && typeof gl.fenceSync === 'function') {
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
          return;
        }
      } catch {
        // fallback delay
      }
      frameId = window.setTimeout(cb, 80);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      if (!prefersReduced) {
        dumbbellGroup.position.y = 0.22 + Math.sin(elapsed * 1.9) * 0.12;
        dumbbellGroup.rotation.y += delta * 0.65;
        dumbbellGroup.rotation.z = Math.sin(elapsed * 1.1) * 0.12;
        centerGem.rotation.y -= delta * 1.8;

        gyroRingOuter.rotation.z += delta * 0.55;
        gyroRingOuter.rotation.y = 0.25 + Math.sin(elapsed * 0.7) * 0.28;
        gyroRingInner.rotation.x -= delta * 0.72;
        gyroRingInner.rotation.z += delta * 0.4;

        orbitingNodes.forEach((n, idx) => {
          n.rotation.y += delta * (1.2 + idx * 0.15);
        });

        particleSystem.rotation.y += delta * 0.08;
      }

      heroRig.rotation.y += (targetTiltY - heroRig.rotation.y) * Math.min(1, delta * 5);
      heroRig.rotation.x += (targetTiltX - heroRig.rotation.x) * Math.min(1, delta * 5);

      renderer.render(scene, camera);
      if (prefersReduced) return;
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('pointermove', handlePointerMove);
      disposables.forEach((item) => {
        try {
          item.dispose();
        } catch {
          // ignore disposal errors
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (!webglReady) {
    return null;
  }

  return (
    <div className="luxury-card rounded-3xl p-4 bg-gradient-to-br from-[#060B14] via-[#08121E] to-[#051B18] border border-cyan-400/35 space-y-2">
      <div className="flex items-center justify-between text-xs px-1">
        <span className="font-extrabold text-cyan-300">
          {tr('ئەنیمەیشنی 3D پێش چوونەژوورەوە · KurdFit Core', 'ئەنیمەیشنا 3D بەری چوونا ژوور · KurdFit Core')}
        </span>
        <span className="text-[11px] font-semibold text-lime-300">
          {tr('بە دەست بیجووڵێنە', 'ب دەستی بلڤینە')}
        </span>
      </div>
      <div
        ref={mountRef}
        className="w-full h-56 sm:h-64 rounded-2xl overflow-hidden bg-[#04070D]/90 border border-white/10 touch-pan-y cursor-grab active:cursor-grabbing"
        aria-label={tr('نمایشی سێ ڕەهەندیی لەشجوانی و کیتۆ', 'نیشاندانا سێ ڕەهەندی یا لەشجوانی و کیتۆ')}
      />
    </div>
  );
};
