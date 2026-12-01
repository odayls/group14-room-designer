// everything involving objects
// move, rotate, scale, delete
// loading models, list of objs, collision

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { scene } from './scene.js';
import { room, roomBounds, WALL_HALF } from './room.js';
const loader = new GLTFLoader();
import {getSelected, updateSelectionBox, deselectFurniture} from './selection.js';

// every piece of furniture currently in the room
export const furnitureObjects = [];

// Some model files store their parts at an angle inside the file
// (e.g. the bed). Three.js then measures a box around the angled
// parts, which is much bigger than the furniture. This bakes every
// part's position/rotation/scale into its shape and resets the
// transforms, so every bounding box after this fits tightly.
function flattenModel(model){
    model.updateMatrixWorld(true);

    const meshes = [];
    model.traverse((object) => {
        if (object.isMesh) meshes.push(object);
    });

    for (const mesh of meshes) {
        // clone so meshes that share a shape don't get baked twice
        const geometry = mesh.geometry.clone();
        geometry.applyMatrix4(mesh.matrixWorld);
        // a mirrored transform turns faces inside out -> flip them back
        if (mesh.matrixWorld.determinant() < 0) flipFaces(geometry);
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
        mesh.geometry = geometry;
    }

    model.traverse((object) => {
        object.position.set(0, 0, 0);
        object.quaternion.identity();
        object.scale.set(1, 1, 1);
    });
    model.updateMatrixWorld(true);
}

// reverse the corner order of every triangle
function flipFaces(geometry){
    if (!geometry.index) {
        const count = geometry.attributes.position.count;
        geometry.setIndex([...Array(count).keys()]);
    }
    const index = geometry.index.array;
    for (let i = 0; i < index.length; i += 3) {
        const temp = index[i + 1];
        index[i + 1] = index[i + 2];
        index[i + 2] = temp;
    }
    geometry.index.needsUpdate = true;
}

// ADD
export function addFurnitureModel(item){
    loader.load(
        item.file,
        (gltf) => {
            // group for furniture
            const furniture = new THREE.Group();
            // get import
            const model = gltf.scene;

            model.traverse((object) => {
                if (object.isMesh) {
                    object.castShadow = true;
                    object.receiveShadow = true;
                }
            });

            // straighten models that were made crooked in their file
            // (rotationY in catalog.js, degrees) before measuring them
            if (item.rotationY) {
                model.rotation.y = THREE.MathUtils.degToRad(item.rotationY);
            }

            // bake all inner rotations/scales into the shapes so the
            // bounding box fits the real furniture (fixes oversized boxes)
            flattenModel(model);

            //calc of bound box
            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            
            const targetWidth = item.width || 1;
            const scaleFactor = targetWidth / Math.max(size.x, size.z);

            model.scale.setScalar(scaleFactor);
            model.updateWorldMatrix(true, true);

            // calc dimensions after scaling
            const scaledBox = new THREE.Box3().setFromObject(model);
            
            //center model on groups x/z origin
            const scaledCenter = scaledBox.getCenter(new THREE.Vector3());

            model.position.x -= scaledCenter.x;
            model.position.z -= scaledCenter.z;

            // align bottom of model with the floor
            model.position.y -= scaledBox.min.y;
            // bed specific
            model.position.y += item.yOffset || 0;
            // add model into group
            furniture.add(model);

            // save local boundign for outline
            furniture.updateWorldMatrix(true,true);
            furniture.userData.localBox = 
                new THREE.Box3().setFromObject(furniture);
            furniture.userData.type = item.id;
            furniture.userData.name = item.name;
            furniture.userData.item = item;
            // furniture.userData.type = type;

            // find avail pos w collision detection
            const foundPosition = findAvailPos(furniture);

            if(!foundPosition){
                alert("There is not space for your selected item.");
                return;
            }

            scene.add(furniture);
            furnitureObjects.push(furniture);
            console.log(item.name + " model added successfully.");
        },

        undefined,
        (error) => {
            console.error("Error: Loading furniture unsucccessful.", error);
        }
    )
}

// pushes furniture back in sort of
export function wallBoundaries(furniture){
    if(!furniture) return;
    // find current boundary
    furniture.updateWorldMatrix(true, true);
    
    const box = new THREE.Box3().setFromObject(furniture);

    // the boundaries
    const { minX, maxX, minZ, maxZ } = roomBounds();

    // left wall check
    if(box.min.x <minX){
        furniture.position.x += minX - box.min.x;
    }

    if(box.max.x > maxX){
        furniture.position.x -= box.max.x - maxX;
    }
    // updatge boundary after correction
    furniture.updateWorldMatrix(true, true);
    box.setFromObject(furniture);

    // back wall
    if(box.min.z < minZ){
        furniture.position.z += minZ - box.min.z;
    }
    // front
    if(box.max.z >maxZ){
        furniture.position.z -= box.max.z - maxZ;
    }

}

