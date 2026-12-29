// Pinturas del modelo. Cada pieza clona las que usa, para poder iluminarla sin tocar a las demás.
import * as THREE from 'three';

const def = {
  gris:       { color: '#97a2a6', roughness: 0.62, metalness: 0.15 },  // gris naval
  grisClaro:  { color: '#b4bdc0', roughness: 0.6,  metalness: 0.12 },
  cubierta:   { color: '#59656a', roughness: 0.92, metalness: 0.02 },  // pintura antideslizante
  oscuro:     { color: '#2d363b', roughness: 0.7,  metalness: 0.2 },
  negro:      { color: '#171c1f', roughness: 0.85, metalness: 0.05 },
  minio:      { color: '#a2382a', roughness: 0.75, metalness: 0.05 },  // imprimación roja: cortes y obra viva
  interior:   { color: '#dcdfd8', roughness: 0.9,  metalness: 0 },
  suelo:      { color: '#8d9a94', roughness: 0.9,  metalness: 0 },
  linoleo:    { color: '#6f8a93', roughness: 0.85, metalness: 0 },
  maquina:    { color: '#6c9087', roughness: 0.5,  metalness: 0.25 },
  maquina2:   { color: '#9fb4ac', roughness: 0.5,  metalness: 0.25 },
  acero:      { color: '#c3cbcd', roughness: 0.32, metalness: 0.75 },
  bronce:     { color: '#c08a4a', roughness: 0.3,  metalness: 0.8 },
  cobre:      { color: '#c9764a', roughness: 0.35, metalness: 0.8 },
  blanco:     { color: '#f1f2ee', roughness: 0.6,  metalness: 0 },
  rojo:       { color: '#c9352c', roughness: 0.5,  metalness: 0.1 },
  azul:       { color: '#2f6fae', roughness: 0.55, metalness: 0.1 },
  verde:      { color: '#3b7f5c', roughness: 0.6,  metalness: 0.05 },
  amarillo:   { color: '#e9b21c', roughness: 0.55, metalness: 0.05 },
  naranja:    { color: '#dc6a24', roughness: 0.6,  metalness: 0.05 },
  magenta:    { color: '#c23b8f', roughness: 0.5,  metalness: 0.05 },
  madera:     { color: '#b58a58', roughness: 0.8,  metalness: 0 },
  tela:       { color: '#40607c', roughness: 0.95, metalness: 0 },
  piel:       { color: '#c99a78', roughness: 0.8,  metalness: 0 },
  vidrio:     { color: '#0f2a33', roughness: 0.08, metalness: 0.6 },
  pantalla:   { color: '#0b2b33', roughness: 0.3,  metalness: 0.1, emissive: '#3fc6c0', emissiveIntensity: 0.85 },
  luzBlanca:  { color: '#ffffff', emissive: '#fff4dc', emissiveIntensity: 1.6 },
  luzRoja:    { color: '#ff3a30', emissive: '#ff2a20', emissiveIntensity: 2 },
  luzVerde:   { color: '#2be08a', emissive: '#18e07a', emissiveIntensity: 1.6 },
  gasoil:     { color: '#d99a3a', roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.82 },
};

export const MATERIALES = Object.fromEntries(Object.entries(def).map(([k, v]) => {
  const m = new THREE.MeshStandardMaterial(v);
  m.name = k;
  return [k, m];
}));
