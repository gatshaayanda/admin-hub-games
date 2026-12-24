"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import * as THREE from "three";

type InputState = { steer: number; throttle: number; sprint: boolean };
type TouchOrigin = { x: number; y: number; pointerId: number };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const damp = (current: number, target: number, rate: number, dt: number) => current + (target - current) * (1 - Math.exp(-rate * dt));

function makeHunter() {
  const root = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color: "#5b6544", roughness: 1 });
  const dark = new THREE.MeshStandardMaterial({ color: "#30382b", roughness: 1 });
  const skin = new THREE.MeshStandardMaterial({ color: "#986c4d", roughness: 1 });
  const pack = new THREE.Mesh(new THREE.BoxGeometry(.62, .78, .34), dark);
  pack.position.set(0, 1.45, .27); root.add(pack);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.34, .65, 5, 8), cloth);
  torso.position.y = 1.45; root.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.24, 12, 10), skin);
  head.position.set(0, 2.12, -.03); root.add(head);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(.31, .34, .1, 12), dark);
  hat.position.set(0, 2.31, -.03); root.add(hat);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(.12, .62, 4, 7), dark);
    leg.position.set(side * .16, .48, 0); root.add(leg);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.09, .48, 4, 7), cloth);
    arm.position.set(side * .39, 1.48, -.04); arm.rotation.z = side * -.12; root.add(arm);
  }
  return root;
}

function makeImpala(seed: number) {
  const root = new THREE.Group();
  const coat = new THREE.MeshStandardMaterial({ color: seed % 2 ? "#a9784c" : "#bd8958", roughness: 1 });
  const cream = new THREE.MeshStandardMaterial({ color: "#e8d8b9", roughness: 1 });
  const dark = new THREE.MeshStandardMaterial({ color: "#44362a", roughness: 1 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.34, .82, 5, 8), coat);
  body.rotation.z = Math.PI / 2; body.position.y = .94; root.add(body);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(.29, 10, 8), coat);
  chest.position.set(0, 1.05, -.43); root.add(chest);
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(.12, .48, 4, 7), coat);
  neck.position.set(0, 1.32, -.61); neck.rotation.x = -.32; root.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), coat);
  head.position.set(0, 1.57, -.76); root.add(head);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(.25, 10, 8), cream);
  belly.scale.set(1, .38, 1.45); belly.position.set(0, .75, -.02); root.add(belly);
  for (const x of [-.2, .2]) for (const z of [-.43, .37]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(.035, .045, .66, 6), dark);
    leg.position.set(x, .38, z); root.add(leg);
  }
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.TorusGeometry(.18, .025, 5, 12, Math.PI * .85), dark);
    horn.position.set(side * .1, 1.77, -.75); horn.rotation.x = Math.PI / 2; horn.rotation.z = side * .25; root.add(horn);
  }
  return root;
}

