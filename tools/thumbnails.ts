// Runs inside the game page, served by Vite: see build-thumbnails.mjs.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const SIZE = { width: 1280, height: 640 };
const VIEW = new THREE.Vector3(0.95, 0.42, 1.15).normalize(); // front three-quarter, nose to the left

const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(SIZE.width, SIZE.height);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
const studio = new THREE.Scene();
studio.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const key = new THREE.DirectionalLight(0xfff0dc, 2.6), rim = new THREE.DirectionalLight(0xffffff, 2.5);
key.position.set(3, 5, 6);
rim.position.set(-5, 5, -3);
studio.add(key, rim);

/** The vehicle on screen, washed and without its driver, on a transparent background. */
export function photograph(game: any): string {
  const { vehicle, dirt } = game;
  const { body } = vehicle;
  game.renderer.setAnimationLoop(null);
  const place = body.position.clone(), turn = body.quaternion.clone();
  dirt.wash();
  const hidden: THREE.Object3D[] = [];
  body.traverse((o: THREE.Object3D) => {
    if (o.visible && (o === vehicle.rider || o === vehicle.driver || o instanceof THREE.Sprite || o instanceof THREE.Light)) hidden.push(o);
  });
  for (const o of hidden) o.visible = false;
  studio.add(body);
  body.position.set(0, 0, 0);
  body.quaternion.identity();
  const { center, radius } = vehicle.extent.getBoundingSphere(new THREE.Sphere());
  const camera = new THREE.PerspectiveCamera(18, SIZE.width / SIZE.height, 0.5, 200);
  camera.position.copy(center).addScaledVector(VIEW, radius * 1.15 / Math.sin(THREE.MathUtils.degToRad(9)));
  camera.lookAt(center);
  renderer.render(studio, camera);
  const image = renderer.domElement.toDataURL('image/png');
  for (const o of hidden) o.visible = true;
  body.position.copy(place);
  body.quaternion.copy(turn);
  game.scene.add(body);
  game.renderer.setAnimationLoop(game.frame);
  return image;
}
