import streamlit.components.v1 as components

def render_hero_globe(height=350):
    """
    Renders a compact, highly dense 3D holographic globe widget.
    Designed to fit seamlessly inside a Dashboard panel.
    """
    html_code = """
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body { margin: 0; overflow: hidden; background-color: transparent; }
            #canvas-container { width: 100vw; height: 100vh; position: absolute; top:0; left:0; }
        </style>
        <script type="importmap">
            {
                "imports": {
                    "three": "https://unpkg.com/three@0.160.0/build/three.module.js",
                    "three/addons/": "https://unpkg.com/three@0.160.0/examples/jsm/"
                }
            }
        </script>
    </head>
    <body>
        <div id="canvas-container"></div>
        <script type="module">
            import * as THREE from 'three';
            import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
            import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
            import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

            const container = document.getElementById('canvas-container');
            const scene = new THREE.Scene();
            
            // Adjust camera for a smaller viewport widget
            const camera = new THREE.PerspectiveCamera(35, container.clientWidth / container.clientHeight, 0.1, 1000);
            camera.position.z = 24;

            const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
            renderer.setSize(container.clientWidth, container.clientHeight);
            renderer.setPixelRatio(window.devicePixelRatio);
            renderer.toneMapping = THREE.ReinhardToneMapping;
            container.appendChild(renderer.domElement);

            // Lighting
            scene.add(new THREE.AmbientLight(0xffffff, 0.2));
            const dirLight = new THREE.DirectionalLight(0xffffff, 2.0);
            dirLight.position.set(5, 5, 5);
            scene.add(dirLight);

            const blueAccent = new THREE.PointLight(0x00F0FF, 5, 50);
            blueAccent.position.set(-5, 0, 5);
            scene.add(blueAccent);

            // Master Group
            const earthGroup = new THREE.Group();
            scene.add(earthGroup);

            const textureLoader = new THREE.TextureLoader();
            const earthTexture = textureLoader.load('https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg');

            // 1. Earth Sphere
            const earthGeometry = new THREE.SphereGeometry(5, 64, 64);
            const earthMaterial = new THREE.MeshStandardMaterial({
                map: earthTexture,
                roughness: 0.7,
                metalness: 0.1,
                emissive: new THREE.Color(0x001133),
                emissiveIntensity: 0.5
            });
            const earth = new THREE.Mesh(earthGeometry, earthMaterial);
            earthGroup.add(earth);

            // 2. Atmosphere / Blue Glow
            const vertexShader = `
                varying vec3 vNormal;
                void main() {
                    vNormal = normalize(normalMatrix * normal);
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `;
            const fragmentShader = `
                varying vec3 vNormal;
                void main() {
                    float intensity = pow(0.65 - dot(vNormal, vec3(0, 0, 1.0)), 4.0);
                    gl_FragColor = vec4(0.0, 0.94, 1.0, 1.0) * intensity;
                }
            `;
            const atmosphere = new THREE.Mesh(new THREE.SphereGeometry(5.8, 64, 64), new THREE.ShaderMaterial({
                vertexShader, fragmentShader, blending: THREE.AdditiveBlending, side: THREE.BackSide, transparent: true
            }));
            earthGroup.add(atmosphere);

            // 3. Orbit Rings (Neon Lines)
            const ring1 = new THREE.Mesh(new THREE.TorusGeometry(7.5, 0.02, 16, 100), new THREE.MeshBasicMaterial({ color: 0x00F0FF, transparent: true, opacity: 0.5 }));
            ring1.rotation.x = Math.PI / 2.2;
            earthGroup.add(ring1);

            const ring2 = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.015, 16, 100), new THREE.MeshBasicMaterial({ color: 0xBD00FF, transparent: true, opacity: 0.4 }));
            ring2.rotation.y = Math.PI / 3;
            earthGroup.add(ring2);

            // 4. Satellites
            const satGroup = new THREE.Group();
            for(let i=0; i<12; i++) {
                const sat = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x00F0FF, emissiveIntensity: 2 }));
                const angle = (i / 12) * Math.PI * 2;
                sat.position.set(Math.cos(angle) * 7.5, Math.sin(angle) * 1.5, Math.sin(angle) * 7.5);
                satGroup.add(sat);
            }
            earthGroup.add(satGroup);

            // Post-Processing: Bloom Pass
            const renderScene = new RenderPass(scene, camera);
            const bloomPass = new UnrealBloomPass(new THREE.Vector2(container.clientWidth, container.clientHeight), 1.5, 0.4, 0.85);
            bloomPass.threshold = 0.1;
            bloomPass.strength = 1.2;
            bloomPass.radius = 0.5;

            const composer = new EffectComposer(renderer);
            composer.addPass(renderScene);
            composer.addPass(bloomPass);

            // Subtle Parallax (No extreme mouse capture to keep it clean in a widget)
            let mouseX = 0; let mouseY = 0;
            document.addEventListener('mousemove', (e) => {
                mouseX = (e.clientX - window.innerWidth / 2) * 0.0002;
                mouseY = (e.clientY - window.innerHeight / 2) * 0.0002;
            });

            let clock = new THREE.Clock();

            function animate() {
                requestAnimationFrame(animate);
                const time = clock.getElapsedTime();

                // Smooth Rotation
                earth.rotation.y += 0.0015;
                ring1.rotation.z -= 0.003;
                ring2.rotation.x += 0.002;
                satGroup.rotation.y += 0.008;

                // Energy Pulse
                earthMaterial.emissiveIntensity = 0.5 + Math.sin(time * 2) * 0.2;

                // Widget Parallax
                camera.position.x += (mouseX * 5 - camera.position.x) * 0.1;
                camera.position.y += (-mouseY * 5 - camera.position.y) * 0.1;
                camera.lookAt(scene.position);

                composer.render();
            }

            // Responsiveness for Widget
            window.addEventListener('resize', () => {
                camera.aspect = container.clientWidth / container.clientHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(container.clientWidth, container.clientHeight);
                composer.setSize(container.clientWidth, container.clientHeight);
            });

            animate();
        </script>
    </body>
    </html>
    """
    return components.html(html_code, height=height)
