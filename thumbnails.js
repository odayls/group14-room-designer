// file for generating img for catalog.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildProceduralModel } from './lamps.js';

const WIDTH = 320;
const HEIGHT = 240;

const loader = new GLTFLoader();
const cache = new Map();
// one at a time queue for rendering
let queue = Promise.resolve();

let renderer = null;
let scene = null;
let camera = null;

function setup(){
    if(renderer) return;
    renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true
    });

    renderer.setSize(WIDTH, HEIGHT);
    renderer.setPixelRatio(1);

    scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xffffff, 1.6));

    const key = new THREE.DirectionalLight(0xffffff, 2.5);
    key.position.set(3,5,4);
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xe6d8ff, 1.0);
    fill.position.set(-4,2,-3);
    scene.add(fill);

    camera = new THREE.PerspectiveCamera(35, WIDTH / HEIGHT, 0.1, 100);
}

function disposeModel(model){
    model.traverse((object) => {
        if(!object.isMesh) return;
        object.geometry.dispose();

        let materials;
        if (Array.isArray(object.material)){
            materials = object.material;
        } else{
            materials = [object.material];
        }

        materials.forEach((material) => {
            for(const value of Object.values(material)){
                if(value && value.isTexture) value.dispose();
            }
            material.dispose();
        });
    });
}

// LIGHTING: gives back the model for a catalog item (from a file, or built in code for lamps)
function loadModel(item){
    if (item.procedural) {
        return Promise.resolve(buildProceduralModel(item, { withLight: false }).model);
    }
    return new Promise((resolve, reject) => {
        loader.load(item.file, (gltf) => resolve(gltf.scene), undefined, reject);
    });
}

function renderThumbnail(item){
    setup();

    return loadModel(item).then((model) => {
                // center model at origin
                const box = new THREE.Box3().setFromObject(model);
                const size = box.getSize(new THREE.Vector3());
                const center = box.getCenter(new THREE.Vector3());
                model.position.sub(center);
                scene.add(model);

                // back up camera
                const radius = size.length() / 2;
                const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
                const distance = (radius / Math.sin(halfFov)) * 1.1;

                camera.position
                    .set(1,0.7,1)
                    .normalize()
                    .multiplyScalar(distance);
                camera.near = distance / 100;
                camera.far = distance * 10;
                camera.updateProjectionMatrix();
                camera.lookAt(0,0,0);

                renderer.render(scene, camera);
                const url = renderer.domElement.toDataURL('image/png');

                scene.remove(model);
                disposeModel(model);
                return url;
    });
}

export function getThumbnail(item){
    if (item.thumb) return Promise.resolve(item.thumb);
 
    if (!cache.has(item.id)){
        const job = queue.then(() => renderThumbnail(item));
        queue = job.catch(() => {});   // keep going even if one fail
        cache.set(item.id, job);
    }
    return cache.get(item.id);
}


