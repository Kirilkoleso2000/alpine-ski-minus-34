import * as THREE from 'three';
import './ui/styles.css';
import { AlpineTrack, TrackTerrainMesh } from './world/track';
import { InputController } from './core/input';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b2738);

const camera = new THREE.PerspectiveCamera(78, window.innerWidth / window.innerHeight, 0.08, 1200);
const track = new AlpineTrack();
const terrain = new TrackTerrainMesh(new THREE.MeshNormalMaterial());
scene.add(terrain.mesh);

const input = new InputController(canvas, {
  onRestart: () => {
    skierZ = 0;
  },
  onTogglePause: () => {},
  onCycleWeather: () => {},
  onAnyInteraction: () => {},
});

let skierZ = 0;
let lastTime = performance.now();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight, false);
});

function loop(now: number): void {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  input.update(dt);
  skierZ -= 18 * dt;
  const x = track.getCenterX(skierZ);
  const y = track.getHeight(x, skierZ) + 1.65;
  terrain.update(track, skierZ);
  camera.position.set(x, y, skierZ);
  camera.lookAt(track.getCenterX(skierZ - 20), track.getHeight(track.getCenterX(skierZ - 20), skierZ - 20) + 1.2, skierZ - 20);
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
