import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export type GroundPoint = { x: number; y: number; t: number };
type Props = { points: GroundPoint[]; progress: number; side: boolean; onPick: (distance: number) => void };

export default function Ground({ points, progress, side, onPick }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const pick = useRef(onPick);
  const sceneApi = useRef<null | { update: (p: GroundPoint[], progress: number, side: boolean) => void; resize: () => void }>(null);
  pick.current = onPick;
  useEffect(() => { sceneApi.current?.update(points, progress, side); }, [points, progress, side]);

  useEffect(() => {
    const el = host.current; if (!el) return;
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#8bc9f0'); scene.fog = new THREE.Fog('#8bc9f0', 220, 700);
    const camera = new THREE.PerspectiveCamera(39, 1, .1, 2000);
    const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;cursor:crosshair'; el.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xeaf8ff, 0x42612e, 2.1)); const sun=new THREE.DirectionalLight(0xfff4d8,3); sun.position.set(-35,60,22); scene.add(sun);
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(1600,1600),new THREE.MeshStandardMaterial({color:'#306942',roughness:1})); ground.rotation.x=-Math.PI/2;ground.position.y=-.12;scene.add(ground);
    const oval=new THREE.Mesh(new THREE.CircleGeometry(53,96),new THREE.MeshStandardMaterial({color:'#307545',roughness:1}));oval.rotation.x=-Math.PI/2;oval.position.y=-.07;oval.scale.set(1.64,1.12,1);scene.add(oval);
    for(let i=0;i<12;i++){const band=new THREE.Mesh(new THREE.RingGeometry(19+i*2.7,21.7+i*2.7,96,1,0,2*Math.PI),new THREE.MeshStandardMaterial({color:i%2?'#388547':'#307545',side:THREE.DoubleSide,roughness:1}));band.rotation.x=-Math.PI/2;band.position.y=-.054;band.scale.set(1.64,1.12,1);scene.add(band);}
    const rope=new THREE.Mesh(new THREE.TorusGeometry(48.5,.16,8,160),new THREE.MeshStandardMaterial({color:'#fff8df'}));rope.rotation.x=Math.PI/2;rope.scale.set(1.64,1.12,1);rope.position.y=.12;scene.add(rope);
    // Pitch axis follows the shot: striker at x=0, non-striker at x=-20.
    const pitch=new THREE.Mesh(new THREE.BoxGeometry(23,.12,3.3),new THREE.MeshStandardMaterial({color:'#c8a574',roughness:1}));pitch.position.set(-9,.02,0);scene.add(pitch);
    for(const x of [-19,1]){const crease=new THREE.Mesh(new THREE.BoxGeometry(.16,.035,4),new THREE.MeshStandardMaterial({color:'#fff1d0'}));crease.position.set(x,.1,0);scene.add(crease);for(const z of [-.22,0,.22]){const stump=new THREE.Mesh(new THREE.CylinderGeometry(.055,.065,1.05,10),new THREE.MeshStandardMaterial({color:'#f4e3bd'}));stump.position.set(x,.62,z);scene.add(stump);}}
    // Open front apron keeps the striker's view clear; tiered seating wraps the far half of the oval.
    const colors=['#286e98','#d9a735','#bb443d','#e7e5d7'];
    for(let row=0;row<6;row++){const r=57+row*1.6;const arc=new THREE.Mesh(new THREE.TorusGeometry(r,1.15,6,120,Math.PI*1.18),new THREE.MeshStandardMaterial({color:colors[row%4],roughness:.85}));arc.rotation.x=-Math.PI/2;arc.rotation.z=-Math.PI*.09;arc.position.set(0,1.2+row*1.45,-4);arc.scale.set(1.65,1.1,1);scene.add(arc);}
    for(const [x,z] of [[-36,-56],[50,-54],[90,-28]]){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.22,.45,24,8),new THREE.MeshStandardMaterial({color:'#d7e0df',metalness:.45,roughness:.4}));pole.position.set(x,12,z);scene.add(pole);const bar=new THREE.Mesh(new THREE.BoxGeometry(5,.8,.7),new THREE.MeshStandardMaterial({color:'#eff7f5',emissive:'#fff6ce',emissiveIntensity:.6}));bar.position.set(x,24,z);scene.add(bar);}
    const pathMat=new THREE.MeshBasicMaterial({color:'#ffffff'}), ball=new THREE.Mesh(new THREE.SphereGeometry(.62,24,16),new THREE.MeshStandardMaterial({color:'#d6312b',roughness:.35}));scene.add(ball);
    const marker=new THREE.Mesh(new THREE.RingGeometry(1.1,1.42,40),new THREE.MeshBasicMaterial({color:'#fff4c1',side:THREE.DoubleSide}));marker.rotation.x=-Math.PI/2;marker.position.y=.08;scene.add(marker);
    const dots:THREE.Mesh[]=[];for(let i=0;i<60;i++){const d=new THREE.Mesh(new THREE.SphereGeometry(.25,8,6),pathMat);scene.add(d);dots.push(d);}
    const defaults:GroundPoint[]=[{x:0,y:1,t:0},{x:30,y:15,t:.5},{x:60,y:0,t:1}];
    let latest:[GroundPoint[],number,boolean]=[points,progress,side];const update=(input:GroundPoint[],prog:number,isSide:boolean)=>{latest=[input,prog,isSide];const pts=input.length>=2?input:defaults;const end=pts[pts.length-1];const range=Math.max(20,Math.abs(end.x));const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight),aspect=w/h;
      // Framing uses the tighter horizontal/vertical constraint, with generous margins.
      const halfW=range*.59+3;const peak=Math.max(...pts.map(v=>v.y));const halfH=Math.max(10,peak*.7+4);const vfov=THREE.MathUtils.degToRad(camera.fov);const hfov=2*Math.atan(Math.tan(vfov/2)*aspect);const dist=Math.max(halfW/Math.tan(hfov/2),halfH/Math.tan(vfov/2))*1.14;
      const targetX=end.x/2;camera.position.set(targetX-(isSide?0:dist*.31),peak*.46+dist*(isSide?.065:.41),dist);camera.lookAt(targetX,peak*.46,0);
      const atTime=(t:number)=>{t*=end.t;let a=pts[0],b=pts[pts.length-1];for(let i=0;i<pts.length-1;i++)if(t<=pts[i+1].t){a=pts[i];b=pts[i+1];break;}const f=THREE.MathUtils.clamp((t-a.t)/Math.max(1e-6,b.t-a.t),0,1);return new THREE.Vector3(THREE.MathUtils.lerp(a.x,b.x,f),THREE.MathUtils.lerp(a.y,b.y,f)+.32,0);};
      dots.forEach((d,i)=>{d.position.copy(atTime(i/(dots.length-1)));d.visible=true;});const bp=atTime(THREE.MathUtils.clamp(prog,0,1));ball.position.copy(bp);marker.position.set(end.x,.08,0);
      renderer.render(scene,camera);
    };
    const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();sceneApi.current?.update(...latest);};
    sceneApi.current={update,resize};const ro=new ResizeObserver(resize);ro.observe(el);resize();
    const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();const click=(e:MouseEvent)=>{const r=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mouse,camera);const hit=ray.intersectObject(ground)[0];if(hit)pick.current(THREE.MathUtils.clamp(hit.point.x,0,120));};renderer.domElement.addEventListener('click',click);
    return()=>{sceneApi.current=null;ro.disconnect();renderer.domElement.removeEventListener('click',click);scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const m=o.material;if(Array.isArray(m))m.forEach(x=>x.dispose());else m.dispose();}});renderer.dispose();renderer.domElement.remove();};
  },[]);
  return <div ref={host} style={{width:'100%',height:'100%',minHeight:240,overflow:'hidden'}} />;
}
