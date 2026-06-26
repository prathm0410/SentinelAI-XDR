import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';

export default function Background3D() {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    const bgScene = new THREE.Scene();
    const bgCamera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    bgCamera.position.z = 200;

    const bgRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
    bgRenderer.setSize(window.innerWidth, window.innerHeight);
    bgRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(bgRenderer.domElement);

    // ─── Floating Hexagons ───
    const floatingObjects = new THREE.Group();
    bgScene.add(floatingObjects);

    const hexGeo = new THREE.CylinderGeometry(2, 2, 0.5, 6);
    const hexMat = new THREE.MeshBasicMaterial({ color: 0x00d2ff, wireframe: true, transparent: true, opacity: 0.12 });

    for (let i = 0; i < 30; i++) {
      const mesh = new THREE.Mesh(hexGeo, hexMat.clone());
      mesh.position.set(
        (Math.random() - 0.5) * 400,
        (Math.random() - 0.5) * 400,
        (Math.random() - 0.5) * 200 - 100
      );
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      mesh.userData = {
        rx: (Math.random() - 0.5) * 0.008,
        ry: (Math.random() - 0.5) * 0.008,
        yDir: (Math.random() - 0.5) * 0.15,
        initialOpacity: 0.05 + Math.random() * 0.1
      };
      mesh.material.opacity = mesh.userData.initialOpacity;

      gsap.from(mesh.scale, {
        x: 0, y: 0, z: 0,
        duration: 2 + Math.random() * 2,
        ease: "back.out(1.7)",
        delay: Math.random() * 1.5
      });

      floatingObjects.add(mesh);
    }

    // ─── Tiny Holographic Squares ───
    const squareGeo = new THREE.PlaneGeometry(1.5, 1.5);
    for (let i = 0; i < 20; i++) {
      const sqMat = new THREE.MeshBasicMaterial({ color: 0x00d2ff, transparent: true, opacity: 0.08, side: THREE.DoubleSide });
      const sq = new THREE.Mesh(squareGeo, sqMat);
      sq.position.set(
        (Math.random() - 0.5) * 300,
        (Math.random() - 0.5) * 300,
        (Math.random() - 0.5) * 150 - 50
      );
      sq.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
      sq.userData = {
        rx: (Math.random() - 0.5) * 0.01,
        ry: (Math.random() - 0.5) * 0.01,
        yDir: (Math.random() - 0.5) * 0.1
      };
      floatingObjects.add(sq);
    }

    // ─── Digital Dust (Particles) ───
    const dustGeo = new THREE.BufferGeometry();
    const dustCount = 600;
    const dustPos = new Float32Array(dustCount * 3);
    const dustSizes = new Float32Array(dustCount);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 500;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 500;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 300;
      dustSizes[i] = 0.3 + Math.random() * 0.5;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xffffff, size: 0.5, transparent: true, opacity: 0.35,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    bgScene.add(dustPoints);

    // ─── Volumetric Light Rays ───
    const rayGroup = new THREE.Group();
    bgScene.add(rayGroup);
    for (let i = 0; i < 4; i++) {
      const rayGeo = new THREE.PlaneGeometry(2, 300);
      const rayMat = new THREE.MeshBasicMaterial({
        color: 0x00d2ff, transparent: true, opacity: 0.03,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
      });
      const ray = new THREE.Mesh(rayGeo, rayMat);
      ray.position.set((Math.random() - 0.5) * 200, 0, -150 + Math.random() * 50);
      ray.rotation.z = (Math.random() - 0.5) * 0.5;
      ray.userData = { drift: (Math.random() - 0.5) * 0.003 };
      rayGroup.add(ray);
    }

    // ─── Animation Loop ───
    let animationFrameId;
    let mouseX = 0, mouseY = 0;
    let frame = 0;

    const onMouseMove = (e) => {
      mouseX = (window.innerWidth / 2 - e.clientX) / 80;
      mouseY = (window.innerHeight / 2 - e.clientY) / 80;
    };
    window.addEventListener('mousemove', onMouseMove);

    function animateBg() {
      animationFrameId = requestAnimationFrame(animateBg);
      frame++;

      // Dust rotation
      dustPoints.rotation.y += 0.0003;
      dustPoints.rotation.x += 0.0001;

      // Floating objects drift
      floatingObjects.children.forEach(obj => {
        if (obj.userData.rx !== undefined) {
          obj.rotation.x += obj.userData.rx;
          obj.rotation.y += obj.userData.ry;
          obj.position.y += obj.userData.yDir;
          if (obj.position.y > 220) obj.position.y = -220;
          if (obj.position.y < -220) obj.position.y = 220;
        }
        // Subtle opacity breathing for hexagons
        if (obj.userData.initialOpacity !== undefined) {
          obj.material.opacity = obj.userData.initialOpacity + Math.sin(frame * 0.02 + obj.position.x) * 0.04;
        }
      });

      // Light rays drift
      rayGroup.children.forEach(ray => {
        ray.position.x += ray.userData.drift;
        ray.material.opacity = 0.02 + Math.sin(frame * 0.01 + ray.position.x) * 0.015;
        if (ray.position.x > 150) ray.position.x = -150;
        if (ray.position.x < -150) ray.position.x = 150;
      });

      // Camera parallax from mouse
      bgCamera.position.x += (mouseX - bgCamera.position.x) * 0.03;
      bgCamera.position.y += (mouseY * 0.5 - bgCamera.position.y) * 0.03;

      bgRenderer.render(bgScene, bgCamera);
    }
    animateBg();

    const handleResize = () => {
      bgCamera.aspect = window.innerWidth / window.innerHeight;
      bgCamera.updateProjectionMatrix();
      bgRenderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', onMouseMove);
      if (container && container.contains(bgRenderer.domElement)) {
        container.removeChild(bgRenderer.domElement);
      }
      bgRenderer.dispose();
    };
  }, []);

  return <div ref={mountRef} id="bg-canvas" style={{ position: 'fixed', top: 0, left: 0, zIndex: -10, pointerEvents: 'none' }} />;
}
