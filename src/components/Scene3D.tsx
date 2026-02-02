"use client";

import { useEffect, useRef, useState, useImperativeHandle, forwardRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { applyDepthToGeometry, exportToOBJ } from "@/lib/modelGenerator";

interface Scene3DProps {
    originalImage: string;
    depthMap: string;      // The Grayscale depth map
    heatmap: string;       // The Colorized depth map (Green/Blue)
    showHeatmap: boolean;  // Toggle between Original vs Heatmap texture
    displacementScale: number; // User controlled slider (0.0 to 1.0)
}

export interface Scene3DRef {
    exportModel: () => string; // Returns OBJ string
}

const Scene3D = forwardRef<Scene3DRef, Scene3DProps>(({
    originalImage,
    depthMap,
    heatmap,
    showHeatmap,
    displacementScale
}, ref) => {
    const mountRef = useRef<HTMLDivElement>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const planeRef = useRef<THREE.Mesh | null>(null);

    // Track if we need to update geometry
    const [isGeometryDirty, setIsGeometryDirty] = useState(false);

    // Expose Export Function
    useImperativeHandle(ref, () => ({
        exportModel: () => {
            if (planeRef.current) {
                return exportToOBJ(planeRef.current);
            }
            return "";
        }
    }));

    useEffect(() => {
        if (!mountRef.current) return;

        // --- SETUP ---
        const width = mountRef.current.clientWidth;
        const height = mountRef.current.clientHeight;

        const scene = new THREE.Scene();
        sceneRef.current = scene;

        const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
        camera.position.z = 2.5;
        camera.position.y = 1.5;
        camera.lookAt(0, 0, 0);

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(width, height);
        rendererRef.current = renderer;
        mountRef.current.appendChild(renderer.domElement);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;

        // --- LIGHTS ---
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
        scene.add(ambientLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
        dirLight.position.set(5, 5, 5);
        scene.add(dirLight);

        // --- OBJECT ---
        // 256x256 segments = ~65k vertices
        const geometry = new THREE.PlaneGeometry(3, 3, 256, 256);

        // Material - Standard but NO displacementMap (we do it manually)
        const material = new THREE.MeshStandardMaterial({
            side: THREE.DoubleSide,
            wireframe: false,
            roughness: 0.5,
            metalness: 0.1
        });

        const plane = new THREE.Mesh(geometry, material);
        plane.rotation.x = -Math.PI / 2; // Flat on ground
        scene.add(plane);
        planeRef.current = plane;

        // --- ANIMATION LOOP ---
        const animate = () => {
            requestAnimationFrame(animate);
            controls.update();
            renderer.render(scene, camera);
        };
        animate();

        // --- CLEANUP ---
        return () => {
            if (rendererRef.current && mountRef.current) {
                mountRef.current.removeChild(rendererRef.current.domElement);
                rendererRef.current.dispose();
            }
        };
    }, []);

    // --- APPLY TEXTURES ---
    useEffect(() => {
        if (!planeRef.current) return;
        const loader = new THREE.TextureLoader();
        const textureUrl = showHeatmap ? heatmap : originalImage;

        loader.load(textureUrl, (tex) => {
            if (planeRef.current) {
                const mat = planeRef.current.material as THREE.MeshStandardMaterial;
                mat.map = tex;
                mat.needsUpdate = true;
            }
        });
    }, [heatmap, originalImage, showHeatmap]);

    // --- APPLY GEOMETRY DISPLACEMENT (CPU) ---
    // This runs when depthMap or displacementScale changes
    useEffect(() => {
        const updateGeometry = async () => {
            if (!planeRef.current || !depthMap) return;

            // We need to reset geometry to flat before applying new scale? 
            // Actually applyDepthToGeometry sets Z absolute.
            // But if we change scale, we re-run it.
            const mesh = planeRef.current;
            const geo = mesh.geometry as THREE.PlaneGeometry;

            try {
                // Apply CPU displacement
                await applyDepthToGeometry(geo, depthMap, displacementScale, true);
            } catch (e) {
                console.error("Failed to apply geometry displacement:", e);
            }
        };

        updateGeometry();
    }, [depthMap, displacementScale]);

    return (
        <div ref={mountRef} className="w-full h-full rounded-3xl overflow-hidden cursor-move touch-none bg-gradient-to-b from-gray-900 to-black" />
    );
});

Scene3D.displayName = "Scene3D";
export default Scene3D;
