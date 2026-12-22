import * as THREE from 'three';

/**
 * Slice a component with a moving plane. `axis` is in the component's own space;
 * amount 0 leaves it whole and 1 removes it up to the far side.
 * Closed shells show a solid cut face because their inner surface is drawn flat.
 */
export class Cutaway {
  constructor(component, axis = [0, 1, 0]) {
    this.component = component;
    this.axis = new THREE.Vector3(...axis).normalize();
    this.amount = 0;
    component.updateWorldMatrix(true, true);
    const inv = component.matrixWorld.clone().invert();
    const box = new THREE.Box3(), b = new THREE.Box3();
    component.traverse((o) => {
      if (!o.isMesh || !o.geometry?.attributes?.position || o.name.startsWith('signal:')) return;
      if (o.isInstancedMesh) { o.computeBoundingBox(); b.copy(o.boundingBox); }
      else { o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox); }
      box.union(b.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)));
    });
    const c = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(
      i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).dot(this.axis));
    this.min = Math.min(...c); this.max = Math.max(...c);
  }

  set(amount) {
    this.amount = amount;
    const on = amount > 0.001;
    this.component.fx.uCutOn.value = on ? 1 : 0;
    for (const m of this.component.materials()) {
      if (m.userData.side === undefined) m.userData.side = m.side;
      const side = on ? THREE.DoubleSide : m.userData.side;
      if (m.side !== side) { m.side = side; m.needsUpdate = true; }
    }
    this.update();
  }

  /** Call when the component moves while it is cut. */
  update() {
    if (this.amount <= 0.001) return;
    const c = this.component;
    c.updateWorldMatrix(true, false);
    const at = this.max - (this.max - this.min) * this.amount;
    const n = this.axis.clone().transformDirection(c.matrixWorld);
    const p = this.axis.clone().multiplyScalar(at).applyMatrix4(c.matrixWorld);
    c.fx.uCutPlane.value.set(n.x, n.y, n.z, n.dot(p));
  }
}
