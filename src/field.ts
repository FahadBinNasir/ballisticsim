import * as T from "three";
export const near = -1.22,
  far = near + 20.12,
  centre = (near + far) / 2;
export function buildGround(scene: T.Scene) {
  const mats = new Map<string, T.MeshStandardMaterial>();
  function material(color: string) {
    if (!mats.has(color))
      mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.9 }));
    return mats.get(color)!;
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
  ) {
    const o = new T.Mesh(new T.BoxGeometry(w, h, d), material(c));
    o.position.set(x, y, z);
    scene.add(o);
    return o;
  }
  type V = [number, number, number];
  function rod(a: V, b: V, r: number, c: string, r2 = r) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b),
      v = end.clone().sub(start);
    const part = new T.Mesh(
      new T.CylinderGeometry(r2, r, v.length(), 12),
      material(c),
    );
    part.position.copy(start.lerp(end, 0.5));
    part.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
    scene.add(part);
  }
  const white = "#fffaf0",
    navy = "#102940",
    pad = "#ebefe8",
    blue = "#127abc";
  box(centre, -0.22, 0, 2200, 0.2, 2200, "#286847");
  for (let i = -10; i <= 10; i++)
    box(centre + 8 * i, -0.082, 0, 8, 0.1, 150, i % 2 ? "#287b48" : "#368e54");
  const rope = new T.Mesh(
    new T.TorusGeometry(72, 0.105, 8, 240),
    material(white),
  );
  rope.rotation.x = Math.PI / 2;
  rope.position.set(centre, 0.06, 0);
  rope.scale.y = 0.9;
  scene.add(rope);
  box(centre, 0.002, 0, 22.4, 0.06, 3.05, "#ccac78");
  for (const x of [near, far]) {
    const sign = x < 0 ? 1 : -1;
    box(x, 0.04, 0, 0.06, 0.02, 2.64, white);
    box(x + sign * 1.22, 0.04, 0, 0.07, 0.02, 3.65, white);
    for (const z of [-1.32, 1.32]) box(x, 0.04, z, 2.44, 0.02, 0.06, white);
    for (const z of [-0.114, 0, 0.114])
      rod([x, 0.05, z], [x, 0.77, z], 0.033, white);
    box(x, 0.79, 0, 0.04, 0.045, 0.29, white);
  }
  // Build the back half of the bowl as stepped seating, leaving the camera side open.
  const pivot = new T.Object3D(),
    matrix = new T.Matrix4();
  function ring(
    r: number,
    y: number,
    d: number,
    h: number,
    color: string,
    count = 112,
    coverage = 0.999,
  ) {
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(1, 1, 1),
      material(color),
      count,
    );
    for (let j = 0; j < count; j++) {
      const a = ((j + 0.5) * 1.21 * Math.PI) / count - 0.21 * Math.PI;
      pivot.position.set(centre + r * Math.cos(a), y, -r * Math.sin(a));
      pivot.rotation.y = a;
      pivot.scale.set(
        d,
        h,
        (((r + d * 0.5) * 1.21 * Math.PI) / count) * coverage,
      );
      pivot.updateMatrix();
      mesh.setMatrixAt(j, matrix.copy(pivot.matrix));
    }
    scene.add(mesh);
  }
  ring(79, 1, 1.4, 2, "#143c39");
  for (let tier = 0; tier < 2; tier++) {
    const base = 80 + tier * 10;
    for (let i = 0; i < 12; i++) {
      const h = 2.3 + 7 * tier + i * 0.43;
      ring(base + i * 0.8, h, 0.85, 0.5, "#486260");
      ring(
        base + i * 0.8,
        h + 0.33,
        0.46,
        0.56,
        tier ? "#20556b" : "#146956",
        288,
        0.89,
      );
    }
    ring(base + 9.5, 8.05 + 7 * tier, 1, 1.65, "#153342");
    ring(base + 9, 8.72 + 7 * tier, 1.8, 0.32, white);
  }
  for (let j = 0; j < 26; j++) {
    const a = ((j + 0.5) * Math.PI * 1.21) / 26 - 0.21 * Math.PI;
    const point = (r: number, y: number): V => [
      centre + r * Math.cos(a),
      y,
      -r * Math.sin(a),
    ];
    rod(point(99, 15), point(99, 20), 0.23, "#c4d2cd");
    rod(point(99, 16), point(88, 19.7), 0.16, "#c4d2cd");
    for (let tier = 0; tier < 2; tier++)
      rod(
        point(80 + tier * 10, 2.9 + tier * 7),
        point(89 + tier * 10, 7.8 + tier * 7),
        0.43,
        "#d2d7ca",
      );
  }
  ring(94, 20, 14, 0.45, "#dfe9e4");
  ring(87, 20, 0.55, 0.72, white);
  for (const x of [-32, 45, 82]) {
    const z = -Math.sqrt(104 ** 2 - (x - centre) ** 2);
    rod([x, 0, z], [x, 28, z], 0.57, "#9aaeb3", 0.31);
    box(x, 29, z, 9, 3.6, 0.55, navy);
    for (let i = -4; i <= 4; i++)
      for (let j = -1; j <= 1; j++)
        box(x + i * 0.92, 29 + j, z + 0.33, 0.76, 0.78, 0.1, white);
  }
  // Striker at the popping crease with pads, blue kit, helmet and a raised bat.
  for (const s of [-1, 1]) {
    const foot: V = [-0.42 + s * 0.37, 0.15, -0.49 + s * 0.13],
      knee: V = [-0.26 + s * 0.29, 0.59, -0.47 + s * 0.12];
    rod(foot, knee, 0.125, pad);
    rod(knee, [-0.49 + s * 0.12, 1, -0.53], 0.135, blue);
    box(foot[0] + 0.07, 0.12, foot[2], 0.35, 0.14, 0.18, white);
  }
  rod([-0.48, 0.9, -0.53], [-0.34, 1.53, -0.5], 0.22, blue, 0.285);
  for (const s of [-1, 1]) {
    const elbow: V = [-0.38 + s * 0.26, 1.18, -0.19];
    rod([-0.36 + s * 0.21, 1.46, -0.47], elbow, 0.096, blue);
    rod(elbow, [-0.42, 1.02, -0.08], 0.075, "#925534");
  }
  rod([-0.28, 1.54, -0.5], [-0.27, 1.79, -0.5], 0.15, "#965a36");
  const helmet = new T.Mesh(new T.SphereGeometry(0.22, 18, 12), material(navy));
  helmet.position.set(-0.3, 1.82, -0.48);
  scene.add(helmet);
  box(-0.09, 1.82, -0.45, 0.26, 0.04, 0.32, navy);
  rod([-0.55, 0.84, -0.08], [-0.29, 1.2, -0.08], 0.041, white);
  const blade = box(-0.093, 1.483, -0.08, 0.135, 0.72, 0.115, "#e4bc75");
  blade.rotation.z = -0.59;
  box(-0.24, 1.302, -0.015, 0.105, 0.175, 0.012, "#b62733").rotation.z = -0.59;
  for (const sign of [-1, 1]) {
    const glove = new T.Mesh(
      new T.SphereGeometry(0.088, 14, 10),
      material(white),
    );
    glove.position.set(-0.42 + sign * 0.048, 1.02 + sign * 0.066, -0.08);
    scene.add(glove);
  }
  for (const y of [1.62, 1.68]) box(-0.113, y, -0.48, 0.026, 0.012, 0.32, navy);

  const shade = new T.Mesh(
    new T.CircleGeometry(0.55, 32),
    new T.MeshBasicMaterial({
      color: 0x30271a,
      transparent: true,
      opacity: 0.24,
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.scale.set(1.6, 0.55, 1);
  shade.position.set(-0.15, 0.06, -0.64);
  scene.add(shade);
}
