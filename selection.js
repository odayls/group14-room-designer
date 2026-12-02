// for clicking and draggin items
// for outline and toolbar
import * as THREE from 'three';
import { scene, camera, renderer, controls } from './scene.js';
import { furnitureObjects, tryMoveFurniture, isWallItem, tryMoveOnWall } from './furniture.js';
import { room, roomBounds } from './room.js';
import { isWalking } from './walk.js';

let selectedFurniture = null;
let selectionBox= null; // outline
let isDragging = false;

const raycaster= new THREE.Raycaster();
const mouse = new THREE.Vector2();

// floor plane for mouse -> x/z to drag
const dragPlane = new THREE.Plane(
    new THREE.Vector3(0, 1, 0 ), 0
);
const dragPoint = new THREE.Vector3();
const dragOffset = new THREE.Vector3();

// wall items: where you grabbed it relative to its position
const wallDragOffset = { along: 0, y: 0 };

// finds the spot on a wall under the mouse (inside face of the
// back or left wall). returns { wall, along, y } or null.
function wallUnderMouse(){
    const bounds = roomBounds();
    const point = new THREE.Vector3();
    const hits = [];

    // back wall: the plane z = minZ
    const backPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -bounds.minZ);
    if (raycaster.ray.intersectPlane(backPlane, point) &&
        point.x >= bounds.minX && point.x <= bounds.maxX &&
        point.y >= 0 && point.y <= room.height) {
        hits.push({ wall: "back", along: point.x, y: point.y,
            distance: point.distanceTo(raycaster.ray.origin) });
    }

    // left wall: the plane x = minX
    const leftPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), -bounds.minX);
    if (raycaster.ray.intersectPlane(leftPlane, point) &&
        point.z >= bounds.minZ && point.z <= bounds.maxZ &&
        point.y >= 0 && point.y <= room.height) {
        hits.push({ wall: "left", along: point.z, y: point.y,
            distance: point.distanceTo(raycaster.ray.origin) });
    }

    if (hits.length === 0) return null;
    // the closer wall is the one you're pointing at
    hits.sort((a, b) => a.distance - b.distance);
    return hits[0];
}

// start dragging + stop the camera from orbiting
function startDragging(event){
    isDragging = true;
    controls.enabled = false;
    renderer.domElement.setPointerCapture(event.pointerId);
}

export function getSelected(){
    return selectedFurniture;
}

// keep outline on furniture
export function updateSelectionBox(){
    if(!selectionBox || !selectedFurniture) return;

    // Keep the selection outline aligned with the furniture
    selectionBox.position.copy(selectedFurniture.position);
    selectionBox.rotation.copy(selectedFurniture.rotation);
    selectionBox.scale.copy(selectedFurniture.scale);

    // Convert rotation from radians to degrees
    const degrees = THREE.MathUtils.radToDeg(
        selectedFurniture.rotation.y
    );

    const rotation = Math.round(
        ((degrees % 360) + 360) % 360
    ) % 360;

    // Update rotation display
    document.getElementById("rotation-value").textContent =
        rotation + "°";

    // Update furniture position display
    const x = selectedFurniture.position.x.toFixed(2);
    const z = selectedFurniture.position.z.toFixed(2);

    document.getElementById("position-value").textContent =
        `X: ${x}, Z: ${z}`;
}

