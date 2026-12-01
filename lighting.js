// everything about room lighting
//  - time of day (day / evening / night) -> changes ambient light, sun, and the
//    background behind the room. Changes fade smoothly instead of snapping.
//  - room brightness slider
//  - lamp controls (on/off, color, brightness) for the selected lamp (in the Lighting tab)
//  - "all lamps on/off" buttons
//  - getLightingSettings / restoreLighting so save/load can keep it
//
// The lights themselves are created in scene.js (ambientLight, sunlight).
// The lamps are built in lamps.js and added to the room by furniture.js.

import * as THREE from 'three';
import { ambientLight, sunlight, onFrame } from './scene.js';
import { furnitureObjects } from './furniture.js';
import { getSelected } from './selection.js';
import { applyLampState, isLamp, MAX_LAMP_INTENSITY } from './lamps.js';

const $ = (id) => document.getElementById(id);

// ---------- time of day presets ----------
// "day" is exactly what scene.js / style.css already used, so the room looks
// the same as before until someone picks evening or night.
const PRESETS = {
    day: {
        ambientColor: '#ffffff', ambient: 0.9,
        sunColor: '#fff5e6',     sun: 2.0,
        sunPos: [4, 9, 6],
        skyTop: '#f3ecfb',       skyBottom: '#e3d6f4'
    },
    evening: {
        ambientColor: '#ffcfa3', ambient: 0.45,
        sunColor: '#ff9d5c',     sun: 1.1,
        sunPos: [9, 3.5, 4],     // low sun = long shadows
        skyTop: '#6b4a7a',       skyBottom: '#e8a57c'
    },
    night: {
        ambientColor: '#4a5a9a', ambient: 0.28,
        sunColor: '#8fa6e8',     sun: 0.45,   // moonlight
        sunPos: [-4, 9, 5],
        skyTop: '#0e1330',       skyBottom: '#283060'
    }
};

let mode = 'day';
let brightness = 1;     // multiplies ambient + sun (not lamps)

// what the lights look like right now (moves toward the target each frame)
const current = {
    ambientColor: new THREE.Color(), ambient: 0,
    sunColor: new THREE.Color(),     sun: 0,
    sunPos: new THREE.Vector3(),
    skyTop: new THREE.Color(),       skyBottom: new THREE.Color()
};
const target = {
    ambientColor: new THREE.Color(), ambient: 0,
    sunColor: new THREE.Color(),     sun: 0,
    sunPos: new THREE.Vector3(),
    skyTop: new THREE.Color(),       skyBottom: new THREE.Color()
};

let transitioning = false;

function computeTarget() {
    const p = PRESETS[mode];
    target.ambientColor.set(p.ambientColor);
    target.ambient = p.ambient * brightness;
    target.sunColor.set(p.sunColor);
    target.sun = p.sun * brightness;
    target.sunPos.set(...p.sunPos);
    target.skyTop.set(p.skyTop);
    target.skyBottom.set(p.skyBottom);
}

function copyState(from, to) {
    to.ambientColor.copy(from.ambientColor); to.ambient = from.ambient;
    to.sunColor.copy(from.sunColor);         to.sun = from.sun;
    to.sunPos.copy(from.sunPos);
    to.skyTop.copy(from.skyTop);             to.skyBottom.copy(from.skyBottom);
}

// push the "current" values onto the real lights and the stage background
function applyCurrent() {
    ambientLight.color.copy(current.ambientColor);
    ambientLight.intensity = current.ambient;
    sunlight.color.copy(current.sunColor);
    sunlight.intensity = current.sun;
    sunlight.position.copy(current.sunPos);

    // renderer is transparent, so the sky is the CSS behind the canvas
    const stage = document.querySelector('.stage');
    if (stage) {
        stage.style.background =
            `linear-gradient(180deg, ${current.skyTop.getStyle()} 0%, ${current.skyBottom.getStyle()} 100%)`;
    }
}

// runs every frame (registered with scene.js). Does nothing when settled.
function updateTransition(delta) {
    if (!transitioning) return;
    const k = 1 - Math.exp(-delta * 5);   // ~1 second to settle

    current.ambientColor.lerp(target.ambientColor, k);
    current.ambient += (target.ambient - current.ambient) * k;
    current.sunColor.lerp(target.sunColor, k);
    current.sun += (target.sun - current.sun) * k;
    current.sunPos.lerp(target.sunPos, k);
    current.skyTop.lerp(target.skyTop, k);
    current.skyBottom.lerp(target.skyBottom, k);

    const close =
        Math.abs(target.ambient - current.ambient) < 0.002 &&
        Math.abs(target.sun - current.sun) < 0.002 &&
        current.sunPos.distanceTo(target.sunPos) < 0.01;
    if (close) {
        copyState(target, current);   // snap to the exact values
        transitioning = false;
    }
    applyCurrent();
}

