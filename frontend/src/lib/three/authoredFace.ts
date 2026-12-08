import * as THREE from 'three';
import type { FacePose } from './companionExpression';

function mountMouth(mesh: THREE.Mesh) {
  const original = mesh.geometry;
  const previousWeights = mesh.morphTargetInfluences;
  const previousDictionary = mesh.morphTargetDictionary;
  const geometry = original.clone();
  const positions = geometry.getAttribute('position');
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox!;
  const width = bounds.max.x - bounds.min.x;
  const middle = (bounds.max.x + bounds.min.x) / 2;
  const arch = new Float32Array(positions.count * 3);
  const tilt = new Float32Array(arch.length);
  for (let vertex = 0; vertex < positions.count; vertex++) {
    const x = (positions.getX(vertex) - middle) / (width / 2);
    arch[vertex * 3 + 1] = (x * x - 0.48) * width * 0.51;
    tilt[vertex * 3 + 1] = x * width * 0.46;
  }
  geometry.morphTargetsRelative = true;
  geometry.morphAttributes.position = [
    new THREE.BufferAttribute(arch, 3),
    new THREE.BufferAttribute(tilt, 3),
  ];
  mesh.geometry = geometry;
  mesh.updateMorphTargets();
  const weights = mesh.morphTargetInfluences!;
  return {
    pose(arch: number, tilt: number, blend: number) {
      weights[0] = THREE.MathUtils.lerp(weights[0], arch, blend);
      weights[1] = THREE.MathUtils.lerp(weights[1], tilt, blend);
    },
    dispose() {
      mesh.geometry = original;
      mesh.morphTargetInfluences = previousWeights;
      mesh.morphTargetDictionary = previousDictionary;
      geometry.dispose();
    },
  };
}

export function mountAuthoredFace(scene: THREE.Group) {
  const pivots: THREE.Object3D[] = [];
  let mouthMesh: THREE.Mesh | undefined;
  scene.traverse(node => {
    if (/^Eye(?:[+-][1-9]|(?:pivot|control)\d+|\d+(?:pivot|blinkcontrol))$/i.test(node.name.replace(/[\s_]/g, ''))) {
      pivots.push(node);
    }
    if (node instanceof THREE.Mesh && /smile|grin/i.test(node.name)) mouthMesh = node;
  });
  pivots.sort((a, b) => a.position.x - b.position.x);
  const eyes = pivots.map(pivot => {
    // The authored blink still owns the parent pivot. Expression offsets its contents.
    const parts = [...pivot.children];
    const layer = new THREE.Group();
    layer.add(...parts);
    pivot.add(layer);
    return { pivot, layer, parts };
  });
  const mouth = mouthMesh && mountMouth(mouthMesh);

  return {
    pose(target: FacePose, blend: number) {
      eyes.forEach(({ layer }, index) => {
        const side = index === 0 ? 0 : 1;
        layer.scale.y = THREE.MathUtils.lerp(layer.scale.y, target.openness[side], blend);
        layer.rotation.z = THREE.MathUtils.lerp(layer.rotation.z, target.eyeTilt[side], blend);
        layer.position.x = THREE.MathUtils.lerp(layer.position.x, target.glance * 0.035, blend);
      });
      mouth?.pose(target.arch, target.tilt, blend);
    },
    dispose() {
      for (const { pivot, layer, parts } of eyes) {
        pivot.add(...parts);
        pivot.remove(layer);
      }
      mouth?.dispose();
    },
  };
}
