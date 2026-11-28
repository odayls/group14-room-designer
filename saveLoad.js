// saving the current room
// loading a room
// taking a screenshot

import { furnitureObjects, addFurnitureModel, clearFurniture } from './furniture.js';
import { CATALOG } from './catalog.js';
import { room, getRoomSettings, restoreRoomAppearance} from './room.js';
import { updateRoomDimensions } from './roomresize.js';

export function saveRoom() {
    // save room appearance and dimensions
    const roomSettings = getRoomSettings();

    // save furniture
    const furnitureData = furnitureObjects.map(furniture => ({
        id: furniture.userData.type,
        position: furniture.position.toArray(),
        rotation: furniture.rotation.toArray(),
        scale: furniture.scale.toArray()
    }));
    // combine everything
    const savedData = { room: roomSettings, furniture: furnitureData};

    localStorage.setItem("savedRoom", JSON.stringify(savedData));
    alert("Room saved successfully!");
}

export function loadRoom() {
    const savedData = localStorage.getItem("savedRoom");
    if (!savedData) {
        alert("No saved room found!");
        return;
    }
    let data;

    try {
        data = JSON.parse(savedData);
    } catch (error) {
        alert("Unable to load saved room data.");
        console.error(error);
        return;
    }

    if (!data.room || !Array.isArray(data.furniture)) {
        alert("Invalid saved room data.");
        return;
    }

    clearFurniture();

    // restore room dimensions
    updateRoomDimensions(
        data.room.width,
        data.room.length,
        data.room.height
    );

    // restore floor and wall appearance
    restoreRoomAppearance(data.room);

    // update dropdown
    document.getElementById("floor-select").value = data.room.floorTexture;
    document.getElementById("wallpaper-select").value = data.room.wallpaper;
    document.getElementById("wall-color").value = data.room.wallColor;

    // restore furniture
    data.furniture.forEach(savedItem => {
        const catalogItem = CATALOG.find(
            item => item.id === savedItem.id
        );
        if (!catalogItem) {
            console.warn("Furniture not found:", savedItem.id);
            return;
        }
        addFurnitureModel(catalogItem, savedItem);
    });

    alert("Loading saved room!");
}
