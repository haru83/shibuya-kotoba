// Cycle 48: tree-shaken three.js entry.
// Only the THREE.* symbols game code actually references (grep-verified
// across game/js, excluding lib/) plus GLTFLoader. Internal three
// dependencies are pulled in by the bundler automatically.
// Rebuild: see scripts/build-three.mjs (pinned three@0.178.0, r178).
// Cycle 341: +7 symbols for vendored 00GameDevs VFX modules
// (game/js/vfx/, MIT) which import 'three' via importmap shim.
// If game code starts using a new THREE.* symbol, add it here and
// rebuild — validate-content guards the symbol list against the code.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

window.THREE = {
  ACESFilmicToneMapping: T.ACESFilmicToneMapping,
  AdditiveBlending: T.AdditiveBlending,
  BackSide: T.BackSide,
  BoxGeometry: T.BoxGeometry,
  BufferAttribute: T.BufferAttribute,
  BufferGeometry: T.BufferGeometry,
  CanvasTexture: T.CanvasTexture,
  CapsuleGeometry: T.CapsuleGeometry,
  CircleGeometry: T.CircleGeometry,
  Color: T.Color,
  ConeGeometry: T.ConeGeometry,
  CylinderGeometry: T.CylinderGeometry,
  DataTexture: T.DataTexture,
  DirectionalLight: T.DirectionalLight,
  DodecahedronGeometry: T.DodecahedronGeometry,
  DoubleSide: T.DoubleSide,
  DynamicDrawUsage: T.DynamicDrawUsage,
  EdgesGeometry: T.EdgesGeometry,
  ExtrudeGeometry: T.ExtrudeGeometry,
  Fog: T.Fog,
  FrontSide: T.FrontSide,
  GridHelper: T.GridHelper,
  Group: T.Group,
  HemisphereLight: T.HemisphereLight,
  InstancedBufferAttribute: T.InstancedBufferAttribute,
  InstancedMesh: T.InstancedMesh,
  LineBasicMaterial: T.LineBasicMaterial,
  LineSegments: T.LineSegments,
  LinearFilter: T.LinearFilter,
  MathUtils: T.MathUtils,
  Matrix4: T.Matrix4,
  Mesh: T.Mesh,
  MeshBasicMaterial: T.MeshBasicMaterial,
  MeshToonMaterial: T.MeshToonMaterial,
  NearestFilter: T.NearestFilter,
  NormalBlending: T.NormalBlending,
  Object3D: T.Object3D,
  OctahedronGeometry: T.OctahedronGeometry,
  PerspectiveCamera: T.PerspectiveCamera,
  PlaneGeometry: T.PlaneGeometry,
  PointLight: T.PointLight,
  Points: T.Points,
  PointsMaterial: T.PointsMaterial,
  Quaternion: T.Quaternion,
  RGBAFormat: T.RGBAFormat,
  Raycaster: T.Raycaster,
  RepeatWrapping: T.RepeatWrapping,
  RingGeometry: T.RingGeometry,
  SRGBColorSpace: T.SRGBColorSpace,
  Scene: T.Scene,
  ShaderMaterial: T.ShaderMaterial,
  Shape: T.Shape,
  SphereGeometry: T.SphereGeometry,
  Sprite: T.Sprite,
  SpriteMaterial: T.SpriteMaterial,
  TorusGeometry: T.TorusGeometry,
  Vector2: T.Vector2,
  Vector3: T.Vector3,
  WebGLRenderer: T.WebGLRenderer,
};
window.GLTFLoader = GLTFLoader;
