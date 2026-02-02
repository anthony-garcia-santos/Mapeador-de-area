"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

interface Scene3DProps {
    originalImage: string;
    depthMap: string;      // The Grayscale depth map
    heatmap: string;       // The Colorized depth map (Green/Blue)
    showHeatmap: boolean;  // Toggle between Original vs Heatmap texture
    displacementScale: number; // User controlled slider (0.0 to 1.0)
}

export default function Scene3D({
    originalImage,
    depthMap,
    heatmap,
    showHeatmap,
    displacementScale
}: Scene3DProps) {
    const mountRef = useRef<HTMLDivElement>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const planeRef = useRef<THREE.Mesh | null>(null);

    useEffect(() => {
        if (!mountRef.current) return;

        // --- SETUP ---
        const width = mountRef.current.clientWidth;
        const height = mountRef.current.clientHeight;

        const scene = new THREE.Scene();
        sceneRef.current = scene;
        // scene.background = new THREE.Color(0x050505); // Match app bg or transparent

        const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
        camera.position.z = 2;
        camera.position.y = 1;
        camera.lookAt(0, 0, 0);

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(width, height);
        rendererRef.current = renderer;
        mountRef.current.appendChild(renderer.domElement);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;

        // --- LIGHTS ---
        const ambientLight = new THREE.AmbientLight(0xffffff, 1);
        scene.add(ambientLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 1);
        dirLight.position.set(5, 5, 5);
        scene.add(dirLight);

        // --- OBJECT ---
        // We create a temporary plane. The real one comes when textures load.
        const geometry = new THREE.PlaneGeometry(3, 3, 256, 256); // High segments for displacement
        // Material
        const material = new THREE.MeshStandardMaterial({
            side: THREE.DoubleSide,
            displacementScale: displacementScale,
            wireframe: false,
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

    // --- UPDATE TEXTURES WHEN PROPS CHANGE ---
    useEffect(() => {
        if (!planeRef.current) return;

        const loader = new THREE.TextureLoader();

        // Load Displacment (Always needed)
        loader.load(depthMap, (dispTex) => {
            if (planeRef.current) {
                const mat = planeRef.current.material as THREE.MeshStandardMaterial;
                mat.displacementMap = dispTex;
                mat.needsUpdate = true;
            }
        });

        // Load Color Texture (Heatmap or Original)
        const textureUrl = showHeatmap ? heatmap : originalImage;
        loader.load(textureUrl, (colorTex) => {
            if (planeRef.current) {
                const mat = planeRef.current.material as THREE.MeshStandardMaterial;
                mat.map = colorTex;
                mat.needsUpdate = true;
            }
        });

    }, [depthMap, heatmap, originalImage, showHeatmap]);

    // --- UPDATE SCALE ---
    useEffect(() => {
        if (planeRef.current) {
            const mat = planeRef.current.material as THREE.MeshStandardMaterial;
            mat.displacementScale = displacementScale;
            // mat.needsUpdate = true; // Not usually needed for simple uniform change
        }
    }, [displacementScale]);

    return (
        <div ref={mountRef} className="w-full h-full rounded-3xl overflow-hidden cursor-move touch-none" />
    );
}
