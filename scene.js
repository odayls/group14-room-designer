// scene, camera, renderer, lights, moving controls, rebder rloop
// no furniture simply the things mentioned aboce

import * as THREE from 'three';
// import orbit controls for camera functions (rotate)
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export const container = document.getElementById('scene-container')
export const scene = new THREE.Scene();

// camera
export const camera = new THREE.PerspectiveCamera(
    60, container.clientWidth / container.clientHeight, 0.1, 1000
);
camera.position.set(8, 7, 10);

// renderer
export const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

container.appendChild(renderer.domElement);

// lights
// LIGHTING: exported so lighting.js can change them (day / evening / night)
export const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
scene.add(ambientLight);

export const sunlight = new THREE.DirectionalLight(0xfff5e6, 2);
sunlight.position.set(4, 9, 6);

sunlight.castShadow = true;

// improve shadow quality
sunlight.shadow.mapSize.width = 2048;
sunlight.shadow.mapSize.height = 2048;

// shadow coverage
sunlight.shadow.camera.left = -15;
sunlight.shadow.camera.right = 15;
sunlight.shadow.camera.top = 15;
sunlight.shadow.camera.bottom = -15;

sunlight.shadow.camera.near = 0.5;
sunlight.shadow.camera.far = 40;

// reduce shadow 
sunlight.shadow.bias = -0.0001;
sunlight.shadow.normalBias = 0.02;

scene.add(sunlight);

// camera controls
export const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1, 0);
controls.enableDamping = true;
controls.update();

export const startCameraPosition = camera.position.clone();
export const startCameraTarget = controls.target.clone();

// resizing (keep size from window change)
window.addEventListener('resize', ()=>{
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(container.clientWidth, container.clientHeight);
});

// LIGHTING: other files can register a function that runs every frame
// (it receives the seconds since the last frame). Used for smooth light transitions.
const frameCallbacks = [];
export function onFrame(callback) {
    frameCallbacks.push(callback);
}
const clock = new THREE.Clock();

// animation loop. main calls this 
export function startRenderLoop() {
    function animate() {
        requestAnimationFrame(animate);
        const delta = Math.min(clock.getDelta(), 0.1);
        for (const callback of frameCallbacks) callback(delta);
        controls.update();
        renderer.render(scene, camera);
    }
    animate();
}
