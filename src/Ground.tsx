import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export type GroundPoint = { x: number; y: number; t: number };
type Props = {
  points: GroundPoint[];
  progress: number;
  side: boolean;
  onPick: (distance: number) => void;
};

export default function Ground({ points, progress, side, onPick }: Props) {
  const host = useRef<HTMLDivElement>(null),
    pick = useRef(onPick);
  const api = useRef<null | {
    update: (p: GroundPoint[], t: number, s: boolean) => void;
  }>(null);
  pick.current = onPick;
  useEffect(() => {
    api.current?.update(points, progress, side);
  }, [points, progress, side]);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#a8d9f5");
    scene.fog = new THREE.Fog("#a8d9f5", 280, 900);
    const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 2000),
      renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.cssText =
      "display:block;width:100%;height:100%;cursor:crosshair";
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
      mat("#307f4e"),
    );
    oval.rotation.x = -Math.PI / 2;
    oval.position.y = -0.08;
    oval.scale.set(1.64, 1.12, 1);
    scene.add(oval);
    // Alternating broad mowing lanes clipped to the oval.
    for (let i = 0; i < 16; i++) {
      const start = (i * Math.PI) / 8;
      const lane = new THREE.Mesh(
        new THREE.RingGeometry(
          10 + i * 2.55,
          12.55 + i * 2.55,
          128,
          1,
          0,
          Math.PI * 2,
        ),
        new THREE.MeshStandardMaterial({
          color: i % 2 ? "#358953" : "#297a49",
          roughness: 1,
          side: THREE.DoubleSide,
        }),
      );
      lane.rotation.x = -Math.PI / 2;
      lane.position.y = -0.045;
      lane.scale.set(1.64, 1.12, 1);
      scene.add(lane);
    }
    const boundary = new THREE.Mesh(
      new THREE.TorusGeometry(48.4, 0.2, 8, 192),
      new THREE.MeshStandardMaterial({
        color: "#fff6df",
        roughness: 0.6,
        emissive: "#82785c",
        emissiveIntensity: 0.15,
      }),
    );
    boundary.rotation.x = Math.PI / 2;
    boundary.scale.set(1.64, 1.12, 1);
    boundary.position.y = 0.08;
    scene.add(boundary);
    // Grandstand architectural shell, concrete fascia, roof canopy and hundreds of instanced seats.
    const standGroup = new THREE.Group();
    standGroup.scale.z = -1;
    standGroup.position.z = -13;
    scene.add(standGroup);
    const fascia = new THREE.Mesh(
      new THREE.TorusGeometry(63, 2.4, 8, 192, Math.PI * 1.32),
      mat("#d8dedb", 0.82),
    );
    fascia.rotation.x = Math.PI / 2;
    fascia.rotation.z = -Math.PI * 0.16;
    fascia.position.set(0, 6, -7);
    fascia.scale.set(1.58, 1.06, 1);
    standGroup.add(fascia);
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
    standGroup.add(roof);
    const seatGeo = new THREE.BoxGeometry(2.55, 0.49, 0.69);
    const seatMats = ["#174e49", "#e9eee9", "#c3a35e", "#2c7062"].map((c) =>
      mat(c, 0.75),
    );
    for (let tier = 0; tier < 4; tier++) {
      const im = new THREE.InstancedMesh(seatGeo, seatMats[tier], 2080);
      const obj = new THREE.Object3D();
      let n = 0;
      for (let row = 0; row < 13; row++)
        for (let col = 0; col < 160; col++) {
          const angle = -Math.PI * 0.16 + (col / 159) * Math.PI * 1.32;
          const radius = 57 + tier * 4 + row * 0.31;
          obj.position.set(
            Math.cos(angle) * radius * 1.58,
            3 + tier * 4 + row * 0.31,
            Math.sin(angle) * radius * 1.06 - 7,
          );
          obj.rotation.set(0, -angle + Math.PI / 2, 0);
          obj.updateMatrix();
          im.setMatrixAt(n++, obj.matrix);
        }
      im.instanceMatrix.needsUpdate = true;
      standGroup.add(im);
    }
    // Slim supports and continuous rail above the seating bowl.
    for (const angle of [-0.45, 0.05, 0.55, 1.05, 1.55, 2.05, 2.55]) {
      const x = Math.cos(angle) * 62 * 1.58,
        z = Math.sin(angle) * 62 * 1.06 - 7;
      const support = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 17, 0.65),
        mat("#b8c6c3", 0.65),
      );
      support.position.set(x, 14, z);
      standGroup.add(support);
    }
    const rail = new THREE.Mesh(
      new THREE.TorusGeometry(55, 0.16, 6, 192, Math.PI * 1.32),
      new THREE.MeshStandardMaterial({
        color: "#f5f4e9",
        metalness: 0.35,
        roughness: 0.45,
      }),
    );
    rail.rotation.x = Math.PI / 2;
    rail.rotation.z = -Math.PI * 0.16;
    rail.position.set(0, 12, -7);
    rail.scale.set(1.58, 1.06, 1);
    standGroup.add(rail);
    // Sight screens at opposite sides of the near wicket.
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
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(12, 0.6, 1.2),
        mat("#59675c"),
      );
      base.position.set(x, 0.3, z);
      scene.add(base);
    }
    // Painted pitch, crease lines and wicket sets on the shot axis.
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
      const returnCrease = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.04, 0.12),
        paint,
      );
      returnCrease.position.set(x + (x < 0 ? -0.55 : 0.55), 0.105, 2.15);
      scene.add(returnCrease);
      returnCrease.position.z = -2.15;
      scene.add(returnCrease.clone());
      for (const z of [-0.24, 0, 0.24]) {
        const stump = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.065, 1.08, 10),
          mat("#f5e7cb", 0.45),
        );
        stump.position.set(x, 0.63, z);
        scene.add(stump);
      }
    }
    // Structured floodlight arrays, distributed around the bowl.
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
      for (let r = 0; r < 2; r++)
        for (let c = 0; c < 7; c++) {
          const lamp = new THREE.Mesh(
            new THREE.BoxGeometry(0.65, 0.48, 0.15),
            new THREE.MeshBasicMaterial({ color: "#fff2bf" }),
          );
          lamp.position.set(x - 3.45 + c * 1.15, 31.45 + r * 0.85, z - 0.75);
          scene.add(lamp);
        }
    }
    // Leather cricket ball, seam curves and soft contact shadow.
    const ball = new THREE.Group();
    scene.add(ball);
    const leather = new THREE.Mesh(
      new THREE.SphereGeometry(0.83, 32, 24),
      new THREE.MeshStandardMaterial({
        color: "#a90e27",
        roughness: 0.34,
        metalness: 0.02,
      }),
    );
    ball.add(leather);
    const seamMat = new THREE.MeshStandardMaterial({
      color: "#f4d9bd",
      roughness: 0.8,
    });
    for (const sign of [-1, 1]) {
      const curve = new THREE.EllipseCurve(
        0,
        0,
        0.23,
        0.72,
        Math.PI * 0.12,
        Math.PI * 1.88,
        false,
        0,
      );
      const pts = curve
        .getPoints(36)
        .map((p) => new THREE.Vector3(p.x, sign * 0.17, p.y));
      const seam = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(pts),
          48,
          0.025,
          6,
          false,
        ),
        seamMat,
      );
      ball.add(seam);
    }
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(1.25, 32),
      new THREE.MeshBasicMaterial({
        color: "#163b28",
        transparent: true,
        opacity: 0.28,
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
    const dots: THREE.Mesh[] = [];
    for (let i = 0; i < 64; i++) {
      const d = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 10, 8),
        new THREE.MeshBasicMaterial({
          color: i % 4 === 0 ? "#fff" : "#fff3ad",
        }),
      );
      scene.add(d);
      dots.push(d);
    }
    const fallback: GroundPoint[] = [
      { x: 0, y: 1, t: 0 },
      { x: 30, y: 15, t: 0.5 },
      { x: 60, y: 0, t: 1 },
    ];
    let latest: [GroundPoint[], number, boolean] = [points, progress, side];
    const update = (input: GroundPoint[], prog: number, isSide: boolean) => {
      latest = [input, prog, isSide];
      const pts = input.length > 1 ? input : fallback,
        end = pts[pts.length - 1],
        range = Math.max(22, Math.abs(end.x));
      const peak = Math.max(0, ...pts.map((p) => p.y)),
        w = Math.max(1, el.clientWidth),
        h = Math.max(1, el.clientHeight),
        aspect = w / h,
        vf = THREE.MathUtils.degToRad(camera.fov),
        hf = 2 * Math.atan(Math.tan(vf / 2) * aspect);
      const distance =
        Math.max(
          (range * 0.59 + 8) / Math.tan(hf / 2),
          (peak * 0.8 + 12) / Math.tan(vf / 2),
        ) * 1.13;
      const cx = end.x / 2;
      camera.position.set(
        cx - (isSide ? 0 : distance * 0.3),
        peak * 0.45 + distance * (isSide ? 0.07 : 0.39),
        distance,
      );
      camera.lookAt(cx, peak * 0.42, 0);
      const atTime = (t: number) => {
        t *= end.t;
        let a = pts[0],
          b = pts[pts.length - 1];
        for (let j = 0; j < pts.length - 1; j++)
          if (t <= pts[j + 1].t) {
            a = pts[j];
            b = pts[j + 1];
            break;
          }
        const f = THREE.MathUtils.clamp(
          (t - a.t) / Math.max(1e-7, b.t - a.t),
          0,
          1,
        );
        return new THREE.Vector3(
          THREE.MathUtils.lerp(a.x, b.x, f),
          THREE.MathUtils.lerp(a.y, b.y, f),
          0,
        );
      };
      dots.forEach((d, i) => {
        const u = i / (dots.length - 1),
          p = atTime(u);
        d.position.set(p.x, p.y + 0.3, 0);
        d.visible = u <= Math.max(1 / (dots.length - 1), prog);
      });
      const b = atTime(THREE.MathUtils.clamp(prog, 0, 1));
      ball.position.set(b.x, b.y + 0.92, 0);
      shadow.position.set(b.x, 0.025, 0);
      marker.position.set(end.x, 0.07, 0);
      renderer.render(scene, camera);
    };
    const resize = () => {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      update(...latest);
    };
    api.current = { update };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();
    const ray = new THREE.Raycaster(),
      mouse = new THREE.Vector2();
    const click = (e: MouseEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      mouse.set(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        (-(e.clientY - r.top) / r.height) * 2 + 1,
      );
      ray.setFromCamera(mouse, camera);
      const hit = ray.intersectObject(ground)[0];
      if (hit) pick.current(THREE.MathUtils.clamp(hit.point.x, 0, 120));
    };
    renderer.domElement.addEventListener("click", click);
    return () => {
      api.current = null;
      ro.disconnect();
      renderer.domElement.removeEventListener("click", click);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.InstancedMesh) {
          o.geometry.dispose();
          const m = o.material;
          if (Array.isArray(m)) m.forEach((x) => x.dispose());
          else m.dispose();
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
