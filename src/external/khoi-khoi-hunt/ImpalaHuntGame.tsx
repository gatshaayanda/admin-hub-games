"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import * as THREE from "three";

type InputState = { steer: number; throttle: number; sprint: boolean; fire: boolean };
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
  const pelvis = new THREE.Group(); pelvis.position.y = 1.02; root.add(pelvis);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.34, .65, 5, 8), cloth);
  torso.position.y = .43; pelvis.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.24, 12, 10), skin);
  head.position.set(0, 1.10, -.03); pelvis.add(head);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(.31, .34, .1, 12), dark);
  hat.position.set(0, 1.29, -.03); pelvis.add(hat);
  const legs: THREE.Group[] = [];
  const arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(side * .16, -.02, 0); pelvis.add(leg);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(.115, .38, 4, 7), dark);
    thigh.position.y = -.24; leg.add(thigh);
    const knee = new THREE.Group(); knee.position.y = -.46; leg.add(knee);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(.085, .37, 4, 7), dark);
    shin.position.y = -.22; knee.add(shin);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(.16, .10, .29), dark);
    foot.position.set(0, -.43, -.07); knee.add(foot);
    legs.push(leg);
    const arm = new THREE.Group(); arm.position.set(side * .39, .78, -.04); pelvis.add(arm);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(.09, .30, 4, 7), cloth);
    upper.position.y = -.18; arm.add(upper);
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(.075, .25, 4, 7), cloth);
    forearm.position.y = -.46; arm.add(forearm);
    arms.push(arm);
  }
  const bow = new THREE.Mesh(new THREE.TorusGeometry(.34, .035, 7, 22, Math.PI), new THREE.MeshStandardMaterial({ color: "#b58a4c", roughness: .85 }));
  bow.position.set(.43, 1.42, -.43); bow.rotation.z = Math.PI / 2; root.add(bow);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .42, 7), dark);
  grip.position.set(.43, 1.42, -.43); root.add(grip);
  root.userData.locomotion = { pelvis, legs, arms, knees: legs.map(leg => leg.children[1] as THREE.Group) };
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
  const inputRef = useRef<InputState>({ steer: 0, throttle: 0, sprint: false, fire: false });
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

    const hunter = makeHunter(); hunter.position.set(0, 0, 0); hunter.traverse((o: THREE.Object3D) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; }); scene.add(hunter);
    const herd = [makeImpala(1), makeImpala(2), makeImpala(3), makeImpala(4)];
    herd.forEach((animal, i) => { animal.position.set(8 + (i % 2) * 4, 0, -38 - Math.floor(i / 2) * 7); animal.rotation.y = Math.PI + (i - 1) * .12; animal.traverse((o: THREE.Object3D) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; }); scene.add(animal); });

    const arrows: Array<{ mesh: THREE.Group; velocity: THREE.Vector3; age: number }> = [];
    const arrowShaft = new THREE.CylinderGeometry(.025, .025, 1.15, 6);
    const arrowWood = new THREE.MeshStandardMaterial({ color: "#9b7040", roughness: .9 });
    const arrowHead = new THREE.ConeGeometry(.09, .22, 6);
    const arrowStone = new THREE.MeshStandardMaterial({ color: "#c5c9b7", roughness: .8 });
    const dustPool: THREE.Mesh[] = [];
    const dustGeometry = new THREE.SphereGeometry(.18, 6, 5);
    for (let i = 0; i < 22; i++) { const puff = new THREE.Mesh(dustGeometry, new THREE.MeshBasicMaterial({ color: "#c6a879", transparent: true, opacity: .25, depthWrite: false })); puff.visible = false; scene.add(puff); dustPool.push(puff); }
    let dustClock = 0, lastShot = -10;
    let gaitDistance = 0, gaitPhase = 0, previousX = 0, previousZ = 0;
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
      const actualSpeed = Math.hypot(vx, vz);
      const locomotion = hunter.userData.locomotion as { pelvis: THREE.Group; legs: THREE.Group[]; arms: THREE.Group[]; knees: THREE.Group[] };
      const normalizedSpeed = clamp(actualSpeed / 7.8, 0, 1.5);
      const moving = actualSpeed > .16;
      const sprinting = boosting && moving;
      const cadence = sprinting ? 2.65 : normalizedSpeed > .12 ? 1.65 : 0;
      if (moving) gaitPhase += dt * cadence * (1 + normalizedSpeed * 1.7) * Math.PI * 2;
      const stride = moving ? Math.sin(gaitPhase) : 0;
      const strideLift = moving ? Math.max(0, Math.cos(gaitPhase)) : 0;
      locomotion.legs.forEach((leg, index) => {
        const phase = gaitPhase + (index === 0 ? 0 : Math.PI);
        const swing = moving ? Math.sin(phase) : 0;
        const lift = moving ? Math.max(0, Math.cos(phase)) : 0;
        leg.rotation.x = swing * (sprinting ? .68 : .42) * normalizedSpeed;
        locomotion.knees[index].rotation.x = -.12 - lift * (sprinting ? .82 : .48);
      });
      locomotion.arms.forEach((arm, index) => {
        const opposite = stride * (index === 0 ? -1 : 1);
        arm.rotation.x = opposite * (sprinting ? .52 : .34) * normalizedSpeed;
        arm.rotation.z = (index === 0 ? -.08 : .08) + (sprinting ? -.08 : 0);
      });
      locomotion.pelvis.position.y = 1.02 + (moving ? Math.abs(Math.sin(gaitPhase * 2)) * (sprinting ? .045 : .025) : Math.sin(now * .0018) * .008);
      locomotion.pelvis.rotation.x = moving ? -(sprinting ? .17 : .07) * normalizedSpeed : 0;
      hunter.rotation.z = clamp(-smoothedSteer * .07, -.08, .08);
      if (boosting) sprintEnergy = Math.max(0, sprintEnergy - dt * 25);
      else sprintEnergy = Math.min(100, sprintEnergy + dt * 11);
      if (input.fire && now - lastShot > 360) {
        lastShot = now;
        const arrow = new THREE.Group();
        const shaft = new THREE.Mesh(arrowShaft, arrowWood); shaft.rotation.x = Math.PI / 2; arrow.add(shaft);
        const tip = new THREE.Mesh(arrowHead, arrowStone); tip.rotation.x = -Math.PI / 2; tip.position.z = -.67; arrow.add(tip);
        const feather = new THREE.Mesh(new THREE.BoxGeometry(.22, .025, .2), arrowWood); feather.position.z = .48; arrow.add(feather);
        const origin = hunter.position.clone().add(new THREE.Vector3(0, 1.5, 0)).addScaledVector(forward, 1.1);
        arrow.position.copy(origin); arrow.rotation.y = yaw; scene.add(arrow);
        arrows.push({ mesh: arrow, velocity: forward.clone().multiplyScalar(34).add(new THREE.Vector3(vx, 0, vz)), age: 0 });
      }
      for (let i = arrows.length - 1; i >= 0; i--) {
        const arrow = arrows[i]; arrow.age += dt; arrow.velocity.y -= 8.5 * dt; arrow.mesh.position.addScaledVector(arrow.velocity, dt);
        arrow.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), arrow.velocity.clone().normalize());
        const hit = herd.find(animal => arrow.mesh.position.distanceTo(animal.position.clone().add(new THREE.Vector3(0, 1, 0))) < 1.25);
        if (hit) { hit.userData.flee = 1; scene.remove(arrow.mesh); arrows.splice(i, 1); continue; }
        if (arrow.age > 3 || arrow.mesh.position.y < .08) { scene.remove(arrow.mesh); arrows.splice(i, 1); }
      }
      if (boosting) {
        dustClock += dt;
        if (dustClock > .045) {
          dustClock = 0;
          const puff = dustPool.find(p => !p.visible);
          if (puff) { puff.visible = true; puff.position.set(hunter.position.x - forward.x * 1.1 + (Math.random() - .5) * .5, .12, hunter.position.z - forward.z * 1.1 + (Math.random() - .5) * .5); puff.userData.life = .65; puff.scale.setScalar(.5 + Math.random() * .5); }
        }
      }
      dustPool.forEach(puff => { if (!puff.visible) return; const life = (puff.userData.life as number) - dt; puff.userData.life = life; puff.position.y += dt * .65; puff.scale.multiplyScalar(1 + dt * 1.8); (puff.material as THREE.MeshBasicMaterial).opacity = Math.max(0, life / .65) * .25; if (life <= 0) puff.visible = false; });

      target.set(hunter.position.x + forward.x * 5, 1.8, hunter.position.z + forward.z * 5);
      const cameraDistance = boosting ? 11.8 : 10;
      desiredCamera.set(hunter.position.x - forward.x * cameraDistance, boosting ? 5.65 : 5.2, hunter.position.z - forward.z * cameraDistance);
      camera.position.lerp(desiredCamera, 1 - Math.exp(-dt * (boosting ? 3.8 : 4.5)));
      camera.lookAt(target);
      herd.forEach((animal, i) => {
        animal.position.y = Math.sin(now * .0015 + i) * .025;
        if (animal.userData.flee) { animal.userData.flee = Math.max(0, (animal.userData.flee as number) - dt); const flee = animal.position.clone().sub(hunter.position).setY(0).normalize(); animal.position.addScaledVector(flee, dt * 9); animal.rotation.y = Math.atan2(-flee.x, -flee.z); }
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
    return () => { cancelAnimationFrame(raf); observer.disconnect(); scene.traverse((o: THREE.Object3D) => { const mesh = o as THREE.Mesh; if (mesh.geometry) mesh.geometry.dispose(); if (mesh.material) (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m: THREE.Material) => m.dispose()); }); renderer.dispose(); if (renderer.domElement.parentElement === host) host.removeChild(renderer.domElement); };
  }, []);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) event.preventDefault();
      const keys = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift", " ", "f", "enter"]);
      if (!keys.has(event.key.toLowerCase())) return;
      const held = (window as Window & { __impalaKeys?: Set<string> }).__impalaKeys ||= new Set<string>();
      held.add(event.key.toLowerCase());
      inputRef.current = { ...inputRef.current, steer: Number(held.has("a") || held.has("arrowleft")) * -1 + Number(held.has("d") || held.has("arrowright")), throttle: Number(held.has("w") || held.has("arrowup")) - Number(held.has("s") || held.has("arrowdown")), sprint: held.has("shift"), fire: held.has("f") || held.has("enter") || held.has(" ") };
    };
    const up = (event: KeyboardEvent) => {
      const held = (window as Window & { __impalaKeys?: Set<string> }).__impalaKeys;
      held?.delete(event.key.toLowerCase());
      inputRef.current = { ...inputRef.current, steer: Number(Boolean(held?.has("a") || held?.has("arrowleft"))) * -1 + Number(Boolean(held?.has("d") || held?.has("arrowright"))), throttle: Number(Boolean(held?.has("w") || held?.has("arrowup"))) - Number(Boolean(held?.has("s") || held?.has("arrowdown"))), sprint: Boolean(held?.has("shift")), fire: Boolean(held?.has("f") || held?.has("enter") || held?.has(" ")) };
    };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    const clear = () => { inputRef.current = { steer: 0, throttle: 0, sprint: false, fire: false }; (window as Window & { __impalaKeys?: Set<string> }).__impalaKeys?.clear(); };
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
    <header className="impala-top"><div className="impala-brand">KHOI KHOI <span>IMPALA HUNT · BOTSWANA BUSHVELD</span></div><div className="impala-stats">FIELD HUNT · THIRD-PERSON<br/>ARROW · SPRINT · TRACK</div></header>
    <section className="impala-stage" aria-label="Three-dimensional Botswana bushveld environment">
      <div ref={mountRef} style={{ position: "absolute", inset: 0 }} />
      {started && <><div className="impala-hud"><span>MOVE / SPRINT · {speed} KM/H</span><span>RANGE · DAYLIGHT</span></div><div className="impala-controls">
        <div className="impala-stick" style={{ ["--sx" as string]: `${stick.x * 40}px`, ["--sy" as string]: `${stick.y * 40}px` } as React.CSSProperties} onPointerDown={beginStick} onPointerMove={updateStick} onPointerUp={endStick} onPointerCancel={endStick} aria-label="Movement joystick"><div className="impala-stick-label">MOVE / TURN</div></div>
        <div className="impala-actions"><button type="button" onPointerDown={() => { inputRef.current.sprint = true; }} onPointerUp={() => { inputRef.current.sprint = false; }} onPointerCancel={() => { inputRef.current.sprint = false; }} onPointerLeave={() => { inputRef.current.sprint = false; }}>HOLD TO SPRINT</button><button type="button" onPointerDown={() => { inputRef.current.fire = true; }} onPointerUp={() => { inputRef.current.fire = false; }} onPointerCancel={() => { inputRef.current.fire = false; }} onPointerLeave={() => { inputRef.current.fire = false; }}>HOLD TO SHOOT · ARROW</button><button type="button" onClick={() => setMessage("Observe the herd from a distance. Move slowly to avoid startling the impala.")}>OBSERVE</button></div>
      </div></>}
      {!started && <div className="impala-start"><div className="impala-start-card"><div className="impala-kicker">THE RANGE IS OPEN</div><h1>IMPALA HUNT</h1><p>Explore a Botswana-inspired bushveld in a third-person field view. The movement system is adapted from GGL Space: steer, accelerate, ease off, and sprint when needed.</p><button type="button" onClick={() => { setStarted(true); setMessage("Use the left stick or WASD / arrows to steer and move. Hold Shift to sprint; press F or hold SHOOT to fire arrows."); }}>ENTER TO START</button></div></div>}
    </section>
  </main>;
}