// if overlap, true
export function checkCollision(furniture){
    if (!furniture) return false;
    furniture.updateWorldMatrix(true, true);
    const currentBox = new THREE.Box3().setFromObject(furniture);

    for(const other of furnitureObjects){
        if(other === furniture) continue;
        other.updateWorldMatrix(true, true);
        const otherBox = new THREE.Box3().setFromObject(other);
        const overlapX = 
            currentBox.min.x < otherBox.max.x &&
            currentBox.max.x > otherBox.min.x;

        const overlapZ = 
            currentBox.min.z < otherBox.max.z &&
            currentBox.max.z > otherBox.min.z;

        if (overlapX && overlapZ){
            return true;
        }
    }
    return false; // no collision
}

// looks for a free spot to place furniture. if false = no room.
function findAvailPos(furniture){
    const step = 0.5;
    const bounds = roomBounds();
    // find diff positions
    for(let x = -room.width / 2;
        x <= room.width / 2;
        x +=step
    ){
        for(let z = -room.length / 2; z <= room.length / 2; z += step){
            furniture.position.set(x, 0, z)
            furniture.updateWorldMatrix(true, true);
            // get bondary
            const box = new THREE.Box3().setFromObject(furniture);

            //check if furniture in room
            const insideRoom = 
            box.min.x >= bounds.minX &&
            box.max.x <= bounds.maxX &&
            box.min.z >= bounds.minZ &&
            box.max.z <= bounds.maxZ;

            if(insideRoom && !checkCollision(furniture)){
                return true;
            }
        }
    }
    return false;
}

// move to pos and check collision
export function tryMoveFurniture(furniture, newX, newZ){
    if(!furniture) return;

    const oldPosition = furniture.position.clone();

    furniture.position.x = newX;
    furniture.position.z = newZ;

    wallBoundaries(furniture);

    if(checkCollision(furniture)){
        furniture.position.copy(oldPosition);
    }
    if (getSelected() === furniture) {
        updateSelectionBox();
}

}

// for buttons that show move direction
export function moveFurniture(direction){
    const furniture = getSelected();
    if(!furniture) return;
    const speed = 0.3;
    let newX = furniture.position.x;
    let newZ = furniture.position.z;
    switch(direction){
        case "forward":
            newZ -= speed;
            break;

        case "backward":
            newZ += speed;
            break;

        case "left":
            newX -= speed;
            break;

        case "right":
            newX += speed;
            break;
        
    }
    tryMoveFurniture(furniture, newX, newZ);
}

// rotating
export function rotateFurniture(direction){
    const furniture = getSelected();
    if(!furniture) return;

    const rotationSpeed = Math.PI / 4;
    // save og pos and rot
    const oldRotation = furniture.rotation.y;
    const oldPosition = furniture.position.clone();

    // rotate
    if(direction === "left"){
        furniture.rotation.y -= rotationSpeed;
        }
    
    else if(direction === "right"){
        furniture.rotation.y += rotationSpeed;
    }

   wallBoundaries(furniture);

   if(checkCollision(furniture)){
    furniture.rotation.y = oldRotation;
    furniture.position.copy(oldPosition);
   }
   updateSelectionBox();
}

// scaling function from 50 to 150.
export function scaleFurniture(value){
    const furniture = getSelected(); 
    if(!furniture) return;
    const scale = value / 100;
    const previousScale = furniture.scale.x;
    const previousPosition = furniture.position.clone();

    // try resizing
    furniture.scale.setScalar(scale);
    furniture.updateWorldMatrix(true, true);

    const box = new THREE.Box3().setFromObject(furniture);

    // reject if furniture is larger than the room
    if (
        box.max.x - box.min.x > room.width - WALL_HALF ||
        box.max.z - box.min.z > room.length - WALL_HALF
    ) {
        furniture.scale.setScalar(previousScale);
        updateSelectionBox();
        return;
    }

    // furniture in walls
    wallBoundaries(furniture);

    // dont scale if overalp
    if (checkCollision(furniture)) {
        furniture.scale.setScalar(previousScale);
        furniture.position.copy(previousPosition);
    }
    updateSelectionBox();
}

// DELETE
export function deleteFurniture(){
    const furniture = getSelected();
    if(!furniture) return;
    deselectFurniture();
    scene.remove(furniture);

    const index = furnitureObjects.indexOf(furniture);

    if(index !== -1){
        furnitureObjects.splice(index, 1);
    }

    furniture.traverse((object) => {
        if(object.isMesh){
            object.geometry.dispose();
            if(Array.isArray(object.material)){
                object.material.forEach(m => m.dispose());
            }
            else {
                object.material.dispose();
            }
        }
    });
}