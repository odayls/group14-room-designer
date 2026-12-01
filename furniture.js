// everything involving objects
// move, rotate, scale, delete
// loading models, list of objs, collision

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { scene } from './scene.js';
import { room } from './room.js';
const loader = new GLTFLoader();
import {getSelected, updateSelectionBox, deselectFurniture} from './selection.js';
// LIGHTING: lamps are built in code (lamps.js) and have a light inside
import { buildProceduralModel, applyLampState, isLamp, LAMP_DEFAULTS, MAX_LAMPS } from './lamps.js';

// every piece of furniture currently in the room
export const furnitureObjects = [];

// ADD
export function addFurnitureModel(item, savedTransform = null){
    // LIGHTING: items with "procedural" in catalog.js are built in code, no .glb to load
    if (item.procedural) {
        if (!savedTransform && furnitureObjects.filter(isLamp).length >= MAX_LAMPS) {
            alert("You can have at most " + MAX_LAMPS + " lamps in a room.");
            return;
        }
        finishAdd(item, savedTransform, buildProceduralModel(item).model);
        return;
    }
    loader.load(
        item.file,
        (gltf) => finishAdd(item, savedTransform, gltf.scene),
        undefined,
        (error) => {
            console.error("Error: Loading furniture unsucccessful.", error);
        }
    );
}

// everything after the model exists (same code as before, just moved out of the loader callback)
function finishAdd(item, savedTransform, model){
            // group for furniture
            const furniture = new THREE.Group();

            model.traverse((object) => {
                if (object.isMesh) {
                    object.castShadow = true;
                    object.receiveShadow = true;
                }
            });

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

            // LIGHTING: lamps remember on/off, color, brightness (restored from a save if there is one)
            if (model.userData.lampRefs) {
                furniture.userData.lampRefs = model.userData.lampRefs;
                furniture.userData.lamp = { ...LAMP_DEFAULTS, ...((savedTransform && savedTransform.lamp) || {}) };
                applyLampState(furniture);
            }

            // restore saved transformation or find avail pos w collision detection
            if (savedTransform){
                furniture.position.fromArray(savedTransform.position);
                furniture.rotation.fromArray(savedTransform.rotation);
                furniture.scale.fromArray(savedTransform.scale);
            } else {
                // LIGHTING: table lamps try to land on a table/desk first
                const foundPosition = (isSurfaceItem(furniture) && placeOnSurface(furniture))
                    || findAvailPos(furniture);
                if (!foundPosition) {
                    alert("There is not space for your selected item.");
                    return;
                }
                if (isSurfaceItem(furniture)) applySupport(furniture);
            }

            scene.add(furniture);
            furnitureObjects.push(furniture);
            notifyFurnitureChanged();
            console.log(item.name + " model added successfully.");
}

