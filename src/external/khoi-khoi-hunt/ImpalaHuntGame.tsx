"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { updateFlightMotion, type FlightMotion } from "./flight-state";

type InputState = { steer: number; throttle: number; sprint: boolean; fire: boolean; lift: number; aimX: number; aimY: number; rest?: boolean };
type TouchOrigin = { x: number; y: number; pointerId: number };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const damp = (current: number, target: number, rate: number, dt: number) => current + (target - current) * (1 - Math.exp(-rate * dt));
const ASSET_URLS = {
  baobab: "https://dl.dropboxusercontent.com/scl/fi/742kq46rq8clx2l0f0f7b/baobab-tree.glb?rlkey=4rvet3ypl108i3g20kochw4ay&dl=0",
  crater: "https://dl.dropboxusercontent.com/scl/fi/wwj1pzqh2ta0tg64k9pf9/crater.glb?rlkey=4nlpsdctdm3f16u3jo9nmcbyj&dl=0",
  porcupine: "https://dl.dropboxusercontent.com/scl/fi/yxudb10sntuydbuie0f3u/crested-porcupine-rigged.glb?rlkey=3quzi74wh4gxnib5ok8x3kf8p&dl=0",
  clover: "https://dl.dropboxusercontent.com/scl/fi/v0z05bg69djy3w44s83e0/clover-patch.glb?rlkey=u8n800vsrtvv1jvgslkk2xybd&dl=0",
  tumbleweed: "https://dl.dropboxusercontent.com/scl/fi/ffsjzo016v05f42ssukti/tumbleweed.glb?rlkey=8eg7jps7r8rg7fkpa8fo09e77&dl=0",
  puddle: "https://dl.dropboxusercontent.com/scl/fi/mxuhhrmur19770et9pzqa/puddle.glb?rlkey=a0th2a223xa80esqhfsvkb3wo&dl=0",
  duckPond: "https://dl.dropboxusercontent.com/scl/fi/ow1lfss3eiwowe39781or/duck-pond.glb?rlkey=k8jtqkodyrpuvukucg8ajv4rf&dl=0",
  bow: "https://dl.dropboxusercontent.com/scl/fi/orgj0avzoz2u2bu2tr0bg/bow.glb?rlkey=iujprn0ewk4lli5z1qn2ubf8j&dl=0",
  arrow: "https://dl.dropboxusercontent.com/scl/fi/qfp2wkfr2mwn23geu0bff/arrow.glb?rlkey=zmwut1rpyrtasmqfisid665hv&dl=0",
  quiver: "https://dl.dropboxusercontent.com/scl/fi/5jzquzz21ywxj97wt43rm/quiver.glb?rlkey=npie8y47r2ibofr5h93avffki&dl=0",
  rockArch: "https://dl.dropboxusercontent.com/scl/fi/8ubfa70d1klyj0jsyce2l/desert-rock-arch.glb?rlkey=e09aa9hlmz828yvesj9de5xga&dl=0",
  lionAnimated: "https://mint.gg/api/moving-packs/free/african-lion",
  lionStatic: "https://mint.gg/free-3d-models/download/african-lion.glb",
};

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
type HerdSpecies = "impala" | "zebra" | "wildebeest" | "kudu" | "elephant";

function makeHerdAnimal(species: HerdSpecies, seed: number) {
  const root = new THREE.Group();
  const coatColors: Record<HerdSpecies, string> = {
    impala: seed % 2 ? "#a9784c" : "#bd8958",
    zebra: "#eee8d8",
    wildebeest: "#65503a",
    kudu: "#a98761",
    elephant: "#77776d",
  };
  const coat = new THREE.MeshStandardMaterial({ color: coatColors[species], roughness: 1 });
  const dark = new THREE.MeshStandardMaterial({ color: species === "zebra" ? "#282723" : "#44362a", roughness: 1 });
  const cream = new THREE.MeshStandardMaterial({ color: "#e8d8b9", roughness: 1 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(species === "elephant" ? .58 : .34, species === "elephant" ? .72 : .72, 5, 10), coat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, species === "elephant" ? 1.35 : .98, 0);
  body.scale.set(1, 1, species === "elephant" ? 1.1 : 1);
  body.castShadow = true; root.add(body);

  const head = new THREE.Group();
  head.position.set(0, species === "elephant" ? 1.8 : 1.28, -.55);
  root.add(head);
  const headMesh = new THREE.Mesh(
    new THREE.SphereGeometry(species === "elephant" ? .36 : .17, 12, 9),
    coat,
  );
  headMesh.scale.set(species === "elephant" ? 1.05 : .82, 1, species === "elephant" ? 1.12 : 1.3);
  headMesh.position.z = -.17; headMesh.castShadow = true; head.add(headMesh);

  if (species === "zebra") {
    // Readable dark flank bands make this herd distinct even at gameplay distance.
    for (let i = 0; i < 7; i++) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(.035, .57, .78), dark);
      stripe.position.set(-.31 + i * .105, 1.0, .02);
      stripe.rotation.z = (i - 3) * .035;
      root.add(stripe);
    }
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(.105, 10, 8), dark);
    muzzle.position.set(0, 1.32, -.86); root.add(muzzle);
  } else if (species === "wildebeest") {
    const hump = new THREE.Mesh(new THREE.SphereGeometry(.39, 12, 9), coat);
    hump.scale.set(1, 1.05, .75); hump.position.set(0, 1.18, -.35); root.add(hump);
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.TorusGeometry(.17, .035, 6, 12, Math.PI * 1.2), dark);
      horn.position.set(side * .14, 1.55, -.7); horn.rotation.x = Math.PI / 2; horn.rotation.z = side * .32; head.add(horn);
    }
    const beard = new THREE.Mesh(new THREE.ConeGeometry(.13, .28, 7), dark);
    beard.position.set(0, 1.05, -.8); root.add(beard);
  } else if (species === "kudu") {
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(.09, .42, 7), coat);
      ear.position.set(side * .23, 1.47, -.58); ear.rotation.z = side * .85; head.add(ear);
      const hornCurve = new (THREE as any).CatmullRomCurve3([
        new THREE.Vector3(side * .1, .12, 0), new THREE.Vector3(side * .18, .38, .02),
        new THREE.Vector3(side * .12, .56, -.02), new THREE.Vector3(side * .28, .73, -.04),
      ]);
      const horn = new THREE.Mesh(new (THREE as any).TubeGeometry(hornCurve, 18, .025, 6, false), dark);
      head.add(horn);
    }
  } else if (species === "elephant") {
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(.38, 12, 9), coat);
      ear.scale.set(.18, 1, .8); ear.position.set(side * .34, 1.78, -.12); head.add(ear);
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(.055, .36, 7), cream);
      tusk.position.set(side * .22, 1.55, -.52); tusk.rotation.x = -Math.PI * .35; head.add(tusk);
    }
    const trunk = new THREE.Mesh(new THREE.CapsuleGeometry(.105, .52, 5, 8), coat);
    trunk.position.set(0, 1.35, -.56); trunk.rotation.x = -.22; head.add(trunk);
  } else {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(.25, 10, 8), cream);
    belly.scale.set(1, .38, 1.35); belly.position.set(0, .76, 0); root.add(belly);
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.TorusGeometry(.18, .025, 5, 12, Math.PI * .85), dark);
      horn.position.set(side * .1, 1.58, -.72); horn.rotation.x = Math.PI / 2; horn.rotation.z = side * .25; head.add(horn);
    }
  }

  const legs: THREE.Group[] = [];
  const legMaterial = species === "zebra" ? dark : coat;
  const legScale = species === "elephant" ? 1.35 : 1;
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(x * (species === "elephant" ? .38 : .2), species === "elephant" ? 1.0 : .7, z * .34);
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(species === "elephant" ? .14 : .045, species === "elephant" ? .17 : .055, .68 * legScale, 7),
      legMaterial,
    );
    leg.position.y = -.32 * legScale; leg.castShadow = true; pivot.add(leg);
    root.add(pivot); legs.push(pivot);
  }
  root.userData.parts = { legs, head, body };
  return root;
}

function makeImpala(seed: number) {
  return makeHerdAnimal("impala", seed);
}

