// room contains size, floor, walls, floor texture and wallpaper
// connects to scene

import * as THREE from 'three';
import { scene } from './scene.js';

// room dimenstion
export const room = {
    width:10, // will be x axis
    length:10, // will be z axis
    height: 5 // will be y axis
};

// FLOOR
const textureLoader = new THREE.TextureLoader();
const floorTextureFiles = {
    wood: "./textures/floors/wood_floor1.jpg",
    floor2: "./textures/floors/m1.jpg",
    floor3: "./textures/floors/wf2.jpg",
    floor4: "./textures/floors/wf3.jpg"
};
const floorTextures = {};
for (const [name, path] of Object.entries(floorTextureFiles)) {
    const texture = textureLoader.load(path);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    floorTextures[name] = texture;
}
let currentFloorTexture = "wood";
let currentFloorMap = floorTextures[currentFloorTexture];

// one texture tile covers about 2.5 world units
const TILE_SIZE = 2.5;

function updateFloorTexture(){
    currentFloorMap.repeat.set(
        room.width / TILE_SIZE, room.length / TILE_SIZE);
}

updateFloorTexture();   
// let the texture to repeat
//woodTexture.wrapS = THREE.RepeatWrapping;
//woodTexture.wrapT = THREE.RepeatWrapping;

// repeat the wood pattern across the floor
//woodTexture.repeat.set(4, 4);

// correct color appearance
//woodTexture.colorSpace = THREE.SRGBColorSpace;

// create the floor material
const floorMaterial = new THREE.MeshStandardMaterial({
    map: currentFloorMap,
    roughness: 0.85,
    metalness: 0
});

export function setFloorTexture(choice) {
    const texture = floorTextures[choice];
    if (!texture) {
        console.warn("Floor texture not found:", choice);
        return;
    }
    currentFloorTexture = choice;
    currentFloorMap = texture;
    updateFloorTexture();
    floorMaterial.map = currentFloorMap;
    floorMaterial.needsUpdate = true;
}

const floorGeometry = new THREE.BoxGeometry(room.width, 0.2, room.length);
const floor = new THREE.Mesh(floorGeometry, floorMaterial);
floor.position.y = -0.1;
scene.add(floor);
floor.receiveShadow = true;


// WALL
const wallMaterial = new THREE.MeshStandardMaterial({
    color:0xf2eee8, side: THREE.DoubleSide
});
let currentWallpaper = "none";

const wallpaperFiles = {
    tile: "./textures/wallpaper/tile1.jpg",
    spotted: "./textures/wallpaper/spotted.jpg",
};

const wallpaperLoader = new THREE.TextureLoader();
const wallpaperTextures = {};

for (const [name, path] of Object.entries(wallpaperFiles)) {

    const texture = wallpaperLoader.load(path);

    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;

    texture.colorSpace = THREE.SRGBColorSpace;

    texture.repeat.set(3, 2);

    wallpaperTextures[name] = texture;
}


// backwall
const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(
        room.width, room.height, 0.2
    ),
    wallMaterial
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
    wallMaterial
);

leftWall.position.set(
    -room.width / 2, room.height / 2, 0
);

scene.add(leftWall);
leftWall.receiveShadow = true;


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
}

// set solid paint
export function setWallColor(hex){
    currentWallpaper = "none";
    wallMaterial.map = null;
    wallMaterial.color.set(hex);
    wallMaterial.needsUpdate = true;
}

// choose wallpaper if none use hex
export function setWallpaper(choice, paintHex){
    currentWallpaper = choice;
    if (choice === "none") {
        wallMaterial.map = null;
        wallMaterial.color.set(paintHex);
    } else {
        wallMaterial.map = wallpaperTextures[choice];
        wallMaterial.color.set(0xffffff);
    }
    wallMaterial.needsUpdate = true;
}

// get current room settings for saving
export function getRoomSettings() {
    return {
        width: room.width,
        length: room.length,
        height: room.height,
        floorTexture: currentFloorTexture,
        wallpaper: currentWallpaper,
        wallColor: "#" + wallMaterial.color.getHexString()
    };
}

// restore room's appearance
export function restoreRoomAppearance(settings) {
    setFloorTexture(settings.floorTexture);
    if (settings.wallpaper === "none") {
        setWallColor(settings.wallColor);
    } else {
        setWallpaper(settings.wallpaper, settings.wallColor);
    }
}