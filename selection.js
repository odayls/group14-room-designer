// for clicking and draggin items
// for outline and toolbar
import * as THREE from 'three';
import { scene, camera, renderer, controls } from './scene.js';
import { furnitureObjects, tryMoveFurniture } from './furniture.js';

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

    if(!raycaster.ray.intersectPlane(dragPlane, dragPoint)){
        return;
    }

    dragOffset.copy(selectedFurniture.position).sub(dragPoint);
    isDragging= true;
    controls.enabled = false;
    renderer.domElement.setPointerCapture(event.pointerId);
});

// dragging
renderer.domElement.addEventListener("pointermove", (event) =>{
    if(!isDragging || !selectedFurniture) return;
    updateMouse(event);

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
    isDragging = false;
    controls.enabled = true;
}

renderer.domElement.addEventListener("pointerup", stopDragging);
renderer.domElement.addEventListener("pointercancel", stopDragging);
renderer.domElement.addEventListener("lostpointercapture", stopDragging);