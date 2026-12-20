import { buildGround } from "./field";
import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export type GroundPoint = { x: number; y: number; t: number };
type ComparisonPath = { points: GroundPoint[]; color: string };
type Props = {
  points: GroundPoint[];
  progress: number;
  side: boolean;
  close?: boolean;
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
  close = false,
  fixed = false,
  scientific = false,
  others = [],
  picking = false,
}: Props) {
  const closeRef = useRef(close);
  closeRef.current = close;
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
  }, [points, progress, side, fixed, scientific, others, picking, close]);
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
    buildGround(scene);
    const overlay = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "svg",
    );
    overlay.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
    overlay.setAttribute("aria-hidden", "true");
    el.appendChild(overlay);
    let previous = "";
    const ball = new THREE.Group();
    scene.add(ball);
    ball.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.76, 32, 24),
        new THREE.MeshStandardMaterial({ color: "#a90e27", roughness: 0.34 }),
      ),
    );
    const seamMat = new THREE.MeshStandardMaterial({ color: "#f4d9bd" });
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
      new THREE.CircleGeometry(0.52, 32),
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
        const d = new THREE.Mesh(new THREE.SphereGeometry(0.225, 8, 6), m);
        g.add(d);
      }
      scene.add(g);
      pathGroups.push(g);
      return g;
    };
    const mainPath = makePath("#ffffff");
    let latest: [
      GroundPoint[],
      number,
      boolean,
      boolean,
      boolean,
      ComparisonPath[],
      boolean,
    ] = [points, progress, side, fixed, scientific, others, picking];
    let lastSide = side,
      wasClose = false;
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
      if (closeRef.current) {
        camera.position.set(-3.1, 2.1, 4.8);
        camera.lookAt(0.86, 1.15, 0);
        wasClose = true;
      } else if (
        wasClose ||
        !isFixed ||
        !camera.position.lengthSq() ||
        lastSide !== isSide
      ) {
        lastSide = isSide;
        wasClose = false;
        const dist =
            Math.max(
              (Math.max(range, 21) * 0.61 + 6) / Math.tan(hf / 2),
              (Math.max(peak.y, 1) * 0.78 + 8) / Math.tan(vf / 2),
            ) * 1.12,
          cx = end.x / 2;
        camera.position.set(
          cx - (isSide ? 0 : dist * 0.46),
          peak.y * 0.42 + dist * (isSide ? 0.07 : 0.34),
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
          child.position.set(p.x, p.y, 0);
          child.visible = !closeRef.current;
        });
      };
      drawPath(mainPath, pts, 1);
      // Solid travelled arc uses a reusable dynamic line.
      const t = THREE.MathUtils.clamp(prog, 0, 1),
        count = Math.max(2, Math.ceil(t * 63) + 1),
        travelGeo = new THREE.BufferGeometry().setFromPoints(
          Array.from({ length: count }, (_, i) => {
            const p = sample(pts, (t * i) / (count - 1));
            return new THREE.Vector3(p.x, p.y, 0);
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
      ball.scale.setScalar(closeRef.current ? 0.085 : 0.46);
      ball.position.set(
        bp.x,
        Math.max(closeRef.current ? 0.07 : 0.35, bp.y),
        0,
      );
      shadow.position.set(bp.x, 0.025, 0);
      marker.position.set(end.x, 0.07, 0);
      camera.updateMatrixWorld();
      const project = (x: number, y: number, z = 0) => {
        const v = new THREE.Vector3(x, y, z).project(camera);
        return { x: ((v.x + 1) * w) / 2, y: ((1 - v.y) * h) / 2 };
      };
      const start = project(0, 0),
        dest = project(end.x, 0),
        top = project(peak.x, peak.y),
        foot = project(peak.x, 0);
      const key = [
        w,
        h,
        start.x,
        start.y,
        top.x,
        top.y,
        dest.x,
        dest.y,
        isScientific,
        canPick,
        pts[0].y,
      ].join("/");
      if (previous !== key) {
        previous = key;
        const tag = (x: number, y: number, label: string, bg = "#10382fee") => {
          const width = label.length * 7.2 + 21;
          x = Math.min(w - width / 2 - 4, Math.max(width / 2 + 4, x));
          y = Math.min(h - 20, Math.max(62, y));
          return `<g transform="translate(${x},${y})"><rect x="${-width / 2}" y="-13" width="${width}" height="26" rx="6" fill="${bg}"/><text fill="white" text-anchor="middle" y="4" font-size="12" font-weight="600">${label}</text></g>`;
        };
        let html = "";
        const line = (x: number, y: number, u: number, v: number) =>
          `<path d="M${x} ${y}L${u} ${v}" stroke="white" stroke-width="1.35" stroke-dasharray="5 4" opacity=".85"/>`;
        const stop = project(canPick ? Math.max(50, end.x * 1.4) : end.x, 0);
        if (!closeRef.current && (isScientific || canPick))
          html += line(start.x, start.y, stop.x, stop.y);
        if (isScientific && !closeRef.current) {
          html += line(top.x, top.y, foot.x, foot.y);
          const stride =
            [5, 10, 20, 25, 50, 100, 200].find(
              (x) => (x * Math.abs(dest.x - start.x)) / range > 60,
            ) ?? 200;
          for (let d = 0; d < range - stride * 0.5; d += stride) {
            const pt = project(d, 0);
            html += `<path d="M${pt.x} ${pt.y - 4}v9" stroke="white"/><text x="${pt.x}" y="${pt.y + 19}" font-size="12" text-anchor="middle" fill="white" style="paint-order:stroke;stroke:#204830;stroke-width:3">${d} m</text>`;
          }
          if (Math.abs(top.x - dest.x) > 120 || top.y < dest.y - 65)
            html += tag(top.x, top.y - 26, "Peak " + peak.y.toFixed(2) + " m");
          const first = pts[0] as GroundPoint & { vx?: number; vy?: number };
          if (
            first.vx !== undefined &&
            first.vy !== undefined &&
            w > 550 &&
            range > 15
          ) {
            const a = Math.atan2(first.vy, first.vx),
              o = project(0, first.y);
            const heading = project(Math.cos(a), first.y + Math.sin(a)),
              screenAngle = Math.atan2(o.y - heading.y, heading.x - o.x),
              dx = 37 * Math.cos(screenAngle),
              dy = 37 * Math.sin(screenAngle);
            html +=
              `<path d="M${o.x + 37} ${o.y}A37 37 0 0 0 ${o.x + dx} ${o.y - dy}L${o.x} ${o.y}h37" fill="#ffce6844" stroke="#ffe5a3" stroke-width="1.4"/>` +
              tag(o.x - 31, o.y - 27, ((a * 180) / Math.PI).toFixed(1) + "�");
          }
        }
        if (!closeRef.current && (isScientific || canPick))
          html += tag(
            dest.x,
            dest.y - 30,
            "Landing " + end.x.toFixed(2) + " m",
            "#842438",
          );
        overlay.innerHTML = html;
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
      if (closeRef.current || !latest[6]) return;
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
      overlay.remove();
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
