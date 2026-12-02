// walk-through mode: walk around inside the room at eye height
// click Walk -> mouse looks around + WASD / arrows walk at the same time
// shift to go faster, esc exits

import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { camera, renderer, controls as orbitControls, onFrame } from './scene.js';
import { roomBounds, setWalkWalls } from './room.js';
import { furnitureObjects, isWallItem } from './furniture.js';
import { deselectFurniture } from './selection.js';

const EYE_HEIGHT = 2.3;   // about 1.6 m (1 unit is about 70 cm)
const WALK_SPEED = 3;     // units per second
const RUN_SPEED = 6;      // with shift
const BODY_RADIUS = 0.3;  // how close you can get to walls/furniture

const look = new PointerLockControls(camera, renderer.domElement);

let walking = false;
const keys = new Set();

// camera before walking, so we can put it back
const savedPosition = new THREE.Vector3();
const savedTarget = new THREE.Vector3();

export function isWalking(){
    return walking;
}

export function toggleWalk(){
    if (walking) exitWalk();
    else enterWalk();
}

function enterWalk(){
    deselectFurniture();
    savedPosition.copy(camera.position);
    savedTarget.copy(orbitControls.target);
    orbitControls.enabled = false;
    walking = true;

    // start near the open front-right corner, looking at the back-left corner
    const bounds = roomBounds();
    const start = findStartSpot(bounds);
    camera.position.set(start.x, EYE_HEIGHT, start.z);
    camera.lookAt(bounds.minX, EYE_HEIGHT, bounds.minZ);

    setWalkWalls(true);
    updateWalkUI();
    lockMouse();
}

// hide the cursor so the mouse turns your view.
// browsers only allow this right after a click (like the Walk button).
// if it fails (e.g. clicking Walk again right after Esc), clicking the
// room tries again.
function lockMouse(){
    try {
        const result = renderer.domElement.requestPointerLock();
        if (result && result.catch) result.catch(() => updateWalkUI());
    } catch (error) {
        updateWalkUI();
    }
}

export function exitWalk(){
    if (!walking) return;
    walking = false;
    keys.clear();
    if (look.isLocked) look.unlock();

    camera.position.copy(savedPosition);
    orbitControls.target.copy(savedTarget);
    orbitControls.enabled = true;
    orbitControls.update();

    setWalkWalls(false);
    updateWalkUI();
}

// first free spot, starting at the front-right and moving inward
function findStartSpot(bounds){
    for (let step = 1; step < 20; step++) {
        const x = bounds.maxX - step * 0.5;
        const z = bounds.maxZ - step * 0.5;
        if (x < bounds.minX || z < bounds.minZ) break;
        if (!isBlocked(x, z, getFurnitureBoxes())) return { x, z };
    }
    // room is full, just stand at the front edge
    return { x: bounds.maxX - 1, z: bounds.maxZ - 1 };
}

// floor furniture you can bump into (wall items like mirrors don't block)
function getFurnitureBoxes(){
    const boxes = [];
    for (const furniture of furnitureObjects) {
        if (isWallItem(furniture)) continue;
        furniture.updateWorldMatrix(true, true);
        boxes.push(new THREE.Box3().setFromObject(furniture));
    }
    return boxes;
}

// true if standing at (x, z) would be inside a wall or furniture
function isBlocked(x, z, boxes){
    const bounds = roomBounds();
    if (x < bounds.minX + BODY_RADIUS || x > bounds.maxX - BODY_RADIUS ||
        z < bounds.minZ + BODY_RADIUS || z > bounds.maxZ - BODY_RADIUS) {
        return true;
    }
    for (const box of boxes) {
        if (x > box.min.x - BODY_RADIUS && x < box.max.x + BODY_RADIUS &&
            z > box.min.z - BODY_RADIUS && z < box.max.z + BODY_RADIUS) {
            return true;
        }
    }
    return false;
}

const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const move = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

// runs every frame (hooked into the render loop in scene.js)
function update(delta){
    if (!walking) return;

    const ahead = (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0)
                - (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0);
    const side = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0)
               - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);
    if (ahead === 0 && side === 0) return;

    // flat directions (ignore looking up/down)
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    right.crossVectors(forward, UP);

    const speed = keys.has("ShiftLeft") || keys.has("ShiftRight")
        ? RUN_SPEED : WALK_SPEED;
    move.set(0, 0, 0)
        .addScaledVector(forward, ahead)
        .addScaledVector(right, side)
        .normalize()
        .multiplyScalar(speed * delta);

    const boxes = getFurnitureBoxes();
    const pos = camera.position;
    // if we somehow start inside something, let us walk out
    const stuck = isBlocked(pos.x, pos.z, boxes);

    // move x and z separately so you slide along walls/furniture
    if (stuck || !isBlocked(pos.x + move.x, pos.z, boxes)) pos.x += move.x;
    if (stuck || !isBlocked(pos.x, pos.z + move.z, boxes)) pos.z += move.z;
    pos.y = EYE_HEIGHT;
}
onFrame(update);

// KEYBOARD
const MOVE_KEYS = ["KeyW", "KeyA", "KeyS", "KeyD",
    "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
    "ShiftLeft", "ShiftRight"];

document.addEventListener("keydown", (event) => {
    if (!walking) return;
    if (event.target instanceof HTMLElement &&
        event.target.closest("input, textarea, select, [contenteditable]")) return;

    // (while the mouse is locked the browser handles esc itself and
    // we exit through the "unlock" event below instead)
    if (event.code === "Escape") {
        exitWalk();
        return;
    }
    if (MOVE_KEYS.includes(event.code)) {
        keys.add(event.code);
        event.preventDefault(); // stop arrows from scrolling
    }
});

document.addEventListener("keyup", (event) => {
    keys.delete(event.code);
});

// stop walking if the window loses focus (keys could get "stuck")
window.addEventListener("blur", () => keys.clear());

// MOUSE
// backup: if locking failed, clicking the room tries again
renderer.domElement.addEventListener("click", () => {
    if (walking && !look.isLocked) lockMouse();
});
look.addEventListener("lock", updateWalkUI);
// esc (or alt-tab) frees the mouse -> leave walk mode in one step
look.addEventListener("unlock", exitWalk);

// UI: button text + hint box
function updateWalkUI(){
    const button = document.getElementById("walk-toggle");
    const hint = document.getElementById("walk-hint");
    button.textContent = walking ? "Exit Walk" : "Walk";
    button.classList.toggle("btn-primary", walking);
    button.classList.toggle("btn-ghost", !walking);
    hint.classList.toggle("hidden", !walking);
    // ask the browser, look.isLocked is still old when "lock" fires
    hint.textContent = document.pointerLockElement === renderer.domElement
        ? "WASD / arrows to walk · Shift to go faster · Esc to exit"
        : "Click the room to look around · Esc to exit";
    renderer.domElement.classList.toggle("walking", walking);
}
