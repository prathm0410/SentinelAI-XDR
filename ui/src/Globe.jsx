import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';

export default function Globe() {
  const mountRef = useRef(null);

  useEffect(() => {
    const globeContainer = mountRef.current;
    if (!globeContainer) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, globeContainer.clientWidth / globeContainer.clientHeight, 0.1, 1000);
    camera.position.z = 250;
    camera.position.y = 30;
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(globeContainer.clientWidth, globeContainer.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    globeContainer.appendChild(renderer.domElement);

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    // ─── 1. Inner Dark Core ───
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(57, 32, 32),
      new THREE.MeshPhongMaterial({ color: 0x010810, emissive: 0x001133, shininess: 80 })
    );
    globeGroup.add(core);

    // ─── 2. Holographic Wireframe Shell ───
    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(60, 64, 64),
      new THREE.MeshBasicMaterial({ color: 0x00d2ff, wireframe: true, transparent: true, opacity: 0.1 })
    );
    globeGroup.add(earth);

    // ─── 3. Atmospheric Glow (breathing) ───
    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(68, 64, 64),
      new THREE.MeshBasicMaterial({ color: 0x00d2ff, transparent: true, opacity: 0.08, side: THREE.BackSide, blending: THREE.AdditiveBlending })
    );
    globeGroup.add(atmosphere);

    // ─── 4. Latitude Scanner Ring ───
    const latRing = new THREE.Mesh(
      new THREE.TorusGeometry(60, 0.4, 8, 100),
      new THREE.MeshBasicMaterial({ color: 0x00d2ff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending })
    );
    latRing.rotation.x = Math.PI / 2; // horizontal ring
    globeGroup.add(latRing);

    // ─── 5. Longitude Scanner Ring ───
    const lonRing = new THREE.Mesh(
      new THREE.TorusGeometry(60, 0.4, 8, 100),
      new THREE.MeshBasicMaterial({ color: 0x00d2ff, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending })
    );
    // vertical ring
    globeGroup.add(lonRing);

    // ─── 6. Orbit Rings (holographic) ───
    const orbitRings = [];
    const ringConfigs = [
      { radius: 85, color: 0x00d2ff, speed: 0.003, tiltX: Math.PI / 3, wireframe: true },
      { radius: 100, color: 0x00ff66, speed: -0.002, tiltY: Math.PI / 4, wireframe: false },
      { radius: 115, color: 0xff2a2a, speed: 0.001, tiltX: -Math.PI / 6, wireframe: true }
    ];
    ringConfigs.forEach(cfg => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(cfg.radius, cfg.wireframe ? 0.2 : 0.3, cfg.wireframe ? 8 : 16, 100),
        new THREE.MeshBasicMaterial({ color: cfg.color, wireframe: cfg.wireframe, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending })
      );
      if (cfg.tiltX) ring.rotation.x = cfg.tiltX;
      if (cfg.tiltY) ring.rotation.y = cfg.tiltY;
      globeGroup.add(ring);
      orbitRings.push({ mesh: ring, speed: cfg.speed });
    });

    // ─── 7. Data Nodes on Surface ───
    const nodesGroup = new THREE.Group();
    globeGroup.add(nodesGroup);
    const nodeMeshes = [];
    for (let i = 0; i < 35; i++) {
      const lat = (Math.random() - 0.5) * Math.PI;
      const lon = Math.random() * 2 * Math.PI;
      const r = 60;
      const x = r * Math.cos(lat) * Math.cos(lon);
      const y = r * Math.sin(lat);
      const z = r * Math.cos(lat) * Math.sin(lon);

      const isDanger = Math.random() > 0.75;
      const color = isDanger ? 0xff2a2a : 0x00d2ff;

      const node = new THREE.Mesh(
        new THREE.SphereGeometry(1, 8, 8),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 })
      );
      node.position.set(x, y, z);
      nodesGroup.add(node);
      nodeMeshes.push(node);

      // Data spike from surface
      const spikeGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x, y, z),
        new THREE.Vector3(x * 1.25, y * 1.25, z * 1.25)
      ]);
      nodesGroup.add(new THREE.Line(spikeGeo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.25 })));
    }

    // ─── 8. Ambient Stars ───
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(250 * 3);
    for (let i = 0; i < 250 * 3; i++) starPos[i] = (Math.random() - 0.5) * 300;
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
      color: 0xffffff, size: 0.6, transparent: true, opacity: 0.4,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    scene.add(stars);

    // ─── 9. Energy Pulse Wave ───
    const pulseWave = new THREE.Mesh(
      new THREE.SphereGeometry(60, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0x00d2ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, wireframe: true })
    );
    globeGroup.add(pulseWave);

    const triggerPulse = () => {
      pulseWave.scale.set(1, 1, 1);
      pulseWave.material.opacity = 0.5;
      gsap.to(pulseWave.scale, { x: 2, y: 2, z: 2, duration: 2.5, ease: "power2.out" });
      gsap.to(pulseWave.material, { opacity: 0, duration: 2.5, ease: "power2.out" });
    };
    // Initial pulse after entrance, then every 6 seconds
    setTimeout(triggerPulse, 3000);
    const pulseInterval = setInterval(triggerPulse, 6000);

    // ─── 10. Lighting ───
    scene.add(new THREE.AmbientLight(0xffffff, 0.3));
    const pointLight = new THREE.PointLight(0x00d2ff, 3, 300);
    pointLight.position.set(0, 0, 0);
    globeGroup.add(pointLight);

    // ─── GSAP Cinematic Entrance ───
    gsap.from(globeGroup.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 2.5, ease: "elastic.out(1, 0.5)", delay: 0.5 });
    gsap.from(globeGroup.rotation, { y: -Math.PI * 2, duration: 4, ease: "power3.out", delay: 0.5 });

    // ─── Animation Loop ───
    let animationFrameId;
    let frame = 0;

    function animate() {
      animationFrameId = requestAnimationFrame(animate);
      frame++;

      // Constant rotation
      globeGroup.rotation.y += 0.0012;
      earth.rotation.y += 0.0006;

      // Latitude scanner sweeps up and down
      latRing.position.y = Math.sin(frame * 0.015) * 55;
      latRing.material.opacity = 0.15 + Math.abs(Math.sin(frame * 0.015)) * 0.2;

      // Longitude scanner rotates around vertical axis
      lonRing.rotation.y += 0.008;
      lonRing.material.opacity = 0.15 + Math.abs(Math.sin(frame * 0.02)) * 0.15;

      // Atmospheric breathing
      atmosphere.scale.setScalar(1 + Math.sin(frame * 0.025) * 0.03);
      pointLight.intensity = 2.5 + Math.sin(frame * 0.04) * 1;

      // Orbit rings rotation
      orbitRings.forEach((r, i) => {
        r.mesh.rotation.z += r.speed;
        r.mesh.material.opacity = 0.15 + Math.sin(frame * 0.02 + i) * 0.1;
      });

      // Stars drift
      stars.rotation.y += 0.0003;
      stars.rotation.x += 0.0001;

      // Node pulsing (subtle size breathing)
      nodeMeshes.forEach((n, i) => {
        const s = 1 + Math.sin(frame * 0.05 + i * 0.5) * 0.3;
        n.scale.setScalar(s);
      });

      renderer.render(scene, camera);
    }
    animate();

    // ─── Resize Handler ───
    const handleResize = () => {
      if (!globeContainer) return;
      camera.aspect = globeContainer.clientWidth / globeContainer.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(globeContainer.clientWidth, globeContainer.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      clearInterval(pulseInterval);
      window.removeEventListener('resize', handleResize);
      if (globeContainer && globeContainer.contains(renderer.domElement)) {
        globeContainer.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} className="globe-container" style={{ flex: 1, minHeight: 400, position: 'relative' }} />;
}
