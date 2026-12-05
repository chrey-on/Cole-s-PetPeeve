import * as THREE from 'three';

export const INK_COLOR = '#3f2618';

/**
 * Crisp 2-tone Cel-Shaded Toon gradient map (Style C) with NearestFilter.
 */
export function createCelToonGradient(): THREE.DataTexture {
  const bands = new Uint8Array([145, 255]);
  const tex = new THREE.DataTexture(bands, 2, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Creates a cel-shaded mesh paired with a bold warm-espresso (#3f2618)
 * inverted-hull cartoon outline.
 */
export function createOutlinedToonMesh(
  geometry: THREE.BufferGeometry,
  color: string,
  gradientMap: THREE.DataTexture,
  outlineScale = 1.075,
  castShadow = true
): THREE.Group {
  const group = new THREE.Group();

  const toonMat = new THREE.MeshToonMaterial({
    color: new THREE.Color(color),
    gradientMap
  });
  const mesh = new THREE.Mesh(geometry, toonMat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  group.add(mesh);

  const outlineMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(INK_COLOR),
    side: THREE.BackSide
  });
  const outline = new THREE.Mesh(geometry, outlineMat);
  outline.scale.setScalar(outlineScale);
  group.add(outline);

  return group;
}