export function selectFurniture(furniture){
    deselectFurniture();
    selectedFurniture = furniture;

    // Calculate selection bounds from actual furniture geometry
furniture.updateWorldMatrix(true, true);

const localBox = new THREE.Box3();

const inverseMatrix = furniture.matrixWorld.clone().invert();

furniture.traverse((child) => {
    if (child.isMesh && child.geometry) {
        child.geometry.computeBoundingBox();

        const meshBox = child.geometry.boundingBox.clone();

        const relativeMatrix = new THREE.Matrix4()
            .multiplyMatrices(inverseMatrix, child.matrixWorld);

        meshBox.applyMatrix4(relativeMatrix);
        localBox.union(meshBox);
    }
});

// Use original bounds if no mesh geometry was found
if (localBox.isEmpty()) {
    localBox.copy(furniture.userData.localBox);
}

// Add a small amount of padding around the furniture
localBox.expandByScalar(0.01);

const size = localBox.getSize(new THREE.Vector3());
const center = localBox.getCenter(new THREE.Vector3());

const boxGeometry = new THREE.BoxGeometry(
    size.x,
    size.y,
    size.z
);

const outlineGeometry = new THREE.EdgesGeometry(boxGeometry);

boxGeometry.dispose();

outlineGeometry.translate(center.x, center.y, center.z);
 
    selectionBox = new THREE.LineSegments(
    outlineGeometry,
    new THREE.LineBasicMaterial({
        color: 0xb58aff,
        transparent: true,
        opacity: 1,
        depthTest: true
    })
);

selectionBox.renderOrder = 999;
    selectionBox.raycast = () => {}; // outline should not be clickable
 
    scene.add(selectionBox);
    updateSelectionBox();
    document.getElementById("item-toolbar")
        .classList.remove("hidden");

    document.getElementById("selected-name").textContent =
         furniture.userData.name || furniture.userData.type;
    // display selected furnitures current size
const currentSize = Math.round(furniture.scale.x * 100);

document.getElementById("scale-slider").value = currentSize;
document.getElementById("scale-value").textContent =
    currentSize + "%";

    // wall items always face the room, so rotating is switched off
    const onWall = isWallItem(furniture);
    for (const id of ["rotate-left", "rotate-right"]) {
        const button = document.getElementById(id);
        button.disabled = onWall;
        button.title = onWall
            ? "Wall items face the room"
            : (id === "rotate-left" ? "Rotate Left (E)" : "Rotate Right (R)");
    }
}

// deselect function
export function deselectFurniture() {
    selectedFurniture = null;

    if (selectionBox) {
        scene.remove(selectionBox);
        selectionBox.geometry.dispose();
        selectionBox.material.dispose();
        selectionBox = null;
    }

    document.getElementById("item-toolbar")
        .classList.add("hidden");
}

// MOUSE
function updateMouse(event){
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
}

// click = select and drag
renderer.domElement.addEventListener("pointerdown", (event)=>{
    if(event.button !==0)
        return;
    // no selecting/dragging furniture while walking around
    if(isWalking()) return;
    updateMouse(event);

    const intersect = raycaster.intersectObjects(
        furnitureObjects, true
    );

    if(intersect.length === 0){
        deselectFurniture();
        return;
    }

    let clickedObject = intersect[0].object;
    while(
        clickedObject.parent &&
        !furnitureObjects.includes(clickedObject)
    ){
        clickedObject=clickedObject.parent;
    }

    if(!furnitureObjects.includes(clickedObject)) return;
    selectFurniture(clickedObject);

    // wall items drag along the wall surface
    if(isWallItem(selectedFurniture)){
        const hit = wallUnderMouse();
        if(!hit) return;
        const furniture = selectedFurniture;
        const along = furniture.userData.wall === "back"
            ? furniture.position.x : furniture.position.z;
        wallDragOffset.along =
            hit.wall === furniture.userData.wall ? along - hit.along : 0;
        wallDragOffset.y = furniture.position.y - hit.y;
        startDragging(event);
        return;
    }

    if(!raycaster.ray.intersectPlane(dragPlane, dragPoint)){
        return;
    }

    dragOffset.copy(selectedFurniture.position).sub(dragPoint);
    startDragging(event);
});

// dragging
renderer.domElement.addEventListener("pointermove", (event) =>{
    if(!isDragging || !selectedFurniture) return;
    updateMouse(event);

    if(isWallItem(selectedFurniture)){
        const hit = wallUnderMouse();
        if(!hit) return;
        // jumped to the other wall -> center it under the mouse
        if(hit.wall !== selectedFurniture.userData.wall){
            wallDragOffset.along = 0;
        }
        tryMoveOnWall(
            selectedFurniture,
            hit.wall,
            hit.along + wallDragOffset.along,
            hit.y + wallDragOffset.y
        );
        return;
    }

    if(raycaster.ray.intersectPlane(dragPlane, dragPoint)){
        tryMoveFurniture(
            selectedFurniture,
            dragPoint.x + dragOffset.x,
            dragPoint.z + dragOffset.z
        );
    }
});

// stop dragging
function stopDragging(){
    // only when a drag was really happening. otherwise clicking in walk
    // mode would turn the orbit camera back on and fight with walking
    if(!isDragging) return;
    isDragging = false;
    controls.enabled = true;
}

renderer.domElement.addEventListener("pointerup", stopDragging);
renderer.domElement.addEventListener("pointercancel", stopDragging);
renderer.domElement.addEventListener("lostpointercapture", stopDragging);