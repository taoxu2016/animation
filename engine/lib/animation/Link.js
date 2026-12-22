import * as THREE from 'three';
import { linkMaterial } from '../materials/signal.js';
import { remap } from '../core/math.js';

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();

/**
 * Lanes of light between two anchors, wherever those anchors move. A link shows
 * which contacts meet when an exploded part is put back, so it fades out as the
 * gap closes.
 *
 *   spreadFrom / spreadTo   width of the lane bundle along each anchor's X axis
 */
export class Link {
  constructor(from, to, { kind = 'data', lanes = 8, spreadFrom = 1, spreadTo = 1, width = 0.035, spacing = 3, bow = 0.35, always = false, ...rest } = {}) {
    Object.assign(this, { from, to, bow, always });
    const SEG = 32, aU = [], aV = [], aLane = [], aFrom = [], aTo = [], idx = [];
    for (let l = 0; l < lanes; l++) {
      const id = lanes > 1 ? l / (lanes - 1) : 0.5;
      for (let i = 0; i <= SEG; i++) for (const side of [1, -1]) {
        aU.push(i / SEG); aV.push(side); aLane.push(id);
        aFrom.push((id - 0.5) * spreadFrom, 0); aTo.push((id - 0.5) * spreadTo, 0);
        const k = aU.length - 1;
        if (i && side === -1) idx.push(k - 3, k - 2, k - 1, k - 2, k, k - 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(aU.length * 3), 3));
    g.setAttribute('aU', new THREE.Float32BufferAttribute(aU, 1));
    g.setAttribute('aV', new THREE.Float32BufferAttribute(aV, 1));
    g.setAttribute('aLane', new THREE.Float32BufferAttribute(aLane, 1));
    g.setAttribute('aFrom', new THREE.Float32BufferAttribute(aFrom, 2));
    g.setAttribute('aTo', new THREE.Float32BufferAttribute(aTo, 2));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, linkMaterial({ kind, width, spacing, ...rest }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    this.mesh.visible = false;
    this.level = 0;
  }

  update(time) {
    const u = this.mesh.material.uniforms;
    this.from.getWorldPosition(v1); this.to.getWorldPosition(v2);
    const d = v1.distanceTo(v2);
    const level = this.level * (this.always ? 1 : remap(d, 0.9, 3.5));
    this.mesh.visible = level > 0.004;
    if (!this.mesh.visible) return;
    u.uTime.value = time; u.uLevel.value = level; u.uTotal.value = d;
    u.uP.value[0].copy(v1); u.uP.value[3].copy(v2);
    const eFrom = this.from.matrixWorld.elements, eTo = this.to.matrixWorld.elements;
    u.uP.value[1].copy(v1).addScaledVector(v3.set(eFrom[8], eFrom[9], eFrom[10]), d * this.bow);
    u.uP.value[2].copy(v2).addScaledVector(v3.set(eTo[8], eTo[9], eTo[10]), d * this.bow);
    u.uAx.value.set(eFrom[0], eFrom[1], eFrom[2]); u.uAy.value.set(eFrom[4], eFrom[5], eFrom[6]);
    u.uBx.value.set(eTo[0], eTo[1], eTo[2]); u.uBy.value.set(eTo[4], eTo[5], eTo[6]);
    // keep lanes from crossing when the two anchors face opposite ways
    if (u.uAx.value.dot(u.uBx.value) < 0) u.uBx.value.negate();
  }

  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.removeFromParent(); }
}