export default function ImpalaHuntGame() {
  const mountRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<InputState>({ steer: 0, throttle: 0, sprint: false });
  const touchOriginRef = useRef<TouchOrigin | null>(null);
  const [started, setStarted] = useState(false);
  const [speed, setSpeed] = useState(0);
  const [message, setMessage] = useState("Move quietly through the bushveld and observe the herd.");
  const [stick, setStick] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    } catch {
      host.dataset.webgl = "unavailable";
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setSize(host.clientWidth || 900, host.clientHeight || 560);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute("aria-label", "Three-dimensional Botswana bushveld with a third-person hunter camera");
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#b9d0d0");
    scene.fog = new THREE.Fog("#c5c5a1", 42, 190);
    const camera = new THREE.PerspectiveCamera(62, (host.clientWidth || 900) / (host.clientHeight || 560), .1, 260);
    scene.add(new THREE.HemisphereLight("#e5f0ed", "#746044", 2.1));
    const sun = new THREE.DirectionalLight("#fff0cf", 2.6);
    sun.position.set(-35, 65, -24); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); scene.add(sun);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshStandardMaterial({ color: "#a58a59", roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -.08; ground.receiveShadow = true; scene.add(ground);
    const farHillMat = new THREE.MeshStandardMaterial({ color: "#87906a", roughness: 1 });
    for (let i = 0; i < 9; i++) {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10), farHillMat);
      hill.scale.set(22 + (i % 3) * 8, 5 + (i % 2) * 2, 10);
      hill.position.set(-110 + i * 28, 2, -95 - (i % 3) * 13); scene.add(hill);
    }
    const treeMat = new THREE.MeshStandardMaterial({ color: "#596a43", roughness: 1 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: "#55412e", roughness: 1 });
    let seed = 19;
    const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 115; i++) {
      const x = (random() - .5) * 260, z = -20 - random() * 220;
      if (Math.abs(x) < 9 && z > -70) continue;
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.18, .3, 3.2, 7), trunkMat); trunk.position.y = 1.6; trunk.castShadow = true; tree.add(trunk);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1, 9, 7), treeMat);
      crown.scale.set(2.8 + random() * 2.5, .8 + random() * .5, 1.8 + random() * 1.5); crown.position.y = 3.5; crown.castShadow = true; tree.add(crown);
      tree.position.set(x, 0, z); scene.add(tree);
    }
    const grassMat = new THREE.MeshStandardMaterial({ color: "#77834c", roughness: 1 });
    const grassGeo = new THREE.ConeGeometry(.055, .6, 4);
    for (let i = 0; i < 900; i++) {
      const tuft = new THREE.Mesh(grassGeo, grassMat);
      tuft.position.set((random() - .5) * 240, .28, -20 - random() * 220);
      tuft.rotation.z = (random() - .5) * .4; scene.add(tuft);
    }

    const hunter = makeHunter(); hunter.position.set(0, 0, 0); hunter.traverse(o => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; }); scene.add(hunter);
    const herd = [makeImpala(1), makeImpala(2), makeImpala(3), makeImpala(4)];
    herd.forEach((animal, i) => { animal.position.set(8 + (i % 2) * 4, 0, -38 - Math.floor(i / 2) * 7); animal.rotation.y = Math.PI + (i - 1) * .12; animal.traverse(o => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; }); scene.add(animal); });

    let yaw = 0, throttle = 0, vx = 0, vz = 0, sprintEnergy = 100, last = performance.now(), raf = 0, uiTimer = 0;
    const target = new THREE.Vector3();
    const desiredCamera = new THREE.Vector3();
    const forward = new THREE.Vector3();
    const render = (now: number) => {
      const dt = Math.min(.04, Math.max(.001, (now - last) / 1000)); last = now;
      const input = inputRef.current;
      const steer = input.steer;
      const steerEase = 1 - Math.exp(-dt * (Math.abs(steer) > Math.abs((hunter.userData.steering as number) || 0) ? 16 : 10));
      hunter.userData.steering = damp((hunter.userData.steering as number) || 0, steer, steerEase / Math.max(dt, .001), dt);
      const smoothedSteer = hunter.userData.steering as number;
      yaw += -smoothedSteer * 2.45 * dt;
      throttle = damp(throttle, input.throttle, input.throttle !== 0 ? 9 : 7, dt);
      const boosting = input.sprint && sprintEnergy > 0 && throttle > .05;
      const accel = throttle * 14 + (boosting ? 18 : 0);
      forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      vx += forward.x * accel * dt; vz += forward.z * accel * dt;
      if (Math.abs(input.throttle) < .01 && !boosting) { vx *= Math.exp(-dt * 5.5); vz *= Math.exp(-dt * 5.5); }
      const maxSpeed = boosting ? 12.5 : 7.8;
      const velocity = Math.hypot(vx, vz);
      if (velocity > maxSpeed) { vx = vx / velocity * maxSpeed; vz = vz / velocity * maxSpeed; }
      hunter.position.x += vx * dt; hunter.position.z += vz * dt;
      hunter.position.y = 0;
      hunter.rotation.y = yaw;
      hunter.rotation.z = clamp(-smoothedSteer * .07, -.08, .08);
      if (boosting) sprintEnergy = Math.max(0, sprintEnergy - dt * 25);
      else sprintEnergy = Math.min(100, sprintEnergy + dt * 11);
      const actualSpeed = Math.hypot(vx, vz);
      target.set(hunter.position.x + forward.x * 5, 1.8, hunter.position.z + forward.z * 5);
      desiredCamera.set(hunter.position.x - forward.x * 10, 5.2, hunter.position.z - forward.z * 10);
      camera.position.lerp(desiredCamera, 1 - Math.exp(-dt * 4.5));
      camera.lookAt(target);
      herd.forEach((animal, i) => {
        animal.position.y = Math.sin(now * .0015 + i) * .025;
        const distance = animal.position.distanceTo(hunter.position);
        if (distance < 15) {
          const away = animal.position.clone().sub(hunter.position).setY(0).normalize();
          animal.position.addScaledVector(away, dt * (15 - distance) * .7);
          animal.rotation.y = Math.atan2(-away.x, -away.z);
        }
      });
      uiTimer += dt;
      if (uiTimer > .2) { setSpeed(Math.round(actualSpeed * 3.6)); uiTimer = 0; }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(render);
    };
    const resize = () => { const w = host.clientWidth || 900, h = host.clientHeight || 560; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    const observer = new ResizeObserver(resize); observer.observe(host); resize();
    raf = requestAnimationFrame(render);
    return () => { cancelAnimationFrame(raf); observer.disconnect(); scene.traverse(o => { const mesh = o as THREE.Mesh; if (mesh.geometry) mesh.geometry.dispose(); if (mesh.material) (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(m => m.dispose()); }); renderer.dispose(); if (renderer.domElement.parentElement === host) host.removeChild(renderer.domElement); };
  }, []);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) event.preventDefault();
      const keys = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"]);
      if (!keys.has(event.key.toLowerCase())) return;
      const held = (window as Window & { __impalaKeys?: Set<string> }).__impalaKeys ||= new Set<string>();
      held.add(event.key.toLowerCase());
      inputRef.current = { ...inputRef.current, steer: Number(held.has("a") || held.has("arrowleft")) * -1 + Number(held.has("d") || held.has("arrowright")), throttle: Number(held.has("w") || held.has("arrowup")) - Number(held.has("s") || held.has("arrowdown")), sprint: held.has("shift") };
    };
    const up = (event: KeyboardEvent) => {
      const held = (window as Window & { __impalaKeys?: Set<string> }).__impalaKeys;
      held?.delete(event.key.toLowerCase());
      inputRef.current = { ...inputRef.current, steer: Number(Boolean(held?.has("a") || held?.has("arrowleft"))) * -1 + Number(Boolean(held?.has("d") || held?.has("arrowright"))), throttle: Number(Boolean(held?.has("w") || held?.has("arrowup"))) - Number(Boolean(held?.has("s") || held?.has("arrowdown"))), sprint: Boolean(held?.has("shift")) };
    };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    const clear = () => { inputRef.current = { steer: 0, throttle: 0, sprint: false }; (window as Window & { __impalaKeys?: Set<string> }).__impalaKeys?.clear(); };
    window.addEventListener("blur", clear);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", clear); clear(); };
  }, []);

  const updateStick = (event: ReactPointerEvent<HTMLDivElement>) => {
    const origin = touchOriginRef.current; if (!origin || event.pointerId !== origin.pointerId) return;
    const dx = clamp((event.clientX - origin.x) / 42, -1, 1), dy = clamp((event.clientY - origin.y) / 42, -1, 1);
    setStick({ x: dx, y: dy });
    inputRef.current = { ...inputRef.current, steer: dx, throttle: -dy };
  };
  const beginStick = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    touchOriginRef.current = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
    updateStick(event);
  };
  const endStick = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (touchOriginRef.current?.pointerId !== event.pointerId) return;
    touchOriginRef.current = null; setStick({ x: 0, y: 0 });
    inputRef.current = { ...inputRef.current, steer: 0, throttle: 0 };
  };

  return <main className="impala-game">
    <style>{`
      .impala-game{min-height:100svh;background:#18231a;color:#f5f1df;font-family:system-ui,sans-serif;display:flex;flex-direction:column}
      .impala-top{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 18px;background:#18231a;border-bottom:1px solid #ffffff25}
      .impala-brand{font-size:11px;font-weight:900;letter-spacing:.16em}.impala-brand span{display:block;color:#c2d99a;font-size:9px;margin-top:4px}
      .impala-stats{font-size:10px;color:#e0e6d8;letter-spacing:.08em;text-align:right}
      .impala-stage{position:relative;flex:1;min-height:480px;overflow:hidden;background:#a9b5a0}
      .impala-stage canvas{display:block;width:100%;height:100%;min-height:480px}
      .impala-hud{position:absolute;inset:12px 12px auto;display:flex;justify-content:space-between;gap:8px;pointer-events:none}
      .impala-hud span{padding:8px 11px;border-radius:6px;background:#18231ad9;border:1px solid #ffffff45;font-size:10px;font-weight:800;letter-spacing:.08em}
      .impala-controls{position:absolute;inset:auto 18px 18px;display:flex;align-items:end;justify-content:space-between;pointer-events:none}
      .impala-stick{width:132px;height:132px;border:1px solid #ffffff80;border-radius:50%;background:#18231a88;position:relative;touch-action:none;pointer-events:auto;box-shadow:inset 0 0 0 8px #ffffff12}
      .impala-stick:after{content:"";position:absolute;width:48px;height:48px;left:50%;top:50%;transform:translate(calc(-50% + var(--sx,0px)),calc(-50% + var(--sy,0px)));border-radius:50%;background:#d2e7a5;border:2px solid #fff;box-shadow:0 3px 12px #0008}
      .impala-stick-label{position:absolute;inset:auto 0 10px;text-align:center;color:#fff;font-size:8px;font-weight:900;letter-spacing:.1em}
      .impala-actions{display:flex;flex-direction:column;align-items:end;gap:9px;pointer-events:auto}
      .impala-actions button{min-width:112px;min-height:48px;border:1px solid #ffffff90;border-radius:8px;background:#18231add;color:white;font-size:10px;font-weight:900;letter-spacing:.08em;touch-action:none}
      .impala-actions button.active{background:#c5ed7a;color:#17251b}
      .impala-start{position:absolute;inset:0;display:grid;place-items:center;padding:20px;background:linear-gradient(180deg,#15251b38,#15251bdc)}
      .impala-start-card{width:min(440px,100%);padding:30px;border:1px solid #d4e2b655;border-radius:14px;background:#17251bf2;text-align:center;box-shadow:0 22px 70px #0006}
      .impala-kicker{font-size:10px;letter-spacing:.2em;color:#c2d99a;font-weight:900}
      .impala-start h1{font-size:clamp(32px,7vw,52px);line-height:1;margin:12px 0;letter-spacing:-.05em}
      .impala-start p{color:#e1e6d8;font-size:13px;line-height:1.65}
      .impala-start button{width:100%;min-height:54px;margin-top:14px;border:0;border-radius:8px;background:#c5ed7a;color:#17251b;font-weight:950;letter-spacing:.08em}
      @media(max-width:600px){.impala-stage,.impala-stage canvas{min-height:calc(100svh - 62px)}.impala-stick{width:112px;height:112px}.impala-actions button{min-width:98px}}
    `}</style>
    <header className="impala-top"><div className="impala-brand">KHOI KHOI <span>IMPALA HUNT · BOTSWANA BUSHVELD</span></div><div className="impala-stats">FIELD EXPLORATION<br/>GROUND MOVEMENT · THIRD-PERSON</div></header>
    <section className="impala-stage" aria-label="Three-dimensional Botswana bushveld environment">
      <div ref={mountRef} style={{ position: "absolute", inset: 0 }} />
      {started && <><div className="impala-hud"><span>WALK / SPRINT · {speed} KM/H</span><span>RANGE · DAYLIGHT</span></div><div className="impala-controls">
        <div className="impala-stick" style={{ ["--sx" as string]: `${stick.x * 40}px`, ["--sy" as string]: `${stick.y * 40}px` } as React.CSSProperties} onPointerDown={beginStick} onPointerMove={updateStick} onPointerUp={endStick} onPointerCancel={endStick} aria-label="Movement joystick"><div className="impala-stick-label">MOVE / TURN</div></div>
        <div className="impala-actions"><button type="button" onPointerDown={() => { inputRef.current.sprint = true; }} onPointerUp={() => { inputRef.current.sprint = false; }} onPointerCancel={() => { inputRef.current.sprint = false; }} onPointerLeave={() => { inputRef.current.sprint = false; }}>HOLD TO SPRINT</button><button type="button" onClick={() => setMessage("Observe the herd from a distance. Move slowly to avoid startling the impala.")}>OBSERVE</button></div>
      </div></>}
      {!started && <div className="impala-start"><div className="impala-start-card"><div className="impala-kicker">THE RANGE IS OPEN</div><h1>IMPALA HUNT</h1><p>Explore a Botswana-inspired bushveld in a third-person field view. The movement system is adapted from GGL Space: steer, accelerate, ease off, and sprint when needed.</p><button type="button" onClick={() => { setStarted(true); setMessage("Use the left stick or WASD to steer and move. Hold sprint for a short burst."); }}>ENTER TO START</button></div></div>}
    </section>
  </main>;
}
