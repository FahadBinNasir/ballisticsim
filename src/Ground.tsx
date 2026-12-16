import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export type GroundPoint = { x: number; y: number; t: number };
type ComparisonPath = { points: GroundPoint[]; color: string };
type Props = {
  points: GroundPoint[];
  progress: number;
  side: boolean;
  onPick: (distance: number) => void;
  fixed?: boolean;
  scientific?: boolean;
  others?: ComparisonPath[];
  picking?: boolean;
};

const sample = (points: GroundPoint[], u: number) => {
  if (!points.length) return new THREE.Vector3();
  const duration = points[points.length - 1].t || 1;
  const t = THREE.MathUtils.clamp(u, 0, 1) * duration;
  let a = points[0],
    b = points[points.length - 1];
  for (let i = 0; i < points.length - 1; i++) {
    if (t <= points[i + 1].t) {
      a = points[i];
      b = points[i + 1];
      break;
    }
  }
  const f = THREE.MathUtils.clamp((t - a.t) / Math.max(1e-8, b.t - a.t), 0, 1);
  return new THREE.Vector3(
    THREE.MathUtils.lerp(a.x, b.x, f),
    THREE.MathUtils.lerp(a.y, b.y, f),
    0,
  );
};

export default function Ground({
  points,
  progress,
  side,
  onPick,
  fixed = false,
  scientific = false,
  others = [],
  picking = false,
}: Props) {
  const host = useRef<HTMLDivElement>(null),
    pick = useRef(onPick),
    api = useRef<null | { update: () => void }>(null),
    state = useRef({
      points,
      progress,
      side,
      fixed,
      scientific,
      others,
      picking,
    });
  pick.current = onPick;
  state.current = {
    points,
    progress,
    side,
    fixed,
    scientific,
    others,
    picking,
  };
  useEffect(() => {
    api.current?.update();
  }, [points, progress, side, fixed, scientific, others, picking]);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#acd9f1");
    scene.fog = new THREE.Fog("#acd9f1", 300, 1000);
    const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 2200),
      renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.cssText =
      "display:block;width:100%;height:100%;cursor:default";
    el.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xe9f7ff, 0x35563a, 2));
    const sun = new THREE.DirectionalLight(0xfff0d0, 3);
    sun.position.set(-50, 85, 40);
    scene.add(sun);
    const mat = (color: string, roughness = 1) =>
      new THREE.MeshStandardMaterial({ color, roughness });
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1800, 1800),
      mat("#285b3d"),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.15;
    scene.add(ground);
    const oval = new THREE.Mesh(
      new THREE.CircleGeometry(53, 128),
      mat("#347d49"),
    );
    oval.rotation.x = -Math.PI / 2;
    oval.position.y = -0.08;
    oval.scale.set(1.64, 1.12, 1);
    scene.add(oval);
    // Straight, broad rectangular mowing bands clipped visually by the oval boundary.
    for (let i = -8; i < 8; i++) {
      const stripe = new THREE.Mesh(
        new THREE.PlaneGeometry(12, 118),
        new THREE.MeshStandardMaterial({
          color: i % 2 ? "#3c894e" : "#317744",
          side: THREE.DoubleSide,
          roughness: 1,
        }),
      );
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(i * 12, -0.045, 0);
      scene.add(stripe);
    }
    const boundary = new THREE.Mesh(
      new THREE.TorusGeometry(48.4, 0.2, 8, 192),
      mat("#fff6df", 0.6),
    );
    boundary.rotation.x = Math.PI / 2;
    boundary.scale.set(1.64, 1.12, 1);
    boundary.position.y = 0.08;
    scene.add(boundary);
    // Stadium bowl stays behind the field and does not cross the foreground camera sightline.
    const stand = new THREE.Group();
    stand.scale.z = -1;
    stand.position.z = -14;
    scene.add(stand);
    const shell = new THREE.Mesh(
      new THREE.TorusGeometry(63, 2.4, 8, 192, Math.PI * 1.32),
      mat("#d8dedb", 0.82),
    );
    shell.rotation.x = Math.PI / 2;
    shell.rotation.z = -Math.PI * 0.16;
    shell.position.set(0, 6, -7);
    shell.scale.set(1.58, 1.06, 1);
    stand.add(shell);
    const roof = new THREE.Mesh(
      new THREE.TorusGeometry(67, 1.1, 8, 192, Math.PI * 1.32),
      new THREE.MeshStandardMaterial({
        color: "#dce5e2",
        metalness: 0.3,
        roughness: 0.55,
        side: THREE.DoubleSide,
      }),
    );
    roof.rotation.x = Math.PI / 2;
    roof.rotation.z = -Math.PI * 0.16;
    roof.position.set(0, 25, -7);
    roof.scale.set(1.58, 1.06, 1);
    stand.add(roof);
    const seatGeo = new THREE.BoxGeometry(2.5, 0.48, 0.7),
      seatColors = ["#174e49", "#e9eee9", "#c3a35e", "#2c7062"].map((c) =>
        mat(c, 0.75),
      );
    for (let tier = 0; tier < 4; tier++) {
      const im = new THREE.InstancedMesh(seatGeo, seatColors[tier], 2080),
        o = new THREE.Object3D();
      let n = 0;
      for (let row = 0; row < 13; row++)
        for (let col = 0; col < 160; col++) {
          const a = -Math.PI * 0.16 + (col / 159) * Math.PI * 1.32,
            r = 57 + tier * 4 + row * 0.31;
          o.position.set(
            Math.cos(a) * r * 1.58,
            3 + tier * 4 + row * 0.31,
            Math.sin(a) * r * 1.06 - 7,
          );
          o.rotation.set(0, -a + Math.PI / 2, 0);
          o.updateMatrix();
          im.setMatrixAt(n++, o.matrix);
        }
      im.instanceMatrix.needsUpdate = true;
      stand.add(im);
    }
    for (const a of [-0.45, 0.05, 0.55, 1.05, 1.55, 2.05, 2.55]) {
      const support = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 17, 0.65),
        mat("#b8c6c3", 0.65),
      );
      support.position.set(
        Math.cos(a) * 62 * 1.58,
        14,
        Math.sin(a) * 62 * 1.06 - 7,
      );
      stand.add(support);
    }
    const rail = new THREE.Mesh(
      new THREE.TorusGeometry(55, 0.16, 6, 192, Math.PI * 1.32),
      mat("#f5f4e9", 0.45),
    );
    rail.rotation.x = Math.PI / 2;
    rail.rotation.z = -Math.PI * 0.16;
    rail.position.set(0, 12, -7);
    rail.scale.set(1.58, 1.06, 1);
    stand.add(rail);
    for (const [x, z] of [
      [-72, -19],
      [77, -23],
    ]) {
      const screen = new THREE.Mesh(
        new THREE.BoxGeometry(10, 8, 0.7),
        mat("#f4f1e6", 0.9),
      );
      screen.position.set(x, 4, z);
      scene.add(screen);
    }
    const pitch = new THREE.Mesh(
      new THREE.BoxGeometry(23, 0.14, 3.8),
      mat("#c3aa7f"),
    );
    pitch.position.set(-9, 0.01, 0);
    scene.add(pitch);
    const paint = mat("#fff8e7");
    for (const x of [-19, 1]) {
      const crease = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 0.04, 4.5),
        paint,
      );
      crease.position.set(x, 0.105, 0);
      scene.add(crease);
      for (const z of [-0.24, 0, 0.24]) {
        const stump = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.065, 1.08, 10),
          mat("#f5e7cb", 0.45),
        );
        stump.position.set(x, 0.63, z);
        scene.add(stump);
      }
    }
    for (const [x, z] of [
      [-82, -58],
      [82, -58],
      [-82, 58],
      [82, 58],
    ]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.52, 32, 10),
        mat("#c8d5d2", 0.4),
      );
      pole.position.set(x, 16, z);
      scene.add(pole);
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(9, 2.3, 1.3),
        mat("#e8efeb", 0.35),
      );
      frame.position.set(x, 32, z);
      scene.add(frame);
    }
    const ball = new THREE.Group();
    scene.add(ball);
    ball.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.83, 32, 24),
        new THREE.MeshStandardMaterial({ color: "#a90e27", roughness: 0.34 }),
      ),
    );
    const seamMat = mat("#f4d9bd", 0.8);
    for (const sign of [-1, 1]) {
      const ec = new THREE.EllipseCurve(
          0,
          0,
          0.23,
          0.72,
          Math.PI * 0.12,
          Math.PI * 1.88,
          false,
          0,
        ),
        ps = ec
          .getPoints(36)
          .map((p) => new THREE.Vector3(p.x, sign * 0.17, p.y));
      ball.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3(ps),
            48,
            0.025,
            6,
            false,
          ),
          seamMat,
        ),
      );
    }
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(1.2, 32),
      new THREE.MeshBasicMaterial({
        color: "#163b28",
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    scene.add(shadow);
    const marker = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 1.4, 48),
      new THREE.MeshBasicMaterial({ color: "#fff6c7", side: THREE.DoubleSide }),
    );
    marker.rotation.x = -Math.PI / 2;
    marker.position.y = 0.07;
    scene.add(marker);
    const pathGroups: THREE.Group[] = [];
    const makePath = (color: string) => {
      const g = new THREE.Group(),
        m = new THREE.MeshBasicMaterial({ color });
      for (let i = 0; i < 64; i++) {
        const d = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6), m);
        g.add(d);
      }
      scene.add(g);
      pathGroups.push(g);
      return g;
    };
    const mainPath = makePath("#ffffff");
    const guideGroup = new THREE.Group();
    scene.add(guideGroup);
    const annotationGroup = new THREE.Group();
    scene.add(annotationGroup);
    const addText = (text: string, color: string) => {
      const canvas = document.createElement("canvas");
      canvas.width = 680;
      canvas.height = 128;
      const ctx = canvas.getContext("2d")!;
      ctx.font = "bold 48px system-ui";
      ctx.fillStyle = color;
      ctx.strokeStyle = "rgba(14,42,31,.8)";
      ctx.lineWidth = 7;
      ctx.strokeText(text, 12, 82);
      ctx.fillText(text, 12, 82);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex,
          transparent: true,
          depthTest: false,
        }),
      );
      m.scale.set(21, 4, 1);
      annotationGroup.add(m);
      return m;
    };
    const apexLabel = addText("APEX", "#fff7c7"),
      landLabel = addText("LANDING · 0 m", "#ffffff");
    const guideMaterial = new THREE.LineDashedMaterial({
      color: "#eaf3e9",
      dashSize: 1.5,
      gapSize: 1,
      transparent: true,
      opacity: 0.72,
    });
    let latest: [
      GroundPoint[],
      number,
      boolean,
      boolean,
      boolean,
      ComparisonPath[],
      boolean,
    ] = [points, progress, side, fixed, scientific, others, picking];
    let lastSide = side;
    const redraw = () => {
      const [input, prog, isSide, isFixed, isScientific, comparisons, canPick] =
        latest;
      renderer.domElement.style.cursor = canPick ? "crosshair" : "default";
      const pts = input.length ? input : [{ x: 0, y: 0, t: 0 }],
        end = pts[pts.length - 1],
        peak = pts.reduce((a, p) => (p.y > a.y ? p : a), pts[0]),
        range = Math.max(1, Math.abs(end.x));
      const w = Math.max(1, el.clientWidth),
        h = Math.max(1, el.clientHeight),
        aspect = w / h,
        vf = THREE.MathUtils.degToRad(camera.fov),
        hf = 2 * Math.atan(Math.tan(vf / 2) * aspect);
      if (!isFixed || !camera.position.lengthSq() || lastSide !== isSide) {
        lastSide = isSide;
        const dist =
            Math.max(
              (range * 0.62 + 10) / Math.tan(hf / 2),
              (Math.max(peak.y, 1) * 0.8 + 13) / Math.tan(vf / 2),
            ) * 1.12,
          cx = end.x / 2;
        camera.position.set(
          cx - (isSide ? 0 : dist * 0.3),
          peak.y * 0.42 + dist * (isSide ? 0.07 : 0.38),
          dist,
        );
        camera.lookAt(cx, peak.y * 0.4, 0);
      }
      // Permanent full predicted path; travelled portion is rendered on top in a contrasting solid line.
      const drawPath = (
        group: THREE.Group,
        path: GroundPoint[],
        travel: number,
      ) => {
        const n = group.children.length;
        group.children.forEach((child, i) => {
          if (!(child instanceof THREE.Mesh)) return;
          const u = i / (n - 1),
            p = sample(path, u);
          child.position.set(p.x, p.y + 0.88, 0);
          child.visible = true;
        });
      };
      drawPath(mainPath, pts, 1);
      // Solid travelled arc uses a reusable dynamic line.
      const t = THREE.MathUtils.clamp(prog, 0, 1),
        count = Math.max(2, Math.ceil(t * 63) + 1),
        travelGeo = new THREE.BufferGeometry().setFromPoints(
          Array.from({ length: count }, (_, i) => {
            const p = sample(pts, (t * i) / (count - 1));
            return new THREE.Vector3(p.x, p.y + 0.88, 0);
          }),
        );
      let solid = mainPath.userData.solid as THREE.Line | undefined;
      if (solid) {
        solid.geometry.dispose();
        solid.geometry = travelGeo;
      } else {
        solid = new THREE.Line(
          travelGeo,
          new THREE.LineBasicMaterial({ color: "#fff", linewidth: 3 }),
        );
        scene.add(solid);
        mainPath.userData.solid = solid;
      }
      const bp = sample(pts, t);
      ball.position.set(bp.x, bp.y + 0.88, 0);
      shadow.position.set(bp.x, 0.025, 0);
      marker.position.set(end.x, 0.07, 0);
      landLabel.position.set(end.x, 2, 0);
      landLabel.material.map!.needsUpdate = true;
      // Static sprite objects are reused; only their caption textures change.
      const textCanvas = landLabel.material.map?.image as
        HTMLCanvasElement | undefined;
      if (textCanvas) {
        const c = textCanvas.getContext("2d");
        if (c) {
          c.clearRect(0, 0, textCanvas.width, textCanvas.height);
          c.font = "bold 48px system-ui";
          c.fillStyle = "#ffffff";
          c.strokeStyle = "rgba(14,42,31,.8)";
          c.lineWidth = 7;
          const caption = `LANDING · ${end.x.toFixed(2)} m`;
          c.strokeText(caption, 12, 82);
          c.fillText(caption, 12, 82);
          landLabel.material.map!.needsUpdate = true;
        }
      }
      if (isScientific || canPick) {
        const factor = Math.max(
          0.6,
          ((camera.position.distanceTo(new THREE.Vector3(end.x / 2, 0, 0)) *
            Math.tan(vf / 2) *
            2) /
            h) *
            7,
        );
        apexLabel.scale.set(5.3 * factor * 4, 4 * factor, 1);
        landLabel.scale.copy(apexLabel.scale);
        apexLabel.visible = isScientific;
        const tex = apexLabel.material.map!;
        const ctx = (tex.image as HTMLCanvasElement).getContext("2d")!;
        ctx.clearRect(0, 0, 680, 128);
        ctx.strokeText("Peak " + peak.y.toFixed(2) + " m", 12, 82);
        ctx.fillText("Peak " + peak.y.toFixed(2) + " m", 12, 82);
        tex.needsUpdate = true;
        apexLabel.position.set(peak.x, peak.y + 3 * factor, 0);
        landLabel.position.set(
          Math.max(0, end.x - (w < 550 ? factor * 3 : 0)),
          2.4 * factor,
          0,
        );
        while (guideGroup.children.length) {
          const o = guideGroup.children[0];
          (o as THREE.Line).geometry.dispose();
          guideGroup.remove(o);
        }
        for (let d = 10; d <= range; d += 10) {
          const g = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(d, 0.12, -5),
            new THREE.Vector3(d, 0.12, 5),
          ]);
          const line = new THREE.Line(g, guideMaterial);
          line.computeLineDistances();
          guideGroup.add(line);
        }
        const axisGeom = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 0.13, 0),
          new THREE.Vector3(
            canPick ? Math.max(50, end.x * 1.4) : end.x,
            0.13,
            0,
          ),
        ]);
        const ruler = new THREE.Line(axisGeom, guideMaterial);
        ruler.computeLineDistances();
        guideGroup.add(ruler);
      } else {
        apexLabel.position.set(-10000, -10000, 0);
        landLabel.position.set(-10000, -10000, 0);
        while (guideGroup.children.length) {
          const o = guideGroup.children[0];
          (o as THREE.Line).geometry.dispose();
          guideGroup.remove(o);
        }
      }
      comparisons.slice(0, 4).forEach((c, i) => {
        let g = pathGroups[i + 1];
        if (!g) g = makePath(c.color);
        (
          (g.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial
        ).color.set(c.color);
        drawPath(g, c.points, 1);
      });
      pathGroups
        .slice(comparisons.length + 1)
        .forEach((g) => (g.visible = false));
      pathGroups
        .slice(0, comparisons.length + 1)
        .forEach((g) => (g.visible = true));
      renderer.render(scene, camera);
    };
    api.current = {
      update: () => {
        latest = [
          state.current.points,
          state.current.progress,
          state.current.side,
          state.current.fixed,
          state.current.scientific,
          state.current.others,
          state.current.picking,
        ];
        redraw();
      },
    };
    const resize = () => {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      redraw();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();
    const ray = new THREE.Raycaster(),
      mouse = new THREE.Vector2(),
      axisA = new THREE.Vector3(),
      axisB = new THREE.Vector3();
    const click = (e: MouseEvent) => {
      if (!latest[6]) return;
      const p = latest[0],
        last = p[p.length - 1];
      if (!last) return;
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        (-(e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      ray.setFromCamera(mouse, camera);
      axisA.set(0, 0, 0).project(camera);
      axisB.set(last.x, 0, 0).project(camera);
      const sx = mouse.x - axisA.x,
        sy = mouse.y - axisA.y,
        dx = axisB.x - axisA.x,
        dy = axisB.y - axisA.y,
        len2 = dx * dx + dy * dy;
      if (len2 < 1e-8) return;
      const u = (sx * dx + sy * dy) / len2,
        px = axisA.x + u * dx,
        py = axisA.y + u * dy,
        screenDistance = Math.hypot(mouse.x - px, mouse.y - py);
      if (u < 0 || screenDistance > 0.055) return;
      ray.setFromCamera(new THREE.Vector2(px, py), camera);
      const v = new THREE.Vector3();
      if (
        !ray.ray.intersectPlane(
          new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
          v,
        )
      )
        return;
      const worldX = v.x;
      if (worldX > Math.max(50, last.x * 1.4)) return;
      if (worldX <= 0 || worldX > 700) return;
      pick.current(worldX);
    };
    renderer.domElement.addEventListener("click", click);
    return () => {
      api.current = null;
      ro.disconnect();
      renderer.domElement.removeEventListener("click", click);
      scene.traverse((o) => {
        if (
          o instanceof THREE.Mesh ||
          o instanceof THREE.Line ||
          o instanceof THREE.InstancedMesh
        ) {
          o.geometry.dispose();
          const m = o.material;
          if (Array.isArray(m)) m.forEach((x) => x.dispose());
          else m.dispose();
        }
        if (o instanceof THREE.Sprite) {
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);
  return (
    <div
      ref={host}
      style={{
        width: "100%",
        height: "100%",
        minHeight: 240,
        overflow: "hidden",
      }}
    />
  );
}
