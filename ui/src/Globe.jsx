import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { COUNTRIES, latLngToVector3 } from './attackEngine';

const GLOBE_RADIUS = 60;
const MAX_ACTIVE_ATTACKS = 8;

const Globe = forwardRef(function Globe(props, ref) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const activeAttacks = useRef([]);
  const countryMarkers = useRef({});
  const globeGroupRef = useRef(null);

  // Expose imperative methods to parent
  useImperativeHandle(ref, () => ({
    launchAttack(attack) {
      if (!sceneRef.current) return;
      if (activeAttacks.current.length >= MAX_ACTIVE_ATTACKS) {
        // Remove oldest
        const oldest = activeAttacks.current.shift();
        if (oldest && oldest.cleanup) oldest.cleanup();
      }
      createAttackArc(attack);
    },
    triggerIOCPulse(countryCode) {
      const globeGroup = globeGroupRef.current;
      if (!globeGroup) return;

      // Pulse from center
      const pulseGeo = new THREE.SphereGeometry(60, 32, 32);
      const pulseMat = new THREE.MeshBasicMaterial({ 
        color: 0x00d2ff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, wireframe: true 
      });
      const pulse = new THREE.Mesh(pulseGeo, pulseMat);
      globeGroup.add(pulse);

      gsap.to(pulse.scale, { x: 2.5, y: 2.5, z: 2.5, duration: 1.5, ease: "power2.out" });
      gsap.to(pulseMat, { opacity: 0, duration: 1.5, ease: "power2.out", onComplete: () => {
        globeGroup.remove(pulse);
        pulseGeo.dispose();
        pulseMat.dispose();
      }});

      // Flash country marker
      if (countryCode && countryMarkers.current[countryCode]) {
        const marker = countryMarkers.current[countryCode];
        gsap.killTweensOf(marker.scale);
        gsap.killTweensOf(marker.material);
        gsap.to(marker.scale, { x: 5, y: 5, z: 5, duration: 0.2, yoyo: true, repeat: 3 });
        gsap.to(marker.material, { opacity: 1, duration: 0.2, yoyo: true, repeat: 3 });
      }
    }
  }));

  function createAttackArc(attack) {
    const globeGroup = globeGroupRef.current;
    if (!globeGroup) return;

    const srcPos = latLngToVector3(attack.source.lat, attack.source.lng, GLOBE_RADIUS);
    const dstPos = latLngToVector3(attack.destination.lat, attack.destination.lng, GLOBE_RADIUS);

    const src = new THREE.Vector3(srcPos.x, srcPos.y, srcPos.z);
    const dst = new THREE.Vector3(dstPos.x, dstPos.y, dstPos.z);

    // Calculate midpoint elevated above globe surface for the arc
    const mid = new THREE.Vector3().addVectors(src, dst).multiplyScalar(0.5);
    const dist = src.distanceTo(dst);
    const elevation = GLOBE_RADIUS + dist * 0.4;
    mid.normalize().multiplyScalar(elevation);

    // Create quadratic bezier curve
    const curve = new THREE.QuadraticBezierCurve3(src, mid, dst);
    const points = curve.getPoints(64);

    // ─── Animated Arc ───
    const arcGeometry = new THREE.BufferGeometry().setFromPoints(points);
    const arcMaterial = new THREE.LineBasicMaterial({
      color: new THREE.Color(attack.severityColor),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      linewidth: 2,
    });
    const arcLine = new THREE.Line(arcGeometry, arcMaterial);
    globeGroup.add(arcLine);

    // ─── Glow Tube (thicker glow) ───
    const tubeGeometry = new THREE.TubeGeometry(curve, 32, 0.4, 4, false);
    const tubeMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color(attack.severityColor),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    });
    const tube = new THREE.Mesh(tubeGeometry, tubeMaterial);
    globeGroup.add(tube);

    // ─── Traveling Energy Particle ───
    const particleGeo = new THREE.SphereGeometry(1.2, 8, 8);
    const particleMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(attack.severityColor),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    });
    const particle = new THREE.Mesh(particleGeo, particleMat);
    particle.position.copy(src);
    globeGroup.add(particle);

    // ─── Trailing Small Particles ───
    const trailCount = 6;
    const trails = [];
    for (let i = 0; i < trailCount; i++) {
      const tGeo = new THREE.SphereGeometry(0.3 + Math.random() * 0.3, 4, 4);
      const tMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(attack.severityColor),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
      });
      const trail = new THREE.Mesh(tGeo, tMat);
      trail.position.copy(src);
      globeGroup.add(trail);
      trails.push(trail);
    }

    // ─── Destination Shockwave Ring ───
    const shockGeo = new THREE.RingGeometry(0.5, 2, 32);
    const shockMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(attack.severityColor),
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const shockwave = new THREE.Mesh(shockGeo, shockMat);
    // Orient shockwave to face outward from globe surface
    shockwave.position.copy(dst.clone().normalize().multiplyScalar(GLOBE_RADIUS + 0.5));
    shockwave.lookAt(new THREE.Vector3(0, 0, 0));
    globeGroup.add(shockwave);

    // ─── Second Expanding Pulse Ring ───
    const pulseRingGeo = new THREE.RingGeometry(0.3, 1.0, 32);
    const pulseRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(attack.severityColor),
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const pulseRing = new THREE.Mesh(pulseRingGeo, pulseRingMat);
    pulseRing.position.copy(shockwave.position);
    pulseRing.lookAt(new THREE.Vector3(0, 0, 0));
    globeGroup.add(pulseRing);

    // ─── Source Glow Point ───
    const srcGlow = new THREE.Mesh(
      new THREE.SphereGeometry(2, 8, 8),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(attack.severityColor),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
      })
    );
    srcGlow.position.copy(src.clone().normalize().multiplyScalar(GLOBE_RADIUS + 0.5));
    globeGroup.add(srcGlow);

    // ─── Destination Explosion Glow ───
    const dstGlow = new THREE.Mesh(
      new THREE.SphereGeometry(3, 8, 8),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(attack.severityColor),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
      })
    );
    dstGlow.position.copy(dst.clone().normalize().multiplyScalar(GLOBE_RADIUS + 0.5));
    globeGroup.add(dstGlow);

    // ─── ANIMATION TIMELINE ───
    const tl = gsap.timeline({
      onComplete: () => {
        cleanup();
      },
    });

    // Phase 1: Source glow appears
    tl.to(srcGlow.material, { opacity: 0.9, duration: 0.3 }, 0);
    tl.to(srcGlow.scale, { x: 1.5, y: 1.5, z: 1.5, duration: 0.3, yoyo: true, repeat: 1 }, 0);

    // Phase 2: Arc draws from source to destination
    tl.to(arcMaterial, { opacity: 0.8, duration: 0.4 }, 0.2);
    tl.to(tubeMaterial, { opacity: 0.35, duration: 0.4 }, 0.2);

    // Phase 3: Particle travels along path
    tl.to(particleMat, { opacity: 1.0, duration: 0.2 }, 0.3);

    const travelDuration = 1.2 + Math.random() * 0.5;
    const progress = { t: 0 };
    tl.to(progress, {
      t: 1,
      duration: travelDuration,
      ease: "power2.inOut",
      onUpdate: () => {
        const pt = curve.getPoint(progress.t);
        particle.position.copy(pt);
        // Update trails with delay
        trails.forEach((tr, idx) => {
          const trailT = Math.max(0, progress.t - (idx + 1) * 0.03);
          const trPt = curve.getPoint(trailT);
          tr.position.copy(trPt);
          tr.material.opacity = (1 - (idx / trailCount)) * 0.6 * Math.min(1, progress.t * 5);
        });
      },
    }, 0.3);

    // Phase 4: Impact — destination glow + shockwave
    const impactTime = 0.3 + travelDuration;
    tl.to(dstGlow.material, { opacity: 1.0, duration: 0.15 }, impactTime);
    tl.to(dstGlow.scale, { x: 2.5, y: 2.5, z: 2.5, duration: 0.5, ease: "power2.out" }, impactTime);
    tl.to(dstGlow.material, { opacity: 0, duration: 0.8 }, impactTime + 0.3);

    // Shockwave expands
    tl.to(shockMat, { opacity: 0.7, duration: 0.1 }, impactTime);
    tl.to(shockwave.scale, { x: 6, y: 6, z: 6, duration: 1.2, ease: "power2.out" }, impactTime);
    tl.to(shockMat, { opacity: 0, duration: 1.0 }, impactTime + 0.3);

    // Pulse ring expands (slightly delayed)
    tl.to(pulseRingMat, { opacity: 0.5, duration: 0.1 }, impactTime + 0.2);
    tl.to(pulseRing.scale, { x: 10, y: 10, z: 10, duration: 1.5, ease: "power2.out" }, impactTime + 0.2);
    tl.to(pulseRingMat, { opacity: 0, duration: 1.2 }, impactTime + 0.5);

    // Briefly pulse the destination country marker
    const dstMarker = countryMarkers.current[attack.destination.code];
    if (dstMarker) {
      tl.to(dstMarker.material, { opacity: 1, duration: 0.2 }, impactTime);
      tl.to(dstMarker.scale, { x: 3, y: 3, z: 3, duration: 0.3, yoyo: true, repeat: 2 }, impactTime);
      tl.to(dstMarker.material, { opacity: 0.6, duration: 1 }, impactTime + 1);
      tl.to(dstMarker.scale, { x: 1, y: 1, z: 1, duration: 0.5 }, impactTime + 1);
    }

    // Phase 5: Fade out arc, particle, trails, source glow
    const fadeStart = impactTime + 0.5;
    tl.to(arcMaterial, { opacity: 0, duration: 1.5 }, fadeStart);
    tl.to(tubeMaterial, { opacity: 0, duration: 1.5 }, fadeStart);
    tl.to(particleMat, { opacity: 0, duration: 0.8 }, fadeStart);
    tl.to(srcGlow.material, { opacity: 0, duration: 1 }, fadeStart);
    trails.forEach(tr => {
      tl.to(tr.material, { opacity: 0, duration: 0.8 }, fadeStart);
    });

    function cleanup() {
      globeGroup.remove(arcLine);
      globeGroup.remove(tube);
      globeGroup.remove(particle);
      globeGroup.remove(shockwave);
      globeGroup.remove(pulseRing);
      globeGroup.remove(srcGlow);
      globeGroup.remove(dstGlow);
      trails.forEach(tr => globeGroup.remove(tr));

      arcGeometry.dispose(); arcMaterial.dispose();
      tubeGeometry.dispose(); tubeMaterial.dispose();
      particleGeo.dispose(); particleMat.dispose();
      shockGeo.dispose(); shockMat.dispose();
      pulseRingGeo.dispose(); pulseRingMat.dispose();
      srcGlow.geometry.dispose(); srcGlow.material.dispose();
      dstGlow.geometry.dispose(); dstGlow.material.dispose();
      trails.forEach(tr => { tr.geometry.dispose(); tr.material.dispose(); });

      // Remove from active list
      const idx = activeAttacks.current.indexOf(attackEntry);
      if (idx > -1) activeAttacks.current.splice(idx, 1);
    }

    const attackEntry = { cleanup, timeline: tl };
    activeAttacks.current.push(attackEntry);
  }

  useEffect(() => {
    const globeContainer = mountRef.current;
    if (!globeContainer) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const camera = new THREE.PerspectiveCamera(45, globeContainer.clientWidth / globeContainer.clientHeight, 0.1, 1000);
    camera.position.z = 250;
    camera.position.y = 30;
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(globeContainer.clientWidth, globeContainer.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    globeContainer.appendChild(renderer.domElement);

    const globeGroup = new THREE.Group();
    globeGroupRef.current = globeGroup;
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

    // ─── 7. COUNTRY MARKERS (pulsing glow dots at real locations) ───
    const markersGroup = new THREE.Group();
    globeGroup.add(markersGroup);
    const markerMeshes = [];

    COUNTRIES.forEach(country => {
      const pos = latLngToVector3(country.lat, country.lng, GLOBE_RADIUS);

      // Glowing marker sphere
      const marker = new THREE.Mesh(
        new THREE.SphereGeometry(1.0, 8, 8),
        new THREE.MeshBasicMaterial({
          color: 0x00d2ff,
          transparent: true,
          opacity: 0.6,
          blending: THREE.AdditiveBlending,
        })
      );
      marker.position.set(pos.x, pos.y, pos.z);
      markersGroup.add(marker);
      markerMeshes.push(marker);
      countryMarkers.current[country.code] = marker;

      // Outer glow halo
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(2.0, 8, 8),
        new THREE.MeshBasicMaterial({
          color: 0x00d2ff,
          transparent: true,
          opacity: 0.15,
          blending: THREE.AdditiveBlending,
        })
      );
      halo.position.set(pos.x, pos.y, pos.z);
      markersGroup.add(halo);

      // Data spike from surface
      const spikeGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(pos.x, pos.y, pos.z),
        new THREE.Vector3(pos.x * 1.15, pos.y * 1.15, pos.z * 1.15)
      ]);
      markersGroup.add(new THREE.Line(spikeGeo, new THREE.LineBasicMaterial({
        color: 0x00d2ff,
        transparent: true,
        opacity: 0.25,
      })));
    });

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

      // Country marker pulsing
      markerMeshes.forEach((m, i) => {
        const s = 1 + Math.sin(frame * 0.04 + i * 0.7) * 0.35;
        m.scale.setScalar(s);
        m.material.opacity = 0.4 + Math.sin(frame * 0.04 + i * 0.7) * 0.3;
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
      // Cleanup active attacks
      activeAttacks.current.forEach(a => { if (a.cleanup) a.cleanup(); });
      activeAttacks.current = [];
      if (globeContainer && globeContainer.contains(renderer.domElement)) {
        globeContainer.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} className="globe-container" style={{ flex: 1, minHeight: 400, position: 'relative' }} />;
});

export default Globe;
