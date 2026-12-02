// lamps built in code (no .glb needed) + the on/off, color and brightness logic.
// A lamp is a normal furniture group that also has a PointLight inside it.
// furniture.js builds it, lighting.js controls it, saveLoad.js saves it.
//
// This file does not import scene.js or furniture.js, so anyone can import it.

import * as THREE from 'three';

// how a lamp starts out. intensity is the PointLight brightness
export const LAMP_DEFAULTS = {
    on: true,
    color: '#ffd9a0',   // warm white
    intensity: 10
};
export const MAX_LAMP_INTENSITY = 30;

// each PointLight costs a little speed on every pixel, so keep it small
export const MAX_LAMPS = 8;

// is this furniture group a lamp?
export function isLamp(furniture) {
    return !!(furniture && furniture.userData && furniture.userData.lampRefs);
}

// ---------- materials ----------

function metal(color) {
    return new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.7 });
}

// shade + bulb glow when the lamp is on (emissive is set in applyLampState)
function glowMaterial(color) {
    return new THREE.MeshStandardMaterial({
        color,
        emissive: new THREE.Color(LAMP_DEFAULTS.color),
        emissiveIntensity: 0.9,
        roughness: 0.9,
        side: THREE.DoubleSide
    });
}

function mesh(geometry, material, x, y, z) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    return m;
}

// ---------- the lamp models ----------
// all sizes are in room units. catalog "width" must match the widest part
// (x/z) so the model is not rescaled when it is added.

function buildFloorLamp(glowMat, bulbMat) {
    const g = new THREE.Group();
    const dark = metal(0x2b2b33);
    g.add(mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 32), dark, 0, 0.02, 0));   // base
    g.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.45, 12), dark, 0, 0.765, 0)); // pole
    // open ended shade (wide at the bottom)
    g.add(mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.3, 32, 1, true), glowMat, 0, 1.55, 0));
    g.add(mesh(new THREE.SphereGeometry(0.06, 16, 12), bulbMat, 0, 1.5, 0));            // bulb
    return { group: g, bulbPosition: new THREE.Vector3(0, 1.5, 0) };
}

function buildTableLamp(glowMat, bulbMat) {
    const g = new THREE.Group();
    const brass = metal(0xb08d57);
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.03, 24), brass, 0, 0.015, 0));   // base
    g.add(mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.22, 12), brass, 0, 0.14, 0));   // stem
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.2, 28, 1, true), glowMat, 0, 0.34, 0)); // shade
    g.add(mesh(new THREE.SphereGeometry(0.045, 16, 12), bulbMat, 0, 0.3, 0));           // bulb
    return { group: g, bulbPosition: new THREE.Vector3(0, 0.3, 0) };
}

function buildGlobeLamp(glowMat, bulbMat) {
    const g = new THREE.Group();
    const dark = metal(0x3a3a44);
    g.add(mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.04, 24), dark, 0, 0.02, 0));     // base
    g.add(mesh(new THREE.SphereGeometry(0.13, 28, 20), glowMat, 0, 0.17, 0));           // glass globe
    g.add(mesh(new THREE.SphereGeometry(0.04, 12, 10), bulbMat, 0, 0.17, 0));           // bulb
    return { group: g, bulbPosition: new THREE.Vector3(0, 0.17, 0) };
}

const BUILDERS = {
    'floor-lamp': buildFloorLamp,
    'table-lamp': buildTableLamp,
    'globe-lamp': buildGlobeLamp
};

// item = catalog entry with item.procedural = one of the names above.
// returns { model, bulbPosition }. model.userData.lampRefs holds what we need
// to change the light later. withLight=false is for catalog thumbnails
// (a thumbnail should not light up its own scene).
export function buildProceduralModel(item, { withLight = true } = {}) {
    const build = BUILDERS[item.procedural];
    if (!build) throw new Error('Unknown procedural item: ' + item.procedural);

    const shadeMat = glowMaterial(0xfff3dc);
    const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: new THREE.Color(LAMP_DEFAULTS.color),
        emissiveIntensity: 1.5
    });

    const { group, bulbPosition } = build(shadeMat, bulbMat);

    group.traverse((o) => {
        if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });

    let light = null;
    if (withLight) {
        // decay 2 = realistic falloff. no shadows (too slow with many lamps)
        light = new THREE.PointLight(LAMP_DEFAULTS.color, LAMP_DEFAULTS.intensity, 0, 2);
        light.position.copy(bulbPosition);
        group.add(light);
        group.userData.lampRefs = { light, shadeMat, bulbMat };
    }
    return { model: group, bulbPosition };
}

// reads furniture.userData.lamp = { on, color, intensity } and updates the
// light + glowing shade to match. Intensity is set to 0 for "off" instead of
// hiding the light, because adding/removing lights makes three.js recompile
// every material (a visible stutter).
export function applyLampState(furniture) {
    if (!isLamp(furniture)) return;
    const { light, shadeMat, bulbMat } = furniture.userData.lampRefs;
    const state = furniture.userData.lamp;

    light.color.set(state.color);
    light.intensity = state.on ? state.intensity : 0;

    shadeMat.emissive.set(state.color);
    bulbMat.emissive.set(state.color);

    // glow scales a little with brightness so a dim lamp looks dim
    const level = state.on ? 0.35 + 0.65 * Math.min(state.intensity / LAMP_DEFAULTS.intensity, 1.5) : 0;
    shadeMat.emissiveIntensity = state.on ? 0.9 * level : 0;
    bulbMat.emissiveIntensity = state.on ? 1.5 * level : 0;
}
