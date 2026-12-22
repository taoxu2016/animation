import * as THREE from 'three';
import { applyFx } from './fx.js';
import { brushed, grain, woven } from './textures.js';

/**
 * Named materials. A component asks for 'copper', never for a hex value, so the
 * look of the whole series is tuned in this table.
 *
 * `physical: true` uses MeshPhysicalMaterial (clearcoat, iridescence). The rest
 * use the cheaper MeshStandardMaterial.
 */
const TABLE = {
  // metals
  aluminium: { color: '#c3c8ce', metalness: 1, roughness: 0.34, bump: ['brushed', 0.35] },
  aluminiumDark: { color: '#3a3f46', metalness: 1, roughness: 0.42, bump: ['brushed', 0.25] },
  anodised: { color: '#30353b', metalness: 0.92, roughness: 0.43, bump: ['grain', 0.25] },
  nickel: { color: '#cfcdc8', metalness: 1, roughness: 0.2, bump: ['brushed', 0.12] },
  fin: { color: '#a3a9b0', metalness: 1, roughness: 0.46 },
  steel: { color: '#8d9399', metalness: 1, roughness: 0.32, bump: ['brushed', 0.2] },
  steelPainted: { color: '#24282d', metalness: 0.55, roughness: 0.5, bump: ['grain', 0.6] },
  satin: { color: '#a9afb6', metalness: 1, roughness: 0.4, bump: ['grain', 0.35] },
  copper: { color: '#d98a5b', metalness: 1, roughness: 0.27 },
  gold: { color: '#e9bd68', metalness: 1, roughness: 0.26 },
  solder: { color: '#b9bcc0', metalness: 1, roughness: 0.4 },
  // polymers and ceramics
  plastic: { color: '#141619', metalness: 0, roughness: 0.52, bump: ['grain', 0.35] },
  plasticGloss: { color: '#0a0b0d', metalness: 0, roughness: 0.22 },
  plasticGrey: { color: '#50575e', metalness: 0, roughness: 0.5, bump: ['grain', 0.35] },
  fanBlade: { color: '#22272c', metalness: 0, roughness: 0.34, side: THREE.DoubleSide },
  rubber: { color: '#0b0c0d', metalness: 0, roughness: 0.92 },
  epoxy: { color: '#17191c', metalness: 0, roughness: 0.62, bump: ['grain', 0.5] },
  ceramic: { color: '#9a7a5c', metalness: 0, roughness: 0.42 },
  ceramicWhite: { color: '#d9d6cf', metalness: 0, roughness: 0.4 },
  ceramicDark: { color: '#1b2025', metalness: 0, roughness: 0.36, physical: true, clearcoat: 0.6, clearcoatRoughness: 0.25 },
  ferrite: { color: '#3b3f44', metalness: 0.25, roughness: 0.5, bump: ['grain', 0.8] },
  sleeve: { color: '#15181b', metalness: 0, roughness: 0.78, bump: ['woven', 1.4] },
  paste: { color: '#8f959a', metalness: 0.2, roughness: 0.55 },
  // board and silicon: callers pass their own maps
  pcb: { color: '#ffffff', metalness: 1, roughness: 1, physical: true, clearcoat: 0.35, clearcoatRoughness: 0.38 },
  pcbEdge: { color: '#1a1d16', metalness: 0, roughness: 0.8 },
  silicon: {
    color: '#ffffff', metalness: 1, roughness: 1, physical: true,
    iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 420, clearcoat: 0.7, clearcoatRoughness: 0.08,
  },
  siliconRaw: { color: '#5c6470', metalness: 0.9, roughness: 0.16 },
  // printed or engraved surfaces: callers pass a map
  printed: { color: '#ffffff', metalness: 0, roughness: 0.55 },
  engraved: { color: '#ffffff', metalness: 1, roughness: 0.24 },
  // glass: reflections add at full strength, only the background is attenuated
  glass: {
    color: '#0a1014', metalness: 0, roughness: 0.05, opacity: 0.1, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  },
  glassTinted: {
    color: '#143040', metalness: 0, roughness: 0.08, opacity: 0.34, transparent: true, depthWrite: false,
    emissive: '#0b2a38', emissiveIntensity: 0.35,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  },
  light: { color: '#000000', metalness: 0, roughness: 1, emissive: '#58d4ff', emissiveIntensity: 2 },
};

const BUMPS = { brushed, grain, woven };

export function createMaterial(name, overrides = {}, fx) {
  const recipe = TABLE[name];
  if (!recipe) throw new Error(`No material "${name}"`);
  const { physical, bump, ...params } = { ...recipe, ...overrides };
  if (bump && !params.bumpMap) {
    params.bumpMap = BUMPS[bump[0]]();
    params.bumpScale = bump[1];
  }
  const m = physical ? new THREE.MeshPhysicalMaterial(params) : new THREE.MeshStandardMaterial(params);
  if (name.startsWith('glass')) m.defines.OIC_GLASS = '';
  m.name = name;
  return fx ? applyFx(m, fx) : m;
}

export const materialNames = () => Object.keys(TABLE);