// pushes furniture back in sort of
export function wallBoundaries(furniture){
    if(!furniture) return;
    // find current boundary
    furniture.updateWorldMatrix(true, true);
    
    const box = new THREE.Box3().setFromObject(furniture);

    // the boundaries
    const minX = -room.width / 2;
    const maxX = room.width / 2;
    const minZ = -room.length / 2;
    const maxZ = room.length / 2;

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
        if(ignoresCollision(furniture, other)) continue;   // LIGHTING: lamp sitting on a table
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
            box.min.x >= -room.width / 2 &&
            box.max.x <= room.width / 2 &&
            box.min.z >= -room.length / 2 &&
            box.max.z <= room.length / 2;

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
    // LIGHTING: anything sitting on top of this piece is carried along
    const carried = getDependents(furniture);

    furniture.position.x = newX;
    furniture.position.z = newZ;

    wallBoundaries(furniture);
    // LIGHTING: a lamp being dragged changes height when it goes over/off a table
    if (isSurfaceItem(furniture)) applySupport(furniture);

    if(checkCollision(furniture)){
        furniture.position.copy(oldPosition);
    } else {
        const dx = furniture.position.x - oldPosition.x;
        const dz = furniture.position.z - oldPosition.z;
        for (const item of carried) {
            item.position.x += dx;
            item.position.z += dz;
        }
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
   refreshSupports();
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
        box.max.x - box.min.x > room.width ||
        box.max.z - box.min.z > room.length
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
    refreshSupports();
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
    refreshSupports();   // LIGHTING: a lamp on a deleted table drops to the floor
    notifyFurnitureChanged();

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

// clear all furniture currently in the room
export function clearFurniture() {
    deselectFurniture();
    // remove every furniture object from the scene
    for (const furniture of furnitureObjects) {
        scene.remove(furniture);
        // dispose of model resources
        furniture.traverse((object) => {
            if (object.isMesh) {
                object.geometry.dispose();
                if (Array.isArray(object.material)) {
                    object.material.forEach(m => m.dispose());
                } else {
                    object.material.dispose();
                }
            }
        });
    }
    // empty furniture list
    furnitureObjects.length = 0;
    notifyFurnitureChanged();
}


// ---------------------------------------------------------------
// LIGHTING: "surface" items (table lamps) sit on top of other furniture
// instead of colliding with it. Set layer: "surface" in catalog.js.
// Support is worked out from bounding boxes, so it is approximate:
// a lamp sits on the highest piece whose footprint contains its center.
// ---------------------------------------------------------------

function isSurfaceItem(furniture){
    return !!(furniture.userData.item && furniture.userData.item.layer === "surface");
}

// true when two pieces should not block each other (a lamp resting on a table)
function ignoresCollision(a, b){
    const surfaceA = isSurfaceItem(a);
    const surfaceB = isSurfaceItem(b);
    if (surfaceA === surfaceB) {
        // two lamps only collide if they are at the same height
        return surfaceA && Math.abs(a.position.y - b.position.y) > 0.05;
    }
    const lamp = surfaceA ? a : b;
    return lamp.position.y > 0.05;   // lamps on the bare floor still collide normally
}

// set a surface item's height to the top of whatever is under it
function applySupport(furniture){
    let top = 0;
    for (const other of furnitureObjects) {
        if (other === furniture || isSurfaceItem(other)) continue;
        other.updateWorldMatrix(true, true);
        const box = new THREE.Box3().setFromObject(other);
        const inside =
            furniture.position.x >= box.min.x && furniture.position.x <= box.max.x &&
            furniture.position.z >= box.min.z && furniture.position.z <= box.max.z;
        if (inside) top = Math.max(top, box.max.y);
    }
    furniture.position.y = top;
}

// re-check every lamp's height (after rotate, scale, delete, room resize...)
export function refreshSupports(){
    for (const item of furnitureObjects) {
        if (isSurfaceItem(item)) applySupport(item);
    }
}

// surface items currently resting on this piece
function getDependents(support){
    if (isSurfaceItem(support)) return [];
    support.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(support);
    return furnitureObjects.filter((other) =>
        isSurfaceItem(other) &&
        other.position.y > 0.05 &&
        Math.abs(other.position.y - box.max.y) < 0.05 &&
        other.position.x >= box.min.x && other.position.x <= box.max.x &&
        other.position.z >= box.min.z && other.position.z <= box.max.z
    );
}

// put a new surface item on the first low piece (desk/table) it fits on
function placeOnSurface(furniture){
    for (const other of furnitureObjects) {
        if (isSurfaceItem(other)) continue;
        other.updateWorldMatrix(true, true);
        const box = new THREE.Box3().setFromObject(other);
        const height = box.max.y;
        if (height < 0.3 || height > 1.3) continue;   // skip rugs and tall shelves
        const center = box.getCenter(new THREE.Vector3());
        furniture.position.set(center.x, 0, center.z);
        applySupport(furniture);
        if (!checkCollision(furniture)) return true;
    }
    return false;
}

// tells the lighting panel to refresh its lamp count
function notifyFurnitureChanged(){
    document.dispatchEvent(new CustomEvent("furniture-changed"));
}