export default function ImpalaHuntGame() {
  const mountRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<InputState>({ steer: 0, throttle: 0, sprint: false, fire: false, lift: 0, aimX: 0, aimY: 0, rest: false });
  const touchOriginRef = useRef<TouchOrigin | null>(null);
  const aimTouchOriginRef = useRef<TouchOrigin | null>(null);
  const [started, setStarted] = useState(false);
  const [speed, setSpeed] = useState(0);
  const [message, setMessage] = useState("Move quietly through the bushveld and observe the herd.");
  const [stick, setStick] = useState({ x: 0, y: 0 });
  const [aimStick, setAimStick] = useState({ x: 0, y: 0 });
  const [flightStatus, setFlightStatus] = useState("GROUNDED");
  const [health, setHealth] = useState(100);
  const [hunts, setHunts] = useState(() => { try { if (typeof window !== "undefined") { const record = JSON.parse(window.localStorage.getItem("khoi-hunt-camp-progress") || "{}"); return Number.isFinite(record.hunts) ? Math.max(0, Math.floor(record.hunts)) : 0; } } catch { /* start fresh */ } return 0; });
  const [deaths, setDeaths] = useState(() => { try { if (typeof window !== "undefined") { const record = JSON.parse(window.localStorage.getItem("khoi-hunt-camp-progress") || "{}"); return Number.isFinite(record.deaths) ? Math.max(0, Math.floor(record.deaths)) : 0; } } catch { /* start fresh */ } return 0; });
  const [trackingMode, setTrackingMode] = useState(false);
  const [carriedCount, setCarriedCount] = useState(0);
  const carryActionsRef = useRef<{ pickup: () => void; drop: () => void }>({ pickup: () => {}, drop: () => {} });
  const campTier = Math.min(3, Math.floor(hunts / 3));
  const [trackingHint, setTrackingHint] = useState("TRACKS HIDDEN · SCAN THE BUSHVELD");
  const trackingModeRef = useRef(false);

  useEffect(() => {
    try { window.localStorage.setItem("khoi-hunt-camp-progress", JSON.stringify({ hunts, deaths })); } catch { /* session progress still works */ }
  }, [hunts, deaths]);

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
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute("aria-label", "Three-dimensional Botswana bushveld with a third-person hunter camera");
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const skyDay = new THREE.Color("#b9d0d0");
    const skyDusk = new THREE.Color("#d58b68");
    const skyNight = new THREE.Color("#101a30");
    const fogDay = new THREE.Color("#c5c5a1");
    const fogNight = new THREE.Color("#18243a");
    scene.background = skyDay.clone();
    const worldFog = new THREE.Fog(fogDay.clone(), 42, 190);
    scene.fog = worldFog;
    const camera = new THREE.PerspectiveCamera(62, (host.clientWidth || 900) / (host.clientHeight || 560), .1, 260);
    const hemisphere = new THREE.HemisphereLight("#e5f0ed", "#746044", 2.1);
    scene.add(hemisphere);
    // Night remains visibly playable: a soft ambient fill prevents the ground,
    // wildlife and hunter from disappearing when the day cycle begins at midnight.
    const nightFill = new THREE.HemisphereLight("#aebbd0", "#283044", 0.48);
    scene.add(nightFill);
    const sun = new THREE.DirectionalLight("#fff0cf", 2.6);
    sun.position.set(-35, 65, -24); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); scene.add(sun);
    // A compact day cycle and weather loop shift the whole scene's lighting,
    // sky, fog, and rainfall together. Day lasts about two minutes per cycle.
    const dayCycleSeconds = 240;
    const weatherCycleSeconds = 300;
    const rainCount = 260;
    const rainPositions = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const x = (Math.random() - .5) * 70, y = Math.random() * 24, z = (Math.random() - .5) * 70;
      rainPositions.set([x, y, z, x - .12, y - .75, z + .08], i * 6);
    }
    const rainGeometry = new (THREE as any).BufferGeometry();
    rainGeometry.setAttribute("position", new (THREE as any).BufferAttribute(rainPositions, 3));
    const rainMaterial = new (THREE as any).LineBasicMaterial({ color: "#b8d5e8", transparent: true, opacity: .48, depthWrite: false });
    const rain = new (THREE as any).LineSegments(rainGeometry, rainMaterial);
    rain.visible = false; scene.add(rain);
    let stormFlash = 0;
    let nextLightning = 18 + Math.random() * 24;
    let weatherClock = 0;

    const collisionSpheres: Array<{ x: number; z: number; radius: number }> = [];
    const projectileBlockers: Array<{ x: number; z: number; radius: number; minY: number; maxY: number }> = [];
    const addCollider = (x: number, z: number, radius: number) => collisionSpheres.push({ x, z, radius });
    const addProjectileBlocker = (x: number, z: number, radius: number, maxY: number) => projectileBlockers.push({ x, z, radius, minY: 0, maxY });
    const waterhole = { x: 24, z: -92, radius: 7.4, shoreRadius: 10.2 };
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
      if (Math.hypot(x - waterhole.x, z - waterhole.z) < waterhole.shoreRadius + 4) continue;
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.18, .3, 3.2, 7), trunkMat); trunk.position.y = 1.6; trunk.castShadow = true; tree.add(trunk);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1, 9, 7), treeMat);
      crown.scale.set(2.8 + random() * 2.5, .8 + random() * .5, 1.8 + random() * 1.5); crown.position.y = 3.5; crown.castShadow = true; tree.add(crown);
      tree.position.set(x, 0, z); scene.add(tree);
      addCollider(x, z, 1.12);
      addProjectileBlocker(x, z, 3.25, 4.6);
    }
    const grassMat = new THREE.MeshStandardMaterial({ color: "#77834c", roughness: 1 });
    const grassGeo = new THREE.ConeGeometry(.055, .6, 4);
    for (let i = 0; i < 900; i++) {
      const x = (random() - .5) * 240, z = -20 - random() * 220;
      if (Math.hypot(x - waterhole.x, z - waterhole.z) < waterhole.shoreRadius + 1.5) continue;
      const tuft = new THREE.Mesh(grassGeo, grassMat);
      tuft.position.set(x, .28, z);
      tuft.rotation.z = (random() - .5) * .4; scene.add(tuft);
    }

    const hunterFallback = makeHunter();
    const hunter = new THREE.Group();
    hunter.add(hunterFallback);
    hunter.position.set(0, 0, 0);
    scene.add(hunter);
    // The field camp is the safe respawn anchor and progression hub.
    const camp = new THREE.Group(); camp.position.set(0, 0, 0); scene.add(camp);
    const campWood = new THREE.MeshStandardMaterial({ color: "#4b3827", roughness: 1 });
    const campCloth = new THREE.MeshStandardMaterial({ color: "#b5a078", roughness: 1, side: (THREE as any).DoubleSide });
    const campGround = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.8, .12, 18), new THREE.MeshStandardMaterial({ color: "#a58b61", roughness: 1 })); campGround.position.y = .06; camp.add(campGround);
    const tent = new THREE.Mesh(new THREE.ConeGeometry(2.35, 2.5, 4), campCloth); tent.rotation.y = Math.PI / 4; tent.position.set(-2.7, 1.25, -2.1); tent.castShadow = true; camp.add(tent);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(.78, 1.25), campWood); door.position.set(-2.7, .63, -.42); door.rotation.y = Math.PI / 4; camp.add(door);
    const fireRing = new THREE.Mesh(new THREE.TorusGeometry(.55, .16, 6, 10), campWood); fireRing.rotation.x = Math.PI / 2; fireRing.position.set(2.35, .18, 1.65); camp.add(fireRing);
    const campFire = new THREE.Mesh(new (THREE as any).IcosahedronGeometry(.36, 1), new THREE.MeshBasicMaterial({ color: "#ff9a3d" })); campFire.position.set(2.35, .62, 1.65); camp.add(campFire);
    const shelterTier = new THREE.Group(); shelterTier.visible = false;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 2.5, 5), campWood); pole.position.set(1.6, 1.25, -2.6); shelterTier.add(pole); const pole2 = pole.clone(); pole2.position.x = 4.1; shelterTier.add(pole2);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.2, .12, 2.1), campCloth); roof.position.set(2.85, 2.35, -2.6); shelterTier.add(roof); camp.add(shelterTier);
    const supplyTier = new THREE.Group(); supplyTier.visible = false; const crate = new THREE.Mesh(new THREE.BoxGeometry(.9, .72, .8), campWood); crate.position.set(3.1, .42, -1); supplyTier.add(crate); camp.add(supplyTier);
    const beaconTier = new THREE.Group(); beaconTier.visible = false; const post = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, 3.4, 6), campWood); post.position.set(-.2, 1.7, 3.1); beaconTier.add(post); const lamp = new THREE.Mesh(new THREE.SphereGeometry(.32, 8, 6), new THREE.MeshBasicMaterial({ color: "#f2c66d" })); lamp.position.set(-.2, 3.45, 3.1); beaconTier.add(lamp); camp.add(beaconTier);
    let savedFieldHunts = 0; try { const record = JSON.parse(window.localStorage.getItem("khoi-hunt-camp-progress") || "{}"); if (Number.isFinite(record.hunts)) savedFieldHunts = Math.max(0, Math.floor(record.hunts)); } catch { /* no saved record */ }
    let displayedCampTier = Math.min(3, Math.floor(savedFieldHunts / 3)), totalHunted = savedFieldHunts, campRestClock = 0;
    shelterTier.visible = displayedCampTier >= 1; supplyTier.visible = displayedCampTier >= 2; beaconTier.visible = displayedCampTier >= 3;
    // Five distinct Botswana wildlife populations share one lightweight herd AI.
    // Only the impala use the downloaded model; the other native species have
    // deliberately simple, recognisable procedural silhouettes as fallbacks.
    const herdPlans: Array<{ species: HerdSpecies; count: number; center: [number, number]; radius: number }> = [
      { species: "impala", count: 7, center: [22, -42], radius: 8 },
      { species: "zebra", count: 6, center: [-38, -88], radius: 10 },
      { species: "wildebeest", count: 5, center: [66, -118], radius: 9 },
      { species: "kudu", count: 4, center: [-72, -148], radius: 8 },
      { species: "elephant", count: 3, center: [36, -190], radius: 7 },
    ];
    const herd: THREE.Group[] = [];
    const herdFallbacks: THREE.Group[] = [];
    const carriedAnimals: THREE.Group[] = [];
    herdPlans.forEach((plan, herdIndex) => {
      for (let index = 0; index < plan.count; index++) {
        const fallback = makeHerdAnimal(plan.species, index + herdIndex * 11);
        const animal = new THREE.Group();
        animal.add(fallback);
        const angle = index * 2.399 + herdIndex * .8;
        const radius = plan.radius * Math.sqrt((index + .5) / plan.count);
        const x = plan.center[0] + Math.cos(angle) * radius;
        const z = plan.center[1] + Math.sin(angle) * radius;
        animal.position.set(x, 0, z);
        animal.rotation.y = Math.atan2(-(plan.center[0] - x), -(plan.center[1] - z));
        animal.userData = {
          ...animal.userData,
          species: plan.species,
          herdId: plan.species,
          homeX: x,
          homeZ: z,
          state: "graze",
          stateTimer: 1.5 + index * .73 + herdIndex * .41,
          phase: index * 1.7 + herdIndex,
          alertDelay: index * .22 + (herdIndex % 2) * .3,
          fleeX: 0,
          fleeZ: 0,
          waterNeed: .42 + random() * .34,
          waterTargetAngle: angle + (random() - .5) * .7,
        };
        herd.push(animal);
        herdFallbacks.push(fallback);
        scene.add(animal);
      }
    });

    // Hoofprints are stamped as animals travel and revealed by the player's tracking mode.
    const trackMaterials: Record<HerdSpecies, THREE.MeshBasicMaterial> = {
      impala: new THREE.MeshBasicMaterial({ color: "#59452d", transparent: true, opacity: .78, depthWrite: false }),
      zebra: new THREE.MeshBasicMaterial({ color: "#39352e", transparent: true, opacity: .82, depthWrite: false }),
      wildebeest: new THREE.MeshBasicMaterial({ color: "#4c4031", transparent: true, opacity: .8, depthWrite: false }),
      kudu: new THREE.MeshBasicMaterial({ color: "#65503b", transparent: true, opacity: .78, depthWrite: false }),
      elephant: new THREE.MeshBasicMaterial({ color: "#5c5a50", transparent: true, opacity: .72, depthWrite: false }),
    };
    const trackGeometry = new THREE.SphereGeometry(1, 8, 6);
    const addTrackStamp = (animal: THREE.Group, x: number, z: number, heading: number) => {
      const species = animal.userData.species as HerdSpecies;
      const stamp = new THREE.Group();
      stamp.position.set(x, .018, z);
      stamp.rotation.y = heading;
      const size = species === "elephant" ? .19 : species === "zebra" || species === "wildebeest" ? .115 : .095;
      const spacing = species === "elephant" ? .22 : .145;
      for (const offset of [0, -.48]) for (const side of [-1, 1]) {
        const toe = new THREE.Mesh(trackGeometry, trackMaterials[species]);
        toe.scale.set(size, .025, size * 1.45);
        toe.position.set(side * spacing * .34, 0, offset);
        stamp.add(toe);
      }
      stamp.visible = trackingModeRef.current;
      scene.add(stamp);
      const trail = animal.userData.trackStamps as THREE.Group[];
      trail.push(stamp);
      if (trail.length > 9) scene.remove(trail.shift()!);
    };
    herd.forEach((animal) => {
      animal.userData.trackStamps = [];
      animal.userData.trackLastX = animal.position.x;
      animal.userData.trackLastZ = animal.position.z;
      animal.userData.trackDistance = 0;
      addTrackStamp(animal, animal.position.x, animal.position.z, animal.rotation.y);
    });
    const modelLoader = new GLTFLoader();
    const prepareGrab3D = (root: THREE.Object3D) => {
      // The supplied Grab3D exports retain Blender's Z-up authoring orientation.
      root.rotation.x = -Math.PI / 2;
      root.updateMatrixWorld(true);
      root.traverse((object: THREE.Object3D) => {
        const mesh = object as THREE.Mesh;
        if (mesh.isMesh) { mesh.castShadow = true; mesh.receiveShadow = true; }
      });
    };
    const fitModelHeight = (root: THREE.Object3D, height: number) => {
      root.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(root);
      const size = bounds.getSize(new THREE.Vector3());
      root.scale.setScalar(height / (size.y || 1));
      root.updateMatrixWorld(true);
      const fitted = new THREE.Box3().setFromObject(root);
      root.position.y -= fitted.min.y;
      root.updateMatrixWorld(true);
    };
    const fitLongestSide = (root: THREE.Object3D, length: number) => {
      root.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(root);
      const size = bounds.getSize(new THREE.Vector3());
      root.scale.setScalar(length / Math.max(size.x, size.y, size.z, 0.001));
      root.updateMatrixWorld(true);
      const fitted = new THREE.Box3().setFromObject(root);
      root.position.y -= fitted.min.y;
      root.updateMatrixWorld(true);
    };
    const loadGrab3D = (url: string, onReady: (root: THREE.Group, animations: any[]) => void) => {
      modelLoader.load(url, (gltf) => {
        const root = gltf.scene as THREE.Group;
        prepareGrab3D(root);
        onReady(root, gltf.animations || []);
      }, undefined, () => {
        // The locally rendered scene remains playable if a remote asset cannot load.
      });
    };
    const tumbleweeds: THREE.Object3D[] = [];
    loadGrab3D(ASSET_URLS.baobab, (source) => {
      fitModelHeight(source, 6.1);
      [[-20, -48], [31, -78], [-42, -132]].forEach(([x, z], index) => {
        const tree = index === 0 ? source : source.clone(true);
        tree.position.set(x, 0, z);
        scene.add(tree);
        addCollider(x, z, 2.05);
        addProjectileBlocker(x, z, 2.05, 6.1);
      });
    });
    loadGrab3D(ASSET_URLS.crater, (crater) => {
      fitModelHeight(crater, 1.65);
      crater.position.set(-27, 0, -102);
      scene.add(crater);
      addCollider(-27, -102, 4.1);
    });
    // A permanent waterhole gives wildlife a shared resource and creates a natural meeting point.
    // The rim is shallow and traversable rather than a solid collision wall.
    const waterSurface = new THREE.Mesh(new THREE.CircleGeometry(waterhole.radius, 48), new THREE.MeshStandardMaterial({ color: "#4d817b", roughness: .24, metalness: .08, transparent: true, opacity: .84 }));
    waterSurface.rotation.x = -Math.PI / 2; waterSurface.position.set(waterhole.x, .055, waterhole.z); scene.add(waterSurface);
    const waterRim = new THREE.Mesh(new (THREE as any).RingGeometry(waterhole.radius + .25, waterhole.shoreRadius, 48), new THREE.MeshStandardMaterial({ color: "#b29a68", roughness: 1, side: (THREE as any).DoubleSide }));
    waterRim.rotation.x = -Math.PI / 2; waterRim.position.set(waterhole.x, .012, waterhole.z); scene.add(waterRim);
    const reedMat = new THREE.MeshStandardMaterial({ color: "#7c8750", roughness: 1 });
    for (let i = 0; i < 30; i++) {
      const angle = i / 30 * Math.PI * 2;
      const reed = new THREE.Mesh(new THREE.ConeGeometry(.09, .72 + (i % 3) * .12, 4), reedMat);
      reed.position.set(waterhole.x + Math.cos(angle) * (waterhole.radius + .65), .36, waterhole.z + Math.sin(angle) * (waterhole.radius + .65));
      reed.rotation.z = Math.cos(angle) * .12; scene.add(reed);
    }
    const waterRipples: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const ripple = new THREE.Mesh(new (THREE as any).RingGeometry(.45, .52, 32), new THREE.MeshBasicMaterial({ color: "#c4e0d1", transparent: true, opacity: .42, side: (THREE as any).DoubleSide, depthWrite: false }));
      ripple.rotation.x = -Math.PI / 2; ripple.position.set(waterhole.x + (i - 1) * 1.7, .075 + i * .001, waterhole.z + (i % 2 ? .8 : -.8));
      scene.add(ripple); waterRipples.push(ripple);
    }
    loadGrab3D(ASSET_URLS.duckPond, (pond) => {
      fitModelHeight(pond, 1.55); pond.position.set(waterhole.x, .02, waterhole.z); scene.add(pond);
    });
    loadGrab3D(ASSET_URLS.puddle, (source) => {
      fitLongestSide(source, 3.05);
      [[4, -24], [-15, -58]].forEach(([x, z], index) => {
        const puddle = index === 0 ? source : source.clone(true);
        puddle.position.set(x, 0.015, z);
        scene.add(puddle);
        addCollider(x, z, 1.25);
      });
    });
    loadGrab3D(ASSET_URLS.clover, (source) => {
      fitLongestSide(source, 0.42);
      for (let i = 0; i < 12; i += 1) {
        const patch = i === 0 ? source : source.clone(true);
        patch.position.set((random() - 0.5) * 46, 0.015, -18 - random() * 88);
        patch.rotation.y = random() * Math.PI * 2;
        scene.add(patch);
      }
    });
    loadGrab3D(ASSET_URLS.tumbleweed, (source) => {
      fitModelHeight(source, 0.75);
      for (let i = 0; i < 3; i += 1) {
        const plant = i === 0 ? source : source.clone(true);
        plant.position.set((random() - 0.5) * 70, 0.02, -28 - random() * 100);
        plant.rotation.y = random() * Math.PI * 2;
        scene.add(plant);
        tumbleweeds.push(plant);
      }
    });
    loadGrab3D(ASSET_URLS.rockArch, (arch) => {
      fitModelHeight(arch, 5.2);
      arch.position.set(48, 0, -145);
      scene.add(arch);
      // Keep the arch opening passable; only its two stone supports are solid.
      addCollider(44.5, -145, 1.7);
      addCollider(51.5, -145, 1.7);
      addProjectileBlocker(44.5, -145, 1.7, 5.2);
      addProjectileBlocker(51.5, -145, 1.7, 5.2);
    });
    // Three readable exploration pockets beyond the opening grassland:
    // a thornveld belt, a rocky eastern ridge and a baobab woodland.
    const outcropMat = new THREE.MeshStandardMaterial({ color: "#77705b", roughness: 1 });
    const outcropPositions: Array<[number, number, number]> = [
      [70, -1.0, -52], [76, -1.3, -58], [83, -0.8, -51],
      [82, -1.1, -166], [90, -1.4, -173], [97, -0.9, -164],
      [-76, -1.0, -186], [-83, -1.2, -193], [-69, -0.8, -196],
      [-58, -0.8, -72], [-64, -1.0, -78], [-51, -0.7, -81],
    ];
    outcropPositions.forEach(([x, scale, z], index) => {
      const rock = new THREE.Mesh(new (THREE as any).DodecahedronGeometry(1, 0), outcropMat);
      rock.scale.set(1.25 + (index % 3) * .35, 1.1 + (index % 2) * .3, 1.15 + (index % 4) * .22);
      rock.position.set(x, scale + .95, z);
      rock.rotation.set(index * .13, index * .47, index * .09);
      rock.castShadow = true; rock.receiveShadow = true; scene.add(rock);
      addCollider(x, z, 1.65);
      addProjectileBlocker(x, z, 1.65, 3.2);
    });
    // Thorn trees and grassland clearings make the regions legible at a distance.
    for (let i = 0; i < 26; i++) {
      const x = 62 + (random() - .5) * 62, z = -34 - random() * 175;
      const thorn = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.12, .22, 2.25, 6), trunkMat);
      trunk.position.y = 1.12; trunk.castShadow = true; thorn.add(trunk);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), treeMat);
      crown.scale.set(1.7 + random() * .9, .55 + random() * .3, 1.4 + random() * .8);
      crown.position.y = 2.45; crown.castShadow = true; thorn.add(crown);
      thorn.position.set(x, 0, z); scene.add(thorn); addCollider(x, z, .92); addProjectileBlocker(x, z, 1.9, 3.1);
    }
    const porcupine = new THREE.Group();
    porcupine.position.set(-12, 0, -52);
    scene.add(porcupine);
    let porcupineMixer: any = null;
    let porcupineActions: Record<string, any> = {};
    let activePorcupineAction = "";
    let porcupineLoaded = false;
    const loadPorcupine = () => {
      if (porcupineLoaded) return;
      porcupineLoaded = true;
      loadGrab3D(ASSET_URLS.porcupine, (visual, animations) => {
        fitModelHeight(visual, 0.72);
        porcupine.add(visual);
        if (animations.length) {
          porcupineMixer = new (THREE as any).AnimationMixer(visual);
          const idle = animations.find((clip: any) => /idle|rest/i.test(clip.name));
          const walk = animations.find((clip: any) => /walk|move/i.test(clip.name));
          const run = animations.find((clip: any) => /run|retreat/i.test(clip.name));
          const defend = animations.find((clip: any) => /defend|threat|alert|quill/i.test(clip.name));
          if (idle) porcupineActions.idle = porcupineMixer.clipAction(idle);
          if (walk) porcupineActions.walk = porcupineMixer.clipAction(walk);
          if (run) porcupineActions.run = porcupineMixer.clipAction(run);
          if (defend) porcupineActions.defend = porcupineMixer.clipAction(defend);
          const action = porcupineActions.idle || porcupineActions.walk || porcupineMixer.clipAction(animations[0]);
          if (action) { action.play(); activePorcupineAction = action === porcupineActions.idle ? "idle" : "walk"; }
        }
      });
    };
    const lion = new THREE.Group();
    lion.position.set(-25, 0, -86);
    scene.add(lion);
    let lionMixer: any = null;
    let lionActions: Record<string, any> = {};
    let activeLionAction = "";
    let lionAttackCooldown = 0;
    let playerHealth = 100;
    let lionMode: "patrol" | "stalk" | "chase" | "attack" | "watch" = "patrol";
    let lionLoaded = false;
    const mountLion = (gltf: any) => {
      const visual = gltf.scene as THREE.Group;
      const bounds = new (THREE as any).Box3().setFromObject(visual);
      const dimensions = bounds.getSize(new THREE.Vector3());
      const scale = 1.28 / (dimensions.y || 1.56);
      visual.scale.setScalar(scale);
      visual.position.y = -bounds.min.y * scale;
      visual.traverse((object: THREE.Object3D) => {
        const mesh = object as THREE.Mesh;
        if (mesh.isMesh) { mesh.castShadow = true; mesh.receiveShadow = true; }
      });
      lion.add(visual);
      lionLoaded = true;
      if (gltf.animations?.length) {
        lionMixer = new (THREE as any).AnimationMixer(visual);
        const find = (pattern: RegExp) => gltf.animations.find((clip: any) => pattern.test(clip.name));
        const idle = find(/idle|rest/i);
        const walk = find(/walk|stalk/i);
        const run = find(/run|trot/i);
        const attack = find(/attack|bite|pounce/i);
        if (idle) lionActions.idle = lionMixer.clipAction(idle);
        if (walk) lionActions.walk = lionMixer.clipAction(walk);
        if (run) lionActions.run = lionMixer.clipAction(run);
        if (attack) {
          lionActions.attack = lionMixer.clipAction(attack);
          lionActions.attack.setLoop((THREE as any).LoopOnce, 1);
          lionActions.attack.clampWhenFinished = true;
        }
        if (lionActions.idle) { lionActions.idle.play(); activeLionAction = "idle"; }
      }
    };
    modelLoader.load(ASSET_URLS.lionAnimated, mountLion, undefined, () => {
      modelLoader.load(ASSET_URLS.lionStatic, mountLion, undefined, () => {
        lionMode = "patrol";
      });
    });
    let hunterMixer: any = null;
    let hunterActions: Record<string, any> = {};
    const archerBones: Array<{ bone: any; rest: any; side: "left" | "right"; forearm: boolean }> = [];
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
        visual.traverse((object: THREE.Object3D) => {
          const bone = object as any;
          if (!bone.isBone) return;
          const name = bone.name.toLowerCase().replace(/[^a-z]/g, "");
          const side = /left|mixamorigleft|_l$/.test(name) ? "left" : /right|mixamorigright|_r$/.test(name) ? "right" : null;
          if (!side || !/(arm|shoulder|forearm|hand)/.test(name)) return;
          archerBones.push({ bone, rest: bone.quaternion.clone(), side, forearm: /forearm|lowerarm|hand/.test(name) });
        });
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
          if (animal.userData.species !== "impala") return;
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
          animal.userData.modelLoaded = true;
        });
        loadStatus.impala = "loaded";
      },
      undefined,
      () => { loadStatus.impala = "fallback"; },
    );
    herd.forEach((animal) => animal.traverse((o: THREE.Object3D) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; }));

    const arrows: Array<{ mesh: THREE.Group; velocity: THREE.Vector3; age: number }> = [];
    carryActionsRef.current = {
      pickup: () => {
        if (carriedAnimals.length >= 3) { setMessage("CARRY LIMIT · You can carry three animals. Drop your load first."); return; }
        const nearest = herd.filter((animal) => animal.userData.hunted && animal.userData.fallComplete === true && !animal.userData.carried)
          .map((animal) => ({ animal, distance: animal.position.distanceTo(hunter.position) }))
          .filter((entry) => entry.distance <= 4.5)
          .sort((a, b) => a.distance - b.distance)[0];
        if (!nearest) { setMessage("NO CARCASS IN REACH · Move close to an animal brought down by your arrows."); return; }
        nearest.animal.userData.carried = true;
        carriedAnimals.push(nearest.animal);
        setCarriedCount(carriedAnimals.length);
        setMessage(`CARRIED ${carriedAnimals.length}/3 · Animal secured. You can collect up to three.`);
      },
      drop: () => {
        if (!carriedAnimals.length) { setMessage("NO ANIMALS CARRIED."); return; }
        carriedAnimals.forEach((animal, index) => {
          animal.userData.carried = false;
          const offset = new THREE.Vector3((index - (carriedAnimals.length - 1) / 2) * 1.15, 0, 1.4).applyAxisAngle(new THREE.Vector3(0, 1, 0), hunter.rotation.y);
          animal.position.set(hunter.position.x + offset.x, 0.12, hunter.position.z + offset.z);
          animal.rotation.y = hunter.rotation.y;
          animal.rotation.z = Math.PI / 2;
        });
        carriedAnimals.length = 0;
        setCarriedCount(0);
        setMessage("LOAD DROPPED · Carcasses are on the ground and can be picked up again.");
      },
    };
    const arrowShaft = new THREE.CylinderGeometry(.012, .016, 1.05, 7);
    const arrowWood = new THREE.MeshStandardMaterial({ color: "#79552f", roughness: .94 });
    const arrowHead = new THREE.ConeGeometry(.045, .2, 6);
    const arrowStone = new THREE.MeshStandardMaterial({ color: "#c2c4b8", roughness: .95 });
    const bowRig = new THREE.Group(); bowRig.position.set(.38, 1.25, -.48);
    const proceduralBow = new THREE.Group();
    const bowModelHolder = new THREE.Group();
    bowModelHolder.visible = false;
    bowRig.add(bowModelHolder);
    const bowCurve = new (THREE as any).CatmullRomCurve3([new THREE.Vector3(0,-.48,0),new THREE.Vector3(.17,-.31,0),new THREE.Vector3(.22,0,0),new THREE.Vector3(.17,.31,0),new THREE.Vector3(0,.48,0)]);
    const bow = new THREE.Mesh(new (THREE as any).TubeGeometry(bowCurve,24,.035,8,false),new THREE.MeshStandardMaterial({color:"#684326",roughness:.82})); bow.castShadow=true; proceduralBow.add(bow);
    const bowStringPositions = new Float32Array([0,-.48,0, 0,0,0, 0,.48,0]);
    const bowStringGeometry = new (THREE as any).BufferGeometry();
    bowStringGeometry.setAttribute("position",new (THREE as any).BufferAttribute(bowStringPositions,3));
    const bowString = new (THREE as any).Line(bowStringGeometry,new (THREE as any).LineBasicMaterial({color:"#e3d8b9"})); bowRig.add(bowString);
    const nockedArrow = new THREE.Group(); const nockShaft = new THREE.Mesh(arrowShaft,arrowWood); nockShaft.rotation.x=Math.PI/2; nockedArrow.add(nockShaft);
    const nockTip = new THREE.Mesh(arrowHead,arrowStone); nockTip.rotation.x=-Math.PI/2; nockTip.position.z=-.62; nockedArrow.add(nockTip); proceduralBow.add(nockedArrow);
    bowRig.add(proceduralBow);
    const nockedArrowModelHolder = new THREE.Group();
    nockedArrowModelHolder.visible = false;
    bowRig.add(nockedArrowModelHolder);
    let loadedArrowTemplate: THREE.Object3D | null = null;
    const quiverHolder = new THREE.Group();
    quiverHolder.position.set(-.24, 1.02, .26);
    quiverHolder.rotation.z = Math.PI / 2;
    hunter.add(quiverHolder);
    loadGrab3D(ASSET_URLS.bow, (visual) => {
      visual.rotation.z = Math.PI / 2;
      fitLongestSide(visual, 1.18);
      visual.position.y -= 0.59;
      bowModelHolder.add(visual);
      bowModelHolder.visible = true;
      proceduralBow.visible = false;
    });
    loadGrab3D(ASSET_URLS.arrow, (visual) => {
      fitLongestSide(visual, 0.78);
      visual.rotation.y = Math.PI / 2;
      loadedArrowTemplate = visual;
      nockedArrowModelHolder.add(visual.clone(true));
      nockedArrowModelHolder.visible = true;
      nockedArrow.visible = false;
    });
    loadGrab3D(ASSET_URLS.quiver, (visual) => {
      fitLongestSide(visual, 0.72);
      quiverHolder.add(visual);
    });
    hunter.add(bowRig);
    let drawAmount=0, wasFiring=false, shotKick=0;
    const archerPose = { leftShoulder: new (THREE as any).Euler(-0.92, 0.12, -0.18), rightShoulder: new (THREE as any).Euler(-1.12, -0.2, 0.22) };
    const dustPool: THREE.Mesh[] = [];
    const dustGeometry = new THREE.SphereGeometry(.18, 6, 5);
    for (let i = 0; i < 22; i++) { const puff = new THREE.Mesh(dustGeometry, new THREE.MeshBasicMaterial({ color: "#c6a879", transparent: true, opacity: .25, depthWrite: false })); puff.visible = false; scene.add(puff); dustPool.push(puff); }
    const impactParticles: THREE.Mesh[] = [];
    const impactGeometry = new (THREE as any).OctahedronGeometry(0.055, 0);
    for (let i = 0; i < 18; i += 1) {
      const spark = new THREE.Mesh(impactGeometry, new THREE.MeshBasicMaterial({ color: i % 2 ? "#f0d18b" : "#d9e8c5", transparent: true, opacity: 0.9, depthWrite: false, blending: (THREE as any).AdditiveBlending }));
      spark.visible = false;
      spark.userData.life = 0;
      scene.add(spark);
      impactParticles.push(spark);
    }
    const spawnImpact = (point: THREE.Vector3) => {
      for (let i = 0; i < 9; i += 1) {
        const spark = impactParticles.find((particle) => !particle.visible);
        if (!spark) break;
        spark.visible = true;
        spark.position.copy(point);
        spark.userData.life = 0.34 + Math.random() * 0.16;
        spark.userData.velocity = new THREE.Vector3((Math.random() - 0.5) * 4, 1.2 + Math.random() * 2.5, (Math.random() - 0.5) * 4);
        spark.scale.setScalar(0.7 + Math.random() * 0.8);
      }
    };
    const aura = new THREE.Group();
    hunter.add(aura);
    const auraRings = [0.62, 1.12, 1.62].map((height, index) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(index === 1 ? 0.78 : 0.58, 0.025, 6, 40),
        new THREE.MeshBasicMaterial({ color: index === 1 ? "#d7f4dc" : "#83e5d0", transparent: true, opacity: 0, depthWrite: false, blending: (THREE as any).AdditiveBlending }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = height;
      aura.add(ring);
      return ring;
    });
    const auraShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.72, 12, 16),
      new THREE.MeshBasicMaterial({ color: "#9beed7", transparent: true, opacity: 0, wireframe: true, depthWrite: false, blending: (THREE as any).AdditiveBlending }),
    );
    auraShell.scale.set(0.78, 1.5, 0.78);
    aura.add(auraShell);
    const auraParticles: THREE.Mesh[] = [];
    const auraParticleGeometry = new (THREE as any).OctahedronGeometry(0.055, 0);
    for (let i = 0; i < 28; i += 1) {
      const mote = new THREE.Mesh(auraParticleGeometry, new THREE.MeshBasicMaterial({ color: "#b7f7e8", transparent: true, opacity: 0, depthWrite: false, blending: (THREE as any).AdditiveBlending }));
      mote.visible = false;
      mote.userData.life = 0;
      aura.add(mote);
      auraParticles.push(mote);
    }
    const flightBurst = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.055, 7, 42),
      new THREE.MeshBasicMaterial({ color: "#e9f2d4", transparent: true, opacity: 0, depthWrite: false, blending: (THREE as any).AdditiveBlending }),
    );
    flightBurst.rotation.x = Math.PI / 2;
    flightBurst.visible = false;
    scene.add(flightBurst);
    let burstLife = 0;
    let auraClock = 0;
    let previousFlightState = "grounded";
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
      const elapsed = now / 1000;
      const sunPhase = (elapsed % dayCycleSeconds) / dayCycleSeconds * Math.PI * 2 - Math.PI / 2;
      const daylight = clamp((Math.sin(sunPhase) + .12) / 1.12, 0, 1);
      const duskFactor = clamp(1 - Math.abs(Math.sin(sunPhase)) * 2.4, 0, 1);
      const weatherPhase = (elapsed % weatherCycleSeconds) / weatherCycleSeconds;
      const cloudiness = weatherPhase > .36 && weatherPhase < .72 ? .72 : weatherPhase > .72 && weatherPhase < .9 ? .42 : .08;
      const rainStrength = weatherPhase > .58 && weatherPhase < .82 ? (weatherPhase < .62 ? (weatherPhase - .58) / .04 : weatherPhase > .78 ? (.82 - weatherPhase) / .04 : 1) : 0;
      scene.background.copy(skyDay).lerp(skyDusk, duskFactor * .58).lerp(skyNight, 1 - daylight);
      worldFog.color.copy(fogDay).lerp(skyDusk, duskFactor * .32).lerp(fogNight, 1 - daylight);
      worldFog.near = 42 - cloudiness * 10;
      worldFog.far = 190 - cloudiness * 48 - (1 - daylight) * 12;
      hemisphere.intensity = .78 + daylight * 1.55 + cloudiness * .12;
      nightFill.intensity = .42 + daylight * .12;
      hemisphere.color.setRGB(.28 + daylight * .62, .34 + daylight * .55, .5 + daylight * .42);
      sun.intensity = .42 + daylight * 2.18 - cloudiness * .42;
      sun.color.set("#fff0cf").lerp(new THREE.Color("#a9bfdc"), 1 - daylight);
      sun.position.set(Math.cos(sunPhase) * 78, Math.sin(sunPhase) * 82, -24);
      sun.position.y = Math.max(-18, sun.position.y);
      rain.visible = rainStrength > .015;
      rainMaterial.opacity = .18 + rainStrength * .48;
      rain.position.set(hunter.position.x, 0, hunter.position.z);
      const rainAttribute = rainGeometry.attributes.position as any;
      for (let i = 0; i < rainCount; i++) {
        let y = rainPositions[i * 6 + 1] - dt * (13 + rainStrength * 24);
        if (y < 0) y = 18 + Math.random() * 8;
        rainPositions[i * 6 + 1] = y;
        rainPositions[i * 6 + 4] = y - .75;
        rainPositions[i * 6] += dt * (2.2 + cloudiness * 3.5);
        rainPositions[i * 6 + 3] = rainPositions[i * 6] - .12;
      }
      rainAttribute.needsUpdate = true;
      weatherClock += dt;
      if (rainStrength > .65 && weatherClock > nextLightning) {
        stormFlash = .16;
        nextLightning = weatherClock + 22 + Math.random() * 35;
      }
      stormFlash = Math.max(0, stormFlash - dt);
      if (stormFlash > 0) {
        sun.intensity += stormFlash * 18;
        hemisphere.intensity += stormFlash * 8;
      }
      const input = inputRef.current;
      const huntedTier = Math.min(3, Math.floor(totalHunted / 3));
      if (huntedTier > displayedCampTier) {
        displayedCampTier = huntedTier; shelterTier.visible = displayedCampTier >= 1; supplyTier.visible = displayedCampTier >= 2; beaconTier.visible = displayedCampTier >= 3;
        setMessage(displayedCampTier === 1 ? "CAMP UPGRADED · Shade shelter unlocked." : displayedCampTier === 2 ? "CAMP UPGRADED · Supply cache unlocked." : "CAMP UPGRADED · Camp beacon unlocked. Master hunter status earned.");
      }
      const nearCamp = Math.hypot(hunter.position.x - camp.position.x, hunter.position.z - camp.position.z) < 6.2 && flightMotion.height < 1.2;
      if (input.rest && nearCamp) { campRestClock += dt; if (campRestClock >= .22) { campRestClock = 0; playerHealth = Math.min(100, playerHealth + 2.5); sprintEnergy = Math.min(100, sprintEnergy + 5); setMessage("RESTING AT CAMP · Vitals and sprint energy recovering."); } } else campRestClock = 0;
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
      const inShallows = flightMotion.height < 1.2 && Math.hypot(hunter.position.x - waterhole.x, hunter.position.z - waterhole.z) < waterhole.radius + 2.4;
      const maxSpeed = (boosting ? 8.2 : 5.1) * (inShallows ? .58 : 1);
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
      // Resolve horizontal movement against lightweight circular colliders.
      // Axis-separated sliding keeps movement responsive instead of snagging on props.
      const nextX = hunter.position.x + vx * dt;
      const nextZ = hunter.position.z + vz * dt;
      const clearAt = (x: number, z: number) => {
        if (Math.abs(x) > 148 || z > 12 || z < -252) return false;
        const blockedByStatic = collisionSpheres.some((obstacle) => {
          const dx = x - obstacle.x, dz = z - obstacle.z;
          const minimum = obstacle.radius + .58;
          return dx * dx + dz * dz < minimum * minimum;
        });
        if (blockedByStatic) return false;
        // Wildlife are solid actors too: the hunter cannot walk through the herd,
        // the porcupine or the lion while they move around the world.
        const actors = [
          ...herd.filter((animal) => !animal.userData.hunted).map((animal) => ({ position: animal.position, radius: .78 })),
          { position: porcupine.position, radius: .62 },
          { position: lion.position, radius: .95 },
        ];
        return actors.every(({ position, radius }) => {
          const dx = x - position.x, dz = z - position.z;
          return dx * dx + dz * dz >= (radius + .58) * (radius + .58);
        });
      };
      if (clearAt(nextX, hunter.position.z)) hunter.position.x = nextX;
      else vx = 0;
      if (clearAt(hunter.position.x, nextZ)) hunter.position.z = nextZ;
      else vz = 0;
      // Vertical flight uses Three.js Y (height); neutral input stabilises a hover.
      flightMotion = updateFlightMotion(flightMotion, input.lift, dt);
      hunter.position.y = flightMotion.height;
      const flightState = flightMotion.state;
      if (flightState !== previousFlightState) {
        if (flightState === "takeoff" || flightState === "landing") {
          flightBurst.position.set(hunter.position.x, 0.09, hunter.position.z);
          flightBurst.visible = true;
          flightBurst.scale.setScalar(0.38);
          burstLife = 0.52;
          dustClock = 0;
          for (let i = 0; i < 9; i += 1) {
            const puff = dustPool.find((particle) => !particle.visible);
            if (!puff) break;
            const angle = (i / 9) * Math.PI * 2;
            puff.visible = true;
            puff.position.set(hunter.position.x + Math.cos(angle) * 0.8, 0.1, hunter.position.z + Math.sin(angle) * 0.8);
            puff.userData.life = 0.58;
            puff.scale.setScalar(0.65 + Math.random() * 0.35);
          }
        }
        previousFlightState = flightState;
      }
      const auraIntensity = flightState === "takeoff" ? 0.95
        : flightState === "ascending" ? 0.82
        : flightState === "hovering" ? 0.56
        : flightState === "descending" ? 0.72
        : flightState === "landing" ? 0.22 : 0;
      aura.visible = auraIntensity > 0.01;
      auraShell.material.opacity = auraIntensity * 0.16;
      auraShell.rotation.y += dt * 0.38;
      auraRings.forEach((ring, index) => {
        ring.rotation.y += dt * (index % 2 ? -1.9 : 1.45);
        ring.material.opacity = auraIntensity * (index === 1 ? 0.62 : 0.4);
        const pulse = 1 + Math.sin(now * 0.006 + index * 1.7) * 0.07;
        ring.scale.setScalar(pulse * (flightState === "takeoff" ? 1.12 : 1));
      });
      if (auraIntensity > 0.05) {
        auraClock += dt;
        if (auraClock > 0.045) {
          auraClock = 0;
          const mote = auraParticles.find((particle) => !particle.visible);
          if (mote) {
            const angle = Math.random() * Math.PI * 2;
            const radius = 0.35 + Math.random() * 0.62;
            mote.visible = true;
            mote.position.set(Math.cos(angle) * radius, 0.22 + Math.random() * 1.55, Math.sin(angle) * radius);
            mote.userData.life = 0.5 + Math.random() * 0.4;
            mote.userData.velocity = new THREE.Vector3(Math.cos(angle) * 0.18, 1.0 + Math.random() * 1.4, Math.sin(angle) * 0.18);
          }
        }
      }
      auraParticles.forEach((mote) => {
        if (!mote.visible) return;
        const life = (mote.userData.life as number) - dt;
        mote.userData.life = life;
        mote.position.addScaledVector(mote.userData.velocity as THREE.Vector3, dt);
        mote.scale.multiplyScalar(1 + dt * 0.6);
        (mote.material as THREE.MeshBasicMaterial).opacity = Math.max(0, life / 0.9) * auraIntensity * 0.75;
        if (life <= 0 || auraIntensity <= 0.01) mote.visible = false;
      });
      if (burstLife > 0) {
        burstLife = Math.max(0, burstLife - dt);
        const progress = 1 - burstLife / 0.52;
        flightBurst.scale.setScalar(0.38 + progress * 2.1);
        (flightBurst.material as THREE.MeshBasicMaterial).opacity = (burstLife / 0.52) * 0.7;
        if (burstLife <= 0) flightBurst.visible = false;
      }
      hunter.rotation.x = flightState === "takeoff" || flightState === "ascending" ? -0.13
        : flightState === "descending" ? 0.12 : flightState === "landing" ? 0.2 : 0;
      const actualSpeed = Math.hypot(vx, vz);
      // Keep the hunter facing the exact heading used by the movement vector.\n      // Deriving yaw from velocity with the opposite sign made left/right look reversed.\n      hunter.rotation.y = yaw;
      const moving = actualSpeed > .12;
      const sprinting = boosting && moving;
      const locomotion = hunterFallback.userData.locomotion as { arms: THREE.Group[]; legs: THREE.Group[]; torso: THREE.Mesh };
      // Keep the proven fallback gait active only until the rigged GLB arrives.
      if (loadStatus.hunter !== "loaded") {
        const airborne = flightMotion.state === "ascending" || flightMotion.state === "hovering" || flightMotion.state === "descending" || flightMotion.state === "takeoff";
        if (airborne) {
          const hoverSway = Math.sin(now * 0.0035) * 0.045;
          locomotion.arms[0].rotation.x = flightMotion.state === "descending" ? -0.38 : -0.72 + hoverSway;
          locomotion.arms[1].rotation.x = flightMotion.state === "descending" ? -0.38 : -0.72 - hoverSway;
          locomotion.legs[0].rotation.x = flightMotion.state === "descending" ? 0.5 : 0.22 + hoverSway;
          locomotion.legs[1].rotation.x = flightMotion.state === "descending" ? 0.5 : -0.22 - hoverSway;
          locomotion.torso.position.y = 1.13 + Math.sin(now * 0.004) * 0.025;
          locomotion.torso.rotation.x = flightMotion.state === "ascending" ? -0.2 : flightMotion.state === "descending" ? 0.12 : -0.08;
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
        if (activeHunterAction === "fly") hunterActions.fly?.setEffectiveTimeScale(1 + Math.sin(now * 0.002) * 0.05);
      }
      hunterMixer?.update(dt);
      drawAmount=damp(drawAmount,input.fire?1:0,input.fire?13:18,dt);
      shotKick=damp(shotKick,0,11,dt);
      const aimingWeight = Math.max(drawAmount, aimActive ? .72 : 0);
      bowRig.rotation.z = aimActive ? clamp(input.aimX * -.16, -.18, .18) : 0;
      bowRig.rotation.x = -drawAmount * .075 + shotKick * .12;
      bowRig.position.y = 1.25 + Math.sin(now * .009) * (aimingWeight > .2 ? .008 : 0);
      nockedArrow.position.z=-.04+drawAmount*.34;
      nockedArrowModelHolder.position.z=-.04+drawAmount*.34;
      bowStringPositions[3]=0; bowStringPositions[4]=0; bowStringPositions[5]=drawAmount*.34;
      (bowString.geometry.getAttribute('position') as any).needsUpdate=true;
      // Procedural archer animation layered over the locomotion/idle clips:
      // raise, draw, hold, release recoil, then smoothly return to ready.
      if (loadStatus.hunter !== "loaded") {
        const aim = aimingWeight;
        locomotion.arms[0].rotation.x = damp(locomotion.arms[0].rotation.x, -1.02 * aim, 15, dt);
        locomotion.arms[1].rotation.x = damp(locomotion.arms[1].rotation.x, -1.18 * aim + shotKick * .3, 15, dt);
        locomotion.arms[0].rotation.z = damp(locomotion.arms[0].rotation.z, -.22 * aim, 12, dt);
        locomotion.arms[1].rotation.z = damp(locomotion.arms[1].rotation.z, .2 * aim, 12, dt);
        locomotion.torso.rotation.x = damp(locomotion.torso.rotation.x, -.09 * aim + shotKick * .08, 10, dt);
      } else if (archerBones.length) {
        archerBones.forEach(({ bone, rest, side, forearm }) => {
          const pose = side === "left" ? archerPose.leftShoulder : archerPose.rightShoulder;
          const weight = aimingWeight * (forearm ? .62 : 1);
          const targetPose = new (THREE as any).Quaternion().setFromEuler(new (THREE as any).Euler(pose.x * weight + (side === "right" ? shotKick * .18 : 0), pose.y * weight, pose.z * weight));
          bone.quaternion.copy(rest).multiply(targetPose);
        });
      }
      hunter.rotation.z = clamp(-smoothedSteer * .035, -.045, .045);
      if (boosting) sprintEnergy = Math.max(0, sprintEnergy - dt * 25);
      else sprintEnergy = Math.min(100, sprintEnergy + dt * 11);
      if(!input.fire&&wasFiring&&now-lastShot>180){lastShot=now;shotKick=.85;const arrow=new THREE.Group();if(loadedArrowTemplate){arrow.add(loadedArrowTemplate.clone(true));}else{const shaft=new THREE.Mesh(arrowShaft,arrowWood);shaft.rotation.x=Math.PI/2;arrow.add(shaft);const tip=new THREE.Mesh(arrowHead,arrowStone);tip.rotation.x=-Math.PI/2;tip.position.z=-.62;arrow.add(tip);}const horizontal=aimDirection.clone().setY(0).normalize();const pitch=aimActive?clamp(-input.aimY*.34,-.32,.32):0;const shotDirection=horizontal.clone().multiplyScalar(Math.cos(pitch)).add(new THREE.Vector3(0,Math.sin(pitch),0)).normalize();bowRig.getWorldPosition(bowWorldOrigin);const origin=bowWorldOrigin.clone().addScaledVector(horizontal,.08);arrow.position.copy(origin);arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,-1),shotDirection);scene.add(arrow);arrows.push({mesh:arrow,velocity:shotDirection.multiplyScalar(38).add(new THREE.Vector3(vx*.35,0,vz*.35)),age:0});} wasFiring=input.fire;
      for (let i = arrows.length - 1; i >= 0; i--) {
        const arrow = arrows[i]; arrow.age += dt; arrow.velocity.y -= 8.5 * dt; arrow.mesh.position.addScaledVector(arrow.velocity, dt);
        arrow.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), arrow.velocity.clone().normalize());
        // Sweep the projectile segment against a body-sized impala hit sphere.
        // Segment testing prevents fast arrows tunnelling through the animal.
        const arrowPrevious = arrow.mesh.position.clone().sub(arrow.velocity.clone().multiplyScalar(dt));
        const segment = arrow.mesh.position.clone().sub(arrowPrevious);
        const segmentLengthSq = segment.lengthSq();
        const segmentHitsSphere = (center: THREE.Vector3, radius: number) => {
          const t = segmentLengthSq > 0 ? clamp(center.clone().sub(arrowPrevious).dot(segment) / segmentLengthSq, 0, 1) : 0;
          return arrowPrevious.clone().addScaledVector(segment, t).distanceTo(center) < radius;
        };
        const worldBlock = collisionSpheres.some((obstacle) => segmentHitsSphere(new THREE.Vector3(obstacle.x, .9, obstacle.z), obstacle.radius));
        const horizontalLengthSq = segment.x * segment.x + segment.z * segment.z;
        const blockedBySolid = projectileBlockers.some((obstacle) => {
          const t = horizontalLengthSq > 0
            ? clamp(((obstacle.x - arrowPrevious.x) * segment.x + (obstacle.z - arrowPrevious.z) * segment.z) / horizontalLengthSq, 0, 1)
            : 0;
          const closestX = arrowPrevious.x + segment.x * t;
          const closestZ = arrowPrevious.z + segment.z * t;
          const heightAtClosest = arrowPrevious.y + segment.y * t;
          const dx = closestX - obstacle.x, dz = closestZ - obstacle.z;
          return dx * dx + dz * dz <= obstacle.radius * obstacle.radius
            && heightAtClosest >= obstacle.minY && heightAtClosest <= obstacle.maxY;
        });
        const hit = worldBlock || blockedBySolid ? undefined : herd.find(animal => {
          if (animal.userData.hunted) return false;
          const center = animal.position.clone().add(new THREE.Vector3(0, 1.02, 0));
          const segment = arrow.mesh.position.clone().sub(arrowPrevious);
          const lengthSq = segment.lengthSq();
          const t = lengthSq > 0 ? clamp(center.clone().sub(arrowPrevious).dot(segment) / lengthSq, 0, 1) : 0;
          const closest = arrowPrevious.clone().addScaledVector(segment, t);
          const intersects = closest.distanceTo(center) < 0.82;
          if (intersects) (animal.userData as any).impactPoint = closest;
          return intersects;
        });
        if (hit) {
          hit.userData.hunted = true;
          hit.userData.fallComplete = false;
          hit.userData.hitStart = now;
          hit.userData.fallStart = now + 0.16;
          hit.userData.hitOrigin = hit.position.clone();
          hit.userData.hitDirection = arrow.velocity.clone().setY(0).normalize();
          hit.userData.fallRotation = hit.rotation.z;
          hit.userData.fallRotationY = hit.rotation.y;
          hit.userData.fallDirection = hit.userData.hitDirection.x >= 0 ? 1 : -1;
          hit.userData.fallPosition = hit.position.y;
          totalHunted += 1; setHunts(totalHunted);
          spawnImpact((hit.userData.impactPoint as THREE.Vector3) || hit.position.clone().add(new THREE.Vector3(0, 1.02, 0)));
          scene.remove(arrow.mesh); arrows.splice(i, 1); continue;
        }
        if (worldBlock || blockedBySolid || arrow.age > 3 || arrow.mesh.position.y < .08 || Math.abs(arrow.mesh.position.x) > 150 || arrow.mesh.position.z > 14 || arrow.mesh.position.z < -255) {
          scene.remove(arrow.mesh); arrows.splice(i, 1);
        }
      }
      impactParticles.forEach((spark) => {
        if (!spark.visible) return;
        const life = (spark.userData.life as number) - dt;
        spark.userData.life = life;
        spark.position.addScaledVector(spark.userData.velocity as THREE.Vector3, dt);
        (spark.material as THREE.MeshBasicMaterial).opacity = Math.max(0, life / 0.5);
        if (life <= 0) spark.visible = false;
      });
      waterRipples.forEach((ripple, index) => {
        const pulse = (now * .00022 + index / 3) % 1;
        ripple.scale.setScalar(.65 + pulse * 1.45);
        (ripple.material as THREE.MeshBasicMaterial).opacity = (1 - pulse) * .34;
      });
      tumbleweeds.forEach((plant, index) => {
        plant.rotation.z += dt * (0.42 + index * 0.08);
        plant.position.x += Math.sin(now * 0.00045 + index) * dt * 0.18;
      });
      porcupineMixer?.update(dt);
      const porcupineDistance = porcupine.position.distanceTo(hunter.position);
      if (porcupineDistance < 42) loadPorcupine();
      const porcupineThreatened = porcupineDistance < 5.5 && flightMotion.height < 1.2;
      if (porcupineThreatened) {
        const retreat = porcupine.position.clone().sub(hunter.position).setY(0).normalize();
        porcupine.position.addScaledVector(retreat, dt * 2.2);
        porcupine.rotation.y = Math.atan2(-retreat.x, -retreat.z);
      }
      const desiredPorcupineAction = porcupineThreatened
        ? porcupineActions.defend ? "defend" : porcupineActions.run ? "run" : porcupineActions.walk ? "walk" : "idle"
        : "idle";
      if (desiredPorcupineAction !== activePorcupineAction && porcupineActions[desiredPorcupineAction]) {
        porcupineActions[desiredPorcupineAction].reset().fadeIn(0.2).play();
        porcupineActions[activePorcupineAction]?.fadeOut(0.2);
        activePorcupineAction = desiredPorcupineAction;
      }
      lionAttackCooldown = Math.max(0, lionAttackCooldown - dt);
      const lionToHunter = hunter.position.clone().sub(lion.position).setY(0);
      const lionDistance = lionToHunter.length();
      const playerEscapedVertically = flightMotion.height > 3.1;
      let desiredLionAction = "idle";
      if (lionLoaded && lionDistance < 24 && !playerEscapedVertically) {
        const hunterIsQuiet = actualSpeed < 3.5 && now - lastShot >= 900;
        lionMode = lionDistance < 1.85 ? "attack" : hunterIsQuiet && lionDistance > 10 ? "stalk" : "chase";
        const direction = lionToHunter.normalize();
        lion.rotation.y = Math.atan2(-direction.x, -direction.z);
        if (lionMode === "stalk") {
          lion.position.addScaledVector(direction, dt * 1.35);
          desiredLionAction = lionActions.walk ? "walk" : "idle";
        } else if (lionMode === "chase") {
          lion.position.addScaledVector(direction, dt * (lionDistance < 8 ? 4.2 : 3.0));
          desiredLionAction = lionActions.run ? "run" : lionActions.walk ? "walk" : "idle";
        } else if (lionAttackCooldown <= 0) {
          playerHealth = Math.max(0, playerHealth - 14);
          lionAttackCooldown = 1.25;
          desiredLionAction = lionActions.attack ? "attack" : "idle";
          setMessage("A lion is attacking — take to the air or escape!");
          if (playerHealth <= 0) {
            playerHealth = 100;
            carriedAnimals.forEach((animal, index) => { animal.userData.carried = false; animal.position.set(camp.position.x + (index - 1) * 1.15, .12, camp.position.z + 2); animal.rotation.z = Math.PI / 2; });
            carriedAnimals.length = 0; setCarriedCount(0);
            hunter.position.set(camp.position.x, 0, camp.position.z);
            vx = 0; vz = 0; throttle = 0; moveYaw = 0; yaw = 0;
            inputRef.current = { steer: 0, throttle: 0, sprint: false, fire: false, lift: 0, aimX: 0, aimY: 0, rest: false };
            flightMotion = { height: 0, verticalVelocity: 0, state: "grounded" };
            lion.position.set(-25, 0, -86); lionAttackCooldown = 2.5;
            setDeaths((count) => count + 1);
            setMessage("FIELD DOWN · Respawned at camp. Rest, regroup, then head out again.");
          }
        } else {
          desiredLionAction = lionActions.attack?.isRunning() ? "attack" : "idle";
        }
      } else {
        lionMode = playerEscapedVertically && lionDistance < 24 ? "watch" : "patrol";
        desiredLionAction = lionActions.idle ? "idle" : "walk";
        if (lionDistance > 30) {
          // Between encounters the lion patrols the waterhole perimeter, where
          // its scent and movement can disturb animals gathering to drink.
          const patrolAngle = now * .00013;
          const patrolX = waterhole.x + Math.cos(patrolAngle) * 23;
          const patrolZ = waterhole.z + Math.sin(patrolAngle) * 18;
          lion.position.x = damp(lion.position.x, patrolX, .08, dt);
          lion.position.z = damp(lion.position.z, patrolZ, .08, dt);
        }
      }
      if (desiredLionAction !== activeLionAction && lionActions[desiredLionAction]) {
        const next = lionActions[desiredLionAction];
        const current = lionActions[activeLionAction];
        next.reset().fadeIn(0.18).play();
        current?.fadeOut(0.18);
        activeLionAction = desiredLionAction;
      }
      lionMixer?.update(dt);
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
      // Wildlife state machine: graze/rest -> alert -> alarm/flee -> regroup.
      // Reactions are staggered by animal, while alarmed herd-mates cascade into flight.
      const shotNoise = now - lastShot < 900;
      const movingNoise = actualSpeed > 5.6;
      const alarmedHerds = new Set(herd.filter((animal) => animal.userData.state === "alarm" || animal.userData.state === "flee").map((animal) => animal.userData.herdId));
      herd.forEach((animal, i) => {
        const data = animal.userData;
        if (data.hunted) {
          if (data.carried) {
            const carryIndex = carriedAnimals.indexOf(animal);
            if (carryIndex >= 0) {
              const localOffset = new THREE.Vector3((carryIndex - 1) * .62, 1.08 + carryIndex * .18, .48).applyAxisAngle(new THREE.Vector3(0, 1, 0), hunter.rotation.y);
              animal.position.set(hunter.position.x + localOffset.x, hunter.position.y + localOffset.y, hunter.position.z + localOffset.z);
              animal.rotation.y = hunter.rotation.y;
              animal.rotation.z = Math.PI / 2;
            }
          } else {
            const hitElapsed = now - (data.hitStart as number);
            const hitOrigin = data.hitOrigin as THREE.Vector3;
            const hitDirection = data.hitDirection as THREE.Vector3;
            if (hitElapsed < 160) {
              const recoil = Math.sin(clamp(hitElapsed / 160, 0, 1) * Math.PI) * 0.22;
              animal.position.x = hitOrigin.x - hitDirection.x * recoil;
              animal.position.z = hitOrigin.z - hitDirection.z * recoil;
              animal.rotation.y = data.fallRotationY as number;
              animal.rotation.x = Math.sin(hitElapsed * 0.035) * 0.055;
              animal.rotation.z = (data.fallRotation as number) + Math.sin(hitElapsed * 0.04) * 0.035;
              animal.position.y = 0.035 + Math.sin(hitElapsed * 0.045) * 0.025;
            } else {
              const fallProgress = clamp((now - (data.fallStart as number)) / 820, 0, 1);
              const easedFall = fallProgress * fallProgress * (3 - 2 * fallProgress);
              const fallDirection = data.fallDirection as number;
              animal.rotation.z = (data.fallRotation as number) + fallDirection * (Math.PI / 2) * easedFall;
              animal.rotation.x = damp(animal.rotation.x, 0, 9, dt);
              animal.position.x = damp(animal.position.x, hitOrigin.x - hitDirection.x * 0.22, 8, dt);
              animal.position.z = damp(animal.position.z, hitOrigin.z - hitDirection.z * 0.22, 8, dt);
              animal.position.y = 0.025;
              if (fallProgress >= 1) {
                data.fallComplete = true;
                animal.rotation.z = (data.fallRotation as number) + fallDirection * Math.PI / 2;
              }
            }
          }
          return;
        }
        const species = data.species as HerdSpecies;
        const speedBySpecies: Record<HerdSpecies, number> = { impala: 9.2, zebra: 8.2, wildebeest: 7.1, kudu: 7.8, elephant: 4.1 };
        const detectionBySpecies: Record<HerdSpecies, number> = { impala: 28, zebra: 31, wildebeest: 26, kudu: 24, elephant: 34 };
        const distance = animal.position.distanceTo(hunter.position);
        data.waterNeed = Math.min(1, (data.waterNeed as number) + dt * .008);
        const herdAlarm = alarmedHerds.has(data.herdId);
        const noiseRadius = detectionBySpecies[species] + (movingNoise ? 12 : 0);
        const lionThreat = lionLoaded && animal.position.distanceTo(lion.position) < 12.5;
        const detected = (distance < noiseRadius && (distance < detectionBySpecies[species] || movingNoise || shotNoise)) || lionThreat;
        if ((data.state === "graze" || data.state === "rest") && data.waterNeed > .76 && !detected && !herdAlarm) {
          data.state = "waterApproach";
          data.stateTimer = 0;
        } else if ((data.state === "graze" || data.state === "rest") && (detected || herdAlarm)) {
          data.state = "alert";
          data.stateTimer = Math.max(.55, 1.35 + data.alertDelay);
          data.alertDelay = 0;
        } else if (data.state === "waterApproach") {
          if (detected || herdAlarm) {
            data.state = "alert"; data.stateTimer = .7 + data.alertDelay;
          } else {
            const targetX = waterhole.x + Math.cos(data.waterTargetAngle as number) * (waterhole.radius + 1.1);
            const targetZ = waterhole.z + Math.sin(data.waterTargetAngle as number) * (waterhole.radius + 1.1);
            const toWater = new THREE.Vector3(targetX - animal.position.x, 0, targetZ - animal.position.z);
            const remaining = toWater.length();
            if (remaining < .85) {
              data.state = "drink"; data.stateTimer = 4.5 + (i % 4) * 1.25;
              animal.rotation.y = Math.atan2(-Math.cos(data.waterTargetAngle as number), Math.sin(data.waterTargetAngle as number));
            } else {
              toWater.normalize(); animal.position.addScaledVector(toWater, dt * speedBySpecies[species] * .32);
              animal.rotation.y = damp(animal.rotation.y, Math.atan2(-toWater.x, -toWater.z), 4, dt);
            }
          }
        } else if (data.state === "drink") {
          if (detected || herdAlarm) { data.state = "alert"; data.stateTimer = .55 + data.alertDelay; }
          else {
            data.stateTimer -= dt;
            if (data.stateTimer <= 0) {
              data.waterNeed = .08; data.state = "graze"; data.stateTimer = 5 + (i % 4) * 1.1;
              data.waterTargetAngle = (data.waterTargetAngle as number) + Math.PI * (.72 + random() * .55);
            }
          }
        } else if (data.state === "alert") {
          data.stateTimer -= dt;
          if (detected || herdAlarm) {
            const look = hunter.position.clone().sub(animal.position).setY(0);
            animal.rotation.y = damp(animal.rotation.y, Math.atan2(-look.x, -look.z), 5, dt);
          }
          if (data.stateTimer <= 0) {
            data.state = "alarm";
            data.stateTimer = .42 + (i % 3) * .12;
          }
        } else if (data.state === "alarm") {
          data.stateTimer -= dt;
          if (data.stateTimer <= 0) {
            data.state = "flee";
            data.stateTimer = 3.8 + (i % 4) * .55;
            const away = animal.position.clone().sub(hunter.position).setY(0);
            if (away.lengthSq() < .01) away.set(Math.cos(data.phase), 0, Math.sin(data.phase));
            away.normalize();
            // A slight herd-centre bias keeps the group moving together without stacking.
            const cohesion = new THREE.Vector3(data.homeX - animal.position.x, 0, data.homeZ - animal.position.z).normalize();
            away.addScaledVector(cohesion, .18).normalize();
            data.fleeX = away.x;
            data.fleeZ = away.z;
          }
        } else if (data.state === "flee") {
          data.stateTimer -= dt;
          const direction = new THREE.Vector3(data.fleeX, 0, data.fleeZ);
          const speed = speedBySpecies[species] * (species === "elephant" ? 1 : 1 + Math.sin(now * .012 + data.phase) * .08);
          animal.position.addScaledVector(direction, speed * dt);
          animal.rotation.y = damp(animal.rotation.y, Math.atan2(-direction.x, -direction.z), 8, dt);
          if (data.stateTimer <= 0 && distance > detectionBySpecies[species] + 18) {
            data.state = "recover";
            data.stateTimer = 2.5 + (i % 3) * .5;
          } else if (distance < 7) {
            data.stateTimer = Math.max(data.stateTimer, 2.5);
          }
        } else if (data.state === "recover") {
          data.stateTimer -= dt;
          const home = new THREE.Vector3(data.homeX, 0, data.homeZ);
          const toHome = home.sub(animal.position).setY(0);
          if (toHome.length() > 1.2) {
            toHome.normalize();
            animal.position.addScaledVector(toHome, dt * speedBySpecies[species] * .38);
            animal.rotation.y = damp(animal.rotation.y, Math.atan2(-toHome.x, -toHome.z), 3, dt);
          }
          if (data.stateTimer <= 0 || animal.position.distanceTo(new THREE.Vector3(data.homeX, 0, data.homeZ)) < 1.5) {
            data.state = "graze";
            data.stateTimer = 4 + (i % 5) * 1.1;
          }
        } else {
          data.stateTimer -= dt;
          if (data.stateTimer <= 0) {
            data.state = data.state === "graze" ? "rest" : "graze";
            data.stateTimer = data.state === "rest" ? 2.2 + (i % 3) * .8 : 5 + (i % 4) * 1.2;
          }
          // Quiet, small local wandering makes each animal feel independently alive.
          if (data.state === "graze" && i % 3 === 0) {
            const wanderX = Math.sin(now * .00017 + data.phase) * .18;
            const wanderZ = Math.cos(now * .00015 + data.phase) * .14;
            animal.position.x += wanderX * dt;
            animal.position.z += wanderZ * dt;
          }
        }

        const parts = herdFallbacks[i]?.userData.parts as { legs: THREE.Group[]; head: THREE.Group; body: THREE.Mesh } | undefined;
        const moving = data.state === "flee" || data.state === "recover";
        const stride = moving ? (data.state === "flee" ? 1 : .42) : 0;
        if (!data.modelLoaded && parts) {
          parts.legs.forEach((leg, legIndex) => {
            const phase = now * (moving ? .012 : .002) + data.phase + (legIndex % 2) * Math.PI;
            leg.rotation.x = Math.sin(phase) * stride * .62;
          });
          const grazing = data.state === "graze" ? Math.max(0, Math.sin(now * .0018 + data.phase)) : data.state === "drink" ? .72 : 0;
          parts.head.rotation.x = damp(parts.head.rotation.x, grazing * .34 + (data.state === "alert" || data.state === "alarm" ? -.12 : 0), 4, dt);
          parts.body.position.y = damp(parts.body.position.y, (species === "elephant" ? 1.35 : .98) - (data.state === "rest" ? .08 : 0) + (moving ? Math.abs(Math.sin(now * .012 + data.phase)) * .08 : 0), 5, dt);
        }
        animal.position.y = moving && data.state === "flee" && species !== "elephant"
          ? Math.abs(Math.sin(now * .014 + data.phase)) * .16
          : damp(animal.position.y, 0, 5, dt);

        if (flightMotion.height < 1.2 && data.state !== "hunted") {
          const dx = animal.position.x - (data.trackLastX as number);
          const dz = animal.position.z - (data.trackLastZ as number);
          data.trackDistance = (data.trackDistance as number) + Math.hypot(dx, dz);
          data.trackLastX = animal.position.x;
          data.trackLastZ = animal.position.z;
          if ((data.trackDistance as number) >= (species === "elephant" ? 2.8 : 1.75)) {
            addTrackStamp(animal, animal.position.x, animal.position.z, Math.atan2(-dx, -dz));
            data.trackDistance = 0;
          }
        }
        (data.trackStamps as THREE.Group[] | undefined)?.forEach((stamp) => { stamp.visible = trackingModeRef.current; });
      });
      uiTimer += dt;
      if (uiTimer > .8) {
        setSpeed(Math.round(actualSpeed * 3.6));
        setFlightStatus(flightMotion.state.toUpperCase());
        setHealth(Math.round(playerHealth));
        if (trackingModeRef.current) {
          const nearest = herd.filter((animal) => !animal.userData.hunted)
            .map((animal) => ({ species: animal.userData.species as HerdSpecies, distance: animal.position.distanceTo(hunter.position) }))
            .sort((a, b) => a.distance - b.distance)[0];
          setTrackingHint(nearest ? `NEAREST HERD · ${nearest.species.toUpperCase()} · ${Math.round(nearest.distance)}M AWAY` : "NO FRESH TRACKS · KEEP EXPLORING");
        }
        uiTimer = 0;
      }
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
      .impala-hud span{padding:8px 11px;border-radius:6px;background:#18231ad9;border:1px solid #ffffff45;font-size:10px;font-weight:800;letter-spacing:.08em}.impala-hud button{padding:8px 11px;border-radius:6px;border:1px solid #ffffff70;background:#18231ad9;color:#fff;font-size:10px;font-weight:900;letter-spacing:.08em;pointer-events:auto}.impala-hud button.active{background:#c5ed7a;color:#17251b}.impala-message{position:absolute;top:56px;left:50%;transform:translateX(-50%);max-width:min(520px,calc(100% - 28px));padding:7px 11px;border-radius:6px;background:#18231ad9;border:1px solid #ffffff35;color:#f5f1df;font-size:10px;font-weight:700;text-align:center;pointer-events:none}
      .impala-track-hint{position:absolute;top:91px;left:50%;transform:translateX(-50%);max-width:calc(100% - 24px);padding:6px 10px;border-radius:5px;background:#18231ad9;color:#e7edcf;border:1px solid #ffffff35;font-size:9px;font-weight:900;letter-spacing:.08em;text-align:center;pointer-events:none}.impala-controls{position:absolute;left:14px;right:14px;bottom:max(14px,env(safe-area-inset-bottom));display:grid;grid-template-columns:minmax(76px,1fr) minmax(150px,250px) minmax(76px,1fr);align-items:end;justify-items:center;gap:10px;pointer-events:none}
      .impala-stick{flex:0 0 104px;width:104px;height:104px;border:1px solid #ffffff80;border-radius:50%;background:#18231a88;position:relative;touch-action:none;pointer-events:auto;box-shadow:inset 0 0 0 8px #ffffff12}
      .impala-stick:after{content:"";position:absolute;width:48px;height:48px;left:50%;top:50%;transform:translate(calc(-50% + var(--sx,0px)),calc(-50% + var(--sy,0px)));border-radius:50%;background:#d2e7a5;border:2px solid #fff;box-shadow:0 3px 12px #0008}
      .impala-stick-label{position:absolute;inset:auto 0 10px;text-align:center;color:#fff;font-size:8px;font-weight:900;letter-spacing:.1em}
      .impala-aim-stick{flex:0 0 96px;width:96px;height:96px;border:1px solid #ffffff80;border-radius:50%;background:#18231a88;position:relative;touch-action:none;pointer-events:auto;box-shadow:inset 0 0 0 8px #ffffff12}
      .impala-aim-stick:after{content:"";position:absolute;width:44px;height:44px;left:50%;top:50%;transform:translate(calc(-50% + var(--ax,0px)),calc(-50% + var(--ay,0px)));border-radius:50%;background:#e8c17b;border:2px solid #fff;box-shadow:0 3px 12px #0008}
      .impala-aim-label{position:absolute;inset:auto 0 10px;text-align:center;color:#fff;font-size:8px;font-weight:900;letter-spacing:.1em}
      .impala-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%;max-width:250px;min-width:0;align-items:stretch;gap:6px;pointer-events:auto}
      .impala-actions button{width:100%;min-width:0;min-height:38px;padding:7px 6px;line-height:1.15;white-space:normal;border:1px solid #ffffff90;border-radius:8px;background:#18231af2;color:white;font-size:9px;font-weight:900;letter-spacing:.045em;touch-action:none}
      .impala-actions button.active{background:#c5ed7a;color:#17251b}
      .impala-flight{display:contents}.impala-flight button{min-width:0}
      .impala-start{position:absolute;inset:0;display:grid;place-items:center;padding:20px;background:linear-gradient(180deg,#15251b38,#15251bdc)}
      .impala-start-card{width:min(440px,100%);padding:30px;border:1px solid #d4e2b655;border-radius:14px;background:#17251bf2;text-align:center;box-shadow:0 22px 70px #0006}
      .impala-kicker{font-size:10px;letter-spacing:.2em;color:#c2d99a;font-weight:900}
      .impala-start h1{font-size:clamp(32px,7vw,52px);line-height:1;margin:12px 0;letter-spacing:-.05em}
      .impala-start p{color:#e1e6d8;font-size:13px;line-height:1.65}
      .impala-start button{width:100%;min-height:54px;margin-top:14px;border:0;border-radius:8px;background:#c5ed7a;color:#17251b;font-weight:950;letter-spacing:.08em}
      @media(max-width:600px){.impala-message{top:48px;font-size:9px;max-width:calc(100% - 20px)}.impala-top{padding:9px 12px}.impala-stick{width:76px;height:76px;flex-basis:76px}.impala-aim-stick{width:76px;height:76px;flex-basis:76px}.impala-controls{left:8px;right:8px;grid-template-columns:minmax(70px,1fr) minmax(150px,220px) minmax(70px,1fr);gap:5px}.impala-actions{max-width:220px;gap:5px}.impala-actions button{font-size:8px;min-height:36px;padding:6px 4px}.impala-hud{inset:9px 9px auto}.impala-hud span{font-size:9px;padding:7px 8px}}
    `}</style>
    <header className="impala-top"><div className="impala-brand">KHOI KHOI <span>IMPALA HUNT · BOTSWANA BUSHVELD</span></div><div className="impala-stats">FIELD HUNT · THIRD-PERSON<br/>BOW · ARROW · SPRINT</div></header>
    <section className="impala-stage" aria-label="Three-dimensional Botswana bushveld environment">
      <div ref={mountRef} style={{ position: "absolute", inset: 0 }} />
      {started && <><div className="impala-hud"><span>MOVE / SPRINT · {speed} KM/H</span><span>{flightStatus} · VITALS {health}% · CAMP T{campTier} · HUNT {hunts} · DOWN {deaths}</span><button type="button" className={trackingMode ? "active" : ""} aria-pressed={trackingMode} onClick={() => { const next = !trackingMode; trackingModeRef.current = next; setTrackingMode(next); setMessage(next ? "TRACKING ACTIVE · Follow the hoofprints to find wildlife." : "TRACKING OFF · Explore and observe the bushveld."); setTrackingHint(next ? "FOLLOW THE PRINTS · LOOK FOR FRESHER TRACKS" : "TRACKS HIDDEN · SCAN THE BUSHVELD"); }}>TRACKS {trackingMode ? "ON" : "OFF"}</button></div><div className="impala-message" aria-live="polite">{message}</div>{trackingMode && <div className="impala-track-hint">{trackingHint}</div>}<div className="impala-controls">
        <div className="impala-stick" style={{ ["--sx" as string]: `${stick.x * 40}px`, ["--sy" as string]: `${stick.y * 40}px` } as React.CSSProperties} onPointerDown={beginStick} onPointerMove={updateStick} onPointerUp={endStick} onPointerCancel={endStick} aria-label="Movement joystick"><div className="impala-stick-label">MOVE / TURN</div></div>
        <div className="impala-actions"><button type="button" onPointerDown={() => { inputRef.current.rest = true; }} onPointerUp={() => { inputRef.current.rest = false; }} onPointerCancel={() => { inputRef.current.rest = false; }} onPointerLeave={() => { inputRef.current.rest = false; }}>HOLD TO REST · CAMP</button><button type="button" onClick={() => carryActionsRef.current.pickup()} disabled={carriedCount >= 3}>CARRY ANIMAL · {carriedCount}/3</button>{carriedCount > 0 && <button type="button" onClick={() => carryActionsRef.current.drop()}>DROP CARRIED · {carriedCount}</button>}<button type="button" onPointerDown={() => { inputRef.current.sprint = true; }} onPointerUp={() => { inputRef.current.sprint = false; }} onPointerCancel={() => { inputRef.current.sprint = false; }} onPointerLeave={() => { inputRef.current.sprint = false; }}>HOLD TO SPRINT</button><button type="button" onPointerDown={() => { inputRef.current.fire = true; }} onPointerUp={() => { inputRef.current.fire = false; }} onPointerCancel={() => { inputRef.current.fire = false; }} onPointerLeave={() => { inputRef.current.fire = false; }}>HOLD TO DRAW · RELEASE TO FIRE</button><div className="impala-flight" aria-label="Flight controls"><button type="button" onPointerDown={() => { inputRef.current.lift = 1; }} onPointerUp={() => { inputRef.current.lift = 0; }} onPointerCancel={() => { inputRef.current.lift = 0; }} onPointerLeave={() => { inputRef.current.lift = 0; }}>HOLD ↑ ASCEND</button><button type="button" onPointerDown={() => { inputRef.current.lift = -1; }} onPointerUp={() => { inputRef.current.lift = 0; }} onPointerCancel={() => { inputRef.current.lift = 0; }} onPointerLeave={() => { inputRef.current.lift = 0; }}>HOLD ↓ DESCEND</button></div></div><div className="impala-aim-stick" style={{ ["--ax" as string]: `${aimStick.x*40}px`, ["--ay" as string]: `${aimStick.y*40}px` } as React.CSSProperties} onPointerDown={beginAimStick} onPointerMove={updateAimStick} onPointerUp={endAimStick} onPointerCancel={endAimStick} aria-label="Aim joystick"><div className="impala-aim-label">AIM</div></div>
      </div></>}
      {!started && <div className="impala-start"><div className="impala-start-card"><div className="impala-kicker">THE RANGE IS OPEN</div><h1>IMPALA HUNT</h1><p>Explore a Botswana-inspired bushveld in a third-person field view. The movement system is adapted from GGL Space: steer, accelerate, ease off, and sprint when needed.</p><p style={{fontSize:10,opacity:.78}}>3D hunter: Grab3D Character Mixer · CC0 1.0. Impala model: Mint · CC0 1.0.</p><button type="button" onClick={() => { setStarted(true); setMessage("Left stick: move. Right stick: aim. Hold the bow button to draw; release to fire. Left stick moves, right stick aims. Hold Shift to sprint. W/A/S/D or arrows move; F fires."); }}>ENTER TO START</button></div></div>}
    </section>
  </main>;
}
