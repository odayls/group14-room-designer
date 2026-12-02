// room contains size, floor, walls, floor texture and wallpaper
// connects to scene

import * as THREE from 'three';
import { scene, sunlight, onFrame } from './scene.js';

// room dimenstion
export const room = {
    width:10, // will be x axis
    length:10, // will be z axis
    height: 5 // will be y axis
};

// walls are 0.2 thick and centered on the room edge, so their
// inside face is half that (0.1) into the room
export const WALL_HALF = 0.1;

// where furniture is allowed to go. back (-z) and left (-x) have
// walls so they stop at the wall's inside face. front/right are open.
export function roomBounds(){
    return {
        minX: -room.width / 2 + WALL_HALF,
        maxX: room.width / 2,
        minZ: -room.length / 2 + WALL_HALF,
        maxZ: room.length / 2
    };
}

// FLOOR
const textureLoader = new THREE.TextureLoader();

// floor options. to add one: put the image in textures/floors,
// add it here, and add an <option> to floor-select in index.html
const floorFiles = {
    // light oak: Poly Haven "Laminate Floor 02" (CC0)
    lightOak: "./textures/floors/light_oak.jpg",
    parquet: "./textures/floors/wood_floor1.jpg",
    chevron: "./textures/floors/wf3.jpg",
    walnut: "./textures/floors/wf2.jpg",
    marble: "./textures/floors/m1.jpg"
};
// must match the first <option> in floor-select (index.html)
const DEFAULT_FLOOR = "lightOak";

// one texture tile covers about 2.5 world units
const TILE_SIZE = 2.5;

// textures load the first time they're picked, then get reused
const floorTextures = {};

function getFloorTexture(name){
    if (!floorTextures[name]) {
        const texture = textureLoader.load(floorFiles[name]);
        // let the texture repeat across the floor
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        // correct color appearance
        texture.colorSpace = THREE.SRGBColorSpace;
        floorTextures[name] = texture;
    }
    return floorTextures[name];
}

// create the floor material
const floorMaterial = new THREE.MeshStandardMaterial({
    map: getFloorTexture(DEFAULT_FLOOR),
    roughness: 0.85,
    metalness: 0
});

// repeat the pattern based on room size so tiles stay the same size
function updateFloorTexture(){
    floorMaterial.map.repeat.set(
        room.width / TILE_SIZE, room.length / TILE_SIZE);
}
updateFloorTexture();

// switch floor (name = key in floorFiles)
let currentFloor = DEFAULT_FLOOR;
export function setFloor(name){
    if (!floorFiles[name]) return;
    currentFloor = name;
    floorMaterial.map = getFloorTexture(name);
    updateFloorTexture();
    floorMaterial.needsUpdate = true;
}

// OUTSIDE OF THE ROOM
// the floor and walls are boxes. only the side facing into the room
// gets the floor/wallpaper; outsides, tops and edges get this plain color
const shellMaterial = new THREE.MeshStandardMaterial({
    color: 0xdcd6cd,
    roughness: 0.9
});

// box sides in three.js order: [+x, -x, +y(top), -y(bottom), +z, -z]
function insideOnly(insideSide, insideMaterial){
    const materials = Array(6).fill(shellMaterial);
    materials[insideSide] = insideMaterial;
    return materials;
}
const SIDE = { PX: 0, NX: 1, PY: 2, NY: 3, PZ: 4, NZ: 5 };

const floorGeometry = new THREE.BoxGeometry(room.width, 0.2, room.length);
// floor: only the top gets the floor texture
const floor = new THREE.Mesh(floorGeometry, insideOnly(SIDE.PY, floorMaterial));
floor.position.y = -0.1;
scene.add(floor);
floor.receiveShadow = true;


// WALL
const wallMaterial = new THREE.MeshStandardMaterial({
    color:0xf2eee8
});

// the walk mode front/right walls face away from the sun light, so they
// look darker. they get the same paint/wallpaper plus a soft glow equal to
// the sunlight on the wall across from them (front = back, right = left).
const frontWallMaterial = new THREE.MeshStandardMaterial();
const rightWallMaterial = new THREE.MeshStandardMaterial();

// copy the current paint/wallpaper onto the walk mode walls
function syncWalkWallMaterial(){
    for (const material of [frontWallMaterial, rightWallMaterial]) {
        material.color.copy(wallMaterial.color);
        material.map = wallMaterial.map;
        material.emissiveMap = wallMaterial.map;
        material.needsUpdate = true;
    }
    updateWalkWallGlow();
}

// glow follows the sun's color, brightness and direction (day/evening/night)
function updateWalkWallGlow(){
    const distance = sunlight.position.length();
    const glow = (material, towardSun) => {
        material.emissive.copy(wallMaterial.color).multiply(sunlight.color);
        // three.js divides light on a surface by PI, so the glow does too
        material.emissiveIntensity =
            sunlight.intensity * Math.max(0, towardSun / distance) / Math.PI;
    };
    glow(frontWallMaterial, sunlight.position.z); // like the back wall
    glow(rightWallMaterial, sunlight.position.x); // like the left wall
}
syncWalkWallMaterial();

// wallpaper options. to add one: put the image in textures/wallpaper,
// add it here, and add an <option> to wallpaper-select in index.html
const wallpaperFiles = {
    tile: "./textures/wallpaper/tile1.jpg",
    spotted: "./textures/wallpaper/spotted.jpg"
};

// one wallpaper tile covers about 2.5 world units, like the floor
const WALL_TILE_SIZE = 2.5;