// ---------- public setters ----------

export function setTimeOfDay(newMode) {
    if (!PRESETS[newMode]) return;
    mode = newMode;
    computeTarget();
    transitioning = true;
    document.querySelectorAll('#time-of-day .seg').forEach((b) =>
        b.classList.toggle('active', b.dataset.mode === mode));
}

export function setRoomBrightness(value) {   // 0.3 .. 1.5
    brightness = value;
    computeTarget();
    transitioning = true;
    $('brightness-slider').value = Math.round(value * 100);
    $('brightness-value').textContent = Math.round(value * 100) + '%';
}

// for save/load
export function getLightingSettings() {
    return { mode, brightness };
}

export function restoreLighting(settings) {
    if (!settings) return;
    setRoomBrightness(Number(settings.brightness) || 1);
    setTimeOfDay(settings.mode);
}

// ---------- lamps ----------

let selectedLamp = null;   // lamp currently selected, or null

function allLamps() {
    return furnitureObjects.filter(isLamp);
}

// the "Selected lamp" section of the Lighting tab follows the selected lamp
function syncLampControls() {
    const controls = $('lamp-controls');
    const hint = $('lamp-hint');
    if (!selectedLamp) {
        controls.classList.add('hidden');
        hint.classList.remove('hidden');
        return;
    }
    const state = selectedLamp.userData.lamp;
    controls.classList.remove('hidden');
    hint.classList.add('hidden');
    $('lamp-toggle').textContent = state.on ? 'On' : 'Off';
    $('lamp-toggle').classList.toggle('lamp-off', !state.on);
    $('lamp-color').value = state.color;
    $('lamp-intensity').value = state.intensity;
}

// selection.js is not changed, so we just check what is selected each frame
let lastSelected = null;
function watchSelection() {
    const selected = getSelected();
    if (selected === lastSelected) return;
    lastSelected = selected;
    selectedLamp = isLamp(selected) ? selected : null;
    syncLampControls();
}

function updateLampCount() {
    const n = allLamps().length;
    $('lamp-count').textContent = n === 0
        ? 'No lamps yet. Add one from the Lighting category in the Furniture tab.'
        : n + (n === 1 ? ' lamp' : ' lamps') + ' in the room. Click a lamp to change its color and brightness.';
}

function setAllLamps(on) {
    for (const lamp of allLamps()) {
        lamp.userData.lamp.on = on;
        applyLampState(lamp);
    }
    syncLampControls();
}

// ---------- hook everything up (main.js calls this once) ----------

export function initLighting() {
    // start exactly at "day"
    computeTarget();
    copyState(target, current);
    applyCurrent();
    onFrame(updateTransition);
    onFrame(watchSelection);

    // time of day buttons
    document.querySelectorAll('#time-of-day .seg').forEach((button) => {
        button.addEventListener('click', () => setTimeOfDay(button.dataset.mode));
    });

    // brightness
    $('brightness-slider').addEventListener('input', (event) => {
        setRoomBrightness(Number(event.target.value) / 100);
    });

    // all lamps
    $('all-lamps-on').addEventListener('click', () => setAllLamps(true));
    $('all-lamps-off').addEventListener('click', () => setAllLamps(false));

    // selected lamp (toolbar)
    $('lamp-intensity').max = MAX_LAMP_INTENSITY;

    $('lamp-toggle').addEventListener('click', () => {
        if (!selectedLamp) return;
        selectedLamp.userData.lamp.on = !selectedLamp.userData.lamp.on;
        applyLampState(selectedLamp);
        syncLampControls();
    });
    $('lamp-color').addEventListener('input', (event) => {
        if (!selectedLamp) return;
        selectedLamp.userData.lamp.color = event.target.value;
        applyLampState(selectedLamp);
    });
    $('lamp-intensity').addEventListener('input', (event) => {
        if (!selectedLamp) return;
        selectedLamp.userData.lamp.intensity = Number(event.target.value);
        // moving the slider while the lamp is off turns it on, so you see the change
        selectedLamp.userData.lamp.on = true;
        applyLampState(selectedLamp);
        syncLampControls();
    });

    // furniture.js tells us when something is added or deleted
    document.addEventListener('furniture-changed', () => {
        // a selected lamp may have just been deleted
        if (selectedLamp && !furnitureObjects.includes(selectedLamp)) {
            selectedLamp = null;
            syncLampControls();
        }
        updateLampCount();
    });

    updateLampCount();
    syncLampControls();
}
