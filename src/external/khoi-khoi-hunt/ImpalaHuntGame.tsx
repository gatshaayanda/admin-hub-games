"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { updateFlightMotion, type FlightMotion } from "./flight-state";

type InputState = { steer: number; throttle: number; sprint: boolean; fire: boolean; lift: number; aimX: number; aimY: number };
type TouchOrigin = { x: number; y: number; pointerId: number };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const damp = (current: number, target: number, rate: number, dt: number) => current + (target - current) * (1 - Math.exp(-rate * dt));

function makeHunter() {
  const root = new THREE.Group();
  // Reuse the proven Sri Lanka League human proportions: one continuous
  // capsule per limb, pivoted at the shoulder/hip. Avoid separate knee
  // segments and foot offsets that made the previous hunter skate.
  const toon = (color: string) => new THREE.MeshToonMaterial({ color });
  const shirt = toon("#68734d");
  const shorts = toon("#454a36");
  const skin = new THREE.MeshStandardMaterial({ color: "#80543c", roughness: .92 });
  const hair = toon("#29231d");
  const leather = toon("#59442f");
  const footwear = toon("#302f25");

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.29, .43, 5, 16), shirt);
  torso.position.y = 1.13;
  torso.scale.set(1, 1, .72);
  torso.castShadow = true;
  root.add(torso);

  const hips = new THREE.Mesh(new THREE.SphereGeometry(.30, 20, 14), shorts);
  hips.position.y = .64;
  hips.scale.set(1, .62, .76);
  hips.castShadow = true;
  root.add(hips);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.085, .105, .16, 12), skin);
  neck.position.y = 1.48;
  root.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(.235, 24, 18), skin);
  head.position.y = 1.77;
  head.scale.set(.92, 1.08, .94);
  head.castShadow = true;
  root.add(head);

  // Facial details sit on the forward (-Z) side and rotate with the body.
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.043, 12, 8), skin);
  nose.position.set(0, 1.735, -.222);
  nose.scale.set(.78, .72, .72);
  root.add(nose);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(.065, 12, 8), skin);
    ear.position.set(side * .218, 1.77, -.005); ear.scale.set(.55, .85, .62); root.add(ear);
  }

  // A complete short-hair silhouette, including the rear of the skull.
  // The previous small top-only cap left the back of the head visibly bare.
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(.246, 24, 18), hair);
  hairCap.position.set(0, 1.86, .012);
  hairCap.scale.set(1, .58, 1.02);
  hairCap.castShadow = true;
  root.add(hairCap);
  const rearHair = new THREE.Mesh(new THREE.SphereGeometry(.205, 20, 14), hair);
  rearHair.position.set(0, 1.735, .105);
  rearHair.scale.set(.96, .82, .55);
  rearHair.castShadow = true;
  root.add(rearHair);
  for (const side of [-1, 1]) {
    const sideHair = new THREE.Mesh(new THREE.SphereGeometry(.105, 14, 10), hair);
    sideHair.position.set(side * .19, 1.75, .015);
    sideHair.scale.set(.62, 1.1, .8);
    root.add(sideHair);
  }

  const eyes = new THREE.MeshBasicMaterial({ color: "#201914" });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), eyes);
    eye.position.set(side * .067, 1.765, -.216);
    root.add(eye);
  }

  const arms: THREE.Group[] = [];
  const legs: THREE.Group[] = [];
  const makeLimb = (side: number, isArm: boolean) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * (isArm ? .37 : .17), isArm ? 1.42 : .64, 0);
    const limb = new THREE.Mesh(
      new THREE.CapsuleGeometry(isArm ? .105 : .13, isArm ? .36 : .36, 4, 12),
      isArm ? shirt : skin,
    );
    limb.position.y = -.28;
    limb.castShadow = true;
    pivot.add(limb);
    if (isArm) {
      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(.075, .23, 4, 10), skin);
      forearm.position.y = -.53;
      forearm.castShadow = true;
      pivot.add(forearm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(.085, 12, 9), skin);
      hand.position.y = -.69;
      pivot.add(hand);
    } else {
      const boot = new THREE.Mesh(new THREE.SphereGeometry(.145, 16, 10), footwear);
      boot.scale.set(1, .48, 1.35);
      boot.position.set(0, -.55, .075);
      boot.castShadow = true;
      pivot.add(boot);
    }
    root.add(pivot);
    return pivot;
  };
  arms.push(makeLimb(-1, true), makeLimb(1, true));
  legs.push(makeLimb(-1, false), makeLimb(1, false));

  // Small soft field pouch and shoulder strap; keep the silhouette compact.
  const pouch = new THREE.Mesh(new THREE.CapsuleGeometry(.105, .22, 4, 10), leather);
  pouch.position.set(0, 1.02, .235);
  pouch.scale.set(1, 1, .48);
  pouch.castShadow = true;
  root.add(pouch);
  const strap = new THREE.Mesh(new THREE.CapsuleGeometry(.035, .52, 3, 8), leather);
  strap.position.set(.17, 1.18, .13);
  strap.rotation.z = -.32;
  strap.rotation.x = .28;
  root.add(strap);

  root.userData.locomotion = { arms, legs, torso };
  root.scale.setScalar(.78);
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
  const inputRef = useRef<InputState>({ steer: 0, throttle: 0, sprint: false, fire: false, lift: 0, aimX: 0, aimY: 0 });
  const touchOriginRef = useRef<TouchOrigin | null>(null);
  const aimTouchOriginRef = useRef<TouchOrigin | null>(null);
  const [started, setStarted] = useState(false);
  const [speed, setSpeed] = useState(0);
  const [message, setMessage] = useState("Move quietly through the bushveld and observe the herd.");
  const [stick, setStick] = useState({ x: 0, y: 0 });
  const [aimStick, setAimStick] = useState({ x: 0, y: 0 });
  const [flightStatus, setFlightStatus] = useState("GROUNDED");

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

    const hunterFallback = makeHunter();
    const hunter = new THREE.Group();
    hunter.add(hunterFallback);
    hunter.position.set(0, 0, 0);
    scene.add(hunter);
    const herdFallbacks = [makeImpala(1), makeImpala(2), makeImpala(3), makeImpala(4)];
    const herd = herdFallbacks.map((fallback) => { const animal = new THREE.Group(); animal.add(fallback); return animal; });
    const modelLoader = new GLTFLoader();
    let hunterMixer: any = null;
    let hunterActions: Record<string, any> = {};
    let activeHunterAction = "";
    const loadStatus = { hunter: "loading", impala: "loading" };
    // The hunter is loaded from the owner's public Dropbox GLB link. Keep the
    // procedural model as an offline/network fallback; the asset itself is CC0.
    modelLoader.load(
      "https://dl.dropboxusercontent.com/scl/fi/g907cxahxczpus21o4qfo/grab3d-cozy-character.glb?rlkey=nyjyvw9kkcrgv8jkjgl0137ys&dl=0",
      (gltf) => {
        const visual = gltf.scene;
        visual.rotation.y = Math.PI; // Grab3D face details point +Z; gameplay forward is -Z.
        const bounds = new (THREE as any).Box3().setFromObject(visual);
        const dimensions = bounds.getSize(new THREE.Vector3());
        const modelScale = dimensions.y > 0 ? 1.55 / dimensions.y : 1;
        visual.scale.setScalar(modelScale);
        visual.position.y = -bounds.min.y * modelScale;
        visual.traverse((object: THREE.Object3D) => {
          const mesh = object as THREE.Mesh;
          if (mesh.isMesh) {
            const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            // The exported preset carries a rod and potion in its hand slots.
            // Hide those accessory materials while retaining the skinned hands.
            materials.forEach((material: THREE.Material) => {
              if (/^hand[RL]_/.test(material.name)) material.visible = false;
            });
            mesh.castShadow = true;
            mesh.receiveShadow = true;
          }
        });
        hunter.remove(hunterFallback);
        hunter.add(visual);
        hunterMixer = new (THREE as any).AnimationMixer(visual);
        const idle = gltf.animations.find((clip: any) => /idle/i.test(clip.name));
        const walk = gltf.animations.find((clip: any) => /walk/i.test(clip.name));
        const run = gltf.animations.find((clip: any) => /run/i.test(clip.name));
        const fly = gltf.animations.find((clip: any) => /fly|flight|hover|airborne|glide/i.test(clip.name));
        const takeoff = gltf.animations.find((clip: any) => /take.?off|jump.?start|launch/i.test(clip.name));
        const land = gltf.animations.find((clip: any) => /land(ing)?|touch.?down|fall.?to.?ground/i.test(clip.name));
        if (idle) hunterActions.idle = hunterMixer.clipAction(idle);
        if (walk) hunterActions.walk = hunterMixer.clipAction(walk);
        if (run) hunterActions.run = hunterMixer.clipAction(run);
        if (fly) hunterActions.fly = hunterMixer.clipAction(fly);
        if (takeoff) hunterActions.takeoff = hunterMixer.clipAction(takeoff);
        if (land) hunterActions.land = hunterMixer.clipAction(land);
        // Flight transitions are authored one-shots; airborne flight loops continuously.
        hunterActions.takeoff?.setLoop((THREE as any).LoopOnce, 1);
        if (hunterActions.takeoff) hunterActions.takeoff.clampWhenFinished = true;
        hunterActions.fly?.setLoop((THREE as any).LoopRepeat, Infinity);
        hunterActions.land?.setLoop((THREE as any).LoopOnce, 1);
        if (hunterActions.land) hunterActions.land.clampWhenFinished = true;
        const first = hunterActions.idle || hunterActions.walk || hunterActions.run;
        if (first) { first.play(); activeHunterAction = first === hunterActions.idle ? "idle" : first === hunterActions.walk ? "walk" : "run"; }
        loadStatus.hunter = "loaded";
      },
      undefined,
      () => { loadStatus.hunter = "fallback"; },
    );
    modelLoader.load(
      "https://mint.gg/free-3d-models/download/impala-antelope.glb",
      (gltf) => {
        const source = gltf.scene;
        const bounds = new (THREE as any).Box3().setFromObject(source);
        const dimensions = bounds.getSize(new THREE.Vector3());
        const uniformScale = dimensions.y > 0 ? 1.12 / dimensions.y : 1;
        herd.forEach((animal, index) => {
          const fallback = herdFallbacks[index];
          animal.remove(fallback);
          const visual = source.clone(true);
          visual.scale.setScalar(uniformScale);
          visual.position.y = -bounds.min.y * uniformScale;
          visual.traverse((object: THREE.Object3D) => {
            const mesh = object as THREE.Mesh;
            if (mesh.isMesh) { mesh.castShadow = true; mesh.receiveShadow = true; }
          });
          animal.add(visual);
        });
        loadStatus.impala = "loaded";
      },
      undefined,
      () => { loadStatus.impala = "fallback"; },
    );
    herd.forEach((animal, i) => { animal.position.set(8 + (i % 2) * 4, 0, -38 - Math.floor(i / 2) * 7); animal.rotation.y = Math.PI + (i - 1) * .12; animal.traverse((o: THREE.Object3D) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; }); scene.add(animal); });

    const arrows: Array<{ mesh: THREE.Group; velocity: THREE.Vector3; age: number }> = [];
    const arrowShaft = new THREE.CylinderGeometry(.012, .016, 1.05, 7);
    const arrowWood = new THREE.MeshStandardMaterial({ color: "#79552f", roughness: .94 });
    const arrowHead = new THREE.ConeGeometry(.045, .2, 6);
    const arrowStone = new THREE.MeshStandardMaterial({ color: "#c2c4b8", roughness: .95 });
    const bowRig = new THREE.Group(); bowRig.position.set(.38, 1.25, -.48);
    const bowCurve = new (THREE as any).CatmullRomCurve3([new THREE.Vector3(0,-.48,0),new THREE.Vector3(.17,-.31,0),new THREE.Vector3(.22,0,0),new THREE.Vector3(.17,.31,0),new THREE.Vector3(0,.48,0)]);
    const bow = new THREE.Mesh(new (THREE as any).TubeGeometry(bowCurve,24,.035,8,false),new THREE.MeshStandardMaterial({color:"#684326",roughness:.82})); bow.castShadow=true; bowRig.add(bow);
    const bowStringPositions = new Float32Array([0,-.48,0, 0,0,0, 0,.48,0]);
    const bowStringGeometry = new (THREE as any).BufferGeometry();
    bowStringGeometry.setAttribute("position",new THREE.BufferAttribute(bowStringPositions,3));
    const bowString = new (THREE as any).Line(bowStringGeometry,new (THREE as any).LineBasicMaterial({color:"#e3d8b9"})); bowRig.add(bowString);
    const nockedArrow = new THREE.Group(); const nockShaft = new THREE.Mesh(arrowShaft,arrowWood); nockShaft.rotation.x=Math.PI/2; nockedArrow.add(nockShaft);
    const nockTip = new THREE.Mesh(arrowHead,arrowStone); nockTip.rotation.x=-Math.PI/2; nockTip.position.z=-.62; nockedArrow.add(nockTip); bowRig.add(nockedArrow); hunter.add(bowRig);
    let drawAmount=0, wasFiring=false;
    const dustPool: THREE.Mesh[] = [];
    const dustGeometry = new THREE.SphereGeometry(.18, 6, 5);
    for (let i = 0; i < 22; i++) { const puff = new THREE.Mesh(dustGeometry, new THREE.MeshBasicMaterial({ color: "#c6a879", transparent: true, opacity: .25, depthWrite: false })); puff.visible = false; scene.add(puff); dustPool.push(puff); }
    let dustClock = 0, lastShot = -10;
    let gaitPhase = 0;
    let yaw = 0, moveYaw = 0, throttle = 0, vx = 0, vz = 0, sprintEnergy = 100, last = performance.now(), raf = 0, uiTimer = 0;
    let flightMotion: FlightMotion = { height: 0, verticalVelocity: 0, state: "grounded" };
    const target = new THREE.Vector3();
    const desiredCamera = new THREE.Vector3();
    const forward = new THREE.Vector3();
    const aimDirection = new THREE.Vector3(), cameraForward = new THREE.Vector3(), cameraRight = new THREE.Vector3(), movementForward = new THREE.Vector3(), bowWorldOrigin = new THREE.Vector3();
    // Initialize the chase camera behind the hunter's starting heading,
    // using the original GGL Space camera's forward-facing setup.
    forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    camera.position.set(-forward.x * 12.5, 6.2, -forward.z * 12.5);
    camera.lookAt(forward.x * 14, 1.6, forward.z * 14);
    const render = (now: number) => {
      const dt = Math.min(.04, Math.max(.001, (now - last) / 1000)); last = now;
      const input = inputRef.current;
      const steer = input.steer;
      const steerEase = 1 - Math.exp(-dt * (Math.abs(steer) > Math.abs((hunter.userData.steering as number) || 0) ? 16 : 10));
      hunter.userData.steering = damp((hunter.userData.steering as number) || 0, steer, steerEase / Math.max(dt, .001), dt);
      const smoothedSteer = hunter.userData.steering as number;
      moveYaw += -smoothedSteer * 2.45 * dt;
      yaw = moveYaw;
      throttle = damp(throttle, input.throttle, input.throttle !== 0 ? 9 : 7, dt);
      const boosting = input.sprint && sprintEnergy > 0 && throttle > .05;
      movementForward.set(-Math.sin(moveYaw),0,-Math.cos(moveYaw));
      forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      const aimActive = Math.hypot(input.aimX,input.aimY)>.12;
      if(aimActive){camera.getWorldDirection(cameraForward);cameraForward.y=0;cameraForward.normalize();cameraRight.setFromMatrixColumn(camera.matrixWorld,0);cameraRight.y=0;cameraRight.normalize();aimDirection.copy(cameraForward).addScaledVector(cameraRight,input.aimX*.85).normalize();yaw=Math.atan2(-aimDirection.x,-aimDirection.z);forward.set(-Math.sin(yaw),0,-Math.cos(yaw));}else { yaw=moveYaw; forward.copy(movementForward); aimDirection.copy(forward); }
      const maxSpeed = boosting ? 8.2 : 5.1;
      const targetSpeed = throttle * maxSpeed;
      const targetVx = movementForward.x * targetSpeed;
      const targetVz = movementForward.z * targetSpeed;
      const velocityEase = 1 - Math.exp(-dt * 11);
      vx += (targetVx - vx) * velocityEase;
      vz += (targetVz - vz) * velocityEase;
      if (Math.abs(throttle) < .05) {
        vx *= Math.exp(-dt * 7.5); vz *= Math.exp(-dt * 7.5);
        if (Math.hypot(vx, vz) < .035) { vx = 0; vz = 0; }
      }
      hunter.position.x += vx * dt; hunter.position.z += vz * dt;
      // Vertical flight uses Three.js Y (height); neutral input stabilises a hover.
      flightMotion = updateFlightMotion(flightMotion, input.lift, dt);
      hunter.position.y = flightMotion.height;
      const actualSpeed = Math.hypot(vx, vz);
      // Keep the hunter facing the exact heading used by the movement vector.\n      // Deriving yaw from velocity with the opposite sign made left/right look reversed.\n      hunter.rotation.y = yaw;
      const moving = actualSpeed > .12;
      const sprinting = boosting && moving;
      const locomotion = hunterFallback.userData.locomotion as { arms: THREE.Group[]; legs: THREE.Group[]; torso: THREE.Mesh };
      // Keep the proven fallback gait active only until the rigged GLB arrives.
      if (loadStatus.hunter !== "loaded") {
        const airborne = flightMotion.state === "ascending" || flightMotion.state === "hovering" || flightMotion.state === "descending" || flightMotion.state === "takeoff";
        if (airborne) {
          locomotion.arms[0].rotation.x = -.62;
          locomotion.arms[1].rotation.x = -.62;
          locomotion.legs[0].rotation.x = .22;
          locomotion.legs[1].rotation.x = -.22;
          locomotion.torso.rotation.x = -.12;
        } else if (flightMotion.state === "landing") {
          // Absorb the landing with a brief forward brace and bent-leg pose.
          locomotion.arms[0].rotation.x = -.28;
          locomotion.arms[1].rotation.x = -.28;
          locomotion.legs[0].rotation.x = -.42;
          locomotion.legs[1].rotation.x = -.42;
          locomotion.torso.position.y = 1.08;
          locomotion.torso.rotation.x = -.2;
        } else {
          const stride = Math.min(1, actualSpeed / 5.5);
          // Advance the gait by distance travelled, not wall-clock time.
          // This keeps the fallback feet from cycling rapidly while the
          // hunter slows down, a common source of visible foot skating.
          gaitPhase += actualSpeed * 1.72 * dt;
          const swing = Math.sin(gaitPhase) * stride * .68;
          locomotion.legs[0].rotation.x = swing;
          locomotion.legs[1].rotation.x = -swing;
          locomotion.arms[0].rotation.x = -swing * .65;
          locomotion.arms[1].rotation.x = swing * .65;
          locomotion.torso.position.y = 1.13 + (moving ? Math.abs(Math.sin(gaitPhase * 2)) * (sprinting ? .018 : .009) : Math.sin(now * .0018) * .006);
          locomotion.torso.rotation.x = moving ? -(sprinting ? .075 : .025) * stride : 0;
        }
      } else {
        const airborne = flightMotion.state === "ascending" || flightMotion.state === "hovering" || flightMotion.state === "descending";
        const desiredAction = flightMotion.state === "takeoff" ? (hunterActions.takeoff ? "takeoff" : hunterActions.fly ? "fly" : "idle")
          : airborne ? (hunterActions.fly ? "fly" : hunterActions.idle ? "idle" : "run")
          : flightMotion.state === "landing" ? (hunterActions.land ? "land" : "idle")
          : sprinting && hunterActions.run ? "run" : moving && hunterActions.walk ? "walk" : hunterActions.idle ? "idle" : hunterActions.walk ? "walk" : "run";
        if (desiredAction !== activeHunterAction && hunterActions[desiredAction]) {
          const next = hunterActions[desiredAction];
          const current = hunterActions[activeHunterAction];
          next.reset().fadeIn(.18).play();
          current?.fadeOut(.18);
          activeHunterAction = desiredAction;
        }
        // Scale authored clips to the controller's real speed. A fixed-rate
        // walk/run clip kept stepping after deceleration and looked like skating.
        if (activeHunterAction === "run") hunterActions.run?.setEffectiveTimeScale(clamp(actualSpeed / 6.8, .68, 1.28));
        if (activeHunterAction === "walk") hunterActions.walk?.setEffectiveTimeScale(clamp(actualSpeed / 4.6, .55, 1.3));
      }
      hunterMixer?.update(dt);
      drawAmount=damp(drawAmount,input.fire?1:0,input.fire?13:18,dt); bowRig.rotation.z=aimActive?clamp(input.aimX*-.16,-.18,.18):0; nockedArrow.position.z=-.04+drawAmount*.34;
      bowStringPositions[3]=0; bowStringPositions[4]=0; bowStringPositions[5]=drawAmount*.34; (bowString.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate=true;
      hunter.rotation.z = clamp(-smoothedSteer * .035, -.045, .045);
      if (boosting) sprintEnergy = Math.max(0, sprintEnergy - dt * 25);
      else sprintEnergy = Math.min(100, sprintEnergy + dt * 11);
      if(!input.fire&&wasFiring&&now-lastShot>180){lastShot=now;const arrow=new THREE.Group();const shaft=new THREE.Mesh(arrowShaft,arrowWood);shaft.rotation.x=Math.PI/2;arrow.add(shaft);const tip=new THREE.Mesh(arrowHead,arrowStone);tip.rotation.x=-Math.PI/2;tip.position.z=-.62;arrow.add(tip);const horizontal=aimDirection.clone().setY(0).normalize();const pitch=aimActive?clamp(-input.aimY*.34,-.32,.32):0;const shotDirection=horizontal.clone().multiplyScalar(Math.cos(pitch)).add(new THREE.Vector3(0,Math.sin(pitch),0)).normalize();bowRig.getWorldPosition(bowWorldOrigin);const origin=bowWorldOrigin.clone().addScaledVector(horizontal,.08);arrow.position.copy(origin);arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,-1),shotDirection);scene.add(arrow);arrows.push({mesh:arrow,velocity:shotDirection.multiplyScalar(38).add(new THREE.Vector3(vx*.35,0,vz*.35)),age:0});} wasFiring=input.fire;
      for (let i = arrows.length - 1; i >= 0; i--) {
        const arrow = arrows[i]; arrow.age += dt; arrow.velocity.y -= 8.5 * dt; arrow.mesh.position.addScaledVector(arrow.velocity, dt);
        arrow.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), arrow.velocity.clone().normalize());
        // Sweep the projectile segment against a body-sized impala hit sphere.
        // Segment testing prevents fast arrows tunnelling through the animal.
        const arrowPrevious = arrow.mesh.position.clone().sub(arrow.velocity.clone().multiplyScalar(dt));
        const hit = herd.find(animal => {
          if (animal.userData.hunted) return false;
          const center = animal.position.clone().add(new THREE.Vector3(0, 1.02, 0));
          const segment = arrow.mesh.position.clone().sub(arrowPrevious);
          const lengthSq = segment.lengthSq();
          const t = lengthSq > 0 ? clamp(center.clone().sub(arrowPrevious).dot(segment) / lengthSq, 0, 1) : 0;
          const closest = arrowPrevious.clone().addScaledVector(segment, t);
          return closest.distanceTo(center) < 0.82;
        });
        if (hit) {
          hit.userData.hunted = true;
          hit.userData.fallStart = now;
          hit.userData.fallRotation = hit.rotation.z;
          hit.userData.fallPosition = hit.position.y;
          scene.remove(arrow.mesh); arrows.splice(i, 1); continue;
        }
        if (arrow.age > 3 || arrow.mesh.position.y < .08) { scene.remove(arrow.mesh); arrows.splice(i, 1); }
      }
      if (boosting) {
        dustClock += dt;
        if (dustClock > .045) {
          dustClock = 0;
          const puff = dustPool.find(p => !p.visible);
          if (puff) { puff.visible = true; puff.position.set(hunter.position.x - movementForward.x * 1.1 + (Math.random() - .5) * .5, .12, hunter.position.z - movementForward.z * 1.1 + (Math.random() - .5) * .5); puff.userData.life = .65; puff.scale.setScalar(.5 + Math.random() * .5); }
        }
      }
      dustPool.forEach(puff => { if (!puff.visible) return; const life = (puff.userData.life as number) - dt; puff.userData.life = life; puff.position.y += dt * .65; puff.scale.multiplyScalar(1 + dt * 1.8); (puff.material as THREE.MeshBasicMaterial).opacity = Math.max(0, life / .65) * .25; if (life <= 0) puff.visible = false; });

      // Preserve GGL Space's actual chase-camera relationship: rear offset
      // and look-ahead are both driven by the hunter's facing vector.
      // This keeps the camera behind the character through steering turns.
      const cameraDistance=aimActive?6.8:9.2;
      target.set(hunter.position.x+forward.x*(aimActive?9:11),hunter.position.y+(aimActive?1.45:1.6),hunter.position.z+forward.z*(aimActive?9:11));
      desiredCamera.set(hunter.position.x-forward.x*cameraDistance,hunter.position.y+(aimActive?3.7:4.8),hunter.position.z-forward.z*cameraDistance);
      camera.position.lerp(desiredCamera, 1 - Math.exp(-dt * 4.5));
      camera.lookAt(target);
      herd.forEach((animal, i) => {
        if (animal.userData.hunted) {
          const fallProgress = clamp((now - (animal.userData.fallStart as number)) / 650, 0, 1);
          animal.rotation.z = damp(animal.rotation.z, Math.PI / 2, 8, dt);
          animal.position.y = Math.max(0, 0.12 * (1 - fallProgress));
          return;
        }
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
      if (uiTimer > .2) { setSpeed(Math.round(actualSpeed * 3.6)); setFlightStatus(flightMotion.state.toUpperCase()); uiTimer = 0; }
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
      const keys = new Set(["w", "a", "s", "d", "q", "e", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift", " ", "f", "enter"]);
      if (!keys.has(event.key.toLowerCase())) return;
      const held = (window as Window & { __impalaKeys?: Set<string> }).__impalaKeys ||= new Set<string>();
      held.add(event.key.toLowerCase());
      inputRef.current = { ...inputRef.current, steer: Number(held.has("a") || held.has("arrowleft")) * -1 + Number(held.has("d") || held.has("arrowright")), throttle: Number(held.has("w") || held.has("arrowup")) - Number(held.has("s") || held.has("arrowdown")), sprint: held.has("shift"), fire: held.has("f") || held.has("enter") || held.has(" "), lift: Number(held.has("e")) - Number(held.has("q")) };
    };
    const up = (event: KeyboardEvent) => {
      const held = (window as Window & { __impalaKeys?: Set<string> }).__impalaKeys;
      held?.delete(event.key.toLowerCase());
      inputRef.current = { ...inputRef.current, steer: Number(Boolean(held?.has("a") || held?.has("arrowleft"))) * -1 + Number(Boolean(held?.has("d") || held?.has("arrowright"))), throttle: Number(Boolean(held?.has("w") || held?.has("arrowup"))) - Number(Boolean(held?.has("s") || held?.has("arrowdown"))), sprint: Boolean(held?.has("shift")), fire: Boolean(held?.has("f") || held?.has("enter") || held?.has(" ")), lift: Number(Boolean(held?.has("e"))) - Number(Boolean(held?.has("q"))) };
    };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    const clear = () => { inputRef.current = { steer: 0, throttle: 0, sprint: false, fire: false, lift: 0, aimX: 0, aimY: 0 }; setAimStick({ x: 0, y: 0 }); (window as Window & { __impalaKeys?: Set<string> }).__impalaKeys?.clear(); };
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
  const updateAimStick=(event:ReactPointerEvent<HTMLDivElement>)=>{const origin=aimTouchOriginRef.current;if(!origin||event.pointerId!==origin.pointerId)return;const dx=clamp((event.clientX-origin.x)/42,-1,1),dy=clamp((event.clientY-origin.y)/42,-1,1);setAimStick({x:dx,y:dy});inputRef.current={...inputRef.current,aimX:dx,aimY:dy};};
  const beginAimStick=(event:ReactPointerEvent<HTMLDivElement>)=>{event.currentTarget.setPointerCapture(event.pointerId);aimTouchOriginRef.current={x:event.clientX,y:event.clientY,pointerId:event.pointerId};updateAimStick(event);};
  const endAimStick=(event:ReactPointerEvent<HTMLDivElement>)=>{if(aimTouchOriginRef.current?.pointerId!==event.pointerId)return;aimTouchOriginRef.current=null;setAimStick({x:0,y:0});inputRef.current={...inputRef.current,aimX:0,aimY:0};};
  const endStick = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (touchOriginRef.current?.pointerId !== event.pointerId) return;
    touchOriginRef.current = null; setStick({ x: 0, y: 0 });
    inputRef.current = { ...inputRef.current, steer: 0, throttle: 0 };
  };

  return <main className="impala-game">
    <style>{`
      .impala-game{height:100%;min-height:0;overflow:hidden;background:#18231a;color:#f5f1df;font-family:system-ui,sans-serif;display:flex;flex-direction:column}
      .impala-top{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 18px;background:#18231a;border-bottom:1px solid #ffffff25}
      .impala-brand{font-size:11px;font-weight:900;letter-spacing:.16em}.impala-brand span{display:block;color:#c2d99a;font-size:9px;margin-top:4px}
      .impala-stats{font-size:10px;color:#e0e6d8;letter-spacing:.08em;text-align:right}
      .impala-stage{position:relative;flex:1 1 0;min-height:0;overflow:hidden;background:#a9b5a0}
      .impala-stage canvas{display:block;width:100%;height:100%;min-height:0}
      .impala-hud{position:absolute;inset:12px 12px auto;display:flex;justify-content:space-between;gap:8px;pointer-events:none}
      .impala-hud span{padding:8px 11px;border-radius:6px;background:#18231ad9;border:1px solid #ffffff45;font-size:10px;font-weight:800;letter-spacing:.08em}
      .impala-controls{position:absolute;left:14px;right:14px;bottom:max(14px,env(safe-area-inset-bottom));display:flex;align-items:end;justify-content:space-between;gap:12px;pointer-events:none}
      .impala-stick{flex:0 0 104px;width:104px;height:104px;border:1px solid #ffffff80;border-radius:50%;background:#18231a88;position:relative;touch-action:none;pointer-events:auto;box-shadow:inset 0 0 0 8px #ffffff12}
      .impala-stick:after{content:"";position:absolute;width:48px;height:48px;left:50%;top:50%;transform:translate(calc(-50% + var(--sx,0px)),calc(-50% + var(--sy,0px)));border-radius:50%;background:#d2e7a5;border:2px solid #fff;box-shadow:0 3px 12px #0008}
      .impala-stick-label{position:absolute;inset:auto 0 10px;text-align:center;color:#fff;font-size:8px;font-weight:900;letter-spacing:.1em}
      .impala-aim-stick{flex:0 0 96px;width:96px;height:96px;border:1px solid #ffffff80;border-radius:50%;background:#18231a88;position:relative;touch-action:none;pointer-events:auto;box-shadow:inset 0 0 0 8px #ffffff12}
      .impala-aim-stick:after{content:"";position:absolute;width:44px;height:44px;left:50%;top:50%;transform:translate(calc(-50% + var(--ax,0px)),calc(-50% + var(--ay,0px)));border-radius:50%;background:#e8c17b;border:2px solid #fff;box-shadow:0 3px 12px #0008}
      .impala-aim-label{position:absolute;inset:auto 0 10px;text-align:center;color:#fff;font-size:8px;font-weight:900;letter-spacing:.1em}
      .impala-actions{display:flex;flex:0 1 34%;max-width:150px;min-width:0;flex-direction:column;align-items:stretch;gap:7px;pointer-events:auto}
      .impala-actions button{width:100%;min-width:0;min-height:42px;padding:9px 10px;line-height:1.2;white-space:normal;border:1px solid #ffffff90;border-radius:8px;background:#18231add;color:white;font-size:10px;font-weight:900;letter-spacing:.08em;touch-action:none}
      .impala-actions button.active{background:#c5ed7a;color:#17251b}
      .impala-flight{display:flex;gap:5px;width:100%}.impala-flight button{flex:1 1 0;min-width:0}
      .impala-start{position:absolute;inset:0;display:grid;place-items:center;padding:20px;background:linear-gradient(180deg,#15251b38,#15251bdc)}
      .impala-start-card{width:min(440px,100%);padding:30px;border:1px solid #d4e2b655;border-radius:14px;background:#17251bf2;text-align:center;box-shadow:0 22px 70px #0006}
      .impala-kicker{font-size:10px;letter-spacing:.2em;color:#c2d99a;font-weight:900}
      .impala-start h1{font-size:clamp(32px,7vw,52px);line-height:1;margin:12px 0;letter-spacing:-.05em}
      .impala-start p{color:#e1e6d8;font-size:13px;line-height:1.65}
      .impala-start button{width:100%;min-height:54px;margin-top:14px;border:0;border-radius:8px;background:#c5ed7a;color:#17251b;font-weight:950;letter-spacing:.08em}
      @media(max-width:600px){.impala-top{padding:9px 12px}.impala-stick{flex-basis:88px;width:88px;height:88px}.impala-aim-stick{flex-basis:88px;width:88px;height:88px}.impala-actions{flex-basis:34%;max-width:126px}.impala-actions button{font-size:9px;min-height:40px;padding:8px}.impala-hud{inset:9px 9px auto}.impala-hud span{font-size:9px;padding:7px 8px}}
    `}</style>
    <header className="impala-top"><div className="impala-brand">KHOI KHOI <span>IMPALA HUNT · BOTSWANA BUSHVELD</span></div><div className="impala-stats">FIELD HUNT · THIRD-PERSON<br/>BOW · ARROW · SPRINT</div></header>
    <section className="impala-stage" aria-label="Three-dimensional Botswana bushveld environment">
      <div ref={mountRef} style={{ position: "absolute", inset: 0 }} />
      {started && <><div className="impala-hud"><span>MOVE / SPRINT · {speed} KM/H</span><span>{flightStatus} · RANGE · DAYLIGHT</span></div><div className="impala-controls">
        <div className="impala-stick" style={{ ["--sx" as string]: `${stick.x * 40}px`, ["--sy" as string]: `${stick.y * 40}px` } as React.CSSProperties} onPointerDown={beginStick} onPointerMove={updateStick} onPointerUp={endStick} onPointerCancel={endStick} aria-label="Movement joystick"><div className="impala-stick-label">MOVE / TURN</div></div>
        <div className="impala-actions"><button type="button" onPointerDown={() => { inputRef.current.sprint = true; }} onPointerUp={() => { inputRef.current.sprint = false; }} onPointerCancel={() => { inputRef.current.sprint = false; }} onPointerLeave={() => { inputRef.current.sprint = false; }}>HOLD TO SPRINT</button><button type="button" onPointerDown={() => { inputRef.current.fire = true; }} onPointerUp={() => { inputRef.current.fire = false; }} onPointerCancel={() => { inputRef.current.fire = false; }} onPointerLeave={() => { inputRef.current.fire = false; }}>HOLD TO DRAW · RELEASE TO FIRE</button><div className="impala-flight" aria-label="Flight controls"><button type="button" onPointerDown={() => { inputRef.current.lift = 1; }} onPointerUp={() => { inputRef.current.lift = 0; }} onPointerCancel={() => { inputRef.current.lift = 0; }} onPointerLeave={() => { inputRef.current.lift = 0; }}>HOLD ↑ ASCEND</button><button type="button" onPointerDown={() => { inputRef.current.lift = -1; }} onPointerUp={() => { inputRef.current.lift = 0; }} onPointerCancel={() => { inputRef.current.lift = 0; }} onPointerLeave={() => { inputRef.current.lift = 0; }}>HOLD ↓ DESCEND</button></div></div><div className="impala-aim-stick" style={{ ["--ax" as string]: `${aimStick.x*40}px`, ["--ay" as string]: `${aimStick.y*40}px` } as React.CSSProperties} onPointerDown={beginAimStick} onPointerMove={updateAimStick} onPointerUp={endAimStick} onPointerCancel={endAimStick} aria-label="Aim joystick"><div className="impala-aim-label">AIM</div></div>
      </div></>}
      {!started && <div className="impala-start"><div className="impala-start-card"><div className="impala-kicker">THE RANGE IS OPEN</div><h1>IMPALA HUNT</h1><p>Explore a Botswana-inspired bushveld in a third-person field view. The movement system is adapted from GGL Space: steer, accelerate, ease off, and sprint when needed.</p><p style={{fontSize:10,opacity:.78}}>3D hunter: Grab3D Character Mixer · CC0 1.0. Impala model: Mint · CC0 1.0.</p><button type="button" onClick={() => { setStarted(true); setMessage("Left stick: move. Right stick: aim. Hold the bow button to draw; release to fire. Left stick moves, right stick aims. Hold Shift to sprint. W/A/S/D or arrows move; F fires."); }}>ENTER TO START</button></div></div>}
    </section>
  </main>;
}