// textures load the first time they're picked, then get reused
const wallpaperLoader = new THREE.TextureLoader();
const wallpaperTextures = {};

function getWallpaperTexture(name){
    if (!wallpaperTextures[name]) {
        const texture = wallpaperLoader.load(wallpaperFiles[name]);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.colorSpace = THREE.SRGBColorSpace;
        wallpaperTextures[name] = texture;
    }
    return wallpaperTextures[name];
}

// repeat based on wall size so bricks/planks don't stretch
function updateWallpaperTexture(){
    if (!wallMaterial.map) return;
    wallMaterial.map.repeat.set(
        room.width / WALL_TILE_SIZE, room.height / WALL_TILE_SIZE);
}


// backwall
const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(
        room.width, room.height, 0.2
    ),
    // back wall faces into the room toward +z
    insideOnly(SIDE.PZ, wallMaterial)
);

backWall.position.set(
    0, room.height / 2, -room.length / 2
);
scene.add(backWall);
backWall.receiveShadow = true;

// left wall
const leftWall = new THREE.Mesh(
    new THREE.BoxGeometry(
        0.2, room.height, room.length
    ),
    // left wall faces into the room toward +x
    insideOnly(SIDE.PX, wallMaterial)
);

leftWall.position.set(
    -room.width / 2, room.height / 2, 0
);

scene.add(leftWall);
leftWall.receiveShadow = true;

// WALK MODE WALLS
// front and right walls only show in walk mode (walk.js) so you're
// inside a closed room. hidden normally so the camera can see in.
// they don't cast shadows so the room keeps the same lighting.
// no ceiling on purpose, so light still comes in from above.
const frontWall = new THREE.Mesh(
    new THREE.BoxGeometry(room.width, room.height, 0.2),
    // front wall faces into the room toward -z
    insideOnly(SIDE.NZ, frontWallMaterial)
);
frontWall.position.set(0, room.height / 2, room.length / 2);

const rightWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, room.height, room.length),
    // right wall faces into the room toward -x
    insideOnly(SIDE.NX, rightWallMaterial)
);
rightWall.position.set(room.width / 2, room.height / 2, 0);

for (const wall of [frontWall, rightWall]) {
    wall.visible = false;
    wall.receiveShadow = true;
    wall.castShadow = false;
    scene.add(wall);
}

export function setWalkWalls(show){
    frontWall.visible = show;
    rightWall.visible = show;
}

// keep the glow right while the light fades
onFrame(() => {
    if (frontWall.visible) updateWalkWallGlow();
});


// CALLS
export function updateRoomGeometry(){
    floor.geometry.dispose();
    floor.geometry = new THREE.BoxGeometry(room.width, 0.2, room.length);
    updateFloorTexture();
 
    backWall.geometry.dispose();
    backWall.geometry = new THREE.BoxGeometry(room.width, room.height, 0.2);
    backWall.position.set(0, room.height / 2, -room.length / 2);
 
    leftWall.geometry.dispose();
    leftWall.geometry = new THREE.BoxGeometry(0.2, room.height, room.length);
    leftWall.position.set(-room.width / 2, room.height / 2, 0);

    frontWall.geometry.dispose();
    frontWall.geometry = new THREE.BoxGeometry(room.width, room.height, 0.2);
    frontWall.position.set(0, room.height / 2, room.length / 2);

    rightWall.geometry.dispose();
    rightWall.geometry = new THREE.BoxGeometry(0.2, room.height, room.length);
    rightWall.position.set(room.width / 2, room.height / 2, 0);

    updateWallpaperTexture();
}

// set solid paint
let currentWallpaper = "none";
let currentPaint = "#f2eee8";
export function setWallColor(hex){
    currentWallpaper = "none";
    currentPaint = hex;
    wallMaterial.map = null;
    wallMaterial.color.set(hex);
    wallMaterial.needsUpdate = true;
    syncWalkWallMaterial();
}

// choose wallpaper if none use hex
export function setWallpaper(choice, paintHex){
    currentPaint = paintHex;
    currentWallpaper = wallpaperFiles[choice] ? choice : "none";
    if (choice === "none") {
        wallMaterial.map = null;
        wallMaterial.color.set(paintHex);
    } else if (wallpaperFiles[choice]) {
        wallMaterial.map = getWallpaperTexture(choice);
        wallMaterial.color.set(0xffffff);
        updateWallpaperTexture();
    }
    wallMaterial.needsUpdate = true;
    syncWalkWallMaterial();
}

// ---------- save / load ----------

// current room settings for saving
export function getRoomSettings(){
    return {
        width: room.width,
        length: room.length,
        height: room.height,
        floorTexture: currentFloor,
        wallpaper: currentWallpaper,
        wallColor: currentPaint
    };
}

// floor names used by older saves
const LEGACY_FLOORS = { wood: "parquet", floor2: "marble", floor3: "walnut", floor4: "chevron" };

// put a saved floor name into a form setFloor() understands
export function normalizeFloorName(name){
    return floorFiles[name] ? name : (LEGACY_FLOORS[name] || DEFAULT_FLOOR);
}

// restore the room's floor + wall look
export function restoreRoomAppearance(settings){
    setFloor(normalizeFloorName(settings.floorTexture));
    if (settings.wallpaper === "none" || !wallpaperFiles[settings.wallpaper]) {
        setWallColor(settings.wallColor);
    } else {
        setWallpaper(settings.wallpaper, settings.wallColor);
    }
}
