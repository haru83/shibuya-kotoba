// Cycle 341: ES-module shim so vendored 00GameDevs VFX modules
// (game/js/vfx/*.js, MIT) can `import * as THREE from 'three'`
// via the importmap in index.html, reusing the game's single
// tree-shaken three@0.178.0 bundle (window.THREE) instead of
// loading a second Three.js copy. Keep in sync with
// scripts/three-entry.js (validate-content guards this).
const T = window.THREE;
export const ACESFilmicToneMapping = T.ACESFilmicToneMapping;
export const AdditiveBlending = T.AdditiveBlending;
export const BackSide = T.BackSide;
export const BoxGeometry = T.BoxGeometry;
export const BufferAttribute = T.BufferAttribute;
export const BufferGeometry = T.BufferGeometry;
export const CanvasTexture = T.CanvasTexture;
export const CapsuleGeometry = T.CapsuleGeometry;
export const CircleGeometry = T.CircleGeometry;
export const Color = T.Color;
export const ConeGeometry = T.ConeGeometry;
export const CylinderGeometry = T.CylinderGeometry;
export const DataTexture = T.DataTexture;
export const DirectionalLight = T.DirectionalLight;
export const DodecahedronGeometry = T.DodecahedronGeometry;
export const DoubleSide = T.DoubleSide;
export const DynamicDrawUsage = T.DynamicDrawUsage;
export const EdgesGeometry = T.EdgesGeometry;
export const ExtrudeGeometry = T.ExtrudeGeometry;
export const Fog = T.Fog;
export const FrontSide = T.FrontSide;
export const GridHelper = T.GridHelper;
export const Group = T.Group;
export const HemisphereLight = T.HemisphereLight;
export const InstancedBufferAttribute = T.InstancedBufferAttribute;
export const InstancedMesh = T.InstancedMesh;
export const LineBasicMaterial = T.LineBasicMaterial;
export const LineSegments = T.LineSegments;
export const LinearFilter = T.LinearFilter;
export const MathUtils = T.MathUtils;
export const Matrix4 = T.Matrix4;
export const Mesh = T.Mesh;
export const MeshBasicMaterial = T.MeshBasicMaterial;
export const MeshToonMaterial = T.MeshToonMaterial;
export const NearestFilter = T.NearestFilter;
export const NormalBlending = T.NormalBlending;
export const Object3D = T.Object3D;
export const OctahedronGeometry = T.OctahedronGeometry;
export const PerspectiveCamera = T.PerspectiveCamera;
export const PlaneGeometry = T.PlaneGeometry;
export const PointLight = T.PointLight;
export const Points = T.Points;
export const PointsMaterial = T.PointsMaterial;
export const Quaternion = T.Quaternion;
export const RGBAFormat = T.RGBAFormat;
export const Raycaster = T.Raycaster;
export const RepeatWrapping = T.RepeatWrapping;
export const RingGeometry = T.RingGeometry;
export const SRGBColorSpace = T.SRGBColorSpace;
export const Scene = T.Scene;
export const ShaderMaterial = T.ShaderMaterial;
export const Shape = T.Shape;
export const SphereGeometry = T.SphereGeometry;
export const Sprite = T.Sprite;
export const SpriteMaterial = T.SpriteMaterial;
export const TorusGeometry = T.TorusGeometry;
export const Vector2 = T.Vector2;
export const Vector3 = T.Vector3;
export const WebGLRenderer = T.WebGLRenderer;
