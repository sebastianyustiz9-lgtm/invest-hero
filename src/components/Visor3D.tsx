import { useEffect, useRef, useState } from 'react';
import { ACESFilmicToneMapping, Box3, DirectionalLight, Group, Mesh, PerspectiveCamera, PMREMGenerator, Scene, Vector3, WebGLRenderer, type Material } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
/** Muestra public/modelos/<id>.glb y permite girarlo. Si falla, queda la imagen del objeto. */
export default function Visor3D({ id, name }: { id: string; name: string }) {
  const box = useRef<HTMLDivElement>(null), [state, set] = useState<'carga' | 'listo' | 'error'>('carga');
  useEffect(() => {
    const el = box.current!; let r: WebGLRenderer, off = false;
    try { r = new WebGLRenderer({ antialias: true, alpha: true }); } catch { set('error'); return; }
    const s = new Scene(), cam = new PerspectiveCamera(30, 1, .1, 50), pm = new PMREMGenerator(r), env = pm.fromScene(new RoomEnvironment(), .03), key = new DirectionalLight('#ffe2b0', 2.2), rim = new DirectionalLight('#6fa8ff', 2.4), pivot = new Group();
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.toneMapping = ACESFilmicToneMapping; s.environment = env.texture; key.position.set(-3, 4, 5); rim.position.set(4, 2, -4); s.add(key, rim, pivot); el.append(r.domElement);
    r.domElement.setAttribute('role', 'img'); r.domElement.setAttribute('aria-label', `Modelo 3D: ${name}`);
    const c = new OrbitControls(cam, r.domElement); c.enablePan = false; c.enableDamping = true; c.autoRotate = !matchMedia('(prefers-reduced-motion:reduce)').matches; c.autoRotateSpeed = 2.2; c.addEventListener('start', () => { c.autoRotate = false; });
    const fit = () => { const w = el.clientWidth, h = el.clientHeight; if (w && h) { r.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); } }, ro = new ResizeObserver(fit); ro.observe(el); fit();
    new GLTFLoader().load(`./modelos/${id}.glb`, g => { if (off) return; const b = new Box3().setFromObject(g.scene), m = b.getCenter(new Vector3()), z = b.getSize(new Vector3()).length(); g.scene.position.sub(m); pivot.add(g.scene); cam.position.set(z * .5, z * .3, z * 1.85); c.minDistance = z; c.maxDistance = z * 3; r.setAnimationLoop(() => { c.update(); r.render(s, cam); }); set('listo'); }, undefined, () => { if (!off) set('error'); });
    return () => { off = true; r.setAnimationLoop(null); ro.disconnect(); c.dispose(); s.traverse(o => { if (o instanceof Mesh) { o.geometry.dispose(); ([] as Material[]).concat(o.material).forEach(m => m.dispose()); } }); env.dispose(); pm.dispose(); r.dispose(); r.domElement.remove(); };
  }, [id, name]);
  return <><div className="visor" ref={box}>{state !== 'listo' && <img src={`./img/objetos/${id}.webp`} alt={name} />}</div><small role="status">{state === 'carga' ? 'Cargando el modelo…' : state === 'error' ? 'No se pudo abrir el modelo 3D en este dispositivo.' : 'Arrastra para girarlo. Usa la rueda o dos dedos para acercarlo.'}</small></>;
}
