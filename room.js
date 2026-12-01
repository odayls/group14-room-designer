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
const woodTexture = textureLoader.load(
    "./textures/floors/wood_floor1.jpg"
);
// one texture tile covers about 2.5 world units
const TILE_SIZE = 2.5;

function updateFloorTexture(){
    woodTexture.repeat.set(
        room.width / TILE_SIZE, room.length / TILE_SIZE);
}

updateFloorTexture();   
// let the texture to repeat
woodTexture.wrapS = THREE.RepeatWrapping;
woodTexture.wrapT = THREE.RepeatWrapping;

// repeat the wood pattern across the floor
woodTexture.repeat.set(4, 4);

// correct color appearance
woodTexture.colorSpace = THREE.SRGBColorSpace;

// create the floor material
const floorMaterial = new THREE.MeshStandardMaterial({
    map: woodTexture,
    roughness: 0.85,
    metalness: 0
});

const floorGeometry = new THREE.BoxGeometry(room.width, 0.2, room.length);
const floor = new THREE.Mesh(floorGeometry, floorMaterial);
floor.position.y = -0.1;
scene.add(floor);
floor.receiveShadow = true;


// WALL
const wallMaterial = new THREE.MeshStandardMaterial({
    color:0xf2eee8, side: THREE.DoubleSide
});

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
    wallMaterial.map = null;
    wallMaterial.color.set(hex);
    wallMaterial.needsUpdate = true;
}

// choose wallpaper if none use hex
export function setWallpaper(choice, paintHex){
    if (choice === "none") {
        wallMaterial.map = null;
        wallMaterial.color.set(paintHex);
    } else {
        wallMaterial.map = wallpaperTextures[choice];
        wallMaterial.color.set(0xffffff);
    }
    wallMaterial.needsUpdate = true;
}