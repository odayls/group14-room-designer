// main
import { startRenderLoop } from './scene.js';
import './room.js';        // builds the floor and walls when imported
import './selection.js';   // turns on click and drag
import { addFurnitureModel } from './furniture.js';
import { initCatalogUI } from './ui.js';
import { initControls } from './controls.js';
import { initLighting } from './lighting.js';
 
// clicking catalog item ads it
initCatalogUI((item) => addFurnitureModel(item));
 
// buttons
initControls();

// lighting tab + lamp controls
initLighting();
 
// start drawing
startRenderLoop();

