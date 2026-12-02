// change the room size

import * as THREE from 'three';
import { room, updateRoomGeometry, roomBounds } from './room.js';
import { furnitureObjects, wallBoundaries, checkCollision, isWallItem, reattachToWall, refreshSupports } from './furniture.js';
import { updateSelectionBox } from './selection.js';

// CUSTOM ROOM SIZING
export function updateRoomDimensions(newWidth, newLength, newHeight){
        // save og dimensions
    const oldRoom = {
        width: room.width,
        length: room.length,
        height: room.height
    };

    // save all furniture pos
    const oldPositions = furnitureObjects.map(furniture =>
        furniture.position.clone()
    );

    // update room dimensions
    room.width = newWidth;
    room.length = newLength;
    room.height = newHeight;

    // fit all furniture
    let validResize = true;

    for (const furniture of furnitureObjects) {

        // wall items follow their wall, floor items get pushed inside
        if (isWallItem(furniture)) {
            reattachToWall(furniture);
        } else {
            wallBoundaries(furniture);
        }

        const box = new THREE.Box3().setFromObject(furniture);
        const bounds = roomBounds();

        // make sure furniture fits inside the room
        if (
            box.min.x < bounds.minX ||
            box.max.x > bounds.maxX ||
            box.min.z < bounds.minZ ||
            box.max.z > bounds.maxZ ||
            box.max.y > room.height
        ) {
            validResize = false;
            break;
        }
    }

    // check for furniture collisions 
    if (validResize) {
        for (const furniture of furnitureObjects) {
            if (checkCollision(furniture)) {
                validResize = false;
                break;
            }
        }
    }

    // if error restore old
    if (!validResize) {

        room.width = oldRoom.width;
        room.length = oldRoom.length;
        room.height = oldRoom.height;

        furnitureObjects.forEach((furniture, index) => {
            furniture.position.copy(oldPositions[index]);
            furniture.updateWorldMatrix(true, true);
        });

        updateSelectionBox();

        alert(
            "Room cannot be resized because the furniture would overlap or not fit."
        );

        // restore input values
        document.getElementById("room-width").value = room.width;
        document.getElementById("room-length").value = room.length;
        document.getElementById("room-height").value = room.height;

        return;
    }
    // LIGHTING: furniture may have been pushed by the walls, so re-seat table lamps
    refreshSupports();
    // rebuild
    updateRoomGeometry();
    updateSelectionBox();
}
