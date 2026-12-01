// buttons sliders and key are set to work here

import { scene, camera, renderer, controls, startCameraPosition, startCameraTarget } from './scene.js';
import { setWallColor, setWallpaper, setFloor } from './room.js';
import { toggleWalk, exitWalk } from './walk.js';
import {
    moveFurniture,
    rotateFurniture,
    scaleFurniture,
    deleteFurniture
} from './furniture.js';
import { getSelected, deselectFurniture, updateSelectionBox } from './selection.js';
import { updateRoomDimensions } from './roomresize.js';
import { saveRoom, loadRoom } from './saveLoad.js';

// helper to look up a button
const $ = (id) => document.getElementById(id);

// action on obj -> refresh
function withSelected(action){
    const furniture = getSelected();
    if (!furniture) return;
    action(furniture);
    updateSelectionBox();
}

function syncScaleUI(furniture) {
    const actualSize = Math.round(furniture.scale.x * 100);

    $("scale-slider").value = actualSize;
    $("scale-value").textContent = actualSize + "%";
}

export function initControls() {
// $ = helper
// MOVE ROTATE
$("move-forward").addEventListener("click",
    () => moveFurniture("forward"));
$("move-back").addEventListener("click",
    () => moveFurniture("backward"));
$("move-left").addEventListener("click",
    () => moveFurniture("left"));
$("move-right").addEventListener("click",
    () => moveFurniture("right"));
$("rotate-left").addEventListener("click",
    () => rotateFurniture("left"));
$("rotate-right").addEventListener("click",
    () => rotateFurniture("right"));

document.addEventListener("keydown", (event)=>{
    if(!getSelected()) return;
    if(
        event.target instanceof HTMLElement &&
        event.target.closest("input, textarea, select, [contenteditable]")
    ){return;}

    if(event.repeat) return;
switch(event.key.toLowerCase()){
    case "r":
        rotateFurniture("right");
        break;

    case "e":
        rotateFurniture("left");
        break;

    case "escape":
        event.preventDefault();
        deselectFurniture();
        break;

    case "delete":
    case "backspace":
        event.preventDefault();
        deleteFurniture();
        break;
}
});

// SCALE

    $("scale-slider").addEventListener("input", () => {
        const furniture = getSelected();
        if (!furniture) return;

        scaleFurniture(Number($("scale-slider").value));
        syncScaleUI(furniture);
    });

    $("reset-scale").addEventListener("click", () => {
        const furniture = getSelected();
        if (!furniture) return;

        scaleFurniture(100);
        syncScaleUI(furniture);
    });

// DELETE DESELECT
    $("delete-furniture").addEventListener("click", () => { deleteFurniture(); 
        });
    $("deselect-btn").addEventListener("click", () => {
    deselectFurniture();
});
// sizing for room tab
    $("apply-room").addEventListener("click", () => {
        const newWidth = Number(
            document.getElementById("room-width").value
        );

        const newLength = Number(
            document.getElementById("room-length").value
        );

        const newHeight = Number(
            document.getElementById("room-height").value
        );

        // validate dimensions
        if (
            !Number.isFinite(newWidth) ||
            !Number.isFinite(newLength) ||
            !Number.isFinite(newHeight) ||
            newWidth < 4 || newWidth > 20 ||
            newLength < 4 || newLength > 20 ||
            newHeight < 3 || newHeight > 10
        ) {
            alert("Please enter valid room dimensions.");
            return;
        }
        updateRoomDimensions(newWidth, newLength, newHeight);
    });


    $("wall-color").addEventListener("input", (event) => {
        // paint color -> solid color filter
        $("wallpaper-select").value = "none";
        setWallColor(event.target.value);
    });
 
    $("wallpaper-select").addEventListener("change", (event) => {
        setWallpaper(event.target.value, $("wall-color").value);
    });

    $("floor-select").addEventListener("change", (event) => {
        setFloor(event.target.value);
    });

    $("walk-toggle").addEventListener("click", toggleWalk);

    $("reset-view").addEventListener("click", () =>{
        exitWalk(); // does nothing if not walking
        camera.position.copy(startCameraPosition);
        controls.target.copy(startCameraTarget);
        controls.update();
    });

    // save and load room
    $("save-room").addEventListener("click", saveRoom);
    $("load-room").addEventListener("click", loadRoom);

    $("export-png").addEventListener("click", () =>{
        renderer.render(scene, camera);
        const link = document.createElement("a");
        link.download = "my-room.png";
        link.href = renderer.domElement.toDataURL("image/png");
        link.click();
    });

}
    
 