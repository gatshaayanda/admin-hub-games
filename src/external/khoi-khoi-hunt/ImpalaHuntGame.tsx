"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import { chooseWildlifeDetour, findWildlifePath, type NavigationPoint } from "./wildlife-navigation";
import { evaluateWildlifeAwareness } from "./wildlife-awareness";
import { getFlightBank, getFlightLegDrive, getFlightCycleRate, getFlightAnimationHoldSeconds, updateFlightMotion, type FlightMotion } from "./flight-state";
import { getSpearThrowPose, SPEAR_THROW_DURATION, SPEAR_THROW_RELEASE_AT } from "./spear-throw-state";
import { segmentSphereEntryT } from "./projectile-collision";
import { generateVillageTasks, getVillageTaskActionLabel, type VillageTask } from "./village-eco-monitor";
import { LION_CARCASS_LIFETIME_MS, LION_MAX_HEALTH, getCarcassDecayProgress, getLegacyCarcassStartedAt } from "./predator-lifecycle";
import { addCareerReward, EMPTY_HUNTER_CAREER, getEcosystemReading, readHunterCareer, type HunterCareerRecord } from "./wildlife-ecosystem";
import { sampleKhoiTerrainHeight } from "./terrain";
import { getOceanDepthBand, isInsideOcean, OCEAN_EAST, OCEAN_SHORE_Z, OCEAN_SOUTH, OCEAN_WEST, sampleOceanDepth, sampleOceanSurfaceY, updateOceanSwimState, type OceanSwimState } from "./ocean-world";
import { createKhoiTerrainChunkSet, updateKhoiTerrainChunkSet, disposeKhoiTerrainChunkSet } from "./terrain-chunks";

type InputState = { steer: number; throttle: number; sprint: boolean; fire: boolean; lift: number; aimX: number; aimY: number };
type TouchOrigin = { x: number; y: number; pointerId: number };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
// Three separated den sites follow prey habitat while staying clear of inhabited space; all three now host independent territory lions.
const LION_DENS = [
  { id: 1, label: "EASTERN DEN", x: 130, z: -170 },
  { id: 2, label: "WESTERN DEN", x: -150, z: -260 },
  { id: 3, label: "SOUTHERN DEN", x: 115, z: -335 },
] as const;
const damp = (current: number, target: number, rate: number, dt: number) => current + (target - current) * (1 - Math.exp(-rate * dt));
// The clipped player marker points north at zero rotation; convert the hunter's local -Z forward vector to the north-up map bearing without a 180-degree flip.
const getWorldMapFacingAngle = (forwardX: number, forwardZ: number) => Math.atan2(forwardX, -forwardZ);
const ASSET_URLS = {
  // Grab3D CC0 environment basket supplied for Khoi Khoi Impala Hunt.
  baobab: "/assets/khoi-khoi-hunt/environment/baobab-tree/baobab-tree.glb",
  firewoodPile: "/assets/khoi-khoi-hunt/environment/firewood-pile/firewood-pile.glb",
  miningNode: "/assets/khoi-khoi-hunt/environment/mining-node-stone/mining-node-stone.glb",
  deadTree: "/assets/khoi-khoi-hunt/environment/dead-tree/dead-tree.glb",
  villageWell: "/assets/khoi-khoi-hunt/environment/village-well/village-well.glb",
  craftingTable: "/assets/khoi-khoi-hunt/environment/crafting-table/crafting-table.glb",
  boulderRockSet: "/assets/khoi-khoi-hunt/environment/boulder-rock-set/boulder-rock-set.glb",
  woodLogBundle: "/assets/khoi-khoi-hunt/environment/wood-log-bundle/wood-log-bundle.glb",
  strawHut: "/assets/khoi-khoi-hunt/environment/straw-hut/straw-hut.glb",
  treeBranch: "/assets/khoi-khoi-hunt/environment/tree-branch/tree-branch.glb",
  woodenFence: "/assets/khoi-khoi-hunt/environment/wooden-fence/wooden-fence.glb",
  campfire: "/assets/khoi-khoi-hunt/environment/campfire/campfire.glb",
  crater: "https://dl.dropboxusercontent.com/scl/fi/wwj1pzqh2ta0tg64k9pf9/crater.glb?rlkey=4nlpsdctdm3f16u3jo9nmcbyj&dl=0",
  porcupine: "https://dl.dropboxusercontent.com/scl/fi/yxudb10sntuydbuie0f3u/crested-porcupine-rigged.glb?rlkey=3quzi74wh4gxnib5ok8x3kf8p&dl=0",
  clover: "https://dl.dropboxusercontent.com/scl/fi/v0z05bg69djy3w44s83e0/clover-patch.glb?rlkey=u8n800vsrtvv1jvgslkk2xybd&dl=0",
  tumbleweed: "https://dl.dropboxusercontent.com/scl/fi/ffsjzo016v05f42ssukti/tumbleweed.glb?rlkey=8eg7jps7r8rg7fkpa8fo09e77&dl=0",
  puddle: "https://dl.dropboxusercontent.com/scl/fi/mxuhhrmur19770et9pzqa/puddle.glb?rlkey=a0th2a223xa80esqhfsvkb3wo&dl=0",
  rockArch: "https://dl.dropboxusercontent.com/scl/fi/8ubfa70d1klyj0jsyce2l/desert-rock-arch.glb?rlkey=e09aa9hlmz828yvesj9de5xga&dl=0",
  // Locally bundled, rigged CC BY 4.0 wildlife. Small files are precached by the PWA.
  animatedLion: "/assets/khoi-khoi-hunt/wildlife/lion.glb",
  animatedImpala: "/assets/khoi-khoi-hunt/wildlife/impala.glb",
  animatedZebra: "/assets/khoi-khoi-hunt/wildlife/zebra.glb",
  animatedGiraffe: "/assets/khoi-khoi-hunt/wildlife/giraffe.glb",
  animatedRhino: "/assets/khoi-khoi-hunt/wildlife/rhino.glb",
  animatedWildebeest: "/assets/khoi-khoi-hunt/wildlife/wildebeest.glb",
  beachSegment: "/assets/khoi-khoi-hunt/environment/beach-segment/beach-segment.glb",
  oceanWaveTile: "/assets/khoi-khoi-hunt/environment/ocean-wave-tile/ocean-wave-tile.glb",
  sandDune: "/assets/khoi-khoi-hunt/environment/sand-dune/sand-dune.glb",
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
type HerdSpecies = "impala" | "zebra" | "wildebeest" | "kudu" | "elephant" | "rhino" | "giraffe";

function makeHerdAnimal(species: HerdSpecies, seed: number) {
  const root = new THREE.Group();
  const coatColors: Record<HerdSpecies, string> = {
    impala: seed % 2 ? "#a9784c" : "#bd8958",
    zebra: "#eee8d8",
    wildebeest: "#65503a",
    kudu: "#a98761",
    elephant: "#77776d",
    rhino: "#85847b",
    giraffe: "#c99b3d",
  };
  const coat = new THREE.MeshStandardMaterial({ color: coatColors[species], roughness: 1 });
  const dark = new THREE.MeshStandardMaterial({ color: species === "zebra" ? "#282723" : "#44362a", roughness: 1 });
  const cream = new THREE.MeshStandardMaterial({ color: "#e8d8b9", roughness: 1 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(species === "elephant" ? .58 : species === "rhino" ? .46 : .34, species === "elephant" ? .72 : species === "rhino" ? .64 : .72, 5, 10), coat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, species === "elephant" ? 1.35 : species === "rhino" ? 1.08 : .98, 0);
  body.scale.set(1, 1, species === "elephant" ? 1.1 : species === "rhino" ? 1.12 : 1);
  body.castShadow = true; root.add(body);

  const head = new THREE.Group();
  head.position.set(0, species === "elephant" ? 1.8 : species === "rhino" ? 1.42 : species === "giraffe" ? 2.1 : 1.28, -.55);
  root.add(head);
  const headMesh = new THREE.Mesh(
    new THREE.SphereGeometry(species === "elephant" ? .36 : species === "rhino" ? .25 : .17, 12, 9),
    coat,
  );
  headMesh.scale.set(species === "elephant" ? 1.05 : species === "rhino" ? 1.08 : .82, 1, species === "elephant" ? 1.12 : species === "rhino" ? 1.35 : 1.3);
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
      const hornCurve = new (THREE as any).CatmullRomCurve3([
        new THREE.Vector3(side * .1, .12, 0), new THREE.Vector3(side * .18, .38, .02),
        new THREE.Vector3(side * .12, .56, -.02), new THREE.Vector3(side * .28, .73, -.04),
      ]);
      const horn = new THREE.Mesh(new (THREE as any).TubeGeometry(hornCurve, 18, .025, 6, false), dark);
      head.add(horn);
    }
  } else if (species === "elephant") {
    // Tusks stay fixed to the skull; ears and trunk are articulated below.
    for (const side of [-1, 1]) {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(.055, .36, 7), cream);
      tusk.position.set(side * .22, -.08, -.38); tusk.rotation.x = -Math.PI * .35; head.add(tusk);
    }
  } else if (species === "rhino") {
    const frontHorn = new THREE.Mesh(new THREE.ConeGeometry(.105, .42, 7), cream);
    frontHorn.position.set(0, .12, -.37); frontHorn.rotation.x = -Math.PI / 2; head.add(frontHorn);
    const rearHorn = new THREE.Mesh(new THREE.ConeGeometry(.065, .22, 7), cream);
    rearHorn.position.set(0, .1, -.18); rearHorn.rotation.x = -Math.PI / 2; head.add(rearHorn);
  } else if (species === "giraffe") {
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(.105, .19, 1.35, 8), coat);
    neck.position.set(0, 1.62, -.43); neck.rotation.x = -.12; neck.castShadow = true; root.add(neck);
    const ossiconeMat = new THREE.MeshStandardMaterial({ color: "#6b482b", roughness: 1 });
    for (const side of [-1, 1]) {
      const ossicone = new THREE.Mesh(new THREE.CylinderGeometry(.035, .05, .22, 6), ossiconeMat);
      ossicone.position.set(side * .075, 2.31, -.57); root.add(ossicone);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(.055, 7, 5), ossiconeMat);
      tip.position.set(side * .075, 2.43, -.57); root.add(tip);
    }
    const ear = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), coat);
    ear.position.set(.19, .04, .02); ear.scale.set(1.5, .45, .7); head.add(ear);
    const otherEar = ear.clone(); otherEar.position.x = -.19; head.add(otherEar);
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
  const legScale = species === "elephant" ? 1.35 : species === "rhino" ? 1.12 : species === "giraffe" ? 1.35 : 1;
  // Elephant and kudu use two articulated sections per leg. The knee/ankle
  // hierarchy gives the procedural meshes real joint motion instead of four
  // rigid cylinders swinging like paddles.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const pivot = new THREE.Group();
    const isElephant = species === "elephant";
    const isKudu = species === "kudu";
    const hipY = isElephant ? 1.0 : species === "rhino" ? .78 : .7;
    pivot.position.set(x * (isElephant ? .38 : species === "rhino" ? .3 : isKudu ? .19 : .2), hipY, z * (isElephant ? .34 : isKudu ? .31 : .34));
    if (isElephant || isKudu) {
      const upperLength = isElephant ? .48 : .39;
      const lowerLength = isElephant ? .43 : .38;
      const upperRadius = isElephant ? .145 : .058;
      const lowerRadius = isElephant ? .13 : .043;
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(upperRadius, upperLength * .48, 4, 7), legMaterial);
      upper.position.y = -upperLength * .36;
      upper.castShadow = true;
      pivot.add(upper);
      const knee = new THREE.Group();
      knee.position.y = -upperLength * .72;
      pivot.add(knee);
      const lower = new THREE.Mesh(new THREE.CapsuleGeometry(lowerRadius, lowerLength * .48, 4, 7), legMaterial);
      lower.position.y = -lowerLength * .36;
      lower.castShadow = true;
      knee.add(lower);
      const foot = new THREE.Mesh(
        isElephant ? new THREE.SphereGeometry(.19, 10, 8) : new THREE.CylinderGeometry(.075, .09, .13, 6),
        isElephant ? coat : dark,
      );
      foot.scale.set(isElephant ? 1.05 : 1, isElephant ? .62 : 1, isElephant ? 1.22 : 1.45);
      foot.position.set(0, -lowerLength + (isElephant ? .035 : .02), isElephant ? -.025 : -.045);
      foot.castShadow = true;
      knee.add(foot);
      pivot.userData.knee = knee;
      pivot.userData.foot = foot;
      // Diagonal pairs alternate weight, producing a stable four-beat elephant
      // walk and a quicker springing kudu gait.
      pivot.userData.phaseOffset = x * z < 0 ? 0 : Math.PI;
    } else {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(species === "rhino" ? .09 : species === "giraffe" ? .035 : .045, species === "rhino" ? .11 : species === "giraffe" ? .05 : .055, .68 * legScale, 7),
        legMaterial,
      );
      leg.position.y = -.32 * legScale; leg.castShadow = true; pivot.add(leg);
    }
    root.add(pivot); legs.push(pivot);
  }

  const ears: THREE.Group[] = [];
  let trunk: THREE.Group | null = null;
  let tail: THREE.Group | null = null;
  if (species === "elephant") {
    for (const side of [-1, 1]) {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * .31, .08, -.08);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(.34, 12, 9), coat);
      ear.scale.set(.18, 1, .82);
      ear.castShadow = true;
      earPivot.add(ear);
      head.add(earPivot);
      ears.push(earPivot);
    }
    // A two-link trunk swings independently from the head and responds to gait.
    trunk = new THREE.Group();
    trunk.position.set(0, -.12, -.35);
    head.add(trunk);
    const trunkUpper = new THREE.Mesh(new THREE.CapsuleGeometry(.105, .34, 5, 8), coat);
    trunkUpper.position.set(0, -.2, -.035);
    trunkUpper.rotation.x = -.12;
    trunkUpper.castShadow = true;
    trunk.add(trunkUpper);
    const trunkTip = new THREE.Group();
    trunkTip.position.set(0, -.39, -.09);
    trunk.add(trunkTip);
    const trunkLower = new THREE.Mesh(new THREE.CapsuleGeometry(.085, .3, 5, 8), coat);
    trunkLower.position.set(0, -.17, -.025);
    trunkLower.rotation.x = -.2;
    trunkLower.castShadow = true;
    trunkTip.add(trunkLower);
    trunk.userData.tip = trunkTip;
  } else if (species === "kudu") {
    for (const side of [-1, 1]) {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * .23, .08, -.06);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(.075, .34, 7), coat);
      ear.position.y = .13;
      ear.rotation.z = side * -.12;
      earPivot.add(ear);
      head.add(earPivot);
      ears.push(earPivot);
    }
  }
  if (species === "elephant" || species === "kudu") {
    tail = new THREE.Group();
    tail.position.set(0, species === "elephant" ? 1.55 : 1.12, .62);
    root.add(tail);
    const tailStem = new THREE.Mesh(new THREE.CapsuleGeometry(species === "elephant" ? .045 : .025, species === "elephant" ? .34 : .28, 4, 6), coat);
    tailStem.position.set(0, -.18, .08);
    tailStem.rotation.x = -.28;
    tail.add(tailStem);
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(species === "elephant" ? .075 : .06, .2, 6), dark);
    tuft.position.set(0, -.39, .12);
    tuft.rotation.x = Math.PI;
    tail.add(tuft);
  }
  root.userData.parts = { legs, head, body, ears, trunk, tail, baseBodyY: body.position.y };
  return root;
}

function makeImpala(seed: number) {
  return makeHerdAnimal("impala", seed);
}

export default function ImpalaHuntGame() {
  const mountRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<InputState>({ steer: 0, throttle: 0, sprint: false, fire: false, lift: 0, aimX: 0, aimY: 0 });
  const touchOriginRef = useRef<TouchOrigin | null>(null);
  const [started, setStarted] = useState(false);
  const [deathGameOver, setDeathGameOver] = useState(false);
  const [recordsOpen, setRecordsOpen] = useState(false);
  const [highScores, setHighScores] = useState<Array<{ hunter: string; score: number; lionTrophies: number; carcassesDelivered: number; animalsHunted: number; archivedAt: string }>>([]);
  const startedRef = useRef(false);
  const [hunterName, setHunterName] = useState(() => {
    try { return typeof window !== "undefined" ? (window.localStorage.getItem("khoi-hunt-player-name") || "Hunter").slice(0, 18) : "Hunter"; }
    catch { return "Hunter"; }
  });
  const [speed, setSpeed] = useState(0);
  const [message, setMessage] = useState("Move quietly through the bushveld and observe the herd.");
  const [stick, setStick] = useState({ x: 0, y: 0 });
  const [flightStatus, setFlightStatus] = useState("GROUNDED");
  const [health, setHealth] = useState(100);
  const [hunts, setHunts] = useState(() => { try { if (typeof window !== "undefined") { const record = JSON.parse(window.localStorage.getItem("khoi-hunt-camp-progress") || "{}"); return Number.isFinite(record.hunts) ? Math.max(0, Math.floor(record.hunts)) : 0; } } catch { /* start fresh */ } return 0; });
  const [deaths, setDeaths] = useState(() => { try { if (typeof window !== "undefined") { const record = JSON.parse(window.localStorage.getItem("khoi-hunt-camp-progress") || "{}"); return Number.isFinite(record.deaths) ? Math.max(0, Math.floor(record.deaths)) : 0; } } catch { /* start fresh */ } return 0; });
  const [hasSavedGame, setHasSavedGame] = useState(() => {
    try {
      if (typeof window === "undefined") return false;
      const record = JSON.parse(window.localStorage.getItem("khoi-hunt-camp-progress") || "{}");
      return (Number.isFinite(record.hunts) && record.hunts > 0) || (Number.isFinite(record.deaths) && record.deaths > 0);
    } catch { return false; }
  });
  const [trackingMode, setTrackingMode] = useState(false);
  const [trackingMapOpen, setTrackingMapOpen] = useState(false);
  const [worldMapOpen, setWorldMapOpen] = useState(false);
  const teleportToRef = useRef<((destination: "coast" | "camp") => void) | null>(null);
  const [worldMapPlayer, setWorldMapPlayer] = useState({ x: 0, z: 0, forwardX: 0, forwardZ: -1, moveX: 0, moveZ: 0 });
  const [worldMapLions, setWorldMapLions] = useState(() => LION_DENS.map((den) => ({ id: den.id, x: den.x, z: den.z, dead: false })));
  const [villageBoardOpen, setVillageBoardOpen] = useState(false);
  const [hudExpanded, setHudExpanded] = useState(false);
  const [ecoTasks, setEcoTasks] = useState<VillageTask[]>([]);
  const [ecoReading, setEcoReading] = useState(() => getEcosystemReading(55, 3));
  const gameOverRef = useRef(false);
  const extinctionArchivedRef = useRef(false);
  const [careerStats, setCareerStats] = useState<HunterCareerRecord>(() => {
    try { return readHunterCareer(typeof window === "undefined" ? null : window.localStorage.getItem("khoi-hunt-career-record")); }
    catch { return { ...EMPTY_HUNTER_CAREER }; }
  });
  const lastEcoTaskSignatureRef = useRef("");
  const [trackingMapTarget, setTrackingMapTarget] = useState({ dx: 0, dz: 0, species: "", distance: 0 });
  const [nearbyInteraction, setNearbyInteraction] = useState<"dropoff" | "sticks" | "rocks" | "craft" | null>(null);
  const [spearCount, setSpearCount] = useState(() => {
    try {
      if (typeof window === "undefined") return 12;
      const record = JSON.parse(window.localStorage.getItem("khoi-hunt-camp-progress") || "{}");
      return Number.isFinite(record.spears) ? Math.max(0, Math.min(12, Math.floor(record.spears))) : 12;
    } catch { return 12; }
  });
  const [villageResources, setVillageResources] = useState(() => {
    try {
      if (typeof window === "undefined") return 0;
      const value = Number(window.localStorage.getItem("khoi-hunt-village-resources") || 0);
      return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
    } catch { return 0; }
  });
  const [carriedCount, setCarriedCount] = useState(0);
  const [carriedSticks, setCarriedSticks] = useState(() => { try { const record = JSON.parse(window.localStorage.getItem("khoi-hunt-camp-progress") || "{}"); return Number.isFinite(record.sticks) ? Math.max(0, Math.min(5, Math.floor(record.sticks))) : 0; } catch { return 0; } });
  const [carriedRocks, setCarriedRocks] = useState(() => { try { const record = JSON.parse(window.localStorage.getItem("khoi-hunt-camp-progress") || "{}"); return Number.isFinite(record.rocks) ? Math.max(0, Math.min(5, Math.floor(record.rocks))) : 0; } catch { return 0; } });
  const [villageSticks, setVillageSticks] = useState(() => { try { const n = Number(window.localStorage.getItem("khoi-hunt-village-sticks") || 0); return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0; } catch { return 0; } });
  const [villageRocks, setVillageRocks] = useState(() => { try { const n = Number(window.localStorage.getItem("khoi-hunt-village-rocks") || 0); return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0; } catch { return 0; } });
  const resourceCarryRef = useRef({ sticks: carriedSticks, rocks: carriedRocks });
  const spearCountRef = useRef(spearCount);
  const interactionRequestRef = useRef(false);
  const nearbyInteractionRef = useRef<"dropoff" | "sticks" | "rocks" | "craft" | null>(null);

  useEffect(() => {
    if (!started) return;
    window.dispatchEvent(new CustomEvent("khoi-hunt-status-update", { detail: { health, spears: spearCount } }));
  }, [started, health, spearCount]);

  const campTier = Math.min(3, Math.floor(hunts / 3));
  const [trackingHint, setTrackingHint] = useState("TRACKS HIDDEN · SCAN THE BUSHVELD");
  const trackingModeRef = useRef(false);

  useEffect(() => {
    gameOverRef.current = ecoReading.gameOver || deathGameOver;
    if (!ecoReading.gameOver || extinctionArchivedRef.current) return;
    extinctionArchivedRef.current = true;
    const entry = {
      archivedAt: new Date().toISOString(),
      reason: "wildlife-extinction",
      hunter: hunterName.trim().slice(0, 18) || "Hunter",
      hunts, deaths,
      livingPrey: ecoReading.livingPrey,
      career: careerStats,
    };
    try {
      const previous = JSON.parse(window.localStorage.getItem("khoi-hunt-extinction-archive") || "[]");
      const archives = Array.isArray(previous) ? previous : [];
      archives.push(entry);
      window.localStorage.setItem("khoi-hunt-extinction-archive", JSON.stringify(archives.slice(-25)));
    } catch { /* the visible game-over state remains even if storage is unavailable */ }
  }, [ecoReading.gameOver, ecoReading.livingPrey, careerStats, hunterName, hunts, deaths, deathGameOver]);

  useEffect(() => {
    spearCountRef.current = spearCount;
    try { window.localStorage.setItem("khoi-hunt-camp-progress", JSON.stringify({ hunts, deaths, spears: spearCount, sticks: carriedSticks, rocks: carriedRocks })); } catch { /* session progress still works */ }
  }, [hunts, deaths, spearCount, carriedSticks, carriedRocks]);
  useEffect(() => {
    const visibleName = hunterName.trim().slice(0, 18) || "Hunter";
    try { window.localStorage.setItem("khoi-hunt-player-name", visibleName); } catch { /* name remains available for this session */ }
    window.dispatchEvent(new CustomEvent("khoi-hunt-name-update", { detail: visibleName }));
  }, [hunterName]);

  useEffect(() => {
    if (!message) return;
    const timeout = window.setTimeout(() => setMessage(""), 3500);
    return () => window.clearTimeout(timeout);
  }, [message]);

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;
    const isTouchDevice = window.matchMedia?.("(pointer: coarse)").matches ?? window.innerWidth < 800;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !isTouchDevice, alpha: false, powerPreference: "high-performance" });
    } catch {
      host.dataset.webgl = "unavailable";
      return;
    }
    // Lower the raster workload on handhelds and keep a modest cap on desktop.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouchDevice ? 1.0 : 1.25));
    // Keep the phone's original responsive 60 Hz feel; do not impose an
    // artificial 30 FPS ceiling that makes controls and locomotion look choppy.
    const targetFrameMs = 1000 / 60;
    let lastPresentedFrame = 0;
    let diagnosticAt = 0, lastSceneScanAt = 0;
    let updateCostMs = 0, renderCostMs = 0, droppedSimulationMs = 0;
    let wildlifeStepCostMs = 0, pathSearchCount = 0, pathSearchTotalMs = 0, pathSearchMaxMs = 0;
    let contextLost = false;
    let longTaskCount = 0, longTaskTotalMs = 0, longTaskMaxMs = 0;
    let longTaskObserver: PerformanceObserver | null = null;
    const frameSamples: number[] = [];
    const recentRuntimeErrors: string[] = [];
    const assetStates = new Map<string, {
      status: "loading" | "loaded" | "failed";
      startedAt: number;
      durationMs?: number;
      meshCount?: number;
      triangleCount?: number;
      textureCount?: number;
    }>();
    let latestDiagnosticText = "";
    let sceneObjectStats = { objects: 0, meshes: 0, instanced: 0, skinned: 0, lights: 0 };
    const recordRuntimeError = (message: string) => {
      recentRuntimeErrors.unshift(new Date().toLocaleTimeString() + " · " + message.slice(0, 220));
      if (recentRuntimeErrors.length > 12) recentRuntimeErrors.length = 12;
    };
    const onWindowError = (event: ErrorEvent) => recordRuntimeError("JS ERROR · " + (event.message || "unknown") + (event.filename ? " · " + event.filename.split("/").pop() + ":" + event.lineno : ""));
    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason instanceof Error ? event.reason.message : String(event.reason ?? "unknown rejection");
      recordRuntimeError("UNHANDLED PROMISE · " + reason);
    };
    const originalConsoleError = console.error.bind(console);
    const wrappedConsoleError = (...args: any[]) => {
      recordRuntimeError("CONSOLE ERROR · " + args.map((value) => value instanceof Error ? value.message : String(value)).join(" "));
      originalConsoleError(...args);
    };
    console.error = wrappedConsoleError;
    window.addEventListener("error", onWindowError);
    window.addEventListener("unhandledrejection", onUnhandledRejection);
    try {
      if (typeof PerformanceObserver !== "undefined" && (PerformanceObserver as any).supportedEntryTypes?.includes("longtask")) {
        longTaskObserver = new PerformanceObserver((list) => {
          list.getEntries().forEach((entry) => {
            longTaskCount++;
            longTaskTotalMs += entry.duration;
            longTaskMaxMs = Math.max(longTaskMaxMs, entry.duration);
          });
        });
        longTaskObserver.observe({ entryTypes: ["longtask"] });
      }
    } catch {
      // The Long Tasks API is optional; the frame/update timers still work without it.
    }

    // Touch-accessible diagnostics stay inside the game; desktop developer tools are not required.
    const diagnosticsRoot = document.createElement("div");
    diagnosticsRoot.style.cssText = "position:absolute;z-index:40;right:8px;top:50%;transform:translateY(-50%);max-width:calc(100% - 16px);font:10px/1.4 ui-monospace,monospace;color:#edf4df;pointer-events:auto";
    const diagnosticsToggle = document.createElement("button");
    diagnosticsToggle.type = "button";
    diagnosticsToggle.textContent = "PERF · measuring";
    diagnosticsToggle.setAttribute("aria-expanded", "false");
    diagnosticsToggle.style.cssText = "min-height:30px;padding:6px 9px;border:1px solid #d9e8bb99;border-radius:7px;background:#15251bee;color:#eff6e2;font:900 10px ui-monospace,monospace;box-shadow:0 2px 10px #0005;touch-action:manipulation";
    const diagnosticsPanel = document.createElement("section");
    diagnosticsPanel.hidden = true;
    diagnosticsPanel.style.cssText = "position:absolute;top:calc(100% + 6px);right:0;box-sizing:border-box;width:min(370px,calc(100vw - 16px));max-height:48vh;overflow:auto;margin-top:6px;padding:9px;border:1px solid #d9e8bb99;border-radius:8px;background:#101a16f5;box-shadow:0 8px 28px #0009";
    const diagnosticsHeading = document.createElement("div");
    diagnosticsHeading.textContent = "KHOI KHOI HUNT · LIVE DEVICE REPORT";
    diagnosticsHeading.style.cssText = "font-weight:900;letter-spacing:.04em;margin-bottom:6px;color:#d9efa9";
    const diagnosticsReport = document.createElement("pre");
    diagnosticsReport.style.cssText = "margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:10px/1.45 ui-monospace,monospace;color:#edf4df";
    const diagnosticsActions = document.createElement("div");
    diagnosticsActions.style.cssText = "display:flex;gap:6px;margin-top:8px";
    const diagnosticsCopy = document.createElement("button");
    diagnosticsCopy.type = "button";
    diagnosticsCopy.textContent = "COPY REPORT";
    diagnosticsCopy.style.cssText = "min-height:34px;padding:6px 10px;border:1px solid #d9e8bb77;border-radius:6px;background:#c5ed7a;color:#17251b;font:900 10px ui-monospace,monospace;touch-action:manipulation";
    const diagnosticsClose = document.createElement("button");
    diagnosticsClose.type = "button";
    diagnosticsClose.textContent = "CLOSE";
    diagnosticsClose.style.cssText = "min-height:34px;padding:6px 10px;border:1px solid #ffffff55;border-radius:6px;background:#26352e;color:#fff;font:900 10px ui-monospace,monospace;touch-action:manipulation";
    diagnosticsActions.append(diagnosticsCopy, diagnosticsClose);
    diagnosticsPanel.append(diagnosticsHeading, diagnosticsReport, diagnosticsActions);
    diagnosticsRoot.append(diagnosticsToggle, diagnosticsPanel);
    const diagnosticsHeader = host.closest(".impala-game")?.querySelector(".impala-top") || host;
    diagnosticsHeader.appendChild(diagnosticsRoot);
    const sampleWebGLErrorOnDemand = () => {
      const glError = renderer.getContext().getError();
      if (glError !== 0) recordRuntimeError("WEBGL ERROR · code 0x" + glError.toString(16));
    };
    diagnosticsToggle.addEventListener("click", () => {
      diagnosticsPanel.hidden = !diagnosticsPanel.hidden;
      diagnosticsToggle.setAttribute("aria-expanded", String(!diagnosticsPanel.hidden));
      if (!diagnosticsPanel.hidden) sampleWebGLErrorOnDemand();
    });
    diagnosticsClose.addEventListener("click", () => {
      diagnosticsPanel.hidden = true;
      diagnosticsToggle.setAttribute("aria-expanded", "false");
    });
    diagnosticsCopy.addEventListener("click", () => {
      sampleWebGLErrorOnDemand();
      const textToCopy = latestDiagnosticText || diagnosticsReport.textContent || "No diagnostics captured yet.";
      if (!navigator.clipboard?.writeText) {
        diagnosticsCopy.textContent = "COPY NOT AVAILABLE";
        return;
      }
      void navigator.clipboard.writeText(textToCopy).then(() => {
        diagnosticsCopy.textContent = "COPIED";
      }).catch(() => {
        diagnosticsCopy.textContent = "COPY BLOCKED";
        recordRuntimeError("Clipboard permission denied while copying diagnostics.");
      });
    });
    renderer.setSize(host.clientWidth || 900, host.clientHeight || 560);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    // Shadow maps add another scene render pass; keep them off on touch devices.
    renderer.shadowMap.enabled = !isTouchDevice;
    renderer.shadowMap.type = (THREE as any).PCFShadowMap;
    renderer.domElement.setAttribute("aria-label", "Three-dimensional Botswana bushveld with a third-person hunter camera");
    renderer.domElement.addEventListener("webglcontextlost", (event: Event) => {
      event.preventDefault();
      contextLost = true;
      recordRuntimeError("WEBGL CONTEXT LOST · browser/GPU reset the game renderer.");
    });
    renderer.domElement.addEventListener("webglcontextrestored", () => {
      contextLost = false;
      recordRuntimeError("WEBGL CONTEXT RESTORED · reload if the scene remains incomplete.");
    });
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const skyDay = new THREE.Color("#b9d0d0");
    const skyDusk = new THREE.Color("#d58b68");
    const skyNight = new THREE.Color("#101a30");
    const fogDay = new THREE.Color("#c5c5a1");
    const fogNight = new THREE.Color("#18243a");
    const sunNightColor = new THREE.Color("#a9bfdc");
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
    sun.position.set(-35, 65, -24); sun.castShadow = !isTouchDevice; sun.shadow.mapSize.set(512, 512); scene.add(sun);
    // A compact day cycle and weather loop shift the whole scene's lighting,
    // sky, fog, and rainfall together. Day lasts about two minutes per cycle.
    const dayCycleSeconds = 240;
    const weatherCycleSeconds = 300;
    // A low-poly cloud deck follows the existing weather cycle. Instancing keeps
    // the horizon populated without creating dozens of independent draw calls.
    const cloudGeometry = new THREE.SphereGeometry(1, 9, 6);
    const cloudMaterial = new THREE.MeshBasicMaterial({ color: "#f0eee4", transparent: true, opacity: .28, depthWrite: false });
    const cloudDeck = new (THREE as any).InstancedMesh(cloudGeometry, cloudMaterial, isTouchDevice ? 18 : 30);
    const cloudTransform = new THREE.Object3D();
    for (let i = 0; i < cloudDeck.count; i++) {
      const angle = i * 2.39996, radius = 42 + (i % 5) * 15;
      cloudTransform.position.set(Math.cos(angle) * radius, 29 + (i % 4) * 2.2, Math.sin(angle) * radius - 125);
      cloudTransform.scale.set(9 + (i % 4) * 2.5, 2.2 + (i % 3) * .7, 5 + (i % 5) * 1.5);
      cloudTransform.updateMatrix(); cloudDeck.setMatrixAt(i, cloudTransform.matrix);
    }
    cloudDeck.instanceMatrix.needsUpdate = true;
    cloudDeck.computeBoundingSphere();
    scene.add(cloudDeck);

    const rainCount = isTouchDevice ? 72 : 144;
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
    let nextLightning = 18 + Math.random() * 24;
    let weatherClock = 0;

    type WorldCollider = { x: number; z: number; radius: number; radiusX: number; radiusZ: number; minY: number; maxY: number };
    type ProjectileBlocker = { x: number; z: number; radius: number; radiusX: number; radiusZ: number; minY: number; maxY: number; centerY: number; radiusY: number; ellipsoid: boolean };
    const COLLISION_CELL = 16;
    const collisionGrid = new Map<string, WorldCollider[]>();
    const projectileGrid = new Map<string, ProjectileBlocker[]>();
    const cellKey = (x: number, z: number) => `${Math.floor(x / COLLISION_CELL)}:${Math.floor(z / COLLISION_CELL)}`;
    const indexCollider = <T extends { x: number; z: number },>(grid: Map<string, T[]>, collider: T, extentX: number, extentZ: number) => {
      const minX = Math.floor((collider.x - extentX) / COLLISION_CELL), maxX = Math.floor((collider.x + extentX) / COLLISION_CELL);
      const minZ = Math.floor((collider.z - extentZ) / COLLISION_CELL), maxZ = Math.floor((collider.z + extentZ) / COLLISION_CELL);
      for (let cx = minX; cx <= maxX; cx++) for (let cz = minZ; cz <= maxZ; cz++) {
        const key = `${cx}:${cz}`;
        let bucket = grid.get(key);
        if (!bucket) { bucket = []; grid.set(key, bucket); }
        bucket.push(collider);
      }
    };
    const nearbyColliders = (x: number, z: number) => collisionGrid.get(cellKey(x, z)) || [];
    const projectileBlockersAlongSegment = (from: THREE.Vector3, to: THREE.Vector3) => {
      // Query every spatial-hash cell touched by the swept segment, not only
      // the endpoint cell. Fast projectiles can cross a full cell in one frame.
      const minX = Math.floor((Math.min(from.x, to.x)) / COLLISION_CELL);
      const maxX = Math.floor((Math.max(from.x, to.x)) / COLLISION_CELL);
      const minZ = Math.floor((Math.min(from.z, to.z)) / COLLISION_CELL);
      const maxZ = Math.floor((Math.max(from.z, to.z)) / COLLISION_CELL);
      const found = new Set<ProjectileBlocker>();
      for (let cx = minX; cx <= maxX; cx++) for (let cz = minZ; cz <= maxZ; cz++) {
        const bucket = projectileGrid.get(`${cx}:${cz}`);
        if (bucket) bucket.forEach((blocker) => found.add(blocker));
      }
      return [...found];
    };
    const projectileIntersectsBlocker = (from: THREE.Vector3, to: THREE.Vector3, obstacle: ProjectileBlocker) => {
      const segment = to.clone().sub(from);
      if (obstacle.ellipsoid) {
        // Exact closest-point test in normalized ellipsoid space. This keeps
        // distant hills shaped like the visible terrain rather than huge boxes.
        const sx = segment.x / obstacle.radiusX, sy = segment.y / obstacle.radiusY, sz = segment.z / obstacle.radiusZ;
        const ox = (from.x - obstacle.x) / obstacle.radiusX;
        const oy = (from.y - obstacle.centerY) / obstacle.radiusY;
        const oz = (from.z - obstacle.z) / obstacle.radiusZ;
        const lengthSq = sx * sx + sy * sy + sz * sz;
        const t = lengthSq > 0 ? clamp(-(ox * sx + oy * sy + oz * sz) / lengthSq, 0, 1) : 0;
        const dx = ox + sx * t, dy = oy + sy * t, dz = oz + sz * t;
        return dx * dx + dy * dy + dz * dz <= 1;
      }
      const horizontalLengthSq = segment.x * segment.x + segment.z * segment.z;
      const t = horizontalLengthSq > 0
        ? clamp(((obstacle.x - from.x) * segment.x + (obstacle.z - from.z) * segment.z) / horizontalLengthSq, 0, 1)
        : 0;
      const dx = from.x + segment.x * t - obstacle.x;
      const dz = from.z + segment.z * t - obstacle.z;
      const height = from.y + segment.y * t;
      return dx * dx / (obstacle.radiusX * obstacle.radiusX) + dz * dz / (obstacle.radiusZ * obstacle.radiusZ) <= 1
        && height >= obstacle.minY && height <= obstacle.maxY;
    };
    const addCollider = (x: number, z: number, radius: number, maxY = Infinity, minY = 0, radiusX = radius, radiusZ = radius) => {
      const collider = { x, z, radius, radiusX, radiusZ, minY, maxY };
      indexCollider(collisionGrid, collider, radiusX + 1, radiusZ + 1);
    };
    const addProjectileBlocker = (
      x: number, z: number, radius: number, maxY: number,
      radiusX = radius, radiusZ = radius, minY = 0,
      centerY = (minY + maxY) / 2, radiusY = (maxY - minY) / 2, ellipsoid = false,
    ) => {
      const blocker = { x, z, radius, radiusX, radiusZ, minY, maxY, centerY, radiusY, ellipsoid };
      indexCollider(projectileGrid, blocker, radiusX + 1, radiusZ + 1);
    };
    const waterhole = { x: 24, z: -92, radius: 7.4, shoreRadius: 10.2 };
    const worldBounds = { west: -185, east: 185, north: 30, south: -590 };
    // Keep terrestrial wildlife/projectiles inside the established land bounds,
    // while allowing the hunter to walk onto the existing beach and shoreline.
    // The ocean begins immediately beyond this player-only southern limit.
    // One continuous, vertex-coloured terrain surface replaces stacked biome
    // planes. The old coplanar strip edges and overlapping trail segments could
    // shimmer as the camera crossed them on mobile depth buffers.
    const playerWorldBounds = { west: OCEAN_WEST, east: OCEAN_EAST, north: worldBounds.north, south: OCEAN_SOUTH };
    const terrainStops = [
      { z: 250, color: "#a58a59" }, { z: -190, color: "#a58a59" },
      { z: -230, color: "#91845a" }, { z: -350, color: "#91845a" },
      { z: -385, color: "#77745e" }, { z: -465, color: "#77745e" },
      { z: -490, color: "#a18b61" }, { z: -510, color: "#a18b61" },
      { z: -535, color: "#c4ad7b" }, { z: -595, color: "#c4ad7b" },
      { z: -620, color: "#d6c39b" }, { z: -750, color: "#d6c39b" },
    ].map((stop) => ({ z: stop.z, color: new THREE.Color(stop.color) }));
    const terrainChunkSet = createKhoiTerrainChunkSet(scene, terrainStops);
    // A single triangulated ribbon follows the natural gap between dune banks.
    // Shared vertices prevent the coplanar overlap seams of separate plane decals.
    const coastTrailPoints = [
      { x: 0, z: -454 }, { x: 1.5, z: -484 }, { x: 0, z: -514 },
      { x: -1.5, z: -544 }, { x: 0, z: -574 },
    ];
    const coastTrailPositions: number[] = [], coastTrailIndices: number[] = [];
    coastTrailPoints.forEach((point, index) => {
      const previous = coastTrailPoints[Math.max(0, index - 1)];
      const next = coastTrailPoints[Math.min(coastTrailPoints.length - 1, index + 1)];
      const dx = next.x - previous.x, dz = next.z - previous.z;
      const length = Math.hypot(dx, dz) || 1;
      const normalX = -dz / length, normalZ = dx / length;
      coastTrailPositions.push(
        point.x + normalX * 7, -.025, point.z + normalZ * 7,
        point.x - normalX * 7, -.025, point.z - normalZ * 7,
      );
      if (index < coastTrailPoints.length - 1) {
        const base = index * 2;
        coastTrailIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
    });
    const coastTrailGeometry = new (THREE as any).BufferGeometry();
    coastTrailGeometry.setAttribute("position", new (THREE as any).Float32BufferAttribute(coastTrailPositions, 3));
    coastTrailGeometry.setIndex(coastTrailIndices);
    coastTrailGeometry.computeVertexNormals();
    const coastTrail = new THREE.Mesh(coastTrailGeometry, new THREE.MeshStandardMaterial({
      color: "#d8c39b", roughness: 1, transparent: true, opacity: .34, depthWrite: false, side: (THREE as any).DoubleSide,
    }));
    scene.add(coastTrail);

    // One continuous wave surface follows the same world-space shoreline and
    // bathymetry used by swimming and the seabed. Shader displacement keeps the
    // mobile geometry static while producing two intersecting swell directions.
    const oceanGeometry = new THREE.PlaneGeometry(OCEAN_EAST - OCEAN_WEST, OCEAN_SHORE_Z - OCEAN_SOUTH, 64, 124);
    const oceanTimeUniform = { value: 0 };
    const oceanMaterial = new (THREE as any).MeshPhongMaterial({ color: "#367f91", specular: "#9fc9d2", shininess: 48, transparent: true, opacity: .94, side: (THREE as any).DoubleSide });
    oceanMaterial.onBeforeCompile = (shader: any) => {
      shader.uniforms.uOceanTime = oceanTimeUniform;
      shader.vertexShader = "uniform float uOceanTime;\n" + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        float oceanWorldZ = -1100.0 - position.y;
        float oceanA = sin(position.x * 0.035 + oceanWorldZ * 0.018 + uOceanTime * 0.72) * 0.11;
        float oceanB = sin(position.x * 0.014 - oceanWorldZ * 0.031 + uOceanTime * 0.43) * 0.075;
        float oceanC = sin((position.x + oceanWorldZ) * 0.052 - uOceanTime * 0.91) * 0.035;
        transformed.z += oceanA + oceanB + oceanC;`);
    };
    oceanMaterial.customProgramCacheKey = () => "khoi-ocean-swell-v1";
    const ocean = new THREE.Mesh(oceanGeometry, oceanMaterial);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(0, 0, (OCEAN_SHORE_Z + OCEAN_SOUTH) / 2);
    ocean.frustumCulled = false;
    scene.add(ocean);

    // Broken foam patches mark the beach/water boundary. Their low-opacity
    // geometry is deliberately sparse so it reads as surf, not a white wall.
    const shorelineFoam = new THREE.Group();
    const foamMaterial = new THREE.MeshBasicMaterial({ color: "#dcebe4", transparent: true, opacity: .38, depthWrite: false, side: (THREE as any).DoubleSide });
    for (let i = 0; i < 18; i++) {
      const foam = new THREE.Mesh(new THREE.PlaneGeometry(3.2 + (i % 4) * 1.1, .22 + (i % 3) * .12), foamMaterial);
      foam.rotation.x = -Math.PI / 2;
      foam.position.set(-235 + i * 27.5, .025 + (i % 3) * .002, OCEAN_SHORE_Z - 1.5 - (i % 4) * 1.6);
      foam.rotation.z = (i % 5 - 2) * .07;
      foam.userData.foamPhase = i * 1.37;
      shorelineFoam.add(foam);
    }
    scene.add(shorelineFoam);

    // A single continuous seabed mesh follows a deterministic continental shelf,
    // descending slope, broad basin and a subtle offshore trench/ridge system.
    const seabedGeometry = new THREE.PlaneGeometry(OCEAN_EAST - OCEAN_WEST, OCEAN_SHORE_Z - OCEAN_SOUTH, 64, 124);
    const seabedPositions = seabedGeometry.attributes.position as any;
    const seabedColours: number[] = [];
    const shelfColour = new THREE.Color("#a28e70"), slopeColour = new THREE.Color("#596b68"), deepColour = new THREE.Color("#273f49");
    for (let i = 0; i < seabedPositions.count; i++) {
      const x = seabedPositions.getX(i);
      const z = (OCEAN_SHORE_Z + OCEAN_SOUTH) / 2 - seabedPositions.getY(i);
      const depth = sampleOceanDepth(x, z);
      seabedPositions.setZ(i, -depth);
      const colour = shelfColour.clone().lerp(slopeColour, THREE.MathUtils.smoothstep(depth, 8, 55)).lerp(deepColour, THREE.MathUtils.smoothstep(depth, 45, 155));
      const grain = 0.96 + 0.04 * Math.sin(x * .19 + z * .11);
      colour.multiplyScalar(grain);
      seabedColours.push(colour.r, colour.g, colour.b);
    }
    seabedGeometry.setAttribute("color", new (THREE as any).Float32BufferAttribute(seabedColours, 3));
    seabedGeometry.computeVertexNormals();
    const seabed = new THREE.Mesh(seabedGeometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: (THREE as any).DoubleSide }));
    seabed.rotation.x = -Math.PI / 2;
    seabed.position.set(0, 0, (OCEAN_SHORE_Z + OCEAN_SOUTH) / 2);
    seabed.frustumCulled = false;
    scene.add(seabed);

    // Procedural submerged rock outcrops add scale and readable silhouettes.
    const reefRockGeometry = new (THREE as any).IcosahedronGeometry(1, 1);
    const reefRockMaterial = new THREE.MeshStandardMaterial({ color: "#52645f", roughness: 1, flatShading: true });
    const reefRocks = new (THREE as any).InstancedMesh(reefRockGeometry, reefRockMaterial, 84);
    const reefRockTransform = new THREE.Object3D();
    for (let i = 0; i < 84; i++) {
      const x = OCEAN_WEST + 18 + ((i * 73) % 484);
      const z = -650 - ((i * 137) % 875);
      const depth = sampleOceanDepth(x, z);
      const radius = 1.8 + (i % 6) * .72;
      reefRockTransform.position.set(x, -depth + radius * .38, z);
      reefRockTransform.scale.set(radius * 1.35, radius * .7, radius);
      reefRockTransform.rotation.set(i * .31, i * .73, i * .17);
      reefRockTransform.updateMatrix();
      reefRocks.setMatrixAt(i, reefRockTransform.matrix);
    }
    reefRocks.instanceMatrix.needsUpdate = true;
    reefRocks.computeBoundingSphere();
    reefRocks.castShadow = false;
    scene.add(reefRocks);

    // A compact shelf reef gives the first underwater kilometre a readable
    // habitat gradient: low coral heads, swaying kelp and small schooling fish.
    // All placement is deterministic and geometry is shared/instanced for phones.
    const coralGeometry = new (THREE as any).IcosahedronGeometry(1, 1);
    const coralMaterials = [
      new THREE.MeshStandardMaterial({ color: "#b66d55", roughness: .88, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: "#d29b63", roughness: .9, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: "#7d9c83", roughness: .92, flatShading: true }),
    ];
    const coralHeads = coralMaterials.map((material) => new (THREE as any).InstancedMesh(coralGeometry, material, 22));
    const coralTransform = new THREE.Object3D();
    for (let i = 0; i < 66; i++) {
      const x = -218 + ((i * 47) % 436);
      const z = -668 - ((i * 61) % 390);
      const depth = sampleOceanDepth(x, z);
      const radius = .42 + (i % 5) * .14;
      coralTransform.position.set(x, -depth + radius * .55, z);
      coralTransform.scale.set(radius * (1.2 + (i % 3) * .2), radius * (1.7 + (i % 4) * .18), radius);
      coralTransform.rotation.set((i % 7) * .11, i * .71, (i % 5) * .13);
      coralTransform.updateMatrix();
      coralHeads[i % 3].setMatrixAt(Math.floor(i / 3), coralTransform.matrix);
    }
    coralHeads.forEach((cluster) => { cluster.instanceMatrix.needsUpdate = true; cluster.computeBoundingSphere(); cluster.castShadow = false; scene.add(cluster); });

    const kelpMat = new THREE.MeshStandardMaterial({ color: "#477b65", roughness: .9, side: (THREE as any).DoubleSide });
    const kelpGeometry = new THREE.CylinderGeometry(.035, .11, 3.6, 5, 3);
    const kelpPlants: THREE.Mesh[] = [];
    for (let i = 0; i < (isTouchDevice ? 20 : 34); i++) {
      const x = -225 + ((i * 83) % 450);
      const z = -675 - ((i * 53) % 390);
      const depth = sampleOceanDepth(x, z);
      if (depth > 48) continue;
      const plant = new THREE.Mesh(kelpGeometry, kelpMat);
      plant.position.set(x, -depth + 1.7, z);
      plant.scale.set(.8 + (i % 4) * .12, .72 + (i % 5) * .17, .8 + (i % 3) * .14);
      plant.rotation.z = (i % 5 - 2) * .08;
      plant.userData.kelpPhase = i * 1.73;
      kelpPlants.push(plant);
      scene.add(plant);
    }

    // A single instanced fish school uses a shared low-poly silhouette.
    const fishShape = new (THREE as any).BufferGeometry();
    fishShape.setAttribute("position", new (THREE as any).Float32BufferAttribute([
      0, 0, -.62, -.22, 0, .08, 0, .12, .27, .22, 0, .08,
      0, 0, -.62, 0, -.12, .27, 0, .12, .27, -.22, 0, .08,
      -.22, 0, .08, 0, -.12, .27, .22, 0, .08,
    ], 3));
    fishShape.setIndex([0,1,2,0,2,3,4,5,6,4,6,7,1,5,2,1,4,5,2,6,3,3,6,7]);
    fishShape.computeVertexNormals();
    const fishMaterial = new THREE.MeshStandardMaterial({ color: "#b8c9a0", roughness: .55, metalness: .08, side: (THREE as any).DoubleSide });
    const fishSchool = new (THREE as any).InstancedMesh(fishShape, fishMaterial, isTouchDevice ? 12 : 22);
    const fishData: Array<{ x: number; y: number; z: number; phase: number; radius: number }> = [];
    const fishTransform = new THREE.Object3D();
    for (let i = 0; i < fishSchool.count; i++) {
      const x = -185 + ((i * 59) % 370), z = -735 - ((i * 71) % 760);
      const depth = sampleOceanDepth(x, z);
      fishData.push({ x, y: -Math.min(depth - 5, 18 + (i % 4) * 8), z, phase: i * 1.91, radius: 3 + (i % 4) * 1.5 });
      fishTransform.position.set(x, fishData[i].y, z);
      fishTransform.scale.setScalar(.75 + (i % 3) * .12);
      fishTransform.rotation.y = i * .7;
      fishTransform.updateMatrix();
      fishSchool.setMatrixAt(i, fishTransform.matrix);
    }
    fishSchool.instanceMatrix.needsUpdate = true;
    fishSchool.computeBoundingSphere();
    fishSchool.castShadow = false;
    scene.add(fishSchool);

    // Suspended sediment / plankton: one bounded point cloud, not per-frame
    // object creation. It is faded in only while the diver is submerged.
    const underwaterParticleCount = isTouchDevice ? 90 : 170;
    const underwaterParticlePositions = new Float32Array(underwaterParticleCount * 3);
    for (let i = 0; i < underwaterParticleCount; i++) {
      underwaterParticlePositions[i * 3] = -245 + ((i * 97) % 490);
      underwaterParticlePositions[i * 3 + 1] = -3 - ((i * 31) % 150);
      underwaterParticlePositions[i * 3 + 2] = -620 - ((i * 67) % 960);
    }
    const underwaterParticleGeometry = new (THREE as any).BufferGeometry();
    underwaterParticleGeometry.setAttribute("position", new (THREE as any).BufferAttribute(underwaterParticlePositions, 3));
    const underwaterParticles = new (THREE as any).Points(underwaterParticleGeometry, new (THREE as any).PointsMaterial({ color: "#b5d7c9", size: isTouchDevice ? .12 : .16, transparent: true, opacity: .28, depthWrite: false, sizeAttenuation: true }));
    underwaterParticles.visible = false;
    scene.add(underwaterParticles);

    // A restrained animated caustic pattern is applied to the seabed material;
    // it is a single inexpensive fragment expression rather than a render pass.
    const seabedMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: (THREE as any).DoubleSide });
    const causticTime = { value: 0 };
    seabedMaterial.onBeforeCompile = (shader: any) => {
      shader.uniforms.uCausticTime = causticTime;
      shader.fragmentShader = "uniform float uCausticTime;\\n" + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace("#include <dithering_fragment>", `
        float causticA = sin(vViewPosition.x * 0.31 + uCausticTime * 0.7) * sin(vViewPosition.y * 0.24 - uCausticTime * 0.52);
        float causticB = sin((vViewPosition.x + vViewPosition.y) * 0.19 + uCausticTime * 0.38);
        gl_FragColor.rgb += vec3(0.035, 0.095, 0.105) * max(0.0, causticA * causticB);
        #include <dithering_fragment>`);
    };
    seabedMaterial.customProgramCacheKey = () => "khoi-seabed-caustics-v1";
    seabed.material = seabedMaterial;
    const farHillMat = new THREE.MeshStandardMaterial({ color: "#87906a", roughness: 1 });
    for (let i = 0; i < 9; i++) {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10), farHillMat);
      hill.scale.set(22 + (i % 3) * 8, 5 + (i % 2) * 2, 10);
      hill.position.set(-110 + i * 28, 2, -95 - (i % 3) * 13); scene.add(hill);
      // Distant hills are solid terrain rather than scenery the hunter can enter.
      addCollider(hill.position.x, hill.position.z, Math.max(hill.scale.x, hill.scale.z), 7, -3, hill.scale.x, hill.scale.z);
      addProjectileBlocker(hill.position.x, hill.position.z, Math.max(hill.scale.x, hill.scale.z), 7, hill.scale.x, hill.scale.z, hill.position.y - hill.scale.y, hill.position.y, hill.scale.y, true);
    }
    const treeMat = new THREE.MeshStandardMaterial({ color: "#596a43", roughness: 1 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: "#55412e", roughness: 1 });
    let seed = 19;
    const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    // Shared, instanced geological outcrops reinforce the two southern escarpments.
    const mountainRockGeometry = new (THREE as any).IcosahedronGeometry(1, 1);
    const mountainRockPositions = mountainRockGeometry.attributes.position as any;
    for (let vertex = 0; vertex < mountainRockPositions.count; vertex++) {
      const x = mountainRockPositions.getX(vertex), y = mountainRockPositions.getY(vertex), z = mountainRockPositions.getZ(vertex);
      const variation = 0.88 + 0.09 * Math.sin(vertex * 2.17) + 0.05 * Math.cos(vertex * 1.31);
      mountainRockPositions.setXYZ(vertex, x * variation, y * (0.92 + 0.08 * Math.sin(vertex * 1.73)), z * variation);
    }
    mountainRockGeometry.computeVertexNormals();
    const mountainRockMaterial = new THREE.MeshStandardMaterial({ color: "#777367", roughness: 1, flatShading: true });
    const mountainRockPlacements: Array<{ x: number; z: number; sx: number; sy: number; sz: number }> = [
      { x: -145, z: -424, sx: 4.2, sy: 2.7, sz: 3.2 }, { x: -135, z: -448, sx: 3.2, sy: 2.1, sz: 2.7 },
      { x: -103, z: -455, sx: 4.8, sy: 3.1, sz: 3.4 }, { x: -88, z: -420, sx: 2.8, sy: 1.9, sz: 2.5 },
      { x: -128, z: -390, sx: 3.1, sy: 2.2, sz: 2.6 }, { x: -91, z: -390, sx: 2.5, sy: 1.7, sz: 2.2 },
      { x: 91, z: -430, sx: 3.4, sy: 2.2, sz: 2.9 }, { x: 105, z: -457, sx: 4.8, sy: 3.2, sz: 3.7 },
      { x: 137, z: -450, sx: 3.8, sy: 2.5, sz: 3.1 }, { x: 153, z: -420, sx: 4.5, sy: 2.9, sz: 3.4 },
      { x: 119, z: -386, sx: 3.1, sy: 2.1, sz: 2.6 }, { x: 151, z: -386, sx: 2.7, sy: 1.8, sz: 2.4 },
    ];
    const mountainRocks = new (THREE as any).InstancedMesh(mountainRockGeometry, mountainRockMaterial, mountainRockPlacements.length);
    const mountainRockTransform = new THREE.Object3D();
    mountainRockPlacements.forEach((rock, index) => {
      const groundY = sampleKhoiTerrainHeight(rock.x, rock.z);
      mountainRockTransform.position.set(rock.x, groundY + rock.sy * 0.58, rock.z);
      mountainRockTransform.rotation.set(index * 0.13, index * 0.71, index * 0.09);
      mountainRockTransform.scale.set(rock.sx, rock.sy, rock.sz);
      mountainRockTransform.updateMatrix();
      mountainRocks.setMatrixAt(index, mountainRockTransform.matrix);
      addCollider(rock.x, rock.z, Math.max(rock.sx, rock.sz) * 0.62, groundY + rock.sy * 1.55, 0, rock.sx * 0.72, rock.sz * 0.72);
      addProjectileBlocker(rock.x, rock.z, Math.max(rock.sx, rock.sz) * 0.62, groundY + rock.sy * 1.55, rock.sx * 0.72, rock.sz * 0.72, 0, groundY + rock.sy * 0.58, rock.sy * 1.05, true);
    });
    mountainRocks.instanceMatrix.needsUpdate = true;
    mountainRocks.computeBoundingSphere();
    mountainRocks.castShadow = mountainRocks.receiveShadow = !isTouchDevice;
    scene.add(mountainRocks);
    // Natural rock walls make the east/west edge legible without a square fence.
    // They sit just outside the movement bounds and use matching projectile
    // blockers, leaving the central route and all existing gameplay lanes open.
    const boundaryRockMat = new THREE.MeshStandardMaterial({ color: "#77715f", roughness: 1 });
    const boundaryRocks = new (THREE as any).InstancedMesh(new (THREE as any).IcosahedronGeometry(1, 1), boundaryRockMat, 42);
    const boundaryRockTransform = new THREE.Object3D();
    for (let sideIndex = 0; sideIndex < 2; sideIndex++) {
      const side = sideIndex === 0 ? -1 : 1;
      for (let i = 0; i < 21; i++) {
        const x = side * (198 + random() * 3);
        const z = 12 - i * 28;
        const sx = 11 + random() * 6, sy = 3.5 + random() * 4.5, sz = 12 + random() * 8;
        boundaryRockTransform.position.set(x, sy, z);
        boundaryRockTransform.rotation.set(random() * .18, random() * Math.PI, random() * .14);
        boundaryRockTransform.scale.set(sx, sy, sz);
        boundaryRockTransform.updateMatrix();
        boundaryRocks.setMatrixAt(sideIndex * 21 + i, boundaryRockTransform.matrix);
        addCollider(x, z, Math.max(sx, sz), sy * 2, 0, sx * .82, sz * .82);
        addProjectileBlocker(x, z, Math.max(sx, sz), sy * 2, sx * .82, sz * .82, 0, sy, sy, true);
      }
    }
    boundaryRocks.instanceMatrix.needsUpdate = true;
    boundaryRocks.castShadow = boundaryRocks.receiveShadow = !isTouchDevice;
    scene.add(boundaryRocks);

    // A broken escarpment gives the interior a distinct southern transition.
    // Two broad gaps remain deliberately open for traversal and spear sightlines.
    const escarpmentMat = new THREE.MeshStandardMaterial({ color: "#77725f", roughness: 1 });
    const escarpmentPositions = [-168, -126, -84, -42, 42, 84, 126, 168];
    escarpmentPositions.forEach((x, index) => {
      const ridge = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 9), escarpmentMat);
      ridge.scale.set(15 + (index % 3) * 2, 6 + (index % 2) * 2, 13 + (index % 2) * 2);
      ridge.position.set(x, ridge.scale.y - .2, -410 + (index % 2) * 5);
      ridge.rotation.y = (index % 2 ? 1 : -1) * .12;
      ridge.castShadow = !isTouchDevice;
      scene.add(ridge);
      addCollider(x, ridge.position.z, Math.max(ridge.scale.x, ridge.scale.z), ridge.scale.y * 2, 0, ridge.scale.x * .82, ridge.scale.z * .82);
      addProjectileBlocker(x, ridge.position.z, Math.max(ridge.scale.x, ridge.scale.z), ridge.scale.y * 2, ridge.scale.x * .82, ridge.scale.z * .82, 0, ridge.position.y, ridge.scale.y, true);
    });

    // Spatial instance batches retain every plant but give the renderer useful
    // 96 m culling bounds instead of one vegetation batch spanning the whole map.
    const vegetationChunkSize = 96;
    const addSpatialInstancedMesh = (
      geometry: any,
      material: any,
      placements: Array<{ x: number; z: number; matrix: any }>,
      castShadows = false,
    ) => {
      const chunks = new Map<string, Array<{ x: number; z: number; matrix: any }>>();
      placements.forEach((placement) => {
        const key = Math.floor(placement.x / vegetationChunkSize) + ":" + Math.floor(placement.z / vegetationChunkSize);
        const bucket = chunks.get(key) || [];
        bucket.push(placement);
        chunks.set(key, bucket);
      });
      chunks.forEach((chunk) => {
        const instances = new (THREE as any).InstancedMesh(geometry, material, chunk.length);
        chunk.forEach((placement, index) => instances.setMatrixAt(index, placement.matrix));
        instances.count = chunk.length;
        instances.instanceMatrix.needsUpdate = true;
        instances.computeBoundingSphere();
        instances.castShadow = instances.receiveShadow = castShadows && !isTouchDevice;
        scene.add(instances);
      });
    };
    // Batch repeated vegetation instead of submitting over a thousand meshes.
    const treeTrunkGeometry = new THREE.CylinderGeometry(.18, .3, 3.2, 7);
    const treeCrownGeometry = new THREE.SphereGeometry(1, 9, 7);
    const vegetationTransform = new THREE.Object3D();
    const treeTrunkPlacements: Array<{ x: number; z: number; matrix: any }> = [];
    const treeCrownPlacements: Array<{ x: number; z: number; matrix: any }> = [];
    for (let i = 0; i < 220; i++) {
      const x = (random() - .5) * 340, z = -20 - random() * 340;
      if (Math.abs(x) < 9 && z > -70) continue;
      if (Math.hypot(x - waterhole.x, z - waterhole.z) < waterhole.shoreRadius + 4) continue;
      const groundY = sampleKhoiTerrainHeight(x, z);
      vegetationTransform.position.set(x, groundY + 1.6, z); vegetationTransform.rotation.set(0, 0, 0); vegetationTransform.scale.set(1, 1, 1); vegetationTransform.updateMatrix();
      treeTrunkPlacements.push({ x, z, matrix: vegetationTransform.matrix.clone() });
      vegetationTransform.position.set(x, groundY + 3.5, z); vegetationTransform.scale.set(2.8 + random() * 2.5, .8 + random() * .5, 1.8 + random() * 1.5); vegetationTransform.updateMatrix();
      treeCrownPlacements.push({ x, z, matrix: vegetationTransform.matrix.clone() });
      addCollider(x, z, .68, groundY + 3.2, 0); addCollider(x, z, 3.25, groundY + 4.6, groundY + 2.6); addProjectileBlocker(x, z, 3.25, groundY + 4.6, 3.25, 3.25, groundY);
    }
    addSpatialInstancedMesh(treeTrunkGeometry, trunkMat, treeTrunkPlacements, true);
    addSpatialInstancedMesh(treeCrownGeometry, treeMat, treeCrownPlacements, true);

    const grassMat = new THREE.MeshStandardMaterial({ color: "#77834c", roughness: 1 });
    const grassGeo = new THREE.ConeGeometry(.055, .6, 4);
    const grassPlacements: Array<{ x: number; z: number; matrix: any }> = [];
    for (let i = 0; i < 1800; i++) {
      const x = (random() - .5) * 340, z = -20 - random() * 470;
      if (z < -470 || Math.hypot(x - waterhole.x, z - waterhole.z) < waterhole.shoreRadius + 1.5) continue;
      vegetationTransform.position.set(x, sampleKhoiTerrainHeight(x, z) + .28, z);
      vegetationTransform.rotation.set(0, 0, (random() - .5) * .4);
      vegetationTransform.scale.set(1, 1, 1); vegetationTransform.updateMatrix();
      grassPlacements.push({ x, z, matrix: vegetationTransform.matrix.clone() });
    }
    addSpatialInstancedMesh(grassGeo, grassMat, grassPlacements, false);

    // Find a broad, naturally clear patch for the settlement. This uses the
    // same world-collision grid as the hunter and wildlife, so huts are not
    // deliberately placed inside existing trees or rock formations.
    const villageAreaClear = (x: number, z: number, radius: number) => {
      const minCellX = Math.floor((x - radius) / COLLISION_CELL), maxCellX = Math.floor((x + radius) / COLLISION_CELL);
      const minCellZ = Math.floor((z - radius) / COLLISION_CELL), maxCellZ = Math.floor((z + radius) / COLLISION_CELL);
      const seen = new Set<WorldCollider>();
      for (let cx = minCellX; cx <= maxCellX; cx++) for (let cz = minCellZ; cz <= maxCellZ; cz++) {
        collisionGrid.get(`${cx}:${cz}`)?.forEach((collider) => seen.add(collider));
      }
      for (const obstacle of seen) {
        const dx = (x - obstacle.x) / (radius + obstacle.radiusX);
        const dz = (z - obstacle.z) / (radius + obstacle.radiusZ);
        if (dx * dx + dz * dz < 1) return false;
      }
      return true;
    };
    let villageCenterX = -96, villageCenterZ = -58, bestVillageScore = Infinity;
    for (let x = -145; x <= -65; x += 5) for (let z = -112; z <= -28; z += 5) {
      if (!villageAreaClear(x, z, 14)) continue;
      const score = Math.hypot(x + 96, z + 58);
      if (score < bestVillageScore) { bestVillageScore = score; villageCenterX = x; villageCenterZ = z; }
    }
    const villageCenter = new THREE.Vector3(villageCenterX, 0, villageCenterZ);
    const villageSpearPoint = villageCenter.clone().add(new THREE.Vector3(7, 0, 4));
    const villageDropPoint = villageCenter.clone().add(new THREE.Vector3(-7, 0, 4));
    const villageSpawn = villageCenter.clone().add(new THREE.Vector3(0, 0, 12));
    const villageCraftPoint = villageCenter.clone().add(new THREE.Vector3(-8, 0, 5));
    const resourceSticksPoint = new THREE.Vector3(-30, 0, -58);
    const resourceRocksPoint = new THREE.Vector3(-52, 0, -82);
    const villageGround = new THREE.Mesh(
      new THREE.CylinderGeometry(17, 17, .12, 48),
      new THREE.MeshStandardMaterial({ color: "#b49a6b", roughness: 1 }),
    );
    villageGround.position.set(villageCenter.x, .025, villageCenter.z);
    villageGround.receiveShadow = true;
    scene.add(villageGround);
    const villagePathMaterial = new THREE.MeshStandardMaterial({ color: "#c6ad7c", roughness: 1 });
    const villagePaths = new THREE.Group();
    for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      const path = new THREE.Mesh(new THREE.BoxGeometry(2.4, .035, 13), villagePathMaterial);
      path.position.set(villageCenter.x + Math.sin(angle) * 6.5, .105, villageCenter.z + Math.cos(angle) * 6.5);
      path.rotation.y = angle;
      villagePaths.add(path);
    }
    scene.add(villagePaths);

    const villageStationWood = new THREE.MeshStandardMaterial({ color: "#59432d", roughness: 1 });
    const villageStationCloth = new THREE.MeshStandardMaterial({ color: "#a58b5e", roughness: 1 });
    const spearRack = new THREE.Group();
    spearRack.position.copy(villageSpearPoint);
    const rackBase = new THREE.Mesh(new THREE.BoxGeometry(2.3, .16, .72), villageStationWood);
    rackBase.position.y = .55; spearRack.add(rackBase);
    for (const x of [-.95, .95]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, 1.9, 6), villageStationWood);
      post.position.set(x, 1.25, 0); spearRack.add(post);
    }
    const rackTop = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 2.15, 6), villageStationWood);
    rackTop.rotation.z = Math.PI / 2; rackTop.position.set(0, 1.95, 0); spearRack.add(rackTop);
    const rackShaftMaterial = new THREE.MeshStandardMaterial({ color: "#8a633b", roughness: .9 });
    const rackTipMaterial = new THREE.MeshStandardMaterial({ color: "#b9b9ad", metalness: .62, roughness: .38 });
    for (let index = 0; index < 10; index++) {
      const spear = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.025, .035, 1.72, 5), rackShaftMaterial);
      shaft.position.y = .95; spear.add(shaft);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(.055, .26, 5), rackTipMaterial);
      tip.position.y = 1.92; spear.add(tip);
      spear.position.set(-.78 + index * .17, .05, -.18);
      spear.rotation.z = -.12;
      spearRack.add(spear);
    }
    scene.add(spearRack);
    addCollider(villageSpearPoint.x, villageSpearPoint.z, 1.15, 2.2);
    addProjectileBlocker(villageSpearPoint.x, villageSpearPoint.z, 1.15, 2.2);
    const villageDropoff = new THREE.Group();
    villageDropoff.position.copy(villageDropPoint);
    const dropTable = new THREE.Mesh(new THREE.BoxGeometry(2.8, .68, 1.8), villageStationWood);
    dropTable.position.y = .38; villageDropoff.add(dropTable);
    for (let index = 0; index < 3; index++) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(.72, .52, .68), villageStationCloth);
      crate.position.set(-.78 + index * .78, .96, .05); villageDropoff.add(crate);
    }
    scene.add(villageDropoff);
    addCollider(villageDropPoint.x, villageDropPoint.z, 1.45, 1.7);
    addProjectileBlocker(villageDropPoint.x, villageDropPoint.z, 1.45, 1.7);

    const hunterFallback = makeHunter();
    const hunter = new THREE.Group();
    hunter.add(hunterFallback);
    // Keep identity/status as browser text rather than a low-resolution WebGL canvas texture.
    // DOM text is rasterised at the device's native display density without raising scene DPR.
    let initialHunterName = "Hunter"; let tagHealth = 100; let tagSpears = 12;
    try { initialHunterName = (window.localStorage.getItem("khoi-hunt-player-name") || "Hunter").slice(0, 18); } catch { /* default identity */ }
    const nameplate = document.createElement("div");
    nameplate.setAttribute("aria-label", "Hunter identity, health and spear count");
    nameplate.style.cssText = "position:absolute;left:0;top:0;z-index:5;display:flex;flex-direction:column;gap:4px;min-width:116px;max-width:190px;padding:6px 9px;border:1px solid rgba(215,237,171,.42);border-radius:8px;background:rgba(16,27,20,.48);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);box-shadow:0 2px 8px rgba(0,0,0,.22);color:#f4f3e7;font:600 12px/1.15 system-ui,-apple-system,sans-serif;letter-spacing:.01em;white-space:nowrap;pointer-events:none;contain:layout paint;transform:translate(-50%,-100%);";
    const nameLabel = document.createElement("div");
    nameLabel.style.cssText = "overflow:hidden;text-overflow:ellipsis;font-size:13px;font-weight:750;line-height:1.2;";
    const statusRow = document.createElement("div");
    statusRow.style.cssText = "display:flex;align-items:center;gap:7px;font-size:10px;font-weight:700;color:#e0e9d3;";
    const healthGroup = document.createElement("div");
    healthGroup.style.cssText = "display:flex;align-items:center;gap:4px;min-width:0;";
    const healthIcon = document.createElement("span"); healthIcon.textContent = "♥"; healthIcon.style.color = "#f18b80";
    const healthValue = document.createElement("span");
    const healthTrack = document.createElement("span");
    healthTrack.style.cssText = "display:inline-block;width:35px;height:4px;overflow:hidden;border-radius:4px;background:rgba(255,255,255,.2);";
    const healthFill = document.createElement("span");
    healthFill.style.cssText = "display:block;width:100%;height:100%;border-radius:4px;background:#9bc879;transition:width .12s linear;";
    healthTrack.appendChild(healthFill);
    healthGroup.append(healthIcon, healthValue, healthTrack);
    const separator = document.createElement("span"); separator.textContent = "·"; separator.style.opacity = ".55";
    const spearValue = document.createElement("span");
    statusRow.append(healthGroup, separator, spearValue);
    nameplate.append(nameLabel, statusRow);
    host.appendChild(nameplate);
    const updateNameplateContent = () => {
      nameLabel.textContent = initialHunterName || "Hunter";
      const health = Math.max(0, Math.min(100, Math.round(tagHealth)));
      healthValue.textContent = `${health}%`;
      healthFill.style.width = `${health}%`;
      healthFill.style.background = health <= 25 ? "#e4776c" : health <= 55 ? "#e3bd69" : "#9bc879";
      spearValue.textContent = `SPEARS ${Math.max(0, Math.floor(tagSpears))}/12`;
    };
    const updateHunterNameTag = (event: Event) => {
      initialHunterName = ((event as CustomEvent<string>).detail || "Hunter").slice(0, 18);
      updateNameplateContent();
    };
    const updateHunterStatusTag = (event: Event) => {
      const detail = (event as CustomEvent<{ health: number; spears: number }>).detail;
      tagHealth = detail?.health ?? tagHealth; tagSpears = detail?.spears ?? tagSpears;
      updateNameplateContent();
    };
    updateNameplateContent();
    window.addEventListener("khoi-hunt-name-update", updateHunterNameTag);
    window.addEventListener("khoi-hunt-status-update", updateHunterStatusTag);
    const nameplateWorldPosition = new THREE.Vector3();
    let nameplateScreenX = 0, nameplateScreenY = 0;
    let nameplatePositionInitialized = false;
    const updateNameplatePosition = (dt: number) => {
      if (!startedRef.current) { nameplate.style.display = "none"; nameplatePositionInitialized = false; return; }
      hunter.updateWorldMatrix(true, false);
      nameplateWorldPosition.set(0, 2.18, 0);
      hunter.localToWorld(nameplateWorldPosition);
      // Refresh the camera matrices after its chase interpolation and lookAt;
      // otherwise project() can use the previous frame's camera transform.
      camera.updateMatrixWorld(true);
      nameplateWorldPosition.project(camera);
      const inFront = nameplateWorldPosition.z > -1 && nameplateWorldPosition.z < 1;
      const onScreen = Math.abs(nameplateWorldPosition.x) <= 1.08 && Math.abs(nameplateWorldPosition.y) <= 1.08;
      if (!inFront || !onScreen) { nameplate.style.display = "none"; nameplatePositionInitialized = false; return; }
      const targetX = (nameplateWorldPosition.x * .5 + .5) * host.clientWidth;
      const targetY = (-nameplateWorldPosition.y * .5 + .5) * host.clientHeight;
      if (!nameplatePositionInitialized) {
        nameplateScreenX = targetX;
        nameplateScreenY = targetY;
        nameplatePositionInitialized = true;
      } else {
        // Filter sub-frame camera/character motion without making the tag feel detached.
        nameplateScreenX = damp(nameplateScreenX, targetX, 18, dt);
        nameplateScreenY = damp(nameplateScreenY, targetY, 18, dt);
      }
      nameplate.style.display = "flex";
      nameplate.style.left = `${nameplateScreenX}px`;
      nameplate.style.top = `${nameplateScreenY}px`;
    };
    // Spawn on the clear south side of the field camp, not in the hut/doorway cluster.
    // Keep this offset inside the camp recovery radius and reuse it for every respawn.
    const campSpawnOffset = new THREE.Vector3(0, 0, 6);
    hunter.position.copy(campSpawnOffset);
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
    let displayedCampTier = Math.min(3, Math.floor(savedFieldHunts / 3)), totalHunted = savedFieldHunts, campRecoveryClock = 0;
    shelterTier.visible = displayedCampTier >= 1; supplyTier.visible = displayedCampTier >= 2; beaconTier.visible = displayedCampTier >= 3;
    // Seven Botswana wildlife populations share one lightweight herd AI.
    // Downloaded lightweight models replace the zebra, elephant, rhino and giraffe
    // fallbacks when available; kudu and wildebeest retain their procedural silhouettes.
    const herdPlans: Array<{ species: HerdSpecies; count: number; center: [number, number]; radius: number }> = [
      { species: "impala", count: 10, center: [22, -42], radius: 17 },
      { species: "zebra", count: 8, center: [-38, -88], radius: 18 },
      { species: "wildebeest", count: 7, center: [66, -118], radius: 17 },
      { species: "kudu", count: 6, center: [-72, -148], radius: 17 },
      { species: "elephant", count: 4, center: [36, -190], radius: 14 },
      { species: "impala", count: 8, center: [22, -265], radius: 19 },
      { species: "kudu", count: 6, center: [-112, -315], radius: 18 },
      { species: "zebra", count: 7, center: [112, -322], radius: 18 },
      { species: "rhino", count: 3, center: [-126, -255], radius: 12 },
      { species: "giraffe", count: 5, center: [122, -172], radius: 18 },
    ];
    const savedWildlifeCounts: Partial<Record<HerdSpecies, number>> = {};
    const savedWildlifeCarcassDebt: Partial<Record<HerdSpecies, number>> = {};
    let savedWildlifeAt = 0;
    let hasSavedWildlifePopulation = false;
    try {
      const saved = JSON.parse(window.localStorage.getItem("khoi-hunt-wildlife-population") || "null");
      const livingCounts = saved?.livingCounts || saved?.counts;
      if (livingCounts && typeof livingCounts === "object") {
        (Object.keys(livingCounts) as HerdSpecies[]).forEach((species) => {
          const count = livingCounts[species];
          if (Number.isFinite(count)) savedWildlifeCounts[species] = Math.max(0, Math.floor(count));
        });
        savedWildlifeAt = Number.isFinite(saved.savedAt) ? saved.savedAt : 0;
        if (savedWildlifeAt && Date.now() - savedWildlifeAt < 180000 && saved.carcassCounts) {
          (Object.keys(saved.carcassCounts) as HerdSpecies[]).forEach((species) => {
            const count = saved.carcassCounts[species];
            if (Number.isFinite(count)) savedWildlifeCarcassDebt[species] = Math.max(0, Math.floor(count));
          });
        }
        hasSavedWildlifePopulation = true;
      }
    } catch { /* first visit or storage unavailable: use habitat starting populations */ }
    const remainingSavedCounts = { ...savedWildlifeCounts };
    const herd: THREE.Group[] = [];
    const herdFallbacks: THREE.Group[] = [];
    let persistWildlifePopulation: () => void = () => {};
    const carriedAnimals: THREE.Group[] = [];
    const alarmedHerds = new Set<string>();
    const populationRules: Record<HerdSpecies, { target: number; cap: number; recoveryThreshold: number }> = {
      impala: { target: 18, cap: 26, recoveryThreshold: 15 },
      zebra: { target: 15, cap: 22, recoveryThreshold: 12 },
      wildebeest: { target: 9, cap: 14, recoveryThreshold: 8 },
      kudu: { target: 12, cap: 18, recoveryThreshold: 9 },
      elephant: { target: 5, cap: 8, recoveryThreshold: 5 },
      rhino: { target: 3, cap: 5, recoveryThreshold: 2 },
      giraffe: { target: 5, cap: 8, recoveryThreshold: 4 },
    };
    const populationRecoveryClock: Record<HerdSpecies, number> = {
      impala: 0, zebra: 0, wildebeest: 0, kudu: 0, elephant: 0, rhino: 0, giraffe: 0,
    };
    let attachWildlifeModel: (animal: THREE.Group, fallback: THREE.Group, species: HerdSpecies) => void = () => {};
    herdPlans.forEach((plan, herdIndex) => {
      const plannedCount = hasSavedWildlifePopulation
        ? Math.min(plan.count, Math.max(0, remainingSavedCounts[plan.species] ?? 0))
        : plan.count;
      if (hasSavedWildlifePopulation) remainingSavedCounts[plan.species] = Math.max(0, (remainingSavedCounts[plan.species] ?? 0) - plannedCount);
      for (let index = 0; index < plannedCount; index++) {
        const fallback = makeHerdAnimal(plan.species, index + herdIndex * 11);
        const animal = new THREE.Group();
        animal.add(fallback);
        const angle = index * 2.399 + herdIndex * .8;
        const radius = plan.radius * Math.sqrt((index + .5) / plan.count);
        const x = plan.center[0] + Math.cos(angle) * radius;
        const z = plan.center[1] + Math.sin(angle) * radius;
        animal.position.set(x, sampleKhoiTerrainHeight(x, z), z);
        const bodyWidth = plan.species === "elephant" ? 1.18 : plan.species === "rhino" ? 1.12 : plan.species === "giraffe" ? 1.04 : 1.16;
        animal.scale.set(bodyWidth, plan.species === "giraffe" ? 1.04 : 1.1, bodyWidth);
        animal.rotation.y = Math.atan2(-(plan.center[0] - x), -(plan.center[1] - z));
        animal.userData = {
          ...animal.userData,
          species: plan.species,
          herdId: plan.species,
          homeX: x,
          homeZ: z,
          herdOriginX: plan.center[0],
          herdOriginZ: plan.center[1],
          state: "graze",
          stateTimer: 2.5 + random() * 5.5 + index * .31,
          phase: index * 1.7 + herdIndex,
          alertDelay: index * .22 + (herdIndex % 2) * .3,
          awareness: .78 + random() * .48,
          temperament: .72 + random() * .62,
          socialDistance: (plan.species === "elephant" ? 3.8 : plan.species === "rhino" ? 3.1 : 2.35) + random() * 1.1,
          hungerNeed: .18 + random() * .34,
          thirstNeed: .32 + random() * .34,
          fleeX: 0,
          fleeZ: 0,
          waterNeed: .32 + random() * .34,
          waterTargetAngle: angle + (random() - .5) * .7,
        };
        herd.push(animal);
        herdFallbacks.push(fallback);
        scene.add(animal);
      }
    });
    persistWildlifePopulation = () => {
      try {
        const livingCounts: Partial<Record<HerdSpecies, number>> = {};
        const carcassCounts: Partial<Record<HerdSpecies, number>> = {};
        (Object.keys(populationRules) as HerdSpecies[]).forEach((species) => {
          livingCounts[species] = herd.filter((animal) => animal.userData.species === species && !animal.userData.hunted && !animal.userData.populationRetired).length;
          carcassCounts[species] = herd.filter((animal) => animal.userData.species === species && animal.userData.hunted && !animal.userData.populationRetired).length + (savedWildlifeCarcassDebt[species] || 0);
        });
        window.localStorage.setItem("khoi-hunt-wildlife-population", JSON.stringify({ livingCounts, carcassCounts, savedAt: Date.now() }));
      } catch { /* population simulation continues when storage is unavailable */ }
    };
    if (!hasSavedWildlifePopulation) persistWildlifePopulation();

    // Hoofprints are stamped as animals travel and revealed by the player's tracking mode.
    const trackMaterials: Record<HerdSpecies, THREE.MeshBasicMaterial> = {
      impala: new THREE.MeshBasicMaterial({ color: "#59452d", transparent: true, opacity: .78, depthWrite: false }),
      zebra: new THREE.MeshBasicMaterial({ color: "#39352e", transparent: true, opacity: .82, depthWrite: false }),
      wildebeest: new THREE.MeshBasicMaterial({ color: "#4c4031", transparent: true, opacity: .8, depthWrite: false }),
      kudu: new THREE.MeshBasicMaterial({ color: "#65503b", transparent: true, opacity: .78, depthWrite: false }),
      elephant: new THREE.MeshBasicMaterial({ color: "#5c5a50", transparent: true, opacity: .72, depthWrite: false }),
      rhino: new THREE.MeshBasicMaterial({ color: "#69685f", transparent: true, opacity: .74, depthWrite: false }),
      giraffe: new THREE.MeshBasicMaterial({ color: "#8b6a32", transparent: true, opacity: .78, depthWrite: false }),
    };
    const trackGeometry = new THREE.SphereGeometry(1, 8, 6);
    const addTrackStamp = (animal: THREE.Group, x: number, z: number, heading: number) => {
      // Tracking is an opt-in mechanic: don't allocate hidden scene objects while it is off.
      if (!trackingModeRef.current) return;
      const species = animal.userData.species as HerdSpecies;
      const stamp = new THREE.Group();
      stamp.position.set(x, .018, z);
      stamp.rotation.y = heading;
      const size = species === "elephant" ? .19 : species === "rhino" ? .16 : species === "giraffe" ? .12 : species === "zebra" || species === "wildebeest" ? .115 : .095;
      const spacing = species === "elephant" ? .22 : species === "rhino" ? .19 : .145;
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
      if (trail.length > 5) scene.remove(trail.shift()!);
    };
    herd.forEach((animal) => {
      animal.userData.trackStamps = [];
      animal.userData.trackLastX = animal.position.x;
      animal.userData.trackLastZ = animal.position.z;
      animal.userData.trackDistance = 0;
      addTrackStamp(animal, animal.position.x, animal.position.z, animal.rotation.y);
    });
    const wildlifeModelTemplates = new Map<HerdSpecies, { source: THREE.Group; animations: any[] }>();
    // The bundled Mesh2Motion flight GLBs use EXT_meshopt_compression.
    // Register the Three.js decoder once on the shared loader before any asset loads.
    const modelLoader = new GLTFLoader();
    (modelLoader as unknown as { setMeshoptDecoder: (decoder: typeof MeshoptDecoder) => unknown }).setMeshoptDecoder(MeshoptDecoder);
    type PendingGrab3DLoad = {
      url: string;
      onReady: (root: THREE.Group, animations: any[]) => void;
      onError?: () => void;
    };
    const grab3DQueue: PendingGrab3DLoad[] = [];
    let activeGrab3DLoads = 0;
    const maxConcurrentGrab3DLoads = isTouchDevice ? 2 : 4;
    const beginAssetLoad = (url: string) => {
      const name = url.split("/").filter(Boolean).pop()?.split("?")[0] || "unknown asset";
      const startedAt = performance.now();
      assetStates.set(name, { status: "loading", startedAt });
      return (
        status: "loaded" | "failed",
        stats?: { meshCount: number; triangleCount: number; textureCount: number },
      ) => {
        assetStates.set(name, { status, startedAt, durationMs: performance.now() - startedAt, ...stats });
      };
    };
    const prepareGrab3D = (root: THREE.Object3D) => {
      // GLB/glTF 2.0 is Y-up. Keep authored transforms and cap texture filtering
      // for mobile GPUs; static mesh copies share their source geometry/materials.
      root.updateMatrixWorld(true);
      root.traverse((object: THREE.Object3D) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = mesh.receiveShadow = !isTouchDevice;
        const materials: any[] = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        materials.forEach((material: any) => Object.values(material).forEach((value: any) => {
          if (value && typeof value === "object" && value.isTexture === true) {
            value.anisotropy = Math.min(2, renderer.capabilities.getMaxAnisotropy());
          }
        }));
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
    const addGrab3DFallback = (url: string) => {
      console.warn("[Khoi Hunt] Grab3D asset failed; using visible local world fallback:", url);
      const slug = url.split("/").filter(Boolean).slice(-2, -1)[0] || "";
      const straw = new THREE.MeshStandardMaterial({ color: "#9a8152", roughness: 1 });
      const thatch = new THREE.MeshStandardMaterial({ color: "#75613c", roughness: 1 });
      const stone = new THREE.MeshStandardMaterial({ color: "#77705f", roughness: 1 });
      const wood = new THREE.MeshStandardMaterial({ color: "#69482d", roughness: 1 });
      const dark = new THREE.MeshStandardMaterial({ color: "#30251b", roughness: 1 });
      const placeHut = (x: number, z: number, rotation: number) => {
        const hut = new THREE.Group();
        // Local round mud-wall and thatch detail keeps the Botswana village legible
        // when a remote CC0 hut model cannot be fetched.
        const walls = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.95, 2.45, 12, 1, true), straw);
        walls.position.y = 1.22; hut.add(walls);
        const plinth = new THREE.Mesh(new THREE.TorusGeometry(1.82, .11, 5, 12), stone);
        plinth.rotation.x = Math.PI / 2; plinth.position.y = .12; hut.add(plinth);
        const paintedBand = new THREE.Mesh(new THREE.TorusGeometry(1.78, .045, 4, 12), new THREE.MeshStandardMaterial({ color: "#b77a43", roughness: 1 }));
        paintedBand.rotation.x = Math.PI / 2; paintedBand.position.y = 1.78; hut.add(paintedBand);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.75, 12), thatch);
        roof.position.y = 3.25; hut.add(roof);
        const door = new THREE.Mesh(new THREE.BoxGeometry(.72,1.45,.12),dark);
        door.position.set(0,.72,1.82); hut.add(door);
        const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(.9,.12,.16),wood);
        doorHeader.position.set(0,1.48,1.82); hut.add(doorHeader);
        const roundWindow = new THREE.Mesh(new THREE.CircleGeometry(.17,8),dark);
        roundWindow.position.set(.72,1.55,1.66); hut.add(roundWindow);
        hut.position.set(x,0,z); hut.rotation.y=rotation; scene.add(hut);
        addCollider(x,z,1.8,4.2); addProjectileBlocker(x,z,1.8,4.2);
      };
      const placeFire = (x: number,z: number) => {
        const fire = new THREE.Group();
        const ring = new THREE.Mesh(new THREE.TorusGeometry(.82,.18,6,16),stone);
        ring.rotation.x=Math.PI/2; ring.position.y=.16; fire.add(ring);
        for(let i=0;i<5;i++){const log=new THREE.Mesh(new THREE.CylinderGeometry(.09,.11,1.15,6),wood);log.rotation.z=Math.PI/2;log.rotation.y=i*.63;log.position.y=.22;fire.add(log);}
        const flame = new THREE.Mesh(new THREE.ConeGeometry(.34,1.05,7),new THREE.MeshBasicMaterial({color:"#ef8a32"}));
        flame.position.y=.78; fire.add(flame); fire.position.set(x,0,z); scene.add(fire);
      };
      const placeTable = (x:number,z:number) => {
        const table=new THREE.Group();
        const top=new THREE.Mesh(new THREE.BoxGeometry(2.1,.2,1.15),wood);top.position.y=1.05;table.add(top);
        for(const dx of [-.82,.82])for(const dz of [-.38,.38]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.14,1,.14),wood);leg.position.set(dx,.5,dz);table.add(leg);}
        table.position.set(x,0,z);scene.add(table);addCollider(x,z,.85,1.2);
      };
      const placeLogs = (x:number,z:number,kind:"firewood"|"bundle" = "firewood") => {
        // Cross-laid layers distinguish the firewood pile from the parallel,
        // fibre-bound log bundle, using lightweight low-poly meshes.
        const logGeometry = new THREE.CylinderGeometry(.13,.15,1.5,6);
        if (kind === "firewood") {
          for (let layer = 0; layer < 3; layer++) {
            for (let across = 0; across < 2; across++) {
              const log = new THREE.Mesh(logGeometry,wood);
              log.rotation.z = layer % 2 ? 0 : Math.PI / 2;
              log.rotation.x = layer % 2 ? Math.PI / 2 : 0;
              log.position.set(x + (layer % 2 ? (across - .5) * .28 : 0), .18 + layer * .27, z + (layer % 2 ? 0 : (across - .5) * .28));
              scene.add(log);
            }
          }
        } else {
          for (let i = 0; i < 7; i++) {
            const log = new THREE.Mesh(logGeometry,wood);
            log.rotation.z = Math.PI / 2;
            log.rotation.y = (i % 3) * .04;
            log.position.set(x + (i % 2) * .08, .18 + Math.floor(i / 2) * .14, z + (i % 3) * .09);
            scene.add(log);
          }
          const binding = new THREE.Mesh(new THREE.TorusGeometry(.34,.035,4,8),new THREE.MeshStandardMaterial({color:"#b9a078",roughness:1}));
          binding.rotation.y = Math.PI / 2; binding.position.set(x - .36,.48,z + .16); scene.add(binding);
          const binding2 = binding.clone(); binding2.position.x = x + .36; scene.add(binding2);
        }
      };
      if (slug === "straw-hut") {
        placeHut(-2.7,-2.1,Math.PI/4);
        [[-12,-8],[0,-15],[12,-8],[-12,9],[12,9]].forEach(([x,z],i)=>placeHut(villageCenter.x+x,villageCenter.z+z,i*Math.PI/2));
      } else if (slug === "campfire") {
        placeFire(2.35,1.65); placeFire(villageCenter.x,villageCenter.z+8.5);
      } else if (slug === "crafting-table") {
        placeTable(3.1,-1); placeTable(villageCenter.x-8,villageCenter.z+5);
      } else if (slug === "firewood-pile" || slug === "wood-log-bundle") {
        const kind = slug === "firewood-pile" ? "firewood" : "bundle";
        placeLogs(slug === "firewood-pile" ? -4.7 : 4.45,slug === "firewood-pile" ? 1.8 : 2.65,kind);
        placeLogs(villageCenter.x+(slug === "firewood-pile"?5.5:-5.5),villageCenter.z+9.2,kind);
      } else if (slug === "village-well") {
        const well=new THREE.Group();
        const base=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.18,.85,12),stone);base.position.y=.42;well.add(base);
        const hole=new THREE.Mesh(new THREE.CylinderGeometry(.68,.68,.12,12),dark);hole.position.y=.88;well.add(hole);
        for(let i=0;i<4;i++){const post=new THREE.Mesh(new THREE.BoxGeometry(.12,2,.12),wood);post.position.set(i<2?-.9:.9,1.45,i%2?-.9:.9);well.add(post);}
        const beam=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,2.1,6),wood);beam.rotation.z=Math.PI/2;beam.position.y=2.45;well.add(beam);
        well.position.set(villageCenter.x,0,villageCenter.z-2.4);scene.add(well);
        addCollider(well.position.x,well.position.z,1.15,2.5);addProjectileBlocker(well.position.x,well.position.z,1.15,2.5);
      }
    };
    const pumpGrab3DQueue = () => {
      while (activeGrab3DLoads < maxConcurrentGrab3DLoads && grab3DQueue.length) {
        const task = grab3DQueue.shift()!;
        activeGrab3DLoads++;
        const finishAsset = beginAssetLoad(task.url);
        let settled = false;
        const complete = (
          status: "loaded" | "failed",
          stats?: { meshCount: number; triangleCount: number; textureCount: number },
        ) => {
          if (settled) return;
          settled = true;
          finishAsset(status, stats);
          activeGrab3DLoads = Math.max(0, activeGrab3DLoads - 1);
          // Let the current frame return before admitting the next model parse.
          window.setTimeout(pumpGrab3DQueue, isTouchDevice ? 110 : 35);
        };
        modelLoader.load(task.url, (gltf) => {
          const root = gltf.scene as THREE.Group;
          let meshCount = 0, triangleCount = 0;
          const sourceTextures = new Set<any>();
          root.traverse((object: THREE.Object3D) => {
            const mesh = object as THREE.Mesh;
            if (!mesh.isMesh) return;
            meshCount++;
            const indexCount = mesh.geometry.index?.count;
            const positionCount = mesh.geometry.getAttribute("position")?.count || 0;
            triangleCount += Math.floor((indexCount ?? positionCount) / 3);
            const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            materials.forEach((material: THREE.Material) => Object.values(material).forEach((value: any) => {
              if (value?.isTexture) sourceTextures.add(value);
            }));
          });
          const sourceAssetStats = { meshCount, triangleCount, textureCount: sourceTextures.size };
          if (meshCount === 0) {
            complete("failed");
            recordRuntimeError("EMPTY GLB · " + (task.url.split("/").pop()?.split("?")[0] || "unknown") + " · fallback used");
            console.warn("[Khoi Hunt] Grab3D returned an empty scene; using visible camp fallback:", task.url);
            addGrab3DFallback(task.url);
            return;
          }
          const mountPreparedAsset = () => {
            try {
              task.onReady(root, gltf.animations || []);
              complete("loaded", sourceAssetStats);
            } catch (error) {
              complete("failed");
              recordRuntimeError("ASSET MOUNT ERROR · " + (task.url.split("/").pop()?.split("?")[0] || "unknown") + " · " + (error instanceof Error ? error.message : String(error)));
              if (task.onError) task.onError();
              else addGrab3DFallback(task.url);
            }
          };
          try {
            prepareGrab3D(root);
            // Precompile an incoming asset against the live scene's lighting
            // before mounting it. This uses KHR_parallel_shader_compile where
            // supported and avoids compiling a new material on its first frame.
            void renderer.compileAsync(root, camera, scene).then(mountPreparedAsset).catch((error: unknown) => {
              recordRuntimeError("ASSET SHADER PREP · " + (task.url.split("/").pop()?.split("?")[0] || "unknown") + " · " + (error instanceof Error ? error.message : String(error)));
              // Shader precompile is an optimisation, never a reason to lose an asset.
              mountPreparedAsset();
            });
          } catch (error) {
            complete("failed");
            recordRuntimeError("ASSET SETUP ERROR · " + (task.url.split("/").pop()?.split("?")[0] || "unknown") + " · " + (error instanceof Error ? error.message : String(error)));
            if (task.onError) task.onError();
            else addGrab3DFallback(task.url);
          }
        }, undefined, (error: unknown) => {
          complete("failed");
          recordRuntimeError("ASSET LOAD FAILED · " + (task.url.split("/").pop()?.split("?")[0] || "unknown") + " · " + (error instanceof Error ? error.message : String(error)));
          if (task.onError) task.onError();
          else addGrab3DFallback(task.url);
        });
      }
    };
    const loadGrab3D = (url: string, onReady: (root: THREE.Group, animations: any[]) => void, onError?: () => void) => {
      grab3DQueue.push({ url, onReady, onError });
      pumpGrab3DQueue();
    };
    type StaticModelPlacement = { x: number; y: number; z: number; rotationY?: number; scale?: number };
    const addInstancedModelGrid = (source: THREE.Object3D, placements: StaticModelPlacement[], target: THREE.Group | THREE.Scene = scene) => {
      // Keep repeated models instanced, but bound each batch to a 64 m world
      // cell so a village prop at the far edge does not keep every other copy
      // alive in the camera frustum when only one settlement is visible.
      const cellSize = 64;
      const placementChunks = new Map<string, StaticModelPlacement[]>();
      placements.forEach((placement) => {
        const key = Math.floor(placement.x / cellSize) + ":" + Math.floor(placement.z / cellSize);
        const bucket = placementChunks.get(key) || [];
        bucket.push(placement);
        placementChunks.set(key, bucket);
      });
      source.updateMatrixWorld(true);
      const transform = new THREE.Object3D();
      const combined = new (THREE as any).Matrix4();
      source.traverse((object: THREE.Object3D) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        placementChunks.forEach((chunkPlacements) => {
          const instances = new (THREE as any).InstancedMesh(mesh.geometry, mesh.material, chunkPlacements.length);
          chunkPlacements.forEach((placement, index) => {
            transform.position.set(placement.x, placement.y + sampleKhoiTerrainHeight(placement.x, placement.z), placement.z);
            transform.rotation.set(0, placement.rotationY || 0, 0);
            transform.scale.setScalar(placement.scale || 1);
            transform.updateMatrix();
            combined.multiplyMatrices(transform.matrix, mesh.matrixWorld);
            instances.setMatrixAt(index, combined);
          });
          instances.count = chunkPlacements.length;
          instances.instanceMatrix.needsUpdate = true;
          instances.computeBoundingSphere();
          instances.castShadow = instances.receiveShadow = !isTouchDevice;
          target.add(instances);
        });
      });
    };
    const tumbleweeds: THREE.Object3D[] = [];
    loadGrab3D(ASSET_URLS.baobab, (source) => {
      fitModelHeight(source, 6.1);
      const placements = [[-20, -48], [31, -78], [-42, -132]].map(([x, z]) => ({ x, y: 0, z }));
      addInstancedModelGrid(source, placements);
      placements.forEach(({ x, z }) => {
        addCollider(x, z, .82, 6.1);
        addCollider(x, z, 2.8, 6.1, 2.2);
        addProjectileBlocker(x, z, 2.8, 6.1);
      });
    });
    // Replace the camp's temporary primitive props with the supplied CC0 models.
    loadGrab3D(ASSET_URLS.strawHut, (source) => {
      fitModelHeight(source, 5.6);
      const desiredHuts = [[-12, -8], [0, -15], [12, -8], [-12, 9], [12, 9]];
      const usedHutPositions: Array<{ x: number; z: number }> = [];
      const findHutPosition = (offsetX: number, offsetZ: number) => {
        for (let radius = 0; radius <= 14; radius += 2) {
          for (let step = 0; step < 12; step++) {
            const angle = step / 12 * Math.PI * 2;
            const x = villageCenter.x + offsetX + Math.cos(angle) * radius;
            const z = villageCenter.z + offsetZ + Math.sin(angle) * radius;
            if (!villageAreaClear(x, z, 3.4)) continue;
            if (usedHutPositions.some((point) => Math.hypot(point.x - x, point.z - z) < 8)) continue;
            usedHutPositions.push({ x, z });
            return { x, z };
          }
        }
        return { x: villageCenter.x + offsetX, z: villageCenter.z + offsetZ };
      };
      const hutPlacements: StaticModelPlacement[] = [{ x: -2.7, y: 0, z: -2.1, rotationY: Math.PI / 4 }];
      addCollider(-2.7, -2.1, 3.25, 5.6);
      addProjectileBlocker(-2.7, -2.1, 3.25, 5.6);
      desiredHuts.forEach(([offsetX, offsetZ], index) => {
        const point = findHutPosition(offsetX, offsetZ);
        hutPlacements.push({ x: point.x, y: 0, z: point.z, rotationY: (index % 4) * Math.PI / 2 + (index % 2 ? .12 : -.08) });
        addCollider(point.x, point.z, 3.25, 5.6);
        addProjectileBlocker(point.x, point.z, 3.25, 5.6);
      });
      // One instanced batch per source mesh replaces six independent hut trees.
      addInstancedModelGrid(source, hutPlacements);
      tent.visible = false;
    });
    loadGrab3D(ASSET_URLS.campfire, (fire) => {
      fitLongestSide(fire, 1.7);
      addInstancedModelGrid(fire, [
        { x: 2.35, y: 0, z: 1.65 },
        { x: villageCenter.x, y: 0, z: villageCenter.z + 8.5 },
      ]);
      fireRing.visible = false;
      campFire.visible = false;
    });
    loadGrab3D(ASSET_URLS.craftingTable, (table) => {
      fitModelHeight(table, 1.7);
      addInstancedModelGrid(table, [
        { x: 3.1, y: 0, z: -1 },
        { x: villageCenter.x - 8, y: 0, z: villageCenter.z + 5 },
      ]);
      addCollider(villageCenter.x - 8, villageCenter.z + 5, .72, 1.7);
      addProjectileBlocker(villageCenter.x - 8, villageCenter.z + 5, .72, 1.7);
      crate.visible = false;
      addCollider(3.1, -1, .72, 1.7);
      addProjectileBlocker(3.1, -1, .72, 1.7);
    });
    loadGrab3D(ASSET_URLS.firewoodPile, (pile) => {
      fitLongestSide(pile, 1.55);
      addInstancedModelGrid(pile, [
        { x: -4.7, y: 0, z: 1.8 },
        { x: villageCenter.x + 5.5, y: 0, z: villageCenter.z + 9.2 },
      ]);
      addCollider(-4.7, 1.8, .82, 1.1);
    });
    loadGrab3D(ASSET_URLS.woodLogBundle, (logs) => {
      fitLongestSide(logs, 1.25);
      addInstancedModelGrid(logs, [
        { x: 4.45, y: 0, z: 2.65 },
        { x: villageCenter.x - 5.5, y: 0, z: villageCenter.z + 9.2 },
      ]);
      addCollider(4.45, 2.65, .62, .7);
    });
    loadGrab3D(ASSET_URLS.villageWell, (well) => {
      fitModelHeight(well, 2.34);
      well.position.set(villageCenter.x, 0, villageCenter.z - 2.4);
      scene.add(well);
      addCollider(well.position.x, well.position.z, 1.15, 2.34);
      addProjectileBlocker(well.position.x, well.position.z, 1.15, 2.34);
    });
    loadGrab3D(ASSET_URLS.deadTree, (tree) => {
      fitModelHeight(tree, 4.6);
      tree.position.set(-42, 0, -36);
      scene.add(tree);
      addCollider(-42, -36, .58, 4.6);
      addProjectileBlocker(-42, -36, .58, 4.6);
    });
    loadGrab3D(ASSET_URLS.boulderRockSet, (source) => {
      fitLongestSide(source, 3.4);
      const placements = [[-14, -32], [15, -50], [-52, -82]].map(([x, z]) => ({ x, y: 0, z }));
      addInstancedModelGrid(source, placements);
      placements.forEach(({ x, z }) => {
        addCollider(x, z, 1.15, 1.2, 0, 1.45, 1.0);
        addProjectileBlocker(x, z, 1.15, 1.2, 1.45, 1.0);
      });
    }, () => {
      // The marked stone-gathering site must remain visible when the optional
      // remote model is unavailable or the player is offline.
      const stoneMaterial = new THREE.MeshStandardMaterial({ color: "#777365", roughness: 1 });
      const stones = new (THREE as any).InstancedMesh(new (THREE as any).IcosahedronGeometry(1, 1), stoneMaterial, 3);
      const transform = new THREE.Object3D();
      [[-52, -82, 1.05, .62, .82], [-50.9, -82.7, .62, .42, .55], [-53.1, -81.3, .56, .48, .48]].forEach(([x, z, sx, sy, sz], index) => {
        transform.position.set(x, sy, z); transform.rotation.set(index * .18, index * .7, index * .12); transform.scale.set(sx, sy, sz); transform.updateMatrix();
        stones.setMatrixAt(index, transform.matrix);
      });
      stones.instanceMatrix.needsUpdate = true; scene.add(stones);
      addCollider(-52, -82, 1.15, 1.2, 0, 1.45, 1.0);
      addProjectileBlocker(-52, -82, 1.15, 1.2, 1.45, 1.0);
    });
    loadGrab3D(ASSET_URLS.miningNode, (node) => {
      fitModelHeight(node, .94);
      node.position.set(-14, 0, -32);
      scene.add(node);
      addCollider(-14, -32, .78, .94);
      addProjectileBlocker(-14, -32, .78, .94);
    });
    loadGrab3D(ASSET_URLS.treeBranch, (source) => {
      fitLongestSide(source, 1.7);
      const placements = [[-8, -24], [12, -28], [-30, -58], [28, -72], [-58, -104], [54, -118]].map(([x, z], index) => ({ x, y: .015, z, rotationY: index * .83 }));
      addInstancedModelGrid(source, placements);
    }, () => {
      // A small local branch bundle keeps the stick-gathering point usable offline.
      const wood = new THREE.MeshStandardMaterial({ color: "#765331", roughness: 1 });
      const sticks = new THREE.Group();
      for (let index = 0; index < 4; index++) {
        const branch = new THREE.Mesh(new THREE.CylinderGeometry(.045, .06, 1.25, 5), wood);
        branch.position.set(-30 + (index - 1.5) * .18, .08, -58 + (index % 2) * .18);
        branch.rotation.z = (index - 1.5) * .13;
        branch.rotation.x = (index % 2 ? .12 : -.1);
        sticks.add(branch);
      }
      scene.add(sticks);
    });
    loadGrab3D(ASSET_URLS.woodenFence, (source) => {
      fitLongestSide(source, 3);
      const sections = [
        { x: -1.5, z: -7.2, rotationY: 0 }, { x: 1.5, z: -7.2, rotationY: 0 },
        { x: 7.2, z: -1.5, rotationY: Math.PI / 2 }, { x: 7.2, z: 1.5, rotationY: Math.PI / 2 },
        { x: 1.5, z: 7.2, rotationY: 0 }, { x: -1.5, z: 7.2, rotationY: 0 },
        { x: -7.2, z: 1.5, rotationY: Math.PI / 2 }, { x: -7.2, z: -1.5, rotationY: Math.PI / 2 },
      ];
      addInstancedModelGrid(source, sections.map((section) => ({ x: section.x, y: 0, z: section.z, rotationY: section.rotationY })));
      sections.forEach((section) => {
        // The source fence runs along +X. Rotate its collision footprint with
        // the visible section so horizontal and vertical rails both block correctly.
        const rotated = Math.abs(Math.sin(section.rotationY)) > .5;
        const radiusX = rotated ? .22 : 1.45;
        const radiusZ = rotated ? 1.45 : .22;
        addCollider(section.x, section.z, .18, 1.25, 0, radiusX, radiusZ);
        addProjectileBlocker(section.x, section.z, .18, 1.25, radiusX, radiusZ);
      });
    });
    loadGrab3D(ASSET_URLS.crater, (crater) => {
      fitModelHeight(crater, 1.65);
      crater.position.set(-27, 0, -102);
      scene.add(crater);
      // A crater is a depression, not a solid circular boulder. Keep its
      // centre traversable and model the raised rim with separated segments.
      for (let segment = 0; segment < 12; segment++) {
        const angle = segment / 12 * Math.PI * 2;
        const rimX = -27 + Math.cos(angle) * 3.65, rimZ = -102 + Math.sin(angle) * 3.65;
        addCollider(rimX, rimZ, .78, 1.65);
        addProjectileBlocker(rimX, rimZ, .78, 1.65);
      }
    });
    // Shallow water is a visual surface over the ground plane, never a solid body.
    const waterSurface = new THREE.Mesh(new THREE.CircleGeometry(waterhole.radius, 48), new THREE.MeshStandardMaterial({ color: "#4d817b", roughness: .2, metalness: .04, transparent: true, opacity: .76, depthWrite: false, side: (THREE as any).DoubleSide }));
    waterSurface.rotation.x = -Math.PI / 2; waterSurface.position.set(waterhole.x, -.015, waterhole.z); scene.add(waterSurface);
    const waterRim = new THREE.Mesh(new (THREE as any).RingGeometry(waterhole.radius + .25, waterhole.shoreRadius, 48), new THREE.MeshStandardMaterial({ color: "#b29a68", roughness: 1, side: (THREE as any).DoubleSide }));
    waterRim.rotation.x = -Math.PI / 2; waterRim.position.set(waterhole.x, -.035, waterhole.z); scene.add(waterRim);
    const reedMat = new THREE.MeshStandardMaterial({ color: "#7c8750", roughness: 1 });
    const reedGeometry = new THREE.ConeGeometry(.09, 1, 4);
    const reedInstances = new (THREE as any).InstancedMesh(reedGeometry, reedMat, 30);
    const reedTransform = new THREE.Object3D();
    for (let i = 0; i < 30; i++) {
      const angle = i / 30 * Math.PI * 2;
      const height = .72 + (i % 3) * .12;
      reedTransform.position.set(
        waterhole.x + Math.cos(angle) * (waterhole.radius + .65),
        height / 2,
        waterhole.z + Math.sin(angle) * (waterhole.radius + .65),
      );
      reedTransform.rotation.set(0, 0, Math.cos(angle) * .12);
      reedTransform.scale.set(1, height, 1);
      reedTransform.updateMatrix();
      reedInstances.setMatrixAt(i, reedTransform.matrix);
    }
    reedInstances.instanceMatrix.needsUpdate = true;
    reedInstances.computeBoundingSphere();
    reedInstances.castShadow = false;
    scene.add(reedInstances);
    const waterRipples: THREE.Mesh[] = [];
    const coastalPlayerRipple = new THREE.Mesh(
      new (THREE as any).RingGeometry(.48, .6, 24),
      new THREE.MeshBasicMaterial({ color: "#d2e9df", transparent: true, opacity: .28, depthWrite: false, side: (THREE as any).DoubleSide }),
    );
    coastalPlayerRipple.rotation.x = -Math.PI / 2;
    coastalPlayerRipple.visible = false;
    scene.add(coastalPlayerRipple);
    for (let i = 0; i < 3; i++) {
      const ripple = new THREE.Mesh(new (THREE as any).RingGeometry(.45, .52, 32), new THREE.MeshBasicMaterial({ color: "#c4e0d1", transparent: true, opacity: .42, side: (THREE as any).DoubleSide, depthWrite: false }));
      ripple.rotation.x = -Math.PI / 2; ripple.position.set(waterhole.x + (i - 1) * 1.7, .075 + i * .001, waterhole.z + (i % 2 ? .8 : -.8));
      scene.add(ripple); waterRipples.push(ripple);
    }
    // Avoid a second raised bowl over the walkable flat water plane.
    loadGrab3D(ASSET_URLS.puddle, (source) => {
      fitLongestSide(source, 3.05);
      addInstancedModelGrid(source, [{ x: 4, y: -.035, z: -24 }, { x: -15, y: -.035, z: -58 }]);
    });
    loadGrab3D(ASSET_URLS.clover, (source) => {
      fitLongestSide(source, 0.42);
      const placements: StaticModelPlacement[] = [];
      for (let i = 0; i < 12; i += 1) {
        placements.push({ x: (random() - 0.5) * 46, y: 0.015, z: -18 - random() * 88, rotationY: random() * Math.PI * 2 });
      }
      addInstancedModelGrid(source, placements);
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

    // These Grab3D modules are authored as 4 m Y-up tiles. Instancing shares
    // their geometry/materials instead of adding dozens of independent meshes.
    loadGrab3D(ASSET_URLS.beachSegment, (beach) => {
      const placements: StaticModelPlacement[] = [];
      for (let column = 0; column < 18; column++) {
        placements.push({ x: (column - 8.5) * 4, y: -.19, z: -592 });
      }
      addInstancedModelGrid(beach, placements);
    }, () => {
      const fallbackBeach = new THREE.Mesh(new THREE.PlaneGeometry(72, 4), new THREE.MeshStandardMaterial({ color: "#d6c39b", roughness: 1 }));
      fallbackBeach.rotation.x = -Math.PI / 2;
      fallbackBeach.position.set(0, -.035, -592);
      scene.add(fallbackBeach);
    });
    // Shoreline foam is generated by the continuous ocean surface shader; no tiled wave assets are required.
    // Stagger dune groups along both sides of the approach, leaving a generous
    // central sightline and walking lane all the way to the beach.
    const dunePositions: Array<[number, number, number, number]> = [
      [-23, -510, -.18, .9], [-31, -526, .12, 1.15], [-25, -544, -.35, .82],
      [-35, -560, .2, 1.2], [-25, -576, -.12, .95], [-42, -584, .3, 1.05],
      [24, -516, .22, 1.05], [33, -532, -.14, .88], [25, -550, .32, 1.22],
      [37, -566, -.18, .92], [26, -580, .12, 1.15], [43, -586, -.28, .86],
    ];
    const addDuneCollisions = () => dunePositions.forEach(([x, z, , scale = 1]) => {
      const radius = 3.1 * scale;
      addCollider(x, z, radius, 1.8 * scale, 0, radius, 2.7 * scale);
      addProjectileBlocker(x, z, radius, 1.8 * scale, radius, 2.7 * scale, 0, .9 * scale, .9 * scale, true);
    });
    loadGrab3D(ASSET_URLS.sandDune, (dune) => {
      fitLongestSide(dune, 6);
      addInstancedModelGrid(dune, dunePositions.map(([x, z, rotationY, scale]) => ({ x, y: 0, z, rotationY, scale })));
      addDuneCollisions();
    }, () => {
      const fallbackRoot = new THREE.Group();
      const fallbackDune = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ color: "#b79c6c", roughness: 1 }));
      fallbackDune.scale.set(3, 1.05, 2.7);
      fallbackDune.position.y = 1.05;
      fallbackRoot.add(fallbackDune);
      addInstancedModelGrid(fallbackRoot, dunePositions.map(([x, z, rotationY, scale]) => ({ x, y: 0, z, rotationY, scale })));
      addDuneCollisions();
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
    const outcropInstances = new (THREE as any).InstancedMesh(new (THREE as any).DodecahedronGeometry(1, 0), outcropMat, outcropPositions.length);
    outcropPositions.forEach(([x, groundOffset, z], index) => {
      vegetationTransform.position.set(x, groundOffset + .95, z);
      vegetationTransform.rotation.set(index * .13, index * .47, index * .09);
      vegetationTransform.scale.set(1.25 + (index % 3) * .35, 1.1 + (index % 2) * .3, 1.15 + (index % 4) * .22);
      vegetationTransform.updateMatrix();
      outcropInstances.setMatrixAt(index, vegetationTransform.matrix);
      addCollider(x, z, 2.15, 3.2);
      addProjectileBlocker(
        x, z, 1.65, 3.2,
        (1.25 + (index % 3) * .35) * 1.05,
        (1.15 + (index % 4) * .22) * 1.05,
        0, groundOffset + .95, (1.1 + (index % 2) * .3) * 1.05, true,
      );
    });
    outcropInstances.instanceMatrix.needsUpdate = true;
    outcropInstances.castShadow = !isTouchDevice;
    scene.add(outcropInstances);
    // Batch thornveld trees into four draw calls rather than 52 meshes.
    const thornTrunks = new (THREE as any).InstancedMesh(new THREE.CylinderGeometry(.12, .22, 2.25, 6), trunkMat, 26);
    const thornCrowns = new (THREE as any).InstancedMesh(new THREE.SphereGeometry(1, 8, 6), treeMat, 26);
    for (let i = 0; i < 26; i++) {
      const x = 62 + (random() - .5) * 62, z = -34 - random() * 175;
      if (Math.hypot(x - waterhole.x, z - waterhole.z) < waterhole.shoreRadius + 4) continue;
      vegetationTransform.position.set(x, 1.12, z); vegetationTransform.rotation.set(0, 0, 0); vegetationTransform.scale.set(1, 1, 1); vegetationTransform.updateMatrix();
      thornTrunks.setMatrixAt(i, vegetationTransform.matrix);
      vegetationTransform.position.set(x, 2.45, z);
      vegetationTransform.scale.set(1.7 + random() * .9, .55 + random() * .3, 1.4 + random() * .8); vegetationTransform.updateMatrix();
      thornCrowns.setMatrixAt(i, vegetationTransform.matrix);
      addCollider(x, z, .58, 2.25); addCollider(x, z, 1.9, 3.1, 1.9); addProjectileBlocker(x, z, 1.9, 3.1);
    }
    thornTrunks.instanceMatrix.needsUpdate = thornCrowns.instanceMatrix.needsUpdate = true;
    thornTrunks.castShadow = thornCrowns.castShadow = !isTouchDevice;
    scene.add(thornTrunks, thornCrowns);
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
      if (isTouchDevice) {
        // The owner-supplied animated model is a 20 MB / 800k-triangle asset.
        // Use a compact, recognizable African crested-porcupine LOD on phones
        // so approaching this animal never triggers a large download/parse hitch.
        const bodyMat = new THREE.MeshStandardMaterial({ color: "#40372f", roughness: .94 });
        const faceMat = new THREE.MeshStandardMaterial({ color: "#5b493b", roughness: .92 });
        const noseMat = new THREE.MeshStandardMaterial({ color: "#201d1a", roughness: .8 });
        const darkQuillMat = new THREE.MeshStandardMaterial({ color: "#242321", roughness: .9 });
        const paleQuillMat = new THREE.MeshStandardMaterial({ color: "#d8d0bd", roughness: .9 });
        const body = new THREE.Mesh(new THREE.SphereGeometry(.34, 12, 8), bodyMat);
        body.position.set(0, .39, 0); body.scale.set(1, .82, 1.28); porcupine.add(body);
        const head = new THREE.Mesh(new THREE.SphereGeometry(.19, 10, 8), faceMat);
        head.position.set(0, .43, -.43); head.scale.set(.92, .9, 1.12); porcupine.add(head);
        const muzzle = new THREE.Mesh(new THREE.SphereGeometry(.105, 8, 6), faceMat);
        muzzle.position.set(0, .35, -.59); muzzle.scale.set(1, .78, 1.25); porcupine.add(muzzle);
        const nose = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), noseMat);
        nose.position.set(0, .37, -.72); porcupine.add(nose);
        const mobileLegs: THREE.Group[] = [];
        for (const side of [-1, 1]) {
          const ear = new THREE.Mesh(new THREE.SphereGeometry(.075, 8, 6), faceMat);
          ear.position.set(side * .16, .57, -.47); ear.scale.set(.65, .8, .45); porcupine.add(ear);
          for (const z of [-.27, .27]) {
            const pivot = new THREE.Group();
            pivot.position.set(side * .2, .23, z);
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(.045, .055, .22, 6), faceMat);
            leg.position.y = -.11; pivot.add(leg); porcupine.add(pivot); mobileLegs.push(pivot);
          }
        }
        porcupine.userData.mobileLegs = mobileLegs;
        const quillCrest = new THREE.Group();
        const quillGeometry = new THREE.ConeGeometry(.035, .48, 5);
        const darkQuills = new (THREE as any).InstancedMesh(quillGeometry, darkQuillMat, 24);
        const paleQuills = new (THREE as any).InstancedMesh(quillGeometry, paleQuillMat, 12);
        const quillTransform = new THREE.Object3D();
        const up = new THREE.Vector3(0, 1, 0);
        let darkIndex = 0, paleIndex = 0;
        for (let index = 0; index < 36; index++) {
          const row = Math.floor(index / 9), column = index % 9;
          const x = (column - 4) * .075, z = .12 + row * .13;
          const direction = new THREE.Vector3(x * .45, .82, .42 + row * .06).normalize();
          quillTransform.position.set(x, .64 - Math.abs(x) * .18, z);
          quillTransform.quaternion.setFromUnitVectors(up, direction);
          quillTransform.scale.set(1, 1, 1); quillTransform.updateMatrix();
          if (index % 3 === 0) paleQuills.setMatrixAt(paleIndex++, quillTransform.matrix);
          else darkQuills.setMatrixAt(darkIndex++, quillTransform.matrix);
        }
        darkQuills.count = darkIndex; paleQuills.count = paleIndex;
        darkQuills.instanceMatrix.needsUpdate = paleQuills.instanceMatrix.needsUpdate = true;
        quillCrest.add(darkQuills, paleQuills);
        porcupine.add(quillCrest);
        porcupine.userData.quillCrest = quillCrest;
        return;
      }
      loadGrab3D(ASSET_URLS.porcupine, (visual, animations) => {
        visual.rotation.y = Math.PI; // Match the hunter's -Z gameplay-forward convention.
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
    lion.position.set(LION_DENS[0].x, 0, LION_DENS[0].z);
    scene.add(lion);
    const extraLions = LION_DENS.slice(1).map((den) => {
      const root = new THREE.Group();
      root.position.set(den.x, 0, den.z);
      scene.add(root);
      return {
        id: den.id, den, root, home: new THREE.Vector3(den.x, 0, den.z),
        health: LION_MAX_HEALTH, dead: false, deadAt: 0, deadUntil: 0,
        loaded: false, visual: null as THREE.Group | null, mixer: null as any,
        actions: {} as Record<string, any>, activeAction: "", mode: "patrol" as "patrol" | "stalk" | "chase" | "attack" | "watch", cooldown: 2.5, walkPhase: 0,
        carcassUpdatedAt: 0, lastFarUpdate: 0,
      };
    });
    let lionHealth = LION_MAX_HEALTH;
    let lionDead = false;
    let lionDeadUntil = 0;
    let lionCarcassAt = 0;
    let lionCarcassVisualUpdatedAt = 0;
    try {
      const savedPredator = JSON.parse(window.localStorage.getItem("khoi-hunt-predator-state") || "null");
      if (savedPredator && Number.isFinite(savedPredator.deadUntil) && savedPredator.deadUntil > Date.now()) {
        lionDead = true;
        lionDeadUntil = savedPredator.deadUntil;
        lionCarcassAt = Number.isFinite(savedPredator.deadAt) ? savedPredator.deadAt : getLegacyCarcassStartedAt(lionDeadUntil);
        lionHealth = 0;
        lion.rotation.z = -Math.PI / 2;
      }
      if (Array.isArray(savedPredator?.lions)) {
        extraLions.forEach((predator) => {
          const saved = savedPredator.lions.find((entry: any) => entry?.id === predator.id);
          if (saved && Number.isFinite(saved.deadUntil) && saved.deadUntil > Date.now()) {
            predator.dead = true; predator.deadAt = Number.isFinite(saved.deadAt) ? saved.deadAt : getLegacyCarcassStartedAt(saved.deadUntil);
            predator.deadUntil = saved.deadUntil; predator.health = 0; predator.root.rotation.z = -Math.PI / 2;
          }
        });
      }
    } catch { /* predator starts alive when no valid local state exists */ }
    const persistPredatorState = () => {
      try {
        window.localStorage.setItem("khoi-hunt-predator-state", JSON.stringify({
          version: 3,
          deadAt: lionCarcassAt, deadUntil: lionDeadUntil,
          lions: extraLions.map((predator) => ({ id: predator.id, deadAt: predator.deadAt, deadUntil: predator.deadUntil })),
        }));
      } catch { /* predator lifecycle remains active in this session */ }
    };
    let lionVisual: THREE.Group | null = null;
    let lionVisualBaseY = 0;
    let lionWalkPhase = 0;
    let lionMixer: any = null;
    let lionActions: Record<string, any> = {};
    let activeLionAction = "";
    let lionAttackCooldown = 0;
    let playerHealth = 100;
    let lionMode: "patrol" | "stalk" | "chase" | "attack" | "watch" = "patrol";
    let lionLoaded = false, lionRequested = false;
    let lionVisualBaseScale = new THREE.Vector3(1, 1, 1);
    const lionCarcassTint = new THREE.Color("#554b3c");
    const lionCarcassMaterials: Array<{ mesh: THREE.Mesh; original: THREE.Material | THREE.Material[]; decayed: THREE.Material | THREE.Material[] }> = [];
    const applyLionCarcassDecay = (progress: number) => {
      if (!lionVisual) return;
      if (!lionCarcassMaterials.length) {
        lionVisual.traverse((object: THREE.Object3D) => {
          const mesh = object as THREE.Mesh;
          if (!mesh.isMesh) return;
          const original = mesh.material;
          const cloneOne = (material: THREE.Material) => material.clone();
          const decayed = Array.isArray(original) ? original.map(cloneOne) : cloneOne(original);
          mesh.material = decayed;
          lionCarcassMaterials.push({ mesh, original, decayed });
        });
      }
      lionCarcassMaterials.forEach(({ original, decayed }) => {
        const originals = Array.isArray(original) ? original : [original];
        const decayedMaterials = Array.isArray(decayed) ? decayed : [decayed];
        originals.forEach((material, index) => {
          const sourceColor = (material as THREE.Material & { color?: THREE.Color }).color;
          const targetColor = (decayedMaterials[index] as THREE.Material & { color?: THREE.Color }).color;
          if (sourceColor && targetColor) targetColor.copy(sourceColor).lerp(lionCarcassTint, progress * .62);
        });
      });
      lionVisual.scale.copy(lionVisualBaseScale).multiplyScalar(1 - progress * .08);
      lionVisual.position.y = lionVisualBaseY - progress * .1;
    };
    const restoreLionCarcassVisual = () => {
      lionCarcassMaterials.forEach(({ mesh, original, decayed }) => {
        mesh.material = original;
        (Array.isArray(decayed) ? decayed : [decayed]).forEach((material) => material.dispose());
      });
      lionCarcassMaterials.length = 0;
      if (lionVisual) {
        lionVisual.scale.copy(lionVisualBaseScale);
        lionVisual.position.y = lionVisualBaseY;
      }
    };
    let lionTemplateVisual: THREE.Group | null = null;
    let lionTemplateAnimations: any[] = [];
    const mountAdditionalLions = (sourceVisual: THREE.Group, animations: any[]) => {
      lionTemplateVisual = sourceVisual;
      lionTemplateAnimations = animations;
    };
    const mountAdditionalLion = (predator: typeof extraLions[number]) => {
      if (predator.loaded || !lionTemplateVisual) return;
      const visual = SkeletonUtils.clone(lionTemplateVisual) as THREE.Group;
      visual.scale.copy(lionTemplateVisual.scale);
      visual.position.y = lionTemplateVisual.position.y;
      visual.rotation.copy(lionTemplateVisual.rotation);
      visual.traverse((object: THREE.Object3D) => {
        const mesh = object as THREE.Mesh;
        if (mesh.isMesh) mesh.castShadow = mesh.receiveShadow = !isTouchDevice;
      });
      predator.visual = visual;
      visual.userData.baseScale = visual.scale.x;
      visual.userData.baseY = visual.position.y;
      predator.root.add(visual);
      predator.loaded = true;
      if (predator.dead) predator.root.rotation.z = -Math.PI / 2;
      if (lionTemplateAnimations.length) {
        predator.mixer = new (THREE as any).AnimationMixer(visual);
        const find = (pattern: RegExp) => lionTemplateAnimations.find((clip: any) => pattern.test(clip.name));
        const idle = find(/idle|rest/i), walk = find(/walk|stalk/i), run = find(/run|trot/i), attack = find(/attack|bite|pounce|eat/i);
        if (idle) predator.actions.idle = predator.mixer.clipAction(idle);
        if (walk) predator.actions.walk = predator.mixer.clipAction(walk);
        if (run) predator.actions.run = predator.mixer.clipAction(run);
        if (attack) {
          predator.actions.attack = predator.mixer.clipAction(attack);
          predator.actions.attack.setLoop((THREE as any).LoopOnce, 1);
          predator.actions.attack.clampWhenFinished = true;
        }
        if (predator.actions.idle) { predator.actions.idle.play(); predator.activeAction = "idle"; }
        if (predator.dead) predator.mixer.stopAllAction();
      }
    };
    const mountLion = (visual: THREE.Group, animations: any[]) => {
      visual.rotation.y = Math.PI; // Animundo's GLB faces +Z; the game world faces -Z.
      const bounds = new (THREE as any).Box3().setFromObject(visual);
      const dimensions = bounds.getSize(new THREE.Vector3());
      // The previous 1.28-unit target read as a small, light-bodied cat at
      // normal gameplay distance. Give the adult lion a stronger, more
      // imposing silhouette while retaining the source rig and its animations.
      const scale = 1.58 / (dimensions.y || 1.56);
      visual.scale.set(scale * 1.12, scale * 1.08, scale * 1.16);
      visual.position.y = -bounds.min.y * scale * 1.08;
      visual.traverse((object: THREE.Object3D) => {
        const mesh = object as THREE.Mesh;
        if (mesh.isMesh) mesh.castShadow = mesh.receiveShadow = !isTouchDevice;
      });
      lionVisual = visual;
      lionVisualBaseY = visual.position.y;
      lionVisualBaseScale.copy(visual.scale);
      lion.add(visual);
      lionLoaded = true;
      if (lionDead) {
        lion.rotation.z = -Math.PI / 2;
        applyLionCarcassDecay(getCarcassDecayProgress(Date.now(), lionCarcassAt));
      }
      if (animations.length) {
        lionMixer = new (THREE as any).AnimationMixer(visual);
        const find = (pattern: RegExp) => animations.find((clip: any) => pattern.test(clip.name));
        const idle = find(/idle|rest/i);
        const walk = find(/walk|stalk/i);
        const run = find(/run|trot/i);
        const attack = find(/attack|bite|pounce|eat/i);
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
      mountAdditionalLions(visual, animations);
    };
    const mountLionFallback = () => {
      // Keep the predator gameplay-critical even if its optional remote GLB fails.
      const root = new THREE.Group();
      const coat = new THREE.MeshStandardMaterial({ color: "#b77c37", roughness: .94 });
      const mane = new THREE.MeshStandardMaterial({ color: "#593923", roughness: .98 });
      const muzzle = new THREE.MeshStandardMaterial({ color: "#d7b98b", roughness: .96 });
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(.31, .5, 5, 8), coat);
      body.rotation.x = Math.PI / 2; body.position.set(0, .82, .02); body.scale.set(1, 1, 1.25); root.add(body);
      const maneShape = new THREE.Mesh(new THREE.SphereGeometry(.38, 12, 9), mane);
      maneShape.position.set(0, 1.13, -.36); maneShape.scale.set(1.05, 1.08, .92); root.add(maneShape);
      const head = new THREE.Mesh(new THREE.SphereGeometry(.21, 10, 8), coat);
      head.position.set(0, 1.19, -.68); root.add(head);
      const snout = new THREE.Mesh(new THREE.SphereGeometry(.12, 9, 7), muzzle);
      snout.position.set(0, 1.1, -.86); snout.scale.set(1, .72, 1.15); root.add(snout);
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(.075, 8, 6), mane);
        ear.position.set(side * .17, 1.36, -.62); ear.scale.set(.8, 1.15, .65); root.add(ear);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(.065, .085, .7, 7), coat);
        leg.position.set(side * .22, .36, -.28); root.add(leg);
        const farLeg = leg.clone(); farLeg.position.z = .38; root.add(farLeg);
      }
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(.025, .04, .62, 6), coat);
      tail.position.set(0, .92, .58); tail.rotation.x = -.72; root.add(tail);
      const tailTuft = new THREE.Mesh(new THREE.ConeGeometry(.075, .2, 6), mane);
      tailTuft.position.set(0, 1.19, .8); tailTuft.rotation.x = -.72; root.add(tailTuft);
      // Keep the offline fallback visually consistent with the larger adult
      // lion asset: broader shoulders, deeper chest and a heavier overall frame.
      root.scale.set(1.2, 1.16, 1.2);
      root.traverse((object: THREE.Object3D) => {
        const mesh = object as THREE.Mesh;
        if (mesh.isMesh) mesh.castShadow = mesh.receiveShadow = !isTouchDevice;
      });
      lionVisual = root;
      lionVisualBaseY = 0;
      lionVisualBaseScale.copy(root.scale);
      lion.add(root);
      lionLoaded = true;
      if (lionDead) {
        lion.rotation.z = -Math.PI / 2;
        applyLionCarcassDecay(getCarcassDecayProgress(Date.now(), lionCarcassAt));
      }
      mountAdditionalLions(root, []);
    };
    const loadLion = () => {
      if (lionRequested) return;
      lionRequested = true;
      // Prioritise the small, locally bundled predator model while the title
      // screen is still open so it cannot introduce a new decode hitch when
      // the hunter reaches its territory later in the run.
      grab3DQueue.unshift({
        url: ASSET_URLS.animatedLion,
        onReady: (visual, animations) => {
          try { mountLion(visual, animations); }
          catch (error) {
            recordRuntimeError("LION MODEL SETUP · " + (error instanceof Error ? error.message : String(error)));
            mountLionFallback();
          }
        },
        onError: mountLionFallback,
      });
      pumpGrab3DQueue();
    };
    loadLion();
    let hunterMixer: any = null;
    // SkeletonUtils.retargetClip emits .bones[...] tracks bound relative to a SkinnedMesh.
    // Keep its mixer rooted at that mesh rather than the enclosing GLTF scene group.
    let hunterRetargetMixer: any = null;
    let hunterActions: Record<string, any> = {};
    const archerBones: Array<{ bone: any; rest: any; side: "left" | "right"; forearm: boolean }> = [];
    let activeHunterAction = "";
    // Preserve one-shot requests while remote FBX clips are still loading.
    let flightOneShotAction: "takeoff" | "land" | "landAlt" | null = null;
    let flightOneShotElapsed = 0;
    let flightOneShotRestart = false;
    let previousAnimationFlightState: FlightMotion["state"] = "grounded";
    // Keep fast-flight selection stable around the transition speed.
    let superFlightSelected = false;
    let flightGaitPhase = 0;
    let flightLegsActive = false;
    const flightLegBones: Array<{ bone: any; rest: any; side: "left" | "right"; role: "upper" | "lower" | "foot" }> = [];
    const flightLegAxis = new THREE.Vector3(1, 0, 0);
    // The installed Three.js runtime exposes Quaternion, but this project's namespace typings omit it.
    const flightLegOffset: any = new (THREE as any).Quaternion();
    const loadStatus = { hunter: "loading", impala: "loading" };
    // The hunter is loaded from the owner's public Dropbox GLB link. Keep the
    // procedural model as an offline/network fallback; the asset itself is CC0.
    const hunterAssetUrl = "https://dl.dropboxusercontent.com/scl/fi/g907cxahxczpus21o4qfo/grab3d-cozy-character.glb?rlkey=nyjyvw9kkcrgv8jkjgl0137ys&dl=0";
    const finishHunterAsset = beginAssetLoad(hunterAssetUrl);
    modelLoader.load(
      hunterAssetUrl,
      (gltf) => {
        const visual = gltf.scene;
        visual.rotation.y = Math.PI; // Grab3D face details point +Z; gameplay forward is -Z.
        const bounds = new (THREE as any).Box3().setFromObject(visual);
        const dimensions = bounds.getSize(new THREE.Vector3());
        const modelScale = dimensions.y > 0 ? 1.55 / dimensions.y : 1;
        visual.scale.setScalar(modelScale);
        visual.position.y = -bounds.min.y * modelScale;
        visual.userData.hunterBaseY = visual.position.y;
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
          // Normalise first, then recognise Mixamo names (LeftHand/LeftUpLeg)
          // and Blender/Grab3D names (upperLeg.L, thigh_l, foot_r). Include
          // leg and foot suffixes: stripping punctuation turns upperLeg.L into
          // upperlegl, which the old arm-only suffix matcher silently skipped.
          const side = /left/.test(name) || /(arm|shoulder|forearm|hand|thigh|upleg|upperleg|lowerleg|calf|shin|leg|foot|toe)l$/.test(name)
            ? "left"
            : /right/.test(name) || /(arm|shoulder|forearm|hand|thigh|upleg|upperleg|lowerleg|calf|shin|leg|foot|toe)r$/.test(name)
              ? "right"
              : null;
          if (!side) return;
          const rest = bone.quaternion.clone();
          if (/(arm|shoulder|forearm|hand)/.test(name)) {
            archerBones.push({ bone, rest, side, forearm: /forearm|lowerarm|hand/.test(name) });
            if (side === "right" && /hand/.test(name) && !rightHandBone) rightHandBone = bone;
            if (side === "right" && /(forearm|lowerarm)/.test(name) && !rightForearmBone) rightForearmBone = bone;
          }
          const role = /(upleg|upperleg|thigh)/.test(name) ? "upper"
            : /(lowerleg|calf|shin|leg)/.test(name) ? "lower"
              : /(foot|toe)/.test(name) ? "foot" : null;
          if (role) flightLegBones.push({ bone, rest, side, role });
        });
        hunterMixer = new (THREE as any).AnimationMixer(visual);
        const idle = gltf.animations.find((clip: any) => /idle/i.test(clip.name));
        const walk = gltf.animations.find((clip: any) => /walk/i.test(clip.name));
        const run = gltf.animations.find((clip: any) => /run/i.test(clip.name));
        const fly = gltf.animations.find((clip: any) => /fly|flight|hover|airborne|glide/i.test(clip.name));
        const isFlightLegTrack = (track: any) => /(?:left|right|(?:_|\.)[lr](?:\]|\.|$))/i.test(track.name) && /(up.?leg|upper.?leg|thigh|lower.?leg|calf|shin|leg|foot|toe)/i.test(track.name);
        const takeoff = gltf.animations.find((clip: any) => /take.?off|jump.?start|launch|jump/i.test(clip.name));
        const land = gltf.animations.find((clip: any) => /land(ing)?|touch.?down|fall.?to.?ground/i.test(clip.name));
        if (idle) hunterActions.idle = hunterMixer.clipAction(idle);
        if (walk) hunterActions.walk = hunterMixer.clipAction(walk);
        if (run) hunterActions.run = hunterMixer.clipAction(run);
        // Stationary airborne hover should use the hunter's upright breathing
        // idle pose, not the horizontal freehang/forward-flight animation.
        if (hunterActions.idle) hunterActions.hover = hunterActions.idle;
        if (fly) {
          // Keep the authored freehang upper-body pose, but leave the legs
          // available for the retargeted running cycle during forward flight.
          const upperBodyTracks = fly.tracks.filter((track: any) => !isFlightLegTrack(track));
          const flightBodyClip = upperBodyTracks.length
            ? new (THREE as any).AnimationClip("hunter-flight-upper-body", fly.duration, upperBodyTracks)
            : fly;
          hunterActions.fly = hunterMixer.clipAction(flightBodyClip);
        }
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
        // Retarget the supplied animation-only Mixamo FBX clips onto the
        // existing Grab3D skinned mesh; the hunter model/controller stay intact.
        const targetSkins: any[] = [];
        visual.traverse((object: THREE.Object3D) => {
          if ((object as any).isSkinnedMesh) targetSkins.push(object as any);
        });
        const targetSkin = targetSkins[0];
        if (targetSkin) {
          hunterRetargetMixer = new (THREE as any).AnimationMixer(targetSkin);
          const fbxLoader: any = new FBXLoader();
          const targetToMixamo: Record<string, string> = {
            hips: "mixamorig9:Hips", spine: "mixamorig9:Spine", chest: "mixamorig9:Spine2",
            neck: "mixamorig9:Neck", head: "mixamorig9:Head",
            "shoulder.L": "mixamorig9:LeftShoulder", "upperArm.L": "mixamorig9:LeftArm",
            "lowerArm.L": "mixamorig9:LeftForeArm", "hand.L": "mixamorig9:LeftHand",
            "shoulder.R": "mixamorig9:RightShoulder", "upperArm.R": "mixamorig9:RightArm",
            "lowerArm.R": "mixamorig9:RightForeArm", "hand.R": "mixamorig9:RightHand",
            "upperLeg.L": "mixamorig9:LeftUpLeg", "lowerLeg.L": "mixamorig9:LeftLeg", "foot.L": "mixamorig9:LeftFoot",
            "upperLeg.R": "mixamorig9:RightUpLeg", "lowerLeg.R": "mixamorig9:RightLeg", "foot.R": "mixamorig9:RightFoot",
          };
          let mixamoLoadIndex = 0;
          const loadMixamoAction = (actionName: string, url: string, repeats: boolean) => {
            // Load flight transitions immediately; delayed loading could outlast take-off.
            const launchDelay = actionName === "takeoff" || actionName === "land"
              ? 0 : mixamoLoadIndex++ * (isTouchDevice ? 240 : 70);
            window.setTimeout(() => {
              const finishActionAsset = beginAssetLoad(url);
              fbxLoader.load(url, (fbx: any) => {
              const sourceClip = fbx.animations?.[0];
              if (!sourceClip) {
                finishActionAsset("failed");
                recordRuntimeError("ANIMATION CLIP MISSING · " + actionName);
                return;
              }
              const sourceHelper: any = new (THREE as any).SkeletonHelper(fbx);
              if (!sourceHelper.bones.length) {
                sourceHelper.dispose();
                finishActionAsset("failed");
                recordRuntimeError("ANIMATION SKELETON MISSING · " + actionName);
                return;
              }
              try {
                const sourceSkeleton = new (THREE as any).Skeleton(sourceHelper.bones);
                const retargeted = SkeletonUtils.retargetClip(targetSkin, sourceSkeleton, sourceClip, {
                  names: targetToMixamo,
                  hip: "mixamorig9:Hips",
                  hipInfluence: new THREE.Vector3(0, 1, 0),
                  preserveBoneMatrix: true,
                  preserveBonePositions: true,
                  useFirstFramePosition: false,
                  scale: 1,
                } as any);
                const tracks = retargeted.tracks.filter((track: any) =>
                  !(track.name.toLowerCase().includes("hips") && track.name.toLowerCase().endsWith(".position")),
                );
                const isFlightLegTrack = (track: any) => /(?:left|right|(?:_|\.)[lr](?:\]|\.|$))/i.test(track.name) && /(up.?leg|upper.?leg|thigh|lower.?leg|calf|shin|leg|foot|toe)/i.test(track.name);
                const clip = new (THREE as any).AnimationClip(`mixamo-${actionName}`, retargeted.duration, tracks);
                if (actionName === "run") {
                  const legTracks = tracks.filter((track: any) => isFlightLegTrack(track));
                  if (legTracks.length < 2) throw new Error("run retarget produced fewer than two usable leg tracks");
                  if (legTracks.length) {
                    const legClip = new (THREE as any).AnimationClip("mixamo-flight-running-legs", retargeted.duration, legTracks);
                    const legAction = hunterRetargetMixer.clipAction(legClip);
                    legAction.setLoop((THREE as any).LoopRepeat, Infinity);
                    legAction.clampWhenFinished = false;
                    legAction.setEffectiveWeight(0);
                    hunterActions.runLegs = legAction;
                  }
                }
                let actionClip = clip;
                if (actionName === "fly") {
                  const upperBodyTracks = tracks.filter((track: any) => !isFlightLegTrack(track));
                  if (upperBodyTracks.length) actionClip = new (THREE as any).AnimationClip("mixamo-flight-upper-body", retargeted.duration, upperBodyTracks);
                }
                const action = hunterRetargetMixer.clipAction(actionClip);
                action.setLoop(repeats ? (THREE as any).LoopRepeat : (THREE as any).LoopOnce, repeats ? Infinity : 1);
                action.clampWhenFinished = !repeats;
                const previous = hunterActions[actionName];
                hunterActions[actionName] = action;
                if (activeHunterAction === actionName) {
                  action.reset().fadeIn(.16).play();
                  previous?.fadeOut(.16);
                }
                finishActionAsset("loaded");
              } catch (error) {
                finishActionAsset("failed");
                recordRuntimeError("ANIMATION RETARGET ERROR · " + actionName + " · " + (error instanceof Error ? error.message : String(error)));
                // Keep the embedded Grab3D animation if retargeting this clip fails.
              } finally {
                sourceHelper.dispose();
              }
              }, undefined, (error: unknown) => {
                finishActionAsset("failed");
                recordRuntimeError("ANIMATION FILE LOAD · " + actionName + " · " + (error instanceof Error ? error.message : String(error)));
                // Dropbox/network failure leaves the embedded Grab3D animation intact.
              });
            }, launchDelay);
          };
          const dropbox = "https://dl.dropboxusercontent.com/scl/fi/";
          const targetToFlight: Record<string, string> = {
            hips: "pelvis", spine: "spine_01", chest: "spine_03", neck: "neck_01", head: "head",
            "shoulder.L": "clavicle_l", "upperArm.L": "upperarm_l", "lowerArm.L": "lowerarm_l", "hand.L": "hand_l",
            "shoulder.R": "clavicle_r", "upperArm.R": "upperarm_r", "lowerArm.R": "lowerarm_r", "hand.R": "hand_r",
            "upperLeg.L": "thigh_l", "lowerLeg.L": "calf_l", "foot.L": "foot_l",
            "upperLeg.R": "thigh_r", "lowerLeg.R": "calf_r", "foot.R": "foot_r",
          };
          const loadLocalFlightAction = (actionName: string, path: string, fallbackUrl?: string) => {
            const finishFlightAsset = beginAssetLoad(path);
            modelLoader.load(path, (flightGltf: any) => {
              const sourceSkins: any[] = [];
              flightGltf.scene.traverse((object: any) => { if (object.isSkinnedMesh) sourceSkins.push(object); });
              const sourceSkin = sourceSkins[0];
              const sourceClip = flightGltf.animations?.[0];
              if (!sourceClip) {
                finishFlightAsset("failed");
                recordRuntimeError("FLIGHT CLIP MISSING · " + actionName + " · clips=" + (flightGltf.animations?.length ?? 0));
                if (fallbackUrl) loadMixamoAction(actionName, fallbackUrl, true);
                return;
              }
              try {
                // Mesh2Motion exports animation-only GLBs: the glTF skin and
                // joint hierarchy are present, but there is intentionally no
                // visible SkinnedMesh. Rebuild the source Skeleton in the
                // exact glTF skin-joint order instead of rejecting that asset.
                let sourceSkeleton = sourceSkin?.skeleton ?? null;
                if (!sourceSkeleton) {
                  const skinDefinition = flightGltf.parser?.json?.skins?.[0];
                  const nodeDefinitions = flightGltf.parser?.json?.nodes ?? [];
                  const sourceBones: any[] = [];
                  if (skinDefinition?.joints?.length) {
                    for (const nodeIndex of skinDefinition.joints) {
                      const nodeName = nodeDefinitions[nodeIndex]?.name;
                      const bone = nodeName ? flightGltf.scene.getObjectByName(nodeName) : null;
                      if (bone && (bone as any).isBone) sourceBones.push(bone);
                    }
                  } else {
                    flightGltf.scene.traverse((object: any) => { if (object.isBone) sourceBones.push(object); });
                  }
                  if (sourceBones.length < 12) {
                    finishFlightAsset("failed");
                    recordRuntimeError("FLIGHT SOURCE SKELETON MISSING · " + actionName + " · bones=" + sourceBones.length);
                    if (fallbackUrl) loadMixamoAction(actionName, fallbackUrl, true);
                    return;
                  }
                  flightGltf.scene.updateMatrixWorld(true);
                  sourceSkeleton = new (THREE as any).Skeleton(sourceBones);
                  sourceSkeleton.calculateInverses();
                }
                flightGltf.scene.updateMatrixWorld(true);
                const retargeted = SkeletonUtils.retargetClip(targetSkin, sourceSkeleton, sourceClip, {
                  names: targetToFlight, hip: "pelvis", hipInfluence: new THREE.Vector3(0, 1, 0),
                  preserveBoneMatrix: true, preserveBonePositions: true, useFirstFramePosition: false, scale: 1,
                } as any);
                // Flight physics owns world-space movement and height. Keep the
                // authored body/limb motion but discard source-root translation.
                const tracks = retargeted.tracks.filter((track: any) =>
                  !(/(pelvis|hips|root)/i.test(track.name) && track.name.toLowerCase().endsWith(".position")),
                );
                if (!tracks.length) throw new Error("retarget produced zero usable target tracks");
                // Mesh2Motion's animation-only rig faces the opposite local direction
                // to the Grab3D hunter. Correct the retargeted pelvis track without
                // rotating the gameplay root, camera or joystick heading.
                const rootRotationTrack = tracks.find((track: any) => /(pelvis|hips|root).*quaternion/i.test(track.name));
                if (rootRotationTrack) {
                  const facingCorrection = new (THREE as any).Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
                  const keyQuaternion = new (THREE as any).Quaternion();
                  for (let offset = 0; offset < rootRotationTrack.values.length; offset += 4) {
                    keyQuaternion.fromArray(rootRotationTrack.values, offset);
                    keyQuaternion.premultiply(facingCorrection).toArray(rootRotationTrack.values, offset);
                  }
                } else {
                  recordRuntimeError("FLIGHT ROOT FACING TRACK MISSING · " + actionName);
                }
                const upperBodyTracks = tracks.filter((track: any) => !isFlightLegTrack(track));
                const flightTracks = upperBodyTracks.length ? upperBodyTracks : tracks;
                const clip = new (THREE as any).AnimationClip("hunter-" + actionName + "-upper-body", retargeted.duration, flightTracks);
                const action = hunterRetargetMixer.clipAction(clip);
                const oneShot = actionName === "takeoff" || actionName === "land" || actionName === "landAlt";
                action.setLoop(oneShot ? (THREE as any).LoopOnce : (THREE as any).LoopRepeat, oneShot ? 1 : Infinity);
                action.clampWhenFinished = oneShot;
                const previous = hunterActions[actionName];
                hunterActions[actionName] = action;
                if (activeHunterAction === actionName) {
                  action.reset().fadeIn(.16).play();
                  previous?.fadeOut(.16);
                }
                finishFlightAsset("loaded");
                console.info("[Khoi Hunt] Flight animation ready", { action: actionName, sourceBones: sourceSkeleton.bones.length, sourceTracks: sourceClip.tracks.length, targetTracks: tracks.length });
              } catch (error) {
                finishFlightAsset("failed");
                recordRuntimeError("FLIGHT ANIMATION RETARGET ERROR · " + actionName + " · " + (error instanceof Error ? error.message : String(error)));
                if (fallbackUrl) loadMixamoAction(actionName, fallbackUrl, true);
              }
            }, undefined, (error: unknown) => {
              finishFlightAsset("failed");
              recordRuntimeError("FLIGHT ANIMATION FILE LOAD · " + actionName + " · " + (error instanceof Error ? error.message : String(error)));
              if (fallbackUrl) loadMixamoAction(actionName, fallbackUrl, true);
            });
          };
          loadMixamoAction("death", `${dropbox}26vicb5s4y7b1fixnan5i/Dying.fbx?rlkey=e4290o4off7vstis6bmeu78cn&dl=1`, false);
          loadLocalFlightAction("land", "https://dl.dropboxusercontent.com/scl/fi/gwmkvjumeu8d2oovceb0x/Jump_-_landing.glb?rlkey=5y7lg20f36g2glqkoc4kts7w6&dl=0", `${dropbox}3qlehfrj59l8rglg4b56y/Hard-Landing.fbx?rlkey=4vwnxuyfqjrh5q6xy9q69xcj5&dl=1`);
          loadLocalFlightAction("landAlt", "https://dl.dropboxusercontent.com/scl/fi/a9og9g5k8eqsjfxxn9330/Jump_-_ninja_landing.glb?rlkey=ckr7e07uj0qrlde586dnr94fq&dl=0", `${dropbox}3qlehfrj59l8rglg4b56y/Hard-Landing.fbx?rlkey=4vwnxuyfqjrh5q6xy9q69xcj5&dl=1`);
          loadMixamoAction("run", `${dropbox}otkwaxjkohqqgani5nvj4/Running.fbx?rlkey=p7kirornty2sn5m93hsigd7zo&dl=1`, true);
          // A dedicated one-shot freehang transition gives take-off its own
          // readable launch phase; the sustained GLB remains the cruise action.
          loadLocalFlightAction("takeoff", "https://dl.dropboxusercontent.com/scl/fi/k78njfk16so56qs6h6u9l/Jump_-_take-off.glb?rlkey=ay0yrfsrxk3knkfh7s3q6awsd&dl=0", `${dropbox}rqsefxvburq4znl0mc9kt/Stand-To-Freehang.fbx?rlkey=hd1p3f3zopg0xlvmlb8aty3c2&dl=1`);
          loadLocalFlightAction("fly", "/assets/khoi-khoi-hunt/animations/flying-forward.glb",
            `${dropbox}rqsefxvburq4znl0mc9kt/Stand-To-Freehang.fbx?rlkey=hd1p3f3zopg0xlvmlb8aty3c2&dl=1`);
          loadLocalFlightAction("flySuper", "/assets/khoi-khoi-hunt/animations/flying-forward-super.glb");
          // Upright airborne actions: hover is active limb motion, while descent can
          // briefly use a tucked falling pose. Horizontal travel keeps its proven clips.
          loadLocalFlightAction("hover", "https://dl.dropboxusercontent.com/scl/fi/fm0o77ijlofrblr4i8jg5/Jump_-_in_the_air.glb?rlkey=1j6cp7w45rwcuua6beju9gri9&dl=0");
          loadLocalFlightAction("fall", "https://dl.dropboxusercontent.com/scl/fi/8jbwkgdbtgbvehyyukig8/Move_-_falling_in_the_air.glb?rlkey=iiewpi6u5tmjxfqc84mgkst9q&dl=0");
          loadMixamoAction("throw", `${dropbox}7x883bl2p27ta9cy9j27k/Throwing.fbx?rlkey=0freh4b6i2fiues5u4kt5ir2p&dl=1`, false);
        }
        loadStatus.hunter = "loaded";
        finishHunterAsset("loaded");
      },
      undefined,
      (error) => {
        finishHunterAsset("failed");
        recordRuntimeError("HUNTER MODEL LOAD · " + (error instanceof Error ? error.message : String(error)));
        loadStatus.hunter = "fallback";
      },
    );
    attachWildlifeModel = (animal, fallback, species) => {
      const template = wildlifeModelTemplates.get(species);
      if (!template || animal.userData.modelLoaded) return;
      const visual = SkeletonUtils.clone(template.source) as THREE.Group;
      animal.remove(fallback);
      fallback.traverse((object: THREE.Object3D) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry?.dispose();
        (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((material: THREE.Material) => material.dispose());
      });
      animal.add(visual);
      const mixer = new (THREE as any).AnimationMixer(visual);
      const find = (pattern: RegExp) => template.animations.find((clip: any) => pattern.test(clip.name));
      const clips: Record<string, any> = { eat: find(/eat|graze|feed/i), idle: find(/idle|stand/i), run: find(/run|gallop/i), sleep: find(/sleep|rest/i), walk: find(/walk/i) };
      const actions: Record<string, any> = {};
      Object.entries(clips).forEach(([name, clip]) => { if (clip) actions[name] = mixer.clipAction(clip); });
      const initialName = actions.idle ? "idle" : actions.walk ? "walk" : actions.run ? "run" : Object.keys(actions)[0] || "idle";
      const initialAction = actions[initialName]; if (initialAction) initialAction.play();
      animal.userData.modelLoaded = true; animal.userData.modelVisual = visual; animal.userData.modelBaseY = visual.position.y;
      animal.userData.mixer = mixer; animal.userData.animationActions = actions;
      animal.userData.currentAnimation = initialName; animal.userData.currentAnimationAction = initialAction;
    };
    const loadAnimatedHerdModel = (url: string, species: HerdSpecies, height: number) => {
      loadGrab3D(url, (source, animations) => {
        if (!animations.length) { if (species === "impala") loadStatus.impala = "fallback"; return; }
        fitModelHeight(source, height); source.rotation.y = Math.PI;
        wildlifeModelTemplates.set(species, { source, animations });
        herd.forEach((animal, index) => { if (animal.userData.species === species) attachWildlifeModel(animal, herdFallbacks[index], species); });
        if (species === "impala") loadStatus.impala = "loaded";
      }, () => { if (species === "impala") loadStatus.impala = "fallback"; });
    };
    loadAnimatedHerdModel(ASSET_URLS.animatedImpala, "impala", 1.32);
    loadAnimatedHerdModel(ASSET_URLS.animatedZebra, "zebra", 1.72);
    loadAnimatedHerdModel(ASSET_URLS.animatedWildebeest, "wildebeest", 1.86);
    loadAnimatedHerdModel(ASSET_URLS.animatedRhino, "rhino", 1.78);
    loadAnimatedHerdModel(ASSET_URLS.animatedGiraffe, "giraffe", 4.35);
    const spawnWildlife = (species: HerdSpecies, x: number, z: number, seedOffset: number) => {
      const fallback = makeHerdAnimal(species, 900 + seedOffset);
      const animal = new THREE.Group(); animal.add(fallback);
      const bodyWidth = species === "elephant" ? 1.18 : species === "rhino" ? 1.12 : species === "giraffe" ? 1.04 : 1.16;
      animal.scale.set(bodyWidth, species === "giraffe" ? 1.04 : 1.1, bodyWidth);
      animal.position.set(x, sampleKhoiTerrainHeight(x, z), z);
      const phase = random() * Math.PI * 2;
      animal.userData = { ...animal.userData, species, herdId: species, homeX: x, homeZ: z, herdOriginX: x, herdOriginZ: z,
        state: "graze", stateTimer: 3 + random() * 7, phase, alertDelay: random() * .8,
        awareness: .78 + random() * .48, temperament: .72 + random() * .62,
        socialDistance: (species === "elephant" ? 3.8 : species === "rhino" ? 3.1 : 2.35) + random() * 1.1,
        hungerNeed: .18 + random() * .34, thirstNeed: .32 + random() * .34, fleeX: 0, fleeZ: 0,
        waterNeed: .32 + random() * .34, waterTargetAngle: phase, trackStamps: [],
        trackLastX: x, trackLastZ: z, trackDistance: 0 };
      herd.push(animal); herdFallbacks.push(fallback); scene.add(animal);
      attachWildlifeModel(animal, fallback, species);
      persistWildlifePopulation();
      addTrackStamp(animal, x, z, animal.rotation.y);
    };
    let populationClock = 0;
    let preyTrendSampleAt = performance.now();
    let preyTrendSampleCount = herd.filter((animal) => !animal.userData.hunted && !animal.userData.populationRetired).length;
    let preyTrend: "stable" | "declining" | "recovering" = "stable";
    herd.forEach((animal) => animal.traverse((o: THREE.Object3D) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = !isTouchDevice; }));

    const arrows: Array<{ mesh: THREE.Group; velocity: THREE.Vector3; age: number }> = [];
    const spearShaftGeometry = new THREE.CylinderGeometry(.018, .026, 1.48, 8);
    const spearWood = new THREE.MeshStandardMaterial({ color: "#75512e", roughness: .92 });
    const spearHeadGeometry = new THREE.ConeGeometry(.075, .28, 7);
    const spearMetal = new THREE.MeshStandardMaterial({ color: "#b8b9ad", roughness: .86 });
    const spearRig = new THREE.Group();
    const heldSpear = new THREE.Group();
    const heldShaft = new THREE.Mesh(spearShaftGeometry, spearWood);
    heldShaft.position.y = -.08; heldShaft.castShadow = true; heldSpear.add(heldShaft);
    const heldTip = new THREE.Mesh(spearHeadGeometry, spearMetal);
    heldTip.position.y = .78; heldTip.castShadow = true; heldSpear.add(heldTip);
    spearRig.add(heldSpear);
    // Anchor the spear to the hunter's right-hand joint when the rig exposes it;
    // use the fallback hand anchor otherwise, rather than a loose torso-side offset.
    let rightHandBone: THREE.Object3D | null = null;
    let rightForearmBone: THREE.Object3D | null = null;
    const fallbackRightHand = (hunterFallback.userData.locomotion as { arms: THREE.Group[] }).arms[1].children[2];
    hunter.add(spearRig);
    let drawAmount=0, wasFiring=false, queuedShot=false, shotKick=0, throwElapsed=-1;
    const archerPose = { leftShoulder: new (THREE as any).Euler(-0.92, 0.12, -0.18), rightShoulder: new (THREE as any).Euler(-1.12, -0.2, 0.22) };
    const dustPool: THREE.Mesh[] = [];
    const dustGeometry = new THREE.SphereGeometry(.18, 6, 5);
    for (let i = 0; i < 22; i++) { const puff = new THREE.Mesh(dustGeometry, new THREE.MeshBasicMaterial({ color: "#c6a879", transparent: true, opacity: .25, depthWrite: false })); puff.visible = false; scene.add(puff); dustPool.push(puff); }
    const spawnDustBurst = (count: number, spread: number, strength: number) => {
      for (let i = 0; i < count; i += 1) {
        const puff = dustPool.find((particle) => !particle.visible);
        if (!puff) break;
        puff.visible = true;
        puff.position.set(
          hunter.position.x + (Math.random() - .5) * spread,
          .1,
          hunter.position.z + (Math.random() - .5) * spread,
        );
        puff.userData.life = .58 + Math.random() * .22;
        puff.userData.riseSpeed = .55 + strength * .35 + Math.random() * .25;
        puff.scale.setScalar(.55 + strength * .55 + Math.random() * .35);
        (puff.material as THREE.MeshBasicMaterial).opacity = .25 + strength * .06;
      }
    };
    // Visible aerodynamic slipstream: longer pale wind ribbons peel off both
    // sides of the hunter and stream behind the body in flight. Keep a fixed
    // pool so the stronger Superman-like effect adds no per-frame allocations
    // or extra draw calls beyond the existing ten-particle budget.
    const flightGustPool: THREE.Mesh[] = [];
    const flightGustGeometry = new THREE.CapsuleGeometry(.022, .64, 2, 5);
    const flightGustMaterial = new THREE.MeshBasicMaterial({
      color: "#eaf5f7", transparent: true, opacity: .24, depthWrite: false,
      blending: (THREE as any).AdditiveBlending,
    });
    for (let i = 0; i < 10; i += 1) {
      const gust = new THREE.Mesh(flightGustGeometry, flightGustMaterial.clone());
      gust.visible = false;
      gust.userData.life = 0;
      scene.add(gust);
      flightGustPool.push(gust);
    }
    let flightGustClock = 0;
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
    // Flight uses the character's animation and movement only; no glowing aura or burst.
    let previousFlightState = "grounded";
    // Run ledger is archived at every fifth death; old archives are retained locally.
    let archiveRunSpearsThrown = 0;
    let archiveRunAnimalsHunted = 0;
    let archiveRunLionTrophies = 0;
    let archiveRunCarcassesDelivered = 0;
    const archiveRunSpecies: Partial<Record<HerdSpecies, number>> = {};
    let totalDeathsForArchive = deaths;
    let dustClock = 0, lastShot = -10;
    let gaitPhase = 0;
    let yaw = 0, moveYaw = 0, throttle = 0, vx = 0, vz = 0, sprintEnergy = 100, last = performance.now(), raf = 0, uiTimer = 0;
    let hunterDeathUntil = 0;
    let flightMotion: FlightMotion = { height: 0, verticalVelocity: 0, state: "grounded" };
    const target = new THREE.Vector3();
    const desiredCamera = new THREE.Vector3();
    const cameraLookTarget = new THREE.Vector3();
    let coastalWadingActive = false;
    let oceanSwimming = false;
    let oceanSwimState: OceanSwimState = { depth: 0 };
    const diagnosticDrawingBuffer = { x: 0, y: 0 };
    const forward = new THREE.Vector3();
    const aimDirection = new THREE.Vector3(), movementForward = new THREE.Vector3(), bowWorldOrigin = new THREE.Vector3();
    const porcupineRetreat = new THREE.Vector3(), lionToHunter = new THREE.Vector3();
    teleportToRef.current = (destination) => {
      const coast = destination === "coast";
      const x = 0, z = coast ? -576 : 6, heading = coast ? 0 : Math.PI;
      hunter.position.set(x, sampleKhoiTerrainHeight(x, z), z);
      hunter.rotation.set(0, heading, 0);
      yaw = moveYaw = heading;
      throttle = vx = vz = 0;
      flightMotion = { height: 0, verticalVelocity: 0, state: "grounded" };
      inputRef.current = { ...inputRef.current, steer: 0, throttle: 0, sprint: false, lift: 0 };
      forward.set(-Math.sin(heading), 0, -Math.cos(heading));
      camera.position.set(x - forward.x * 12.5, sampleKhoiTerrainHeight(x, z) + 6.2, z - forward.z * 12.5);
      cameraLookTarget.set(x + forward.x * 14, sampleKhoiTerrainHeight(x, z) + 1.6, z + forward.z * 14);
      camera.lookAt(cameraLookTarget);
      setWorldMapPlayer({ x, z, forwardX: forward.x, forwardZ: forward.z, moveX: 0, moveZ: 0 });
      setMessage(coast
        ? "FAST TRAVEL · COAST — follow the dunes to the shoreline."
        : "FAST TRAVEL · FIELD CAMP — your field camp and supplies are just ahead.");
    };
    // Initialize the chase camera behind the hunter's starting heading,
    // using the original GGL Space camera's forward-facing setup.
    forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    camera.position.set(hunter.position.x - forward.x * 12.5, hunter.position.y + 6.2, hunter.position.z - forward.z * 12.5);
    camera.lookAt(hunter.position.x + forward.x * 14, hunter.position.y + 1.6, hunter.position.z + forward.z * 14);
    cameraLookTarget.set(hunter.position.x + forward.x * 14, hunter.position.y + 1.6, hunter.position.z + forward.z * 14);
    const wildlifeCanOccupy = (x: number,z: number,radius: number,height: number) => {
      if(x<worldBounds.west||x>worldBounds.east||z>worldBounds.north||z<worldBounds.south)return false;
      // Wild animals (including predators) cannot enter inhabited camp or village space.
      if (Math.hypot(x - camp.position.x, z - camp.position.z) < 24 + radius) return false;
      if (Math.hypot(x - villageCenter.x, z - villageCenter.z) < 28 + radius) return false;
      const nearby=nearbyColliders(x,z);
      for(let i=0;i<nearby.length;i++){
        const obstacle=nearby[i];
        if(height<=obstacle.minY||0>=obstacle.maxY)continue;
        const ox=(x-obstacle.x)/(obstacle.radiusX+radius),oz=(z-obstacle.z)/(obstacle.radiusZ+radius);
        if(ox*ox+oz*oz<1)return false;
      }
      return true;
    };
    // Resolve the nominal den against the live obstacle grid before the lion is rendered.
    // A deterministic radial search keeps the den marker stable while avoiding rocks, trees and ridges.
    const lionHomePosition = new THREE.Vector3(LION_DENS[0].x, 0, LION_DENS[0].z);
    if (!wildlifeCanOccupy(lionHomePosition.x, lionHomePosition.z, .95, 2.25)) {
      let foundClearDen = false;
      for (let radius = 3; radius <= 24 && !foundClearDen; radius += 3) {
        for (let direction = 0; direction < 16; direction++) {
          const angle = direction * Math.PI / 8;
          const x = LION_DENS[0].x + Math.cos(angle) * radius;
          const z = LION_DENS[0].z + Math.sin(angle) * radius;
          if (!wildlifeCanOccupy(x, z, .95, 2.25)) continue;
          lionHomePosition.set(x, 0, z);
          foundClearDen = true;
          break;
        }
      }
    }
    lion.position.copy(lionHomePosition);
    extraLions.forEach((predator) => {
      if (!wildlifeCanOccupy(predator.home.x, predator.home.z, .95, 2.25)) {
        let found = false;
        for (let radius = 3; radius <= 24 && !found; radius += 3) {
          for (let direction = 0; direction < 16; direction++) {
            const angle = direction * Math.PI / 8;
            const x = predator.den.x + Math.cos(angle) * radius, z = predator.den.z + Math.sin(angle) * radius;
            if (!wildlifeCanOccupy(x, z, .95, 2.25)) continue;
            predator.home.set(x, 0, z); found = true; break;
          }
        }
      }
      predator.root.position.copy(predator.home);
    });
    const moveActorWithWorldCollision = (position: THREE.Vector3, dx: number, dz: number, radius: number, height: number, allowDetour = false) => {
      const startX = position.x, startZ = position.z;
      const clearAt = (x: number, z: number) => wildlifeCanOccupy(x,z,radius,height);
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / .22));
      const sx = dx / steps, sz = dz / steps;
      for (let i = 0; i < steps; i++) {
        const x = position.x, z = position.z;
        if (clearAt(x + sx, z + sz)) { position.x = x + sx; position.z = z + sz; }
        else {
          if (clearAt(x + sx, z)) position.x = x + sx;
          if (clearAt(position.x, z + sz)) position.z = z + sz;
        }
      }
      // Feed a successful alternate heading back into AI. Otherwise the next
      // update simply aims at the same wall again.
      position.y = sampleKhoiTerrainHeight(position.x, position.z);
      const requestedDistance = Math.hypot(dx, dz);
      const actualDistance = Math.hypot(position.x - startX, position.z - startZ);
      if (allowDetour && requestedDistance > .0001 && actualDistance < Math.min(requestedDistance * .35, .05)) {
        const detour = chooseWildlifeDetour(position.x, position.z, dx, dz, clearAt, Math.max(1.65, radius * 3.2));
        if (detour) {
          const stride = Math.min(requestedDistance, .22);
          const nextX = position.x + detour.x * stride;
          const nextZ = position.z + detour.z * stride;
          if (clearAt(nextX, nextZ)) {
            position.x = nextX;
            position.z = nextZ;
            position.y = sampleKhoiTerrainHeight(position.x, position.z);
            return detour;
          }
        }
      }
      return null;
    };
    const actorCollisionCellSize = 16;
    const actorCollisionCells = new Map<string, THREE.Group[]>();
    const rebuildActorCollisionGrid = () => {
      actorCollisionCells.clear();
      herd.forEach((animal) => {
        if (animal.userData.hunted || animal.userData.carried || animal.userData.populationRetired) return;
        const key = Math.floor(animal.position.x / actorCollisionCellSize) + ":" + Math.floor(animal.position.z / actorCollisionCellSize);
        const bucket = actorCollisionCells.get(key) || [];
        bucket.push(animal);
        actorCollisionCells.set(key, bucket);
      });
    };
    rebuildActorCollisionGrid();

    const refreshDiagnostics = (now: number) => {
      if (now - diagnosticAt < 1000) return;
      diagnosticAt = now;
      const samples = frameSamples.slice().sort((a, b) => a - b);
      const meanFrame = samples.length ? samples.reduce((sum, value) => sum + value, 0) / samples.length : 0;
      const fps = meanFrame > 0 ? 1000 / meanFrame : 0;
      const p95 = samples.length ? samples[Math.min(samples.length - 1, Math.floor(samples.length * .95))] : 0;
      const worst = samples.length ? samples[samples.length - 1] : 0;
      const info = renderer.info;
      if (now - lastSceneScanAt >= 5000) {
        sceneObjectStats = { objects: 0, meshes: 0, instanced: 0, skinned: 0, lights: 0 };
        scene.traverse((object: THREE.Object3D) => {
          sceneObjectStats.objects++;
          const mesh = object as THREE.Mesh;
          if (mesh.isMesh) {
            sceneObjectStats.meshes++;
            if ((mesh as any).isInstancedMesh) sceneObjectStats.instanced++;
            if ((mesh as any).isSkinnedMesh) sceneObjectStats.skinned++;
          }
          if ((object as any).isLight) sceneObjectStats.lights++;
        });
        lastSceneScanAt = now;
      }
      const assetRows = Array.from(assetStates.entries());
      const assetLoaded = assetRows.filter((entry) => entry[1].status === "loaded").length;
      const assetPending = assetRows.filter((entry) => entry[1].status === "loading").length;
      const assetFailed = assetRows.filter((entry) => entry[1].status === "failed");
      const pendingAssetNames = assetRows.filter((entry) => entry[1].status === "loading").map((entry) => entry[0]);
      const slowAssetNames = assetRows.filter((entry) => typeof entry[1].durationMs === "number")
        .sort((a, b) => (b[1].durationMs || 0) - (a[1].durationMs || 0)).slice(0, 4)
        .map((entry) => entry[0] + " " + Math.round(entry[1].durationMs || 0) + "ms");
      const measuredAssets = assetRows.filter((entry) => typeof entry[1].triangleCount === "number");
      const sourceTriangles = measuredAssets.reduce((sum, entry) => sum + (entry[1].triangleCount || 0), 0);
      const sourceMeshes = measuredAssets.reduce((sum, entry) => sum + (entry[1].meshCount || 0), 0);
      const sourceTextures = measuredAssets.reduce((sum, entry) => sum + (entry[1].textureCount || 0), 0);
      const heaviestAssets = measuredAssets.sort((a, b) => (b[1].triangleCount || 0) - (a[1].triangleCount || 0))
        .slice(0, 4).map((entry) => entry[0] + " " + (entry[1].triangleCount || 0).toLocaleString() + " tris");
      const mixers = herd.filter((animal) => Boolean(animal.userData.mixer) && !animal.userData.populationRetired).length;
      const living = herd.filter((animal) => !animal.userData.hunted && !animal.userData.populationRetired).length;
      const memory = (performance as Performance & { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } }).memory;
      diagnosticDrawingBuffer.x = renderer.domElement.width;
      diagnosticDrawingBuffer.y = renderer.domElement.height;
      const lines = [
        "DEVICE: " + (isTouchDevice ? "TOUCH / MOBILE PROFILE" : "POINTER / DESKTOP PROFILE") + " · " + window.innerWidth + "x" + window.innerHeight + " · " + navigator.hardwareConcurrency + " CPU threads" + (((navigator as Navigator & { deviceMemory?: number }).deviceMemory) ? " · " + (navigator as Navigator & { deviceMemory?: number }).deviceMemory + " GB device RAM" : ""),
        "FRAME: " + fps.toFixed(1) + " FPS avg · " + meanFrame.toFixed(1) + " ms avg · " + p95.toFixed(1) + " ms p95 · " + worst.toFixed(1) + " ms worst",
        "CPU: update " + updateCostMs.toFixed(1) + " ms · wildlife step " + wildlifeStepCostMs.toFixed(1) + " ms · render submit " + renderCostMs.toFixed(1) + " ms · clamped simulation " + droppedSimulationMs.toFixed(0) + " ms",
        "PATHFINDING: " + pathSearchCount + " A* searches · " + pathSearchTotalMs.toFixed(1) + " ms total · " + pathSearchMaxMs.toFixed(1) + " ms worst (last report interval)",
        "MAIN THREAD: " + longTaskCount + " long tasks (>50 ms) · " + longTaskTotalMs.toFixed(0) + " ms total · " + longTaskMaxMs.toFixed(1) + " ms worst",
        "SOURCE ASSETS: " + sourceMeshes + " meshes · " + sourceTriangles.toLocaleString() + " source triangles · " + sourceTextures + " textures across " + measuredAssets.length + " loaded models",
        "GPU SUBMISSION: " + info.render.calls + " draw calls · " + info.render.triangles.toLocaleString() + " triangles · " + info.render.lines + " lines",
        "GPU RESOURCES: " + info.memory.geometries + " geometries · " + info.memory.textures + " textures · " + (info.programs?.length ?? "n/a") + " shader programs",
        "CANVAS: " + diagnosticDrawingBuffer.x + "x" + diagnosticDrawingBuffer.y + " px · DPR " + renderer.getPixelRatio().toFixed(2) + " · shadows " + (renderer.shadowMap.enabled ? "ON" : "OFF") + " · WebGL " + (contextLost ? "LOST" : "OK"),
        "SCENE: " + sceneObjectStats.objects + " objects · " + sceneObjectStats.meshes + " meshes · " + sceneObjectStats.instanced + " instanced · " + sceneObjectStats.skinned + " skinned · " + sceneObjectStats.lights + " lights",
        "WILDLIFE: " + living + " living · " + herd.length + " retained records · " + mixers + " animal mixers · AI 12 Hz",
        "PREY BY SPECIES: " + (Object.keys(populationRules) as HerdSpecies[]).map((species) => species + " " + herd.filter((animal) => animal.userData.species === species && !animal.userData.hunted && !animal.userData.populationRetired).length).join(" · "),
        "CARCASSES: " + herd.filter((animal) => animal.userData.hunted && !animal.userData.carried && !animal.userData.populationRetired).length + " prey aging · " + ((lionDead ? 1 : 0) + extraLions.filter((predator) => predator.dead).length) + " lions aging",
        "PREDATORS: " + (lionLoaded ? (3 - (lionDead ? 1 : 0) - extraLions.filter((predator) => predator.dead).length) + "/3 alive" : "loading") + " · " + [`D1 ${lionDead ? "CARCASS" : lionHealth + "/" + LION_MAX_HEALTH + " " + lionMode.toUpperCase()}`, ...extraLions.map((predator) => `D${predator.id} ${predator.dead ? "CARCASS" : predator.health + "/" + LION_MAX_HEALTH + " " + predator.mode.toUpperCase()}`)].join(" · "),
        "ASSETS: " + assetLoaded + " loaded · " + assetPending + " loading · " + grab3DQueue.length + " queued · " + activeGrab3DLoads + " active · " + assetFailed.length + " failed",
        memory ? "JS HEAP: " + (memory.usedJSHeapSize / 1048576).toFixed(1) + " MB / " + (memory.jsHeapSizeLimit / 1048576).toFixed(0) + " MB limit" : "JS HEAP: not exposed by this mobile browser",
        "GPU FRAME TIME: not exposed by standard WebGL; render submit is CPU-side only."
      ];
      if (pendingAssetNames.length) lines.push("PENDING ASSETS: " + pendingAssetNames.join(", "));
      if (assetFailed.length) lines.push("FAILED ASSETS: " + assetFailed.map((entry) => entry[0]).join(", "));
      if (slowAssetNames.length) lines.push("SLOWEST ASSET LOADS: " + slowAssetNames.join(" · "));
      if (heaviestAssets.length) lines.push("HEAVIEST SOURCE MODELS: " + heaviestAssets.join(" · "));
      if (recentRuntimeErrors.length) lines.push("RECENT ERRORS:", ...recentRuntimeErrors.slice(0, 6).map((entry) => "• " + entry));
      else lines.push("RECENT ERRORS: none captured");
      latestDiagnosticText = "KHOI KHOI HUNT DEVICE DIAGNOSTICS\n" + lines.join("\n");
      diagnosticsReport.textContent = lines.join("\n");
      diagnosticsToggle.textContent = "PERF · " + fps.toFixed(0) + " FPS · " + (recentRuntimeErrors.length ? "ERR " + recentRuntimeErrors.length : "NO ERRORS");
      diagnosticsToggle.style.borderColor = recentRuntimeErrors.length || fps < 20 || p95 > 55 ? "#ff8a70" : "#d9e8bb99";
      diagnosticsToggle.style.color = recentRuntimeErrors.length || fps < 20 || p95 > 55 ? "#ffd5cb" : "#eff6e2";
      frameSamples.length = 0;
      pathSearchCount = 0;
      pathSearchTotalMs = 0;
      pathSearchMaxMs = 0;
      longTaskCount = 0;
      longTaskTotalMs = 0;
      longTaskMaxMs = 0;
    };

    // Wildlife brain/navigation runs at 12 Hz; RAF remains continuous for camera and scene rendering.
    let wildlifeSimulationAccumulator = 0;
    let predatorFeedingClock = 0;
    const lastLionFeedAt: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
    const render = (now: number) => {
      if (now - lastPresentedFrame < targetFrameMs) { raf = requestAnimationFrame(render); return; }
      const rawFrameMs = lastPresentedFrame ? now - lastPresentedFrame : targetFrameMs;
      lastPresentedFrame = now;
      frameSamples.push(rawFrameMs);
      if (frameSamples.length > 180) frameSamples.shift();
      const frameWorkStartedAt = performance.now();
      if (startedRef.current) updateKhoiTerrainChunkSet(terrainChunkSet, hunter.position.x, hunter.position.z, now, terrainStops);
      const rawSimulationDelta = Math.max(.001, (now - last) / 1000);
      const dt = Math.min(.04, rawSimulationDelta);
      if (rawSimulationDelta > .04) droppedSimulationMs += (rawSimulationDelta - .04) * 1000;
      last = now;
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
      sun.color.set("#fff0cf").lerp(sunNightColor, 1 - daylight);
      sun.position.set(Math.cos(sunPhase) * 78, Math.sin(sunPhase) * 82, -24);
      sun.position.y = Math.max(-18, sun.position.y);
      rain.visible = rainStrength > .015;
      rainMaterial.opacity = .18 + rainStrength * .48;
      rain.position.set(hunter.position.x, 0, hunter.position.z);
      if (rainStrength > .015) {
        const rainAttribute = rainGeometry.attributes.position as any;
        for (let i = 0; i < rainCount; i++) {
          let y = rainPositions[i * 6 + 1] - dt * (13 + rainStrength * 24);
          if (y < 0) y = 18 + Math.random() * 8;
          rainPositions[i * 6 + 1] = y;
          rainPositions[i * 6 + 4] = y - .75;
          rainPositions[i * 6] += dt * (2.2 + cloudiness * 3.5);
          rainPositions[i * 6 + 3] = rainPositions[i * 6] - .12;
        }
        rainGeometry.attributes.position.needsUpdate = true;
      }
      weatherClock += dt;
      if (rainStrength > .65 && weatherClock > nextLightning) {
        // Thunderstorms no longer trigger a jarring full-scene white flash.
        nextLightning = weatherClock + 22 + Math.random() * 35;
      }
      // The title scene remains rendered, but player, predators, needs, collision,
      // particles and wildlife AI stay dormant until the player starts a field run.
      if (!startedRef.current) {
        updateCostMs = performance.now() - frameWorkStartedAt;
        const renderStartedAt = performance.now();
        renderer.render(scene, camera);
        renderCostMs = performance.now() - renderStartedAt;
        refreshDiagnostics(now);
        raf = requestAnimationFrame(render);
        return;
      }
      if (gameOverRef.current) { renderer.render(scene, camera); raf = requestAnimationFrame(render); return; }
      const input = now < hunterDeathUntil || gameOverRef.current
        ? { steer: 0, throttle: 0, sprint: false, fire: false, lift: 0, aimX: 0, aimY: 0 }
        : inputRef.current;
      const huntedTier = Math.min(3, Math.floor(totalHunted / 3));
      if (huntedTier > displayedCampTier) {
        displayedCampTier = huntedTier; shelterTier.visible = displayedCampTier >= 1; supplyTier.visible = displayedCampTier >= 2; beaconTier.visible = displayedCampTier >= 3;
        setMessage(displayedCampTier === 1 ? "CAMP UPGRADED · Shade shelter unlocked." : displayedCampTier === 2 ? "CAMP UPGRADED · Supply cache unlocked." : "CAMP UPGRADED · Camp beacon unlocked. Master hunter status earned.");
      }
      const nearCamp = !oceanSwimming && Math.hypot(hunter.position.x - camp.position.x, hunter.position.z - camp.position.z) < 6.2 && flightMotion.height < 1.2;
      const nearVillage = !oceanSwimming && Math.hypot(hunter.position.x - villageCenter.x, hunter.position.z - villageCenter.z) < 15 && flightMotion.height < 1.2;
      if (nearCamp || nearVillage) { playerHealth = 100; sprintEnergy = 100; campRecoveryClock = 0; } else campRecoveryClock = 0;

      const nearVillageDropoff = !oceanSwimming && Math.hypot(hunter.position.x - villageDropPoint.x, hunter.position.z - villageDropPoint.z) < 4.8 && flightMotion.height < 1.2;
      const nearVillageCraft = !oceanSwimming && Math.hypot(hunter.position.x - villageCraftPoint.x, hunter.position.z - villageCraftPoint.z) < 4.5 && flightMotion.height < 1.2;
      const nearSticks = !oceanSwimming && Math.hypot(hunter.position.x - resourceSticksPoint.x, hunter.position.z - resourceSticksPoint.z) < 4.5 && flightMotion.height < 1.2;
      const nearRocks = !oceanSwimming && Math.hypot(hunter.position.x - resourceRocksPoint.x, hunter.position.z - resourceRocksPoint.z) < 4.5 && flightMotion.height < 1.2;
      const hasResourcesToDeliver = resourceCarryRef.current.sticks > 0 || resourceCarryRef.current.rocks > 0;
      const nextInteraction = nearVillageDropoff && (carriedAnimals.length || hasResourcesToDeliver) ? "dropoff"
        : nearSticks ? "sticks" : nearRocks ? "rocks" : nearVillageCraft ? "craft" : null;
      if (nearbyInteractionRef.current !== nextInteraction) {
        nearbyInteractionRef.current = nextInteraction;
        setNearbyInteraction(nextInteraction);
      }
      if (interactionRequestRef.current) {
        interactionRequestRef.current = false;
        if (nearVillageDropoff && (carriedAnimals.length || hasResourcesToDeliver)) {
          const delivered = carriedAnimals.length;
          carriedAnimals.forEach((animal) => {
            // Delivery consumes the carried carcass into the village store.
            // It is no longer a world prop, so release its scene and skeleton
            // resources instead of leaving a permanent corpse at the drop-off.
            scene.remove(animal);
            const visual = animal.userData.modelVisual as THREE.Object3D | undefined;
            if (visual) {
              const skeletons = new Set<any>();
              visual.traverse((object: THREE.Object3D) => {
                const mesh = object as any;
                if (mesh.isSkinnedMesh && mesh.skeleton) skeletons.add(mesh.skeleton);
              });
              skeletons.forEach((skeleton) => skeleton.dispose());
            }
            animal.userData.carried = false;
            animal.userData.populationRetired = true;
          });
          carriedAnimals.length = 0;
          setCarriedCount(0);
          if (delivered) setVillageResources((current) => {
            const next = current + delivered;
            try { window.localStorage.setItem("khoi-hunt-village-resources", String(next)); } catch { /* local session remains playable */ }
            return next;
          });
          const sticksDelivered = resourceCarryRef.current.sticks;
          const rocksDelivered = resourceCarryRef.current.rocks;
          resourceCarryRef.current = { sticks: 0, rocks: 0 };
          setCarriedSticks(0); setCarriedRocks(0);
          setVillageSticks((current) => { const next = current + sticksDelivered; try { window.localStorage.setItem("khoi-hunt-village-sticks", String(next)); } catch { /* local session remains playable */ } return next; });
          setVillageRocks((current) => { const next = current + rocksDelivered; try { window.localStorage.setItem("khoi-hunt-village-rocks", String(next)); } catch { /* local session remains playable */ } return next; });
          if (delivered) {
            const bonus = Math.min(12, spearCountRef.current + delivered * 2) - spearCountRef.current;
            spearCountRef.current += bonus;
            setSpearCount(spearCountRef.current);
            setCareerStats((current) => {
              const next = addCareerReward(current, { carcassesDelivered: delivered, spearsEarned: bonus, spearsEffectivelyUsed: delivered });
              try { window.localStorage.setItem("khoi-hunt-career-record", JSON.stringify(next)); } catch { /* local record remains in memory */ }
              return next;
            });
            archiveRunCarcassesDelivered += delivered;
            setMessage(`VILLAGE STORE · Delivered ${delivered} carcass${delivered === 1 ? "" : "es"} · +${bonus} spears. ${sticksDelivered} sticks and ${rocksDelivered} stones stored.`);
          } else {
            setMessage(`VILLAGE STORE · Delivered ${sticksDelivered} sticks and ${rocksDelivered} stones.`);
          }
        } else if (nearSticks) {
          if (resourceCarryRef.current.sticks >= 5) setMessage("STICK GATHERING · Your pack is full. Return the sticks to the village store.");
          else { resourceCarryRef.current.sticks += 1; setCarriedSticks(resourceCarryRef.current.sticks); setMessage(`STICKS COLLECTED · ${resourceCarryRef.current.sticks}/5 carried. Gather stones too, then return to the village.`); }
        } else if (nearRocks) {
          if (resourceCarryRef.current.rocks >= 5) setMessage("STONE GATHERING · Your pack is full. Return the stones to the village store.");
          else { resourceCarryRef.current.rocks += 1; setCarriedRocks(resourceCarryRef.current.rocks); setMessage(`STONE COLLECTED · ${resourceCarryRef.current.rocks}/5 carried. Gather sticks too, then return to the village.`); }
        } else if (nearVillageCraft) {
          let storedSticks = 0, storedRocks = 0;
          try {
            storedSticks = Math.max(0, Math.floor(Number(window.localStorage.getItem("khoi-hunt-village-sticks") || 0)));
            storedRocks = Math.max(0, Math.floor(Number(window.localStorage.getItem("khoi-hunt-village-rocks") || 0)));
          } catch { /* in-memory inventory remains available */ }
          const craftable = Math.min(storedSticks, storedRocks, 12 - spearCountRef.current);
          if (craftable > 0) {
            const nextSticks = storedSticks - craftable, nextRocks = storedRocks - craftable;
            try { window.localStorage.setItem("khoi-hunt-village-sticks", String(nextSticks)); window.localStorage.setItem("khoi-hunt-village-rocks", String(nextRocks)); } catch { /* session inventory remains available */ }
            setVillageSticks(nextSticks); setVillageRocks(nextRocks);
            spearCountRef.current += craftable; setSpearCount(spearCountRef.current);
            setMessage(`SPEAR CRAFTING · Made ${craftable} spear${craftable === 1 ? "" : "s"} from ${craftable} sticks and ${craftable} stones. Stock: ${spearCountRef.current}/12.`);
          } else setMessage("SPEAR CRAFTING · Bring one stick and one stone per spear, or make room in your 20-spear supply.");
        } else setMessage("MOVE CLOSER TO A GATHERING SITE OR VILLAGE WORKBENCH TO INTERACT.");
      }
      const steer = input.steer;
      const previousSteer = (hunter.userData.steering as number) || 0;
      const steerRate = Math.abs(steer) > Math.abs(previousSteer) ? 16 : 10;
      const smoothedSteer = damp(previousSteer, steer, steerRate, dt);
      hunter.userData.steering = smoothedSteer;
      // Steering changes one authoritative world heading. Do not let collision-
      // altered X/Z velocity become a second, competing source of facing.
      moveYaw += -smoothedSteer * 2.35 * dt;
      yaw = moveYaw;
      throttle = damp(throttle, input.throttle, input.throttle !== 0 ? 9 : 7, dt);
      const boosting = input.sprint && sprintEnergy > 0 && throttle > .05;
      movementForward.set(-Math.sin(moveYaw), 0, -Math.cos(moveYaw));
      forward.copy(movementForward);
      aimDirection.copy(forward);
      const inShallows = flightMotion.height < 1.2 && Math.hypot(hunter.position.x - waterhole.x, hunter.position.z - waterhole.z) < waterhole.radius + 2.4;
      const inCoastalWater = oceanSwimming || (flightMotion.height < 1.2 && hunter.position.z < OCEAN_SHORE_Z);
      const maxSpeed = oceanSwimming ? (boosting ? 8.4 : 6.6) : (boosting ? 8.2 : 5.1) * (inShallows ? .88 : inCoastalWater ? .62 : 1);
      const targetSpeed = throttle * maxSpeed;
      // Keep velocity on the current steering axis. World-space X/Z easing
      // retained sideways momentum through turns and made the camera chase a
      // different direction from the one the stick was requesting.
      const speedAlongHeading = vx * movementForward.x + vz * movementForward.z;
      let forwardSpeed = damp(speedAlongHeading, targetSpeed, input.throttle !== 0 ? 11 : 7, dt);
      if (Math.abs(throttle) < .05) {
        forwardSpeed *= Math.exp(-dt * 7.5);
        if (Math.abs(forwardSpeed) < .035) forwardSpeed = 0;
      }
      vx = movementForward.x * forwardSpeed;
      vz = movementForward.z * forwardSpeed;
      // Resolve horizontal movement against height-aware tree, rock and terrain colliders.
      // Axis-separated sliding keeps movement responsive instead of snagging on props.
      const clearAt = (x: number, z: number) => {
        if (x < playerWorldBounds.west || x > playerWorldBounds.east || z > playerWorldBounds.north || z < playerWorldBounds.south) return false;
        if (oceanSwimming && isInsideOcean(x, z)) return true;
        const playerBottom = flightMotion.height + sampleKhoiTerrainHeight(x, z), playerTop = playerBottom + 1.55;
        const nearby = nearbyColliders(x, z);
        for (let i = 0; i < nearby.length; i++) {
          const obstacle = nearby[i];
          if (playerTop <= obstacle.minY || playerBottom >= obstacle.maxY) continue;
          const dx = (x - obstacle.x) / (obstacle.radiusX + .58), dz = (z - obstacle.z) / (obstacle.radiusZ + .58);
          if (dx * dx + dz * dz < 1) return false;
        }
        // Check only animals in nearby spatial cells, not the entire herd on every substep.
        const actorCellX = Math.floor(x / actorCollisionCellSize);
        const actorCellZ = Math.floor(z / actorCollisionCellSize);
        for (let cellX = actorCellX - 1; cellX <= actorCellX + 1; cellX++) {
          for (let cellZ = actorCellZ - 1; cellZ <= actorCellZ + 1; cellZ++) {
            const actors = actorCollisionCells.get(cellX + ":" + cellZ) || [];
            for (let i = 0; i < actors.length; i++) {
              const animal = actors[i];
              const elephant = animal.userData.species === "elephant";
              const rhino = animal.userData.species === "rhino";
              const giraffe = animal.userData.species === "giraffe";
              if (playerBottom >= (elephant ? 2.85 : giraffe ? 4.2 : rhino ? 1.95 : 1.72)) continue;
              const dx = x - animal.position.x, dz = z - animal.position.z;
              const combinedRadius = (elephant ? 1.15 : giraffe ? .68 : rhino ? .92 : .78) + .58;
              if (dx * dx + dz * dz < combinedRadius * combinedRadius) return false;
            }
          }
        }
        const pdx = x - porcupine.position.x, pdz = z - porcupine.position.z;
        if (playerBottom < 1.5 && pdx * pdx + pdz * pdz < 1.2 * 1.2) return false;
        const ldx = x - lion.position.x, ldz = z - lion.position.z;
        if (playerBottom < 2.25 && ldx * ldx + ldz * ldz < 1.53 * 1.53) return false;
        for (const predator of extraLions) {
          if (predator.dead) continue;
          const dx = x - predator.root.position.x, dz = z - predator.root.position.z;
          if (playerBottom < 2.25 && dx * dx + dz * dz < 1.53 * 1.53) return false;
        }
        return true;
      };
      const enteredOcean = !oceanSwimming && hunter.position.z < OCEAN_SHORE_Z && flightMotion.height < .35;
      if (enteredOcean) {
        oceanSwimming = true;
        oceanSwimState = { depth: 0 };
        flightMotion = { height: 0, verticalVelocity: 0, state: "grounded" };
        setMessage("ATLANTIC OCEAN · Surface swimming enabled. Hold ↓ to dive and ↑ to return to the surface.");
      }
      if (oceanSwimming) {
        oceanSwimState = updateOceanSwimState(oceanSwimState, input.lift, dt);
        // Never let the diver pass through the seabed on the shallow shelf.
        oceanSwimState.depth = Math.min(oceanSwimState.depth, Math.max(0, sampleOceanDepth(hunter.position.x, hunter.position.z) - 2.2));
        const surfaceY = sampleOceanSurfaceY(hunter.position.x, hunter.position.z, elapsed);
        hunter.position.y = surfaceY - 1.22 - oceanSwimState.depth;
        // The shore is a walkable exit only at the surface. Flight remains
        // available after leaving the water; it is never updated while diving.
        if (hunter.position.z > OCEAN_SHORE_Z - 1.5 && oceanSwimState.depth < .35) {
          oceanSwimming = false;
          oceanSwimState = { depth: 0 };
          flightMotion = { height: 0, verticalVelocity: 0, state: "grounded" };
          hunter.position.y = sampleKhoiTerrainHeight(hunter.position.x, hunter.position.z);
          setMessage("BACK ON THE BEACH · Flight controls are available again.");
        }
      } else {
        flightMotion = updateFlightMotion(flightMotion, input.lift, dt);
        hunter.position.y = flightMotion.height + sampleKhoiTerrainHeight(hunter.position.x, hunter.position.z);
      }
      const moveX = vx * dt, moveZ = vz * dt;
      const substeps = Math.max(1, Math.ceil(Math.max(Math.abs(moveX), Math.abs(moveZ)) / .18));
      const stepX = moveX / substeps, stepZ = moveZ / substeps;
      let blockedX = false, blockedZ = false;
      for (let step = 0; step < substeps; step++) {
        const x = hunter.position.x, z = hunter.position.z;
        if (clearAt(x + stepX, z + stepZ)) {
          hunter.position.x = x + stepX; hunter.position.z = z + stepZ;
        } else {
          if (clearAt(x + stepX, z)) hunter.position.x = x + stepX;
          else blockedX = true;
          if (clearAt(hunter.position.x, z + stepZ)) hunter.position.z = z + stepZ;
          else blockedZ = true;
        }
      }
      const nowWading = !oceanSwimming && flightMotion.height < 1.2 && hunter.position.z < OCEAN_SHORE_Z;
      if (nowWading !== coastalWadingActive) coastalWadingActive = nowWading;
      oceanTimeUniform.value = elapsed;
      const underwater = oceanSwimming && oceanSwimState.depth > 1.8;
      if (oceanSwimming) {
        worldFog.color.set(underwater ? "#0b3445" : "#4d8792");
        worldFog.near = underwater ? 2 : 18;
        worldFog.far = underwater ? Math.max(24, 92 - oceanSwimState.depth * .22) : 260;
      }
      else {
        // Restore the existing day/night/weather atmosphere immediately on
        // surfacing or returning to land; underwater fog must never leak ashore.
        worldFog.color.copy(fogDay).lerp(skyDusk, duskFactor * .32).lerp(fogNight, 1 - daylight);
        worldFog.near = 42 - cloudiness * 10;
        worldFog.far = 190 - cloudiness * 48 - (1 - daylight) * 12;
      }
      cloudMaterial.opacity = .12 + cloudiness * .24;
      cloudDeck.position.x = Math.sin(elapsed * .018) * 7;
      cloudDeck.position.z = Math.cos(elapsed * .014) * 5;
      shorelineFoam.children.forEach((foam: THREE.Object3D) => {
        const phase = foam.userData.foamPhase as number;
        foam.position.y = .025 + Math.sin(elapsed * 2.2 + phase) * .012;
        foam.scale.x = .88 + (Math.sin(elapsed * 1.7 + phase) + 1) * .12;
        (foam.material as THREE.MeshBasicMaterial).opacity = .22 + (Math.sin(elapsed * 2.1 + phase) + 1) * .09;
      });
      causticTime.value = elapsed;
      underwaterParticles.visible = underwater;
      (underwaterParticles.material as any).opacity = underwater ? .12 + Math.min(.22, oceanSwimState.depth * .001) : 0;
      kelpPlants.forEach((plant) => {
        plant.rotation.z = Math.sin(elapsed * .72 + (plant.userData.kelpPhase as number)) * .13;
        plant.rotation.x = Math.cos(elapsed * .48 + (plant.userData.kelpPhase as number)) * .055;
      });
      for (let i = 0; i < fishData.length; i++) {
        const fish = fishData[i], drift = elapsed * .42 + fish.phase;
        fishTransform.position.set(fish.x + Math.sin(drift) * fish.radius, fish.y + Math.sin(drift * 1.4) * .65, fish.z + Math.cos(drift * .8) * fish.radius);
        fishTransform.rotation.set(0, Math.atan2(Math.cos(drift) * fish.radius, -Math.sin(drift) * fish.radius), 0);
        fishTransform.scale.setScalar(.75 + (i % 3) * .12);
        fishTransform.updateMatrix();
        fishSchool.setMatrixAt(i, fishTransform.matrix);
      }
      fishSchool.instanceMatrix.needsUpdate = true;
      underwaterParticles.position.x = hunter.position.x * .18;
      underwaterParticles.position.z = hunter.position.z * .18;
      // Apply one gentle contact response per frame, not one per substep.
      if (blockedX) vx *= .72;
      if (blockedZ) vz *= .72;
      const flightState = flightMotion.state;
      if (flightState !== previousFlightState) {
        if (flightState === "takeoff") spawnDustBurst(13, 1.45, 1.25);
        else if (flightState === "landing") spawnDustBurst(16, 1.7, 1.4);
        previousFlightState = flightState;
      }
      const actualSpeed = Math.hypot(vx, vz);
      const airborne = flightMotion.height > .35
        || flightState === "takeoff" || flightState === "ascending"
        || flightState === "hovering" || flightState === "descending";
      // Keep the world root upright; the rigged upper-body clip communicates flight.
      // The gameplay root owns world translation and heading, not body pitch.
      // The authored flight upper-body clip supplies the superhero lean; pitching
      // the whole root made neutral hover look as if an invisible force held it.
      hunter.rotation.x = damp(hunter.rotation.x, 0, 12, dt);
      // Character, aim and chase camera all share the joystick heading.
      // Collision response may reduce speed, but must never rotate the view.
      const facingDelta = Math.atan2(Math.sin(moveYaw - hunter.rotation.y), Math.cos(moveYaw - hunter.rotation.y));
      hunter.rotation.y += facingDelta * (1 - Math.exp(-dt * 14));
      yaw = moveYaw;
      forward.set(-Math.sin(moveYaw), 0, -Math.cos(moveYaw));
      const moving = actualSpeed > .12;
      const sprinting = boosting && moving;
      // Track transitions even while the rigged character is still loading.
      if (flightMotion.state !== previousAnimationFlightState) {
        if (flightMotion.state === "takeoff") {
          flightOneShotAction = "takeoff";
          flightOneShotElapsed = 0;
          flightOneShotRestart = true;
        } else if (flightMotion.state === "landing") {
          flightOneShotAction = Math.random() < 0.5 ? "land" : "landAlt";
          flightOneShotElapsed = 0;
          flightOneShotRestart = true;
        }
        previousAnimationFlightState = flightMotion.state;
      }
      const locomotion = hunterFallback.userData.locomotion as { arms: THREE.Group[]; legs: THREE.Group[]; torso: THREE.Mesh };
      // Keep the proven fallback gait active only until the rigged GLB arrives.
      if (loadStatus.hunter !== "loaded") {
        const airborne = flightMotion.state === "ascending" || flightMotion.state === "hovering" || flightMotion.state === "descending" || flightMotion.state === "takeoff";
        if (airborne) {
          const drive = getFlightLegDrive(actualSpeed, flightMotion.state);
          flightGaitPhase += dt * getFlightCycleRate(actualSpeed);
          const swing = Math.sin(flightGaitPhase) * drive * 0.62;
          const hoverSway = Math.sin(now * 0.0035) * 0.025;
          locomotion.arms[0].rotation.x = -0.42 - swing * 0.38 + hoverSway;
          locomotion.arms[1].rotation.x = -0.42 + swing * 0.38 - hoverSway;
          locomotion.legs[0].rotation.x = 0.08 + swing;
          locomotion.legs[1].rotation.x = 0.08 - swing;
          locomotion.torso.position.y = 1.13 + Math.sin(now * 0.004) * 0.018;
          locomotion.torso.rotation.x = flightMotion.state === "descending" ? 0.06 : -0.035;
        } else if (oceanSwimming) {
          // Alternating arm pulls and a compact flutter kick keep the procedural
          // hunter visibly swimming instead of walking in place underwater.
          gaitPhase += dt * (3.8 + actualSpeed * .42);
          const stroke = Math.sin(gaitPhase);
          const kick = Math.sin(gaitPhase * 2 + .4) * .32;
          locomotion.arms[0].rotation.x = -.72 + stroke * .48;
          locomotion.arms[1].rotation.x = -.72 - stroke * .48;
          locomotion.legs[0].rotation.x = kick;
          locomotion.legs[1].rotation.x = -kick;
          locomotion.torso.position.y = 1.13 + Math.sin(gaitPhase * 2) * .012;
          locomotion.torso.rotation.x = -.08;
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
        const airborne = flightMotion.state === "takeoff" || flightMotion.state === "ascending" || flightMotion.state === "hovering" || flightMotion.state === "descending";
        if (actualSpeed > 7.6) superFlightSelected = true;
        else if (actualSpeed < 6.7) superFlightSelected = false;
        const readyOneShot = flightOneShotAction && hunterActions[flightOneShotAction]
          ? flightOneShotAction : null;
        const stationaryAirborne = airborne && actualSpeed < 0.55 && !!hunterActions.hover;
        const desiredAction = now < hunterDeathUntil && hunterActions.death ? "death"
          : oceanSwimming ? (hunterActions.swim ? "swim" : hunterActions.idle ? "idle" : "walk")
          : throwElapsed >= 0 && hunterActions.throw ? "throw"
          : readyOneShot ? readyOneShot
          : flightMotion.state === "takeoff" ? (hunterActions.takeoff ? "takeoff" : stationaryAirborne ? "hover" : hunterActions.fly ? "fly" : "idle")
          : stationaryAirborne ? (hunterActions.hover ? "hover" : "idle")
          : flightMotion.state === "descending" && actualSpeed < 0.55 && hunterActions.fall ? "fall"
          : flightMotion.state === "ascending" ? (hunterActions.flySuper ? "flySuper" : hunterActions.fly ? "fly" : hunterActions.run ? "run" : "idle")
          : airborne ? (superFlightSelected && hunterActions.flySuper ? "flySuper" : hunterActions.fly ? "fly" : hunterActions.run ? "run" : hunterActions.idle ? "idle" : "run")
          : flightMotion.state === "landing" ? (hunterActions.land ? "land" : "idle")
          : sprinting && hunterActions.run ? "run" : moving && hunterActions.walk ? "walk" : hunterActions.idle ? "idle" : hunterActions.walk ? "walk" : "run";
        if ((desiredAction !== activeHunterAction || flightOneShotRestart) && hunterActions[desiredAction]) {
          const next = hunterActions[desiredAction];
          const current = hunterActions[activeHunterAction];
          next.reset().fadeIn(.18).play();
          if (current !== next) current?.fadeOut(.18);
          activeHunterAction = desiredAction;
          if (flightOneShotAction === desiredAction) flightOneShotRestart = false;
        }
        // Scale authored clips to the controller's real speed. A fixed-rate
        // walk/run clip kept stepping after deceleration and looked like skating.
        if (activeHunterAction === "run") hunterActions.run?.setEffectiveTimeScale(clamp(actualSpeed / 6.8, .68, 1.28));
        if (activeHunterAction === "walk") hunterActions.walk?.setEffectiveTimeScale(clamp(actualSpeed / 4.6, .55, 1.3));
        if (activeHunterAction === "fly" || activeHunterAction === "flySuper") hunterActions[activeHunterAction]?.setEffectiveTimeScale(clamp(.82 + actualSpeed * .035, .82, 1.2));
        if (activeHunterAction === "hover") hunterActions.hover?.setEffectiveTimeScale(.42);
        if (flightOneShotAction && activeHunterAction === flightOneShotAction) {
          flightOneShotElapsed += dt;
          const clipDuration = hunterActions[flightOneShotAction]?.getClip?.().duration ?? 0;
          const holdAction = flightOneShotAction === "landAlt" ? "land" : flightOneShotAction;
          if (flightOneShotElapsed >= getFlightAnimationHoldSeconds(holdAction, clipDuration)) {
            flightOneShotAction = null;
            flightOneShotElapsed = 0;
          }
        }
      }
      hunterMixer?.update(dt);
      hunterRetargetMixer?.update(dt);
      // Procedural swim strokes are applied to the existing fully rigged
      // skeleton after authored mixer updates. Rest quaternions are retained,
      // so the swim pose blends back cleanly when the player surfaces.
      if (oceanSwimming && loadStatus.hunter === "loaded") {
        gaitPhase += dt * (2.8 + actualSpeed * .34);
        const stroke = Math.sin(gaitPhase), recovery = Math.cos(gaitPhase);
        archerBones.forEach((entry) => {
          const angle = entry.forearm
            ? (entry.side === "left" ? -.22 + stroke * .24 : -.22 - stroke * .24)
            : (entry.side === "left" ? -.58 + stroke * .62 : -.58 - stroke * .62);
          entry.bone.quaternion.copy(entry.rest).multiply(new (THREE as any).Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), angle));
        });
        flightLegBones.forEach((entry) => {
          const side = entry.side === "left" ? 1 : -1;
          const kick = Math.sin(gaitPhase * 2 + (side > 0 ? 0 : Math.PI)) * .26;
          const angle = entry.role === "upper" ? kick : entry.role === "lower" ? Math.max(0, -kick) * .72 : recovery * .045;
          entry.bone.quaternion.copy(entry.rest).multiply(new (THREE as any).Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), angle));
        });
      }
      // The standing idle action supplies the upright hover pose. Add only a
      // tiny visual bob; the gameplay root remains owned by flight physics.
      const hunterVisual = hunter.children.find((child: any) => child.userData?.hunterBaseY !== undefined) as THREE.Group | undefined;
      if (hunterVisual) {
        const hoveringStill = flightMotion.height > 0.25
          && (flightMotion.state === "ascending" || flightMotion.state === "hovering" || flightMotion.state === "descending")
          && actualSpeed < 0.55;
        const baseY = hunterVisual.userData.hunterBaseY as number;
        hunterVisual.position.y = baseY + (hoveringStill ? Math.sin(now * 0.0022) * 0.022 : 0);
      }
      // Blend the authored Running leg cycle over the flight upper body.
      // Player speed drives both effort and cadence; stationary hover relaxes.
      const flightLegDrive = getFlightLegDrive(actualSpeed, flightMotion.state);
      const runningLegs = hunterActions.runLegs;
      if (runningLegs) {
        if (flightLegDrive > 0.01) {
          if (!flightLegsActive) { runningLegs.reset().play(); flightLegsActive = true; }
          runningLegs.setEffectiveWeight(flightLegDrive);
          runningLegs.setEffectiveTimeScale(getFlightCycleRate(actualSpeed));
        } else {
          runningLegs.setEffectiveWeight(0);
          if (flightLegsActive) runningLegs.stop();
          flightLegsActive = false;
          if (flightMotion.state === "hovering" || flightMotion.state === "ascending" || flightMotion.state === "descending") {
            for (const part of flightLegBones) part.bone.quaternion.copy(part.rest);
          }
        }
      }
      // The freehang FBX can retarget its torso/arms while its leg tracks fail
      // to bind on some exported Grab3D skeleton variants. Drive the hunter's
      // mapped leg joints directly so airborne locomotion never becomes static.
      if (loadStatus.hunter === "loaded" && flightLegBones.length && !hunterActions.fly && !hunterActions.flySuper) {
        const flying = flightMotion.height > 1.35
          || flightMotion.state === "ascending" || flightMotion.state === "hovering"
          || flightMotion.state === "descending" || flightMotion.state === "takeoff";
        if (flying) {
          flightGaitPhase += dt * clamp(actualSpeed * 1.35, 2.8, 8.5);
          for (const part of flightLegBones) {
            const phase = part.side === "left" ? flightGaitPhase : flightGaitPhase + Math.PI;
            const swing = Math.sin(phase);
            const bend = Math.max(0, Math.sin(phase + .55));
            const angle = part.role === "upper" ? swing * .34
              : part.role === "lower" ? .12 + bend * .48
                : -swing * .16 - bend * .12;
            flightLegOffset.setFromAxisAngle(flightLegAxis, angle);
            part.bone.quaternion.copy(part.rest).multiply(flightLegOffset);
          }
        }
      }
      // If the optional remote run clip is unavailable or cannot bind its legs,
      // keep grounded sprint visibly animated instead of allowing the hunter to slide.
      if (loadStatus.hunter === "loaded" && sprinting && !hunterActions.run && flightMotion.height < .35 && flightLegBones.length) {
        flightGaitPhase += dt * clamp(actualSpeed * 1.65, 5, 12);
        for (const part of flightLegBones) {
          const phase = flightGaitPhase + (part.side === "left" ? 0 : Math.PI);
          const swing = Math.sin(phase);
          const lift = Math.max(0, Math.sin(phase + .65));
          const angle = part.role === "upper" ? swing * .56
            : part.role === "lower" ? .08 + lift * .64
              : -swing * .2 - lift * .14;
          flightLegOffset.setFromAxisAngle(flightLegAxis, angle);
          part.bone.quaternion.copy(part.rest).multiply(flightLegOffset);
        }
      }
      const canHoldOrAimSpear = spearCountRef.current > 0;
      drawAmount=damp(drawAmount,input.fire && canHoldOrAimSpear ? 1 : 0,input.fire && canHoldOrAimSpear ? 13 : 18,dt);
      shotKick=damp(shotKick,0,11,dt);
      if (!input.fire && wasFiring) queuedShot = true;
      if (queuedShot && throwElapsed < 0 && now - lastShot >= 180) {
        queuedShot = false;
        if (spearCountRef.current <= 0) {
          setMessage("NO SPEARS LEFT · Return to the village spear rack to resupply.");
        } else {
          lastShot = now;
          throwElapsed = 0;
        }
      }
      const previousThrowElapsed = throwElapsed;
      if (throwElapsed >= 0) {
        throwElapsed += dt;
        if (throwElapsed >= SPEAR_THROW_DURATION) throwElapsed = -1;
      }
      const throwPose = getSpearThrowPose(throwElapsed);
      const aimingWeight = Math.max(drawAmount, throwPose.active ? 1 : 0);
      spearRig.rotation.x = .28 + drawAmount * .12 + shotKick * .16;
      spearRig.rotation.z = -.22 - drawAmount * .08;
      hunter.updateMatrixWorld(true);
      const activeHandAnchor = rightHandBone || rightForearmBone;
      if (activeHandAnchor) {
        // Read the live, animated rig joint every frame. Convert world → hunter
        // local because spearRig is a child of hunter, not of the skeleton.
        const handWorld = activeHandAnchor.getWorldPosition(new THREE.Vector3());
        spearRig.position.copy(hunter.worldToLocal(handWorld));
      } else if (loadStatus.hunter !== "loaded" && fallbackRightHand) {
        // The procedural fallback is only valid while it is still in the scene.
        const handWorld = fallbackRightHand.getWorldPosition(new THREE.Vector3());
        spearRig.position.copy(hunter.worldToLocal(handWorld));
      } else {
        // Never read the detached procedural fallback after the GLB replaces it:
        // that stale world-space point is why the spear was left at the spawn.
        // This attached local grip keeps the weapon travelling with the hunter.
        spearRig.position.set(.38, .96, -.18);
      }
      // Procedural archer animation layered over the locomotion/idle clips:
      // raise, draw, hold, release recoil, then smoothly return to ready.
      if (loadStatus.hunter !== "loaded") {
        const aim = aimingWeight;
        locomotion.arms[0].rotation.x = damp(locomotion.arms[0].rotation.x, -.52 * aim + throwPose.leftArm, 15, dt);
        locomotion.arms[1].rotation.x = damp(locomotion.arms[1].rotation.x, -.72 * aim + throwPose.rightArm + shotKick * .3, 15, dt);
        locomotion.arms[0].rotation.z = damp(locomotion.arms[0].rotation.z, -.12 * aim - throwPose.leftArm * .16, 12, dt);
        locomotion.arms[1].rotation.z = damp(locomotion.arms[1].rotation.z, .12 * aim + throwPose.rightArm * .1, 12, dt);
        locomotion.torso.rotation.x = damp(locomotion.torso.rotation.x, -.04 * aim + throwPose.torso + shotKick * .08, 10, dt);
      } else if (archerBones.length && !(throwElapsed >= 0 && hunterActions.throw)) {
        archerBones.forEach(({ bone, rest, side, forearm }) => {
          const pose = side === "left" ? archerPose.leftShoulder : archerPose.rightShoulder;
          const throwOffset = side === "right" ? throwPose.rightArm : throwPose.leftArm;
          const weight = aimingWeight * (forearm ? .62 : 1);
          const targetPose = new (THREE as any).Quaternion().setFromEuler(new (THREE as any).Euler(pose.x * weight + throwOffset * (forearm ? .58 : 1) + (side === "right" ? shotKick * .18 : 0), pose.y * weight, pose.z * weight));
          bone.quaternion.copy(rest).multiply(targetPose);
        });
      }
      // Release the spear at the forward beat, then hide the held copy until
      // the arm has recovered so the hunter never appears to hold two spears.
      // No ammunition means no spear remains visibly equipped. During a throw,
      // keep the hand empty from release until the throw animation has recovered.
      spearRig.visible = spearCountRef.current > 0 && !(throwElapsed >= SPEAR_THROW_RELEASE_AT);
      hunter.updateMatrixWorld(true);
      if (throwElapsed >= 0 && previousThrowElapsed < SPEAR_THROW_RELEASE_AT && throwElapsed >= SPEAR_THROW_RELEASE_AT) {
        shotKick = .85;
        const spear = new THREE.Group();
        const shaft = new THREE.Mesh(spearShaftGeometry, spearWood);
        shaft.position.y = .08; spear.add(shaft);
        const tip = new THREE.Mesh(spearHeadGeometry, spearMetal);
        tip.position.y = .86; spear.add(tip);
        const horizontal = aimDirection.clone().setY(0).normalize();
        const shotDirection = horizontal.clone().add(new THREE.Vector3(0, .06, 0)).normalize();
        spearRig.getWorldPosition(bowWorldOrigin);
        const origin = bowWorldOrigin.clone().addScaledVector(horizontal, .18);
        spear.position.copy(origin);
        spear.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), shotDirection);
        scene.add(spear);
        arrows.push({ mesh: spear, velocity: shotDirection.multiplyScalar(38).add(new THREE.Vector3(vx * .35, 0, vz * .35)), age: 0 });
        spearCountRef.current = Math.max(0, spearCountRef.current - 1);
        setSpearCount(spearCountRef.current);
        archiveRunSpearsThrown += 1;
      }
      const flightBank = airborne ? getFlightBank(smoothedSteer) : 0;
      hunter.rotation.z = clamp(-smoothedSteer * .035 + flightBank, -.28, .28);
      if (boosting) sprintEnergy = Math.max(0, sprintEnergy - dt * 25);
      else sprintEnergy = Math.min(100, sprintEnergy + dt * 11);
      wasFiring=input.fire;
      for (let i = arrows.length - 1; i >= 0; i--) {
        const arrow = arrows[i];
        arrow.age += dt;
        const arrowPrevious = arrow.mesh.position.clone();
        arrow.velocity.y -= 8.5 * dt;
        arrow.mesh.position.addScaledVector(arrow.velocity, dt);
        arrow.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), arrow.velocity.clone().normalize());
        // Sweep the actual previous-to-current segment through every touched
        // collision cell. This prevents tunnelling and false mountain-gap hits.
        const nearbyBlockers = projectileBlockersAlongSegment(arrowPrevious, arrow.mesh.position);
        const segment = arrow.mesh.position.clone().sub(arrowPrevious);
        const lengthSq = segment.lengthSq();
        let firstBlockerT = Infinity;
        nearbyBlockers.forEach((obstacle) => {
          if (!projectileIntersectsBlocker(arrowPrevious, arrow.mesh.position, obstacle)) return;
          const obstacleCenter = new THREE.Vector3(obstacle.x, obstacle.centerY, obstacle.z);
          const t = lengthSq > 0 ? clamp(obstacleCenter.sub(arrowPrevious).dot(segment) / lengthSq, 0, 1) : 0;
          firstBlockerT = Math.min(firstBlockerT, t);
        });
        let bestAnimalT = Infinity;
        let hit: THREE.Group | undefined;
        let bestImpact: THREE.Vector3 | undefined;
        // Query only the spatial cells crossed by this spear, expanded by the
        // existing 6.5 m broad-phase radius. The previous loop cloned vectors
        // and checked all 64 herd records every frame while a spear was flying.
        const animalSearchRadius = 6.5;
        const minAnimalCellX = Math.floor((Math.min(arrowPrevious.x, arrow.mesh.position.x) - animalSearchRadius) / actorCollisionCellSize);
        const maxAnimalCellX = Math.floor((Math.max(arrowPrevious.x, arrow.mesh.position.x) + animalSearchRadius) / actorCollisionCellSize);
        const minAnimalCellZ = Math.floor((Math.min(arrowPrevious.z, arrow.mesh.position.z) - animalSearchRadius) / actorCollisionCellSize);
        const maxAnimalCellZ = Math.floor((Math.max(arrowPrevious.z, arrow.mesh.position.z) + animalSearchRadius) / actorCollisionCellSize);
        for (let cellX = minAnimalCellX; cellX <= maxAnimalCellX; cellX++) {
          for (let cellZ = minAnimalCellZ; cellZ <= maxAnimalCellZ; cellZ++) {
            const candidates = actorCollisionCells.get(cellX + ":" + cellZ) || [];
            for (let candidateIndex = 0; candidateIndex < candidates.length; candidateIndex++) {
              const animal = candidates[candidateIndex];
              if (animal.userData.hunted) continue;
              const fromX = animal.position.x - arrowPrevious.x;
              const fromY = animal.position.y - arrowPrevious.y;
              const fromZ = animal.position.z - arrowPrevious.z;
              const projectedT = lengthSq > 0 ? clamp((fromX * segment.x + fromY * segment.y + fromZ * segment.z) / lengthSq, 0, 1) : 0;
              const closestX = arrowPrevious.x + segment.x * projectedT;
              const closestY = arrowPrevious.y + segment.y * projectedT;
              const closestZ = arrowPrevious.z + segment.z * projectedT;
              const broadDx = animal.position.x - closestX;
              const broadDy = animal.position.y - closestY;
              const broadDz = animal.position.z - closestZ;
              if (broadDx * broadDx + broadDy * broadDy + broadDz * broadDz > animalSearchRadius * animalSearchRadius) continue;
              animal.updateMatrixWorld(true);
              const animalIndex = herd.indexOf(animal);
              if (animalIndex < 0) continue;
              const visual = (animal.userData.modelVisual as THREE.Object3D | undefined) || herdFallbacks[animalIndex];
              if (!visual) continue;
              const bounds = new THREE.Box3().setFromObject(visual);
              const center = bounds.getCenter(new THREE.Vector3());
              const size = bounds.getSize(new THREE.Vector3());
              const offsetX = center.x - arrowPrevious.x;
              const offsetY = center.y - arrowPrevious.y;
              const offsetZ = center.z - arrowPrevious.z;
              const hitRadius = Math.max(.58, Math.hypot(size.x, size.y, size.z) * .38);
              const contactT = segmentSphereEntryT(arrowPrevious, arrow.mesh.position, center, hitRadius);
              if (contactT !== null && contactT < bestAnimalT) {
                bestAnimalT = contactT;
                hit = animal;
                bestImpact = arrowPrevious.clone().addScaledVector(segment, contactT);
              }
            }
          }
        }
        // A target is hittable only when it is in front of the first solid
        // blocker. Do not discard a valid animal hit just because a later
        // mountain/rock cell is also touched during this frame.
        if (hit && bestAnimalT < firstBlockerT) (hit.userData as any).impactPoint = bestImpact;
        else hit = undefined;
        const blockedBySolid = firstBlockerT < Infinity;
        const lionHitT = lionLoaded && !lionDead
          ? segmentSphereEntryT(arrowPrevious, arrow.mesh.position, new THREE.Vector3(lion.position.x, 0.88, lion.position.z), 1.12)
          : null;
        if (lionHitT !== null && lionHitT < firstBlockerT && lionHitT < bestAnimalT) {
          lionHealth = Math.max(0, lionHealth - 1);
          spawnImpact(arrowPrevious.clone().addScaledVector(segment, lionHitT));
          if (lionHealth <= 0) {
            lionDead = true;
            lionCarcassAt = Date.now();
            lionDeadUntil = lionCarcassAt + LION_CARCASS_LIFETIME_MS;
            lionCarcassVisualUpdatedAt = 0;
            lionMode = "watch";
            lion.rotation.z = -Math.PI / 2;
            lionMixer?.stopAllAction();
            applyLionCarcassDecay(0);
            persistPredatorState();
            const spearBonus = Math.min(12, spearCountRef.current + 5) - spearCountRef.current;
            spearCountRef.current += spearBonus; setSpearCount(spearCountRef.current);
            setCareerStats((current) => {
              const next = addCareerReward(current, { lionTrophies: 1, spearsEarned: spearBonus });
              try { window.localStorage.setItem("khoi-hunt-career-record", JSON.stringify(next)); } catch { /* local record remains in memory */ }
              return next;
            });
            archiveRunLionTrophies += 1;
            setMessage(`LION DOWN · TROPHY RECORDED · +${spearBonus} SPEARS · Territory recovery in 3 minutes.`);
          } else {
            setMessage(`LION HIT · ${lionHealth}/${LION_MAX_HEALTH} health remaining. Keep your distance — it is still dangerous.`);
          }
          scene.remove(arrow.mesh);
          arrows.splice(i, 1);
          continue;
        }
        let hitExtraLion = false;
        for (const predator of extraLions) {
          if (!predator.loaded || predator.dead) continue;
          const contact = segmentSphereEntryT(arrowPrevious, arrow.mesh.position, new THREE.Vector3(predator.root.position.x, 0.88, predator.root.position.z), 1.12);
          if (contact === null || contact >= firstBlockerT || contact >= bestAnimalT) continue;
          predator.health = Math.max(0, predator.health - 1);
          spawnImpact(arrowPrevious.clone().addScaledVector(segment, contact));
          if (predator.health <= 0) {
            predator.dead = true; predator.deadAt = Date.now(); predator.deadUntil = predator.deadAt + LION_CARCASS_LIFETIME_MS;
            predator.carcassUpdatedAt = 0; predator.mode = "watch"; predator.root.rotation.z = -Math.PI / 2;
            predator.mixer?.stopAllAction(); persistPredatorState();
            const spearBonus = Math.min(12, spearCountRef.current + 5) - spearCountRef.current;
            spearCountRef.current += spearBonus; setSpearCount(spearCountRef.current);
            setCareerStats((current) => {
              const next = addCareerReward(current, { lionTrophies: 1, spearsEarned: spearBonus });
              try { window.localStorage.setItem("khoi-hunt-career-record", JSON.stringify(next)); } catch { /* local record remains in memory */ }
              return next;
            });
            archiveRunLionTrophies += 1;
            setMessage(`LION ${predator.id} DOWN · TROPHY RECORDED · +${spearBonus} SPEARS · Territory recovery in 3 minutes.`);
          } else setMessage(`LION ${predator.id} HIT · ${predator.health}/${LION_MAX_HEALTH} health remaining. Keep your distance — it is still dangerous.`);
          scene.remove(arrow.mesh); arrows.splice(i, 1); hitExtraLion = true; break;
        }
        if (hitExtraLion) continue;
        if (hit) {
          hit.userData.hunted = true;
          persistWildlifePopulation();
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
          archiveRunAnimalsHunted += 1;
          const huntedSpecies = hit.userData.species as HerdSpecies;
          archiveRunSpecies[huntedSpecies] = (archiveRunSpecies[huntedSpecies] || 0) + 1;
          spawnImpact((hit.userData.impactPoint as THREE.Vector3) || hit.position.clone().add(new THREE.Vector3(0, 1.02, 0)));
          scene.remove(arrow.mesh); arrows.splice(i, 1); continue;
        }
        if (blockedBySolid || arrow.age > 3 || arrow.mesh.position.y < sampleKhoiTerrainHeight(arrow.mesh.position.x, arrow.mesh.position.z) + .08 || arrow.mesh.position.x < worldBounds.west || arrow.mesh.position.x > worldBounds.east || arrow.mesh.position.z > worldBounds.north || arrow.mesh.position.z < worldBounds.south) {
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
      const playerIsWading = oceanSwimming && oceanSwimState.depth < 1.8;
      coastalPlayerRipple.visible = playerIsWading;
      if (playerIsWading) {
        coastalPlayerRipple.position.set(hunter.position.x, sampleOceanSurfaceY(hunter.position.x, hunter.position.z, elapsed) + .006, hunter.position.z);
        coastalPlayerRipple.scale.setScalar(.82 + Math.sin(elapsed * 3.2) * .12);
        (coastalPlayerRipple.material as THREE.MeshBasicMaterial).opacity = .2 + (Math.sin(elapsed * 3.2) + 1) * .07;
      }
      tumbleweeds.forEach((plant, index) => {
        plant.rotation.z += dt * (0.42 + index * 0.08);
        plant.position.x += Math.sin(now * 0.00045 + index) * dt * 0.18;
      });
      const porcupineDistance = porcupine.position.distanceTo(hunter.position);
      if (porcupineMixer && porcupineDistance < 36) porcupineMixer.update(dt);
      if (porcupineDistance < 42) loadPorcupine();
      const porcupineThreatened = porcupineDistance < 5.5 && flightMotion.height < 1.2 && input.fire && spearCountRef.current > 0;
      if (porcupineThreatened) {
        porcupineRetreat.copy(porcupine.position).sub(hunter.position).setY(0).normalize();
        moveActorWithWorldCollision(porcupine.position, porcupineRetreat.x * dt * 2.2, porcupineRetreat.z * dt * 2.2, .62, 1.5);
        porcupine.rotation.y = Math.atan2(-porcupineRetreat.x, -porcupineRetreat.z);
      }
      const mobileQuills = porcupine.userData.quillCrest as THREE.Group | undefined;
      if (mobileQuills) mobileQuills.scale.y = damp(mobileQuills.scale.y, porcupineThreatened ? 1.1 : 1, 9, dt);
      const mobileLegs = porcupine.userData.mobileLegs as THREE.Group[] | undefined;
      if (mobileLegs) mobileLegs.forEach((leg, index) => {
        leg.rotation.x = damp(leg.rotation.x, porcupineThreatened ? Math.sin(now * .022 + index * Math.PI) * .32 : 0, 12, dt);
      });
      const desiredPorcupineAction = porcupineThreatened
        ? porcupineActions.defend ? "defend" : porcupineActions.run ? "run" : porcupineActions.walk ? "walk" : "idle"
        : "idle";
      if (desiredPorcupineAction !== activePorcupineAction && porcupineActions[desiredPorcupineAction]) {
        porcupineActions[desiredPorcupineAction].reset().fadeIn(0.2).play();
        porcupineActions[activePorcupineAction]?.fadeOut(0.2);
        activePorcupineAction = desiredPorcupineAction;
      }
      if (lionDead && lionCarcassAt > 0 && Date.now() - lionCarcassVisualUpdatedAt >= 1000) {
        applyLionCarcassDecay(getCarcassDecayProgress(Date.now(), lionCarcassAt));
        lionCarcassVisualUpdatedAt = Date.now();
      }
      if (lionDead && Date.now() >= lionDeadUntil) {
        restoreLionCarcassVisual();
        lionDead = false;
        lionHealth = LION_MAX_HEALTH;
        lionDeadUntil = 0;
        lionCarcassAt = 0;
        lionCarcassVisualUpdatedAt = 0;
        lion.rotation.set(0, 0, 0);
        lion.position.copy(lionHomePosition);
        lionMode = "patrol";
        lionAttackCooldown = 2.5;
        persistPredatorState();
        setMessage("PREDATOR TERRITORY RECOVERED · A lion has returned to its patrol.");
      }
      if (!lionLoaded && lion.position.distanceTo(hunter.position) < 48) loadLion();
      lionAttackCooldown = Math.max(0, lionAttackCooldown - dt);
      lionToHunter.copy(hunter.position).sub(lion.position).setY(0);
      const lionDistance = lionToHunter.length();
      if (lionVisual) lionVisual.visible = lionDistance < 90;
      const playerEscapedVertically = flightMotion.height > 3.1;
      let desiredLionAction = "idle";
      if (!lionDead && lionLoaded && lionDistance < 24 && !playerEscapedVertically) {
        const hunterIsQuiet = actualSpeed < 3.5 && now - lastShot >= 900;
        lionMode = lionDistance < 1.85 ? "attack" : hunterIsQuiet && lionDistance > 10 ? "stalk" : "chase";
        const directionX = lionToHunter.x / Math.max(lionDistance, .001);
        const directionZ = lionToHunter.z / Math.max(lionDistance, .001);
        lion.rotation.y = Math.atan2(-directionX, -directionZ);
        if (lionMode === "stalk") {
          moveActorWithWorldCollision(lion.position, directionX * dt * 1.35, directionZ * dt * 1.35, .95, 2.25, true);
          desiredLionAction = lionActions.walk ? "walk" : "idle";
        } else if (lionMode === "chase") {
          const lionSpeed = dt * (lionDistance < 8 ? 4.2 : 3.0);
          moveActorWithWorldCollision(lion.position, directionX * lionSpeed, directionZ * lionSpeed, .95, 2.25, true);
          desiredLionAction = lionActions.run ? "run" : lionActions.walk ? "walk" : "idle";
        } else if (lionAttackCooldown <= 0) {
          playerHealth = Math.max(0, playerHealth - 14);
          lionAttackCooldown = 1.25;
          desiredLionAction = lionActions.attack ? "attack" : "idle";
          setMessage("A lion is attacking — take to the air or escape!");
          if (playerHealth <= 0) {
              const deathAction = hunterActions.death;
              if (deathAction) {
                deathAction.reset().fadeIn(.08).play();
                hunterActions[activeHunterAction]?.fadeOut(.08);
                activeHunterAction = "death";
                hunterDeathUntil = now + Math.max(900, deathAction.getClip().duration * 1000);
              }
            totalDeathsForArchive += 1;
            setDeaths(totalDeathsForArchive);
            const archiveEntry = {
              archivedAt: new Date().toISOString(), reason: "lion-killed-hunter",
              hunter: hunterName.trim().slice(0, 18) || "Hunter", deathNumber: totalDeathsForArchive,
              spearsThrown: archiveRunSpearsThrown, animalsHunted: archiveRunAnimalsHunted,
              spearsWasted: Math.max(0, archiveRunSpearsThrown - archiveRunAnimalsHunted),
              huntedBySpecies: { ...archiveRunSpecies }, lionTrophies: archiveRunLionTrophies,
              carcassesDelivered: archiveRunCarcassesDelivered, career: careerStats,
            };
            try {
              const prior = JSON.parse(window.localStorage.getItem("khoi-hunt-death-archive") || "[]");
              const archives = Array.isArray(prior) ? prior : [];
              archives.push(archiveEntry);
              window.localStorage.setItem("khoi-hunt-death-archive", JSON.stringify(archives.slice(-100)));
            } catch { /* game-over screen remains available */ }
            gameOverRef.current = true; setDeathGameOver(true);
            inputRef.current = { steer: 0, throttle: 0, sprint: false, fire: false, lift: 0, aimX: 0, aimY: 0 };
            setMessage("FIELD LOST · The lion has killed you. Your field record has been archived.");
          }
        } else {
          desiredLionAction = lionActions.attack?.isRunning() ? "attack" : "idle";
        }
      } else if (!lionDead) {
        lionMode = playerEscapedVertically && lionDistance < 24 ? "watch" : "patrol";
        desiredLionAction = lionActions.idle ? "idle" : "walk";
        if (lionDistance > 30) {
          // Between encounters the lion patrols the waterhole perimeter, where
          // its scent and movement can disturb animals gathering to drink.
          const patrolAngle = now * .00013;
          const patrolX = lionHomePosition.x + Math.cos(patrolAngle) * 23;
          const patrolZ = lionHomePosition.z + Math.sin(patrolAngle) * 18;
          const patrolDx = damp(lion.position.x, patrolX, .08, dt) - lion.position.x;
          const patrolDz = damp(lion.position.z, patrolZ, .08, dt) - lion.position.z;
          moveActorWithWorldCollision(lion.position, patrolDx, patrolDz, .95, 2.25, true);
        }
      }
      if (desiredLionAction !== activeLionAction && lionActions[desiredLionAction]) {
        const next = lionActions[desiredLionAction];
        const current = lionActions[activeLionAction];
        next.reset().fadeIn(0.18).play();
        current?.fadeOut(0.18);
        activeLionAction = desiredLionAction;
      }
      if (!lionDead && lionMixer && lionDistance < 42) lionMixer.update(dt);
      if (lionVisual && !lionMixer) {
        const lionMoving = lionMode === "patrol" || lionMode === "stalk" || lionMode === "chase";
        lionWalkPhase += dt * (lionMode === "chase" ? 7.5 : lionMode === "stalk" ? 3.2 : 1.8);
        lionVisual.position.y = lionVisualBaseY + (lionMoving ? Math.abs(Math.sin(lionWalkPhase)) * .022 : Math.sin(now * .0012) * .006);
        lionVisual.rotation.x = lionMoving ? Math.sin(lionWalkPhase * 2) * .01 : 0;
      }
      for (const predator of extraLions) {
        const timestamp = Date.now();
        const renderDistance = predator.root.position.distanceTo(hunter.position);
        if (!predator.loaded && renderDistance < 90) mountAdditionalLion(predator);
        if (predator.visual) predator.visual.visible = renderDistance < 90;
        if (predator.dead) {
          if (predator.visual && timestamp - predator.carcassUpdatedAt >= 1000) {
            const progress = getCarcassDecayProgress(timestamp, predator.deadAt);
            predator.visual.scale.setScalar((predator.visual.userData.baseScale as number || 1) * (1 - progress * .08));
            predator.visual.position.y = (predator.visual.userData.baseY as number || 0) - progress * .1;
            predator.carcassUpdatedAt = timestamp;
          }
          if (timestamp >= predator.deadUntil) {
            predator.dead = false; predator.health = LION_MAX_HEALTH; predator.deadAt = 0; predator.deadUntil = 0;
            predator.carcassUpdatedAt = 0; predator.root.rotation.set(0, 0, 0); predator.root.position.copy(predator.home);
            if (predator.visual) { predator.visual.scale.setScalar((predator.visual.userData.baseScale as number) || 1); predator.visual.position.y = (predator.visual.userData.baseY as number || 0); }
            predator.mode = "patrol"; predator.cooldown = 2.5; persistPredatorState();
            setMessage(`LION ${predator.id} TERRITORY RECOVERED · A lion has returned to its den.`);
          }
          continue;
        }
        const toHunter = hunter.position.clone().sub(predator.root.position).setY(0);
        const distance = toHunter.length();
        const farTerritory = distance >= 90;
        if (farTerritory && now - predator.lastFarUpdate < 500) continue;
        const simulationDt = farTerritory ? Math.min(.5, Math.max(.016, (now - (predator.lastFarUpdate || now - 500)) / 1000)) : dt;
        predator.lastFarUpdate = now;
        predator.cooldown = Math.max(0, predator.cooldown - simulationDt);
        const escaped = flightMotion.height > 3.1;
        let desired = "idle";
        if (distance < 24 && !escaped) {
          const dx = toHunter.x / Math.max(distance, .001), dz = toHunter.z / Math.max(distance, .001);
          predator.root.rotation.y = Math.atan2(-dx, -dz);
          predator.mode = distance < 1.85 ? "attack" : actualSpeed < 3.5 && distance > 10 && now - lastShot >= 900 ? "stalk" : "chase";
          if (predator.mode === "stalk") {
            moveActorWithWorldCollision(predator.root.position, dx * simulationDt * 1.2, dz * simulationDt * 1.2, .95, 2.25, true);
            desired = predator.actions.walk ? "walk" : "idle";
          } else if (predator.mode === "chase") {
            const speed = simulationDt * (distance < 8 ? 3.8 : 2.8);
            moveActorWithWorldCollision(predator.root.position, dx * speed, dz * speed, .95, 2.25, true);
            desired = predator.actions.run ? "run" : predator.actions.walk ? "walk" : "idle";
          } else if (predator.cooldown <= 0) {
            playerHealth = Math.max(0, playerHealth - 10);
            predator.cooldown = 1.45;
            desired = predator.actions.attack ? "attack" : "idle";
            setMessage(`LION ${predator.id} ATTACK · Escape or take to the air!`);
            if (playerHealth <= 0) {
              totalDeathsForArchive += 1; setDeaths(totalDeathsForArchive);
              const archiveEntry = {
                archivedAt: new Date().toISOString(), reason: "lion-killed-hunter",
                hunter: hunterName.trim().slice(0, 18) || "Hunter", deathNumber: totalDeathsForArchive,
                spearsThrown: archiveRunSpearsThrown, animalsHunted: archiveRunAnimalsHunted,
                spearsWasted: Math.max(0, archiveRunSpearsThrown - archiveRunAnimalsHunted),
                huntedBySpecies: { ...archiveRunSpecies }, lionTrophies: archiveRunLionTrophies,
                carcassesDelivered: archiveRunCarcassesDelivered, career: careerStats,
              };
              try {
                const prior = JSON.parse(window.localStorage.getItem("khoi-hunt-death-archive") || "[]");
                const archives = Array.isArray(prior) ? prior : [];
                archives.push(archiveEntry);
                window.localStorage.setItem("khoi-hunt-death-archive", JSON.stringify(archives.slice(-100)));
              } catch { /* game-over screen remains available */ }
              gameOverRef.current = true; setDeathGameOver(true);
              inputRef.current = { steer: 0, throttle: 0, sprint: false, fire: false, lift: 0, aimX: 0, aimY: 0 };
              setMessage(`FIELD LOST · Lion ${predator.id} has killed you. Your field record has been archived.`);
            }
          } else desired = predator.actions.attack?.isRunning() ? "attack" : "idle";
        } else {
          predator.mode = escaped && distance < 24 ? "watch" : "patrol";
          const phase = now * .00013 + predator.id * 2.1;
          const patrolX = predator.home.x + Math.cos(phase) * 17;
          const patrolZ = predator.home.z + Math.sin(phase) * 14;
          const dx = damp(predator.root.position.x, patrolX, .08, simulationDt) - predator.root.position.x;
          const dz = damp(predator.root.position.z, patrolZ, .08, simulationDt) - predator.root.position.z;
          moveActorWithWorldCollision(predator.root.position, dx, dz, .95, 2.25, true);
          desired = predator.actions.idle ? "idle" : "walk";
        }
        if (desired !== predator.activeAction && predator.actions[desired]) {
          predator.actions[desired].reset().fadeIn(.18).play();
          predator.actions[predator.activeAction]?.fadeOut(.18);
          predator.activeAction = desired;
        }
        if (predator.mixer && distance < 42) predator.mixer.update(dt);
        if (predator.visual && !predator.mixer) {
          const moving = predator.mode === "patrol" || predator.mode === "stalk" || predator.mode === "chase";
          predator.walkPhase += dt * (predator.mode === "chase" ? 7.2 : predator.mode === "stalk" ? 3 : 1.7);
          predator.visual.position.y = moving ? Math.abs(Math.sin(predator.walkPhase)) * .022 : Math.sin(now * .0012) * .006;
        }
      }
      lion.position.y = sampleKhoiTerrainHeight(lion.position.x, lion.position.z);
      extraLions.forEach((predator) => { predator.root.position.y = sampleKhoiTerrainHeight(predator.root.position.x, predator.root.position.z); });
      if (boosting && flightMotion.height <= 1.35) {
        dustClock += dt;
        if (dustClock > .045) {
          dustClock = 0;
          const puff = dustPool.find(p => !p.visible);
          if (puff) { puff.visible = true; puff.position.set(hunter.position.x - movementForward.x * 1.1 + (Math.random() - .5) * .5, sampleKhoiTerrainHeight(hunter.position.x, hunter.position.z) + .12, hunter.position.z - movementForward.z * 1.1 + (Math.random() - .5) * .5); puff.userData.life = .65; puff.scale.setScalar(.5 + Math.random() * .5); }
        }
      }
      dustPool.forEach(puff => { if (!puff.visible) return; const life = (puff.userData.life as number) - dt; puff.userData.life = life; puff.position.y += dt * ((puff.userData.riseSpeed as number) || .65); puff.scale.multiplyScalar(1 + dt * 1.8); (puff.material as THREE.MeshBasicMaterial).opacity = Math.max(0, life / .65) * .3; if (life <= 0) puff.visible = false; });
      // Airflow follows all moving flight, not only boosted flight. Sprinting
      // makes the slipstream longer/brighter; a gentle glide still has visible air.
      // Airflow is present through the complete airborne arc: climb and dive
      // create vertical slipstream even at low horizontal speed; hover retains
      // a softer breeze rather than abruptly switching all wind off.
      const flyingWithMotion = flightMotion.state !== "grounded"
        && (moving || Math.abs(flightMotion.verticalVelocity) > .25
          || flightMotion.state === "hovering" || flightMotion.state === "takeoff" || flightMotion.state === "landing");
      const flightWindIntensity = clamp((actualSpeed + Math.abs(flightMotion.verticalVelocity) * .8) / 8.2, .18, 1);
      if (flyingWithMotion) {
        flightGustClock += dt;
        const gustInterval = .095 - flightWindIntensity * .035;
        if (flightGustClock >= gustInterval) {
          flightGustClock = 0;
          const gust = flightGustPool.find(particle => !particle.visible);
          if (gust) {
            gust.visible = true;
            const lateral = new THREE.Vector3(movementForward.z, 0, -movementForward.x);
            const side = Math.random() < .5 ? -1 : 1;
            const crosswind = (Math.random() - .5) * (.38 + flightWindIntensity * .42);
            const sideOffset = .48 + Math.random() * .28;
            gust.position.set(
              hunter.position.x + lateral.x * side * sideOffset - movementForward.x * .12,
              hunter.position.y + .32 + Math.random() * 1.05,
              hunter.position.z + lateral.z * side * sideOffset - movementForward.z * .12,
            );
            const slipstream = movementForward.clone().multiplyScalar(-1)
              .addScaledVector(lateral, crosswind)
              .add(new THREE.Vector3(0, (Math.random() - .5) * .16, 0))
              .normalize();
            gust.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), slipstream);
            const width = .76 + Math.random() * .3;
            gust.scale.set(width, 1.25 + flightWindIntensity * 1.05 + Math.random() * .45, width);
            gust.userData.life = .38 + Math.random() * .14;
            gust.userData.drift = slipstream.multiplyScalar(2.35 + actualSpeed * .16);
            gust.userData.baseOpacity = (flightMotion.state === "hovering" ? .10 : .18) + flightWindIntensity * .11 + Math.random() * .055;
            gust.userData.phase = Math.random() * Math.PI * 2;
            (gust.material as THREE.MeshBasicMaterial).opacity = gust.userData.baseOpacity;
          }
        }
      } else {
        flightGustClock = 0;
      }
      flightGustPool.forEach(gust => {
        if (!gust.visible) return;
        const life = (gust.userData.life as number) - dt;
        gust.userData.life = life;
        gust.position.addScaledVector(gust.userData.drift as THREE.Vector3, dt);
        gust.position.y += Math.sin(now * .008 + (gust.userData.phase as number)) * dt * .12;
        gust.scale.multiplyScalar(1 + dt * .3);
        (gust.material as THREE.MeshBasicMaterial).opacity = Math.max(0, life / .52) * (gust.userData.baseOpacity as number);
        if (life <= 0) gust.visible = false;
      });

      // Preserve GGL Space's actual chase-camera relationship: rear offset
      // and look-ahead are both driven by the hunter's facing vector.
      // This keeps the camera behind the character through steering turns.
      const cameraDistance = 9.2;
      target.set(hunter.position.x + forward.x * 11, hunter.position.y + 1.6, hunter.position.z + forward.z * 11);
      desiredCamera.set(hunter.position.x - forward.x * cameraDistance, hunter.position.y + 4.8, hunter.position.z - forward.z * cameraDistance);
      camera.position.lerp(desiredCamera, 1 - Math.exp(-dt * 8.5));
      cameraLookTarget.lerp(target, 1 - Math.exp(-dt * 10));
      camera.lookAt(cameraLookTarget);
      updateNameplatePosition(dt);
      // Gradual recovery: carcasses remain counted against the species cap
      // until they naturally age out, preventing kills from bypassing limits.
      populationClock += dt;
      if (populationClock >= 8) {
        const elapsed = populationClock; populationClock = 0;
        let totalLivingPrey = herd.filter((animal) => !animal.userData.hunted && !animal.userData.populationRetired).length;
        (Object.keys(populationRules) as HerdSpecies[]).forEach((species) => {
          if (gameOverRef.current) return;
          const rule = populationRules[species];
          const members = herd.filter((a) => a.userData.species === species && !a.userData.populationRetired);
          const living = members.filter((a) => !a.userData.hunted).length;
          const cappedPopulation = members.length + (savedWildlifeCarcassDebt[species] || 0);
          const livingLionCount = (lionDead ? 0 : 1) + extraLions.filter((predator) => !predator.dead).length;
          const belowProsperityTarget = totalLivingPrey < 55;
          const belowHuntable = totalLivingPrey < 40;
          const predatorReprieve = livingLionCount < 3;
          const recoveryAllowed = !belowHuntable || predatorReprieve;
          if (!belowProsperityTarget || !recoveryAllowed || cappedPopulation >= rule.cap || living >= rule.target) {
            populationRecoveryClock[species] = 0;
            return;
          }
          populationRecoveryClock[species] += elapsed;
          if (populationRecoveryClock[species] < 30) return;
          const habitats = herdPlans.filter((p) => p.species === species);
          for (let attempt = 0; attempt < 12; attempt++) {
            const habitat = habitats[Math.floor(random() * habitats.length)];
            const angle = random() * Math.PI * 2, radius = habitat.radius + 12 + random() * 20;
            const x = habitat.center[0] + Math.cos(angle) * radius, z = habitat.center[1] + Math.sin(angle) * radius;
            if (Math.hypot(x - hunter.position.x, z - hunter.position.z) < 65 ||
                Math.hypot(x - camp.position.x, z - camp.position.z) < 32 ||
                Math.hypot(x - villageCenter.x, z - villageCenter.z) < 36 ||
                Math.hypot(x - waterhole.x, z - waterhole.z) < waterhole.radius + 7) continue;
            if (herd.some((a) => !a.userData.populationRetired && Math.hypot(a.position.x - x, a.position.z - z) < 4.5)) continue;
            spawnWildlife(species, x, z, Math.floor(now + attempt + herd.length * 17));
            totalLivingPrey += 1;
            populationRecoveryClock[species] = 0; break;
          }
        });
      }
      let carcassPopulationChanged = false;
      // Remove expired carcasses from the active collections, not just the scene.
      // This prevents a long hunt from retaining obsolete animal and skeleton records.
      for (let animalIndex = herd.length - 1; animalIndex >= 0; animalIndex--) {
        const animal = herd[animalIndex];
        if (!animal.userData.hunted || animal.userData.populationRetired || animal.userData.carried) continue;
        const decayStart = Math.max(animal.userData.hitStart as number, (animal.userData.carcassStoredAt as number) || 0);
        if (now - decayStart < 180000) continue;
        scene.remove(animal);
        const mixer = animal.userData.mixer as THREE.AnimationMixer | undefined;
        const visual = animal.userData.modelVisual as THREE.Object3D | undefined;
        if (mixer) {
          mixer.stopAllAction();
          if (visual) mixer.uncacheRoot(visual);
        }
        if (visual) {
          const skeletons = new Set<any>();
          visual.traverse((object: THREE.Object3D) => {
            const mesh = object as any;
            if (mesh.isSkinnedMesh && mesh.skeleton) skeletons.add(mesh.skeleton);
          });
          skeletons.forEach((skeleton) => skeleton.dispose());
        }
        (animal.userData.trackStamps as THREE.Group[] | undefined)?.forEach((stamp) => scene.remove(stamp));
        animal.userData.trackStamps = [];
        animal.userData.mixer = null;
        animal.userData.animationActions = null;
        animal.userData.currentAnimationAction = null;
        animal.userData.populationRetired = true;
        herd.splice(animalIndex, 1);
        herdFallbacks.splice(animalIndex, 1);
        carcassPopulationChanged = true;
      }
      if (savedWildlifeAt && Date.now() - savedWildlifeAt >= 180000) {
        (Object.keys(savedWildlifeCarcassDebt) as HerdSpecies[]).forEach((species) => { savedWildlifeCarcassDebt[species] = 0; });
        savedWildlifeAt = 0; carcassPopulationChanged = true;
      }
      if (carcassPopulationChanged) persistWildlifePopulation();
      // Territory lions hunt locally on a slow ecological clock. Their kills
      // become real recoverable carcasses and count against the shared prey population.
      if (startedRef.current) {
        predatorFeedingClock += dt;
        if (predatorFeedingClock >= 1) {
          predatorFeedingClock = 0;
          const predators = [
            { id: 1, root: lion, dead: lionDead },
            ...extraLions.map((predator) => ({ id: predator.id, root: predator.root, dead: predator.dead })),
          ];
          predators.forEach((predator) => {
            if (predator.dead) return;
            if (lastLionFeedAt[predator.id] === 0) { lastLionFeedAt[predator.id] = now - (predator.id - 1) * 30000; return; }
            if (now - lastLionFeedAt[predator.id] < 90000) return;
            let nearest: THREE.Group | undefined;
            let nearestDistance = 17;
            herd.forEach((animal) => {
              if (animal.userData.hunted || animal.userData.populationRetired) return;
              const distance = animal.position.distanceTo(predator.root.position);
              if (distance < nearestDistance) { nearest = animal; nearestDistance = distance; }
            });
            if (!nearest) return;
            const prey = nearest;
            prey.userData.hunted = true;
            prey.userData.predatorKilled = true;
            prey.userData.hitStart = now;
            prey.userData.fallStart = now;
            prey.userData.fallComplete = true;
            prey.userData.hitOrigin = prey.position.clone();
            prey.userData.hitDirection = new THREE.Vector3(prey.position.x - predator.root.position.x, 0, prey.position.z - predator.root.position.z).normalize();
            prey.userData.fallRotation = prey.rotation.z;
            prey.userData.fallRotationY = prey.rotation.y;
            prey.userData.fallDirection = prey.userData.hitDirection.x >= 0 ? 1 : -1;
            prey.position.y = .025;
            prey.rotation.z += prey.userData.fallDirection * Math.PI / 2;
            lastLionFeedAt[predator.id] = now;
            persistWildlifePopulation();
          });
        }
      }
      if (startedRef.current) wildlifeSimulationAccumulator += dt;
      else wildlifeSimulationAccumulator = 0;
      if (startedRef.current && wildlifeSimulationAccumulator >= 1 / 12) {
        const wildlifeStepStartedAt = performance.now();
        const wildlifeStepDt = Math.min(.18, wildlifeSimulationAccumulator);
        wildlifeSimulationAccumulator = 0;
        // Wildlife state machine: graze/rest -> alert -> alarm/flee -> regroup.
        // Reactions are staggered by animal, while alarmed herd-mates cascade into flight.
        const shotNoise = now - lastShot < 900;
        const movingNoise = actualSpeed > 5.6;
        alarmedHerds.clear();
        const herdCentres = new Map<string, { x: number; z: number; count: number }>();
        herd.forEach((member) => {
          if (member.userData.hunted) return;
          const key = member.userData.herdId as string;
          const centre = herdCentres.get(key) || { x: 0, z: 0, count: 0 };
          centre.x += member.position.x; centre.z += member.position.z; centre.count += 1;
          herdCentres.set(key, centre);
        });
        herdCentres.forEach((centre) => { if (centre.count) { centre.x /= centre.count; centre.z /= centre.count; } });
        // A* can be expensive when a whole herd becomes thirsty together. Limit
        // this tick to one route search; the other animals retry on a later tick.
        let wildlifePathSearchBudget = 1;
        // Build a small spatial index per simulation step so each animal only checks
        // nearby herd-mates instead of scanning the entire population.
        const wildlifeCellSize = 8;
        const wildlifeCells = new Map<string, THREE.Group[]>();
        herd.forEach((member) => {
          if (member.userData.hunted) return;
          const cellX = Math.floor(member.position.x / wildlifeCellSize);
          const cellZ = Math.floor(member.position.z / wildlifeCellSize);
          const key = `${member.userData.herdId}:${cellX}:${cellZ}`;
          const bucket = wildlifeCells.get(key) || [];
          bucket.push(member);
          wildlifeCells.set(key, bucket);
        });
        for (let herdIndex = 0; herdIndex < herd.length; herdIndex++) {
          const herdAnimal = herd[herdIndex];
          if (herdAnimal.userData.state === "alarm" || herdAnimal.userData.state === "flee") alarmedHerds.add(herdAnimal.userData.herdId as string);
        }
        herd.forEach((animal, i) => {
          const data = animal.userData;
          if (data.hunted) {
            if (data.populationRetired) return;
            if (data.fallComplete === true && !data.carried && carriedAnimals.length < 3 && animal.position.distanceTo(hunter.position) < 2.35 && flightMotion.height < 1.2) {
              data.carried = true;
              carriedAnimals.push(animal);
              setCarriedCount(carriedAnimals.length);
              setMessage(`CARCASS COLLECTED · ${carriedAnimals.length}/3 · Return to camp to unload.`);
            }
            if (data.carried) {
              // Carried carcasses are attached once per rendered frame below,
              // not on this 12 Hz wildlife decision tick.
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
                        animal.position.y = sampleKhoiTerrainHeight(animal.position.x, animal.position.z) + 0.035 + Math.sin(hitElapsed * 0.045) * 0.025;
              } else {
                const fallProgress = clamp((now - (data.fallStart as number)) / 820, 0, 1);
                const easedFall = fallProgress * fallProgress * (3 - 2 * fallProgress);
                const fallDirection = data.fallDirection as number;
                animal.rotation.z = (data.fallRotation as number) + fallDirection * (Math.PI / 2) * easedFall;
                animal.rotation.x = damp(animal.rotation.x, 0, 9, wildlifeStepDt);
                animal.position.x = damp(animal.position.x, hitOrigin.x - hitDirection.x * 0.22, 8, wildlifeStepDt);
                animal.position.z = damp(animal.position.z, hitOrigin.z - hitDirection.z * 0.22, 8, wildlifeStepDt);
                animal.position.y = sampleKhoiTerrainHeight(animal.position.x, animal.position.z) + 0.025;
                if (fallProgress >= 1) {
                  data.fallComplete = true;
                  animal.rotation.z = (data.fallRotation as number) + fallDirection * Math.PI / 2;
                }
              }
            }
            return;
          }
          const species = data.species as HerdSpecies;
          const speedBySpecies: Record<HerdSpecies, number> = { impala: 9.2, zebra: 8.2, wildebeest: 7.1, kudu: 7.8, elephant: 4.1, rhino: 5.2, giraffe: 6.3 };
          const detectionBySpecies: Record<HerdSpecies, number> = { impala: 28, zebra: 31, wildebeest: 26, kudu: 24, elephant: 34, rhino: 30, giraffe: 31 };
          const distance = animal.position.distanceTo(hunter.position);
          const thirst = typeof data.thirstNeed === "number" ? data.thirstNeed as number : data.waterNeed as number;
          data.thirstNeed = Math.min(1, thirst + wildlifeStepDt * (.0055 + (data.awareness as number) * .001));
          data.waterNeed = data.thirstNeed;
          data.hungerNeed = Math.min(1, (data.hungerNeed as number) + wildlifeStepDt * (.0022 + (data.temperament as number) * .0008));
          const herdAlarm = alarmedHerds.has(data.herdId);
          // Avoid allocating and sorting a temporary predator list for every
          // prey animal on each 12 Hz wildlife step.
          let nearestLionRoot: THREE.Group | null = null;
          let nearestLionDistanceSq = Infinity;
          if (lionLoaded && !lionDead) {
            nearestLionRoot = lion;
            nearestLionDistanceSq = animal.position.distanceToSquared(lion.position);
          }
          for (let predatorIndex = 0; predatorIndex < extraLions.length; predatorIndex++) {
            const predator = extraLions[predatorIndex];
            if (!predator.loaded || predator.dead) continue;
            const distanceSq = animal.position.distanceToSquared(predator.root.position);
            if (distanceSq < nearestLionDistanceSq) {
              nearestLionRoot = predator.root;
              nearestLionDistanceSq = distanceSq;
            }
          }
          const lionDistance = Math.sqrt(nearestLionDistanceSq);
          const lionThreat = Boolean(nearestLionRoot && lionDistance < 12.5 * (data.awareness as number));
          const hunterEyeHeight = flightMotion.height + 1.55;
          const animalEyeHeight = species === "giraffe" ? 2.85 : species === "elephant" ? 2.15 : species === "rhino" ? 1.62 : 1.42;
          const sightRange = detectionBySpecies[species] * (data.awareness as number);
          // Visibility is sampled at 4–5 Hz per animal rather than ray-sampling
          // dozens of obstacle cells on every rendered frame. The short cache keeps
          // reactions responsive while removing repeated collision work.
          if (now - (data.lineOfSightCheckedAt as number || 0) >= 220 || typeof data.lineOfSightCache !== "boolean") {
            let visible = false;
            if (hunterEyeHeight <= 7.5 && distance <= sightRange) {
              const dx = hunter.position.x - animal.position.x;
              const dz = hunter.position.z - animal.position.z;
              const samples = Math.max(2, Math.ceil(distance / 2.4));
              visible = true;
              for (let sample = 1; sample < samples; sample++) {
                const t = sample / samples;
                const sampleX = animal.position.x + dx * t;
                const sampleZ = animal.position.z + dz * t;
                const sampleY = animalEyeHeight + (hunterEyeHeight - animalEyeHeight) * t;
                const obstacles = nearbyColliders(sampleX, sampleZ);
                for (let obstacleIndex = 0; obstacleIndex < obstacles.length; obstacleIndex++) {
                  const obstacle = obstacles[obstacleIndex];
                  if (sampleY <= obstacle.minY || sampleY >= obstacle.maxY) continue;
                  const ox = (sampleX - obstacle.x) / obstacle.radiusX;
                  const oz = (sampleZ - obstacle.z) / obstacle.radiusZ;
                  if (ox * ox + oz * oz < 1) {
                    visible = false;
                    break;
                  }
                }
                if (!visible) break;
              }
            }
            data.lineOfSightCache = visible;
            data.lineOfSightCheckedAt = now;
          }
          const clearLineOfSight = data.lineOfSightCache === true;
          const awareness = evaluateWildlifeAwareness({
            distance,
            detectionRange: detectionBySpecies[species],
            awareness: data.awareness as number,
            hunterHeight: flightMotion.height,
            lineOfSight: clearLineOfSight,
            movingNoise,
            shotNoise,
            lionThreat,
            weaponHeld: input.fire && spearCountRef.current > 0,
          });
          const detected = awareness.detected;
          const herdCentre = herdCentres.get(data.herdId as string) || { x: data.herdOriginX as number, z: data.herdOriginZ as number, count: 1 };
          let separationX = 0, separationZ = 0;
          const animalCellX = Math.floor(animal.position.x / wildlifeCellSize);
          const animalCellZ = Math.floor(animal.position.z / wildlifeCellSize);
          for (let cellX = animalCellX - 1; cellX <= animalCellX + 1; cellX++) {
            for (let cellZ = animalCellZ - 1; cellZ <= animalCellZ + 1; cellZ++) {
              const neighbours = wildlifeCells.get(`${data.herdId}:${cellX}:${cellZ}`) || [];
              neighbours.forEach((other) => {
                if (other === animal) return;
                const dx = animal.position.x - other.position.x, dz = animal.position.z - other.position.z;
                const d2 = dx * dx + dz * dz;
                const minGap = data.socialDistance as number;
                if (d2 > .001 && d2 < minGap * minGap) {
                  const strength = (minGap - Math.sqrt(d2)) / minGap;
                  separationX += dx / Math.sqrt(d2) * strength;
                  separationZ += dz / Math.sqrt(d2) * strength;
                }
              });
            }
          }
          if ((data.state === "graze" || data.state === "rest") && data.thirstNeed > .76 && !detected && !herdAlarm) {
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
                const bodyRadius = species === "elephant" ? .78 : species === "rhino" ? .68 : species === "giraffe" ? .58 : .48;
                const bodyHeight = species === "elephant" ? 2.55 : species === "giraffe" ? 4.2 : species === "rhino" ? 1.95 : 1.72;
                data.waterRouteTimer = Math.max(0, (data.waterRouteTimer as number || 0) - wildlifeStepDt);
                let route = data.waterRoute as NavigationPoint[] | undefined;
                const routeTargetChanged = Math.hypot((data.waterRouteTargetX as number ?? Infinity) - targetX, (data.waterRouteTargetZ as number ?? Infinity) - targetZ) > 1;
                const routeNeedsSearch = !Array.isArray(route) || routeTargetChanged || data.waterRouteTimer <= 0;
                if (routeNeedsSearch) {
                  if (wildlifePathSearchBudget > 0) {
                    wildlifePathSearchBudget--;
                    const pathStartedAt = performance.now();
                    // A slightly coarser grid and a hard node ceiling keep a
                    // thirsty herd from monopolising a mobile frame while the
                    // route smoother still checks every shortcut against colliders.
                    route = findWildlifePath(animal.position.x, animal.position.z, targetX, targetZ,
                      (x, z) => wildlifeCanOccupy(x, z, bodyRadius, bodyHeight), 2.8, 1800) || undefined;
                    const pathElapsed = performance.now() - pathStartedAt;
                    pathSearchCount++;
                    pathSearchTotalMs += pathElapsed;
                    pathSearchMaxMs = Math.max(pathSearchMaxMs, pathElapsed);
                    data.waterRoute = route || [];
                    data.waterRouteTargetX = targetX; data.waterRouteTargetZ = targetZ;
                    data.waterRouteTimer = route?.length ? 3.2 : .8;
                  } else {
                    // Store an explicit empty, deferred result so this animal does
                    // not consume the next tick's only A* slot again and again.
                    route = [];
                    data.waterRoute = route;
                    data.waterRouteTargetX = targetX; data.waterRouteTargetZ = targetZ;
                    data.waterRouteTimer = .2;
                  }
                }
                if(route?.length){
                  const waypoint=route[0];
                  const waypointX=waypoint.x-animal.position.x,waypointZ=waypoint.z-animal.position.z;
                  const waypointDistance=Math.hypot(waypointX,waypointZ);
                  if(waypointDistance<1.15)route.shift();
                  if(!route.length){
                    // A* may end at the nearest safe shore cell when the ideal
                    // approach point is covered by a terrain collider.
                    data.state="drink";data.stateTimer=4.5+(i%4)*1.25;
                  } else {
                    const next=route[0];
                    const nextX=next.x-animal.position.x,nextZ=next.z-animal.position.z;
                    const nextDistance=Math.hypot(nextX,nextZ)||1;
                    const beforeX=animal.position.x,beforeZ=animal.position.z;
                    moveActorWithWorldCollision(animal.position,nextX/nextDistance*wildlifeStepDt*speedBySpecies[species]*.32,nextZ/nextDistance*wildlifeStepDt*speedBySpecies[species]*.32,bodyRadius,bodyHeight,true);
                    if(Math.hypot(animal.position.x-beforeX,animal.position.z-beforeZ)<.015)data.waterRouteTimer=0;
                    animal.rotation.y=damp(animal.rotation.y,Math.atan2(-nextX,-nextZ),4,wildlifeStepDt);
                  }
                }
              }
            }
          } else if (data.state === "drink") {
            if (detected || herdAlarm) { data.state = "alert"; data.stateTimer = .55 + data.alertDelay; }
            else {
              data.stateTimer -= wildlifeStepDt;
              if (data.stateTimer <= 0) {
                data.thirstNeed = .08; data.waterNeed = .08; data.hungerNeed = Math.max(.12, (data.hungerNeed as number) - .08);
                data.state = "graze"; data.stateTimer = 4.5 + random() * 5.5;
                data.waterTargetAngle = (data.waterTargetAngle as number) + Math.PI * (.72 + random() * .55);
              }
            }
          } else if (data.state === "alert") {
            data.stateTimer -= wildlifeStepDt;
            if (detected || herdAlarm) {
              const look = hunter.position.clone().sub(animal.position).setY(0);
              animal.rotation.y = damp(animal.rotation.y, Math.atan2(-look.x, -look.z), 5, wildlifeStepDt);
            }
            if (data.stateTimer <= 0) {
              data.state = "alarm";
              data.stateTimer = .42 + (i % 3) * .12;
            }
          } else if (data.state === "alarm") {
            data.stateTimer -= wildlifeStepDt;
            if (data.stateTimer <= 0) {
              data.state = "flee";
              data.stateTimer = 3.8 + (i % 4) * .55;
              const threatPosition = lionThreat && lionDistance < distance && nearestLionRoot ? nearestLionRoot.position : hunter.position;
              const away = animal.position.clone().sub(threatPosition).setY(0);
              if (away.lengthSq() < .01) away.set(Math.cos(data.phase), 0, Math.sin(data.phase));
              away.normalize();
              // A slight herd-centre bias keeps the group moving together without stacking.
              const cohesion = new THREE.Vector3(herdCentre.x - animal.position.x, 0, herdCentre.z - animal.position.z);
              // Keep the herd loosely cohesive, but give personal space priority
              // when several animals flee through the same narrow corridor.
              if (cohesion.lengthSq() > .01) away.addScaledVector(cohesion.normalize(), .12);
              if (separationX || separationZ) away.add(new THREE.Vector3(separationX, 0, separationZ).normalize().multiplyScalar(.34));
              away.normalize();
              data.fleeX = away.x;
              data.fleeZ = away.z;
            }
          } else if (data.state === "flee") {
            data.stateTimer -= wildlifeStepDt;
            const directionX = data.fleeX as number, directionZ = data.fleeZ as number;
            const speed = speedBySpecies[species] * (species === "elephant" ? 1 : 1 + Math.sin(now * .012 + data.phase) * .08);
            const detour = moveActorWithWorldCollision(animal.position, directionX * speed * wildlifeStepDt, directionZ * speed * wildlifeStepDt, species === "elephant" ? .78 : species === "rhino" ? .68 : species === "giraffe" ? .58 : .48, species === "elephant" ? 2.55 : species === "giraffe" ? 4.2 : species === "rhino" ? 1.95 : 1.72, true);
            if (detour) {
              // Retain the clear escape corridor on later ticks instead of
              // repeatedly restoring the blocked heading.
              data.fleeX = detour.x;
              data.fleeZ = detour.z;
            }
            const fleeHeadingX = data.fleeX as number, fleeHeadingZ = data.fleeZ as number;
            animal.rotation.y = damp(animal.rotation.y, Math.atan2(-fleeHeadingX, -fleeHeadingZ), species === "elephant" ? 5.2 : species === "kudu" ? 10.5 : 8, wildlifeStepDt);
            if (data.stateTimer <= 0 && distance > detectionBySpecies[species] + 18) {
              data.state = "recover";
              data.stateTimer = 2.5 + (i % 3) * .5;
            } else if (distance < 7) {
              data.stateTimer = Math.max(data.stateTimer, 2.5);
            }
          } else if (data.state === "recover") {
            data.stateTimer -= wildlifeStepDt;
            const slotX = (data.homeX as number) - (data.herdOriginX as number);
            const slotZ = (data.homeZ as number) - (data.herdOriginZ as number);
            const targetX = herdCentre.x + slotX * .42;
            const targetZ = herdCentre.z + slotZ * .42;
            const toHomeX = targetX - animal.position.x;
            const toHomeZ = targetZ - animal.position.z;
            const homeDistance = Math.hypot(toHomeX, toHomeZ);
            if (homeDistance > 1.2) {
              const directionX = toHomeX / homeDistance + separationX * .22, directionZ = toHomeZ / homeDistance + separationZ * .22;
              const directionLength = Math.hypot(directionX, directionZ) || 1;
              moveActorWithWorldCollision(animal.position, directionX / directionLength * wildlifeStepDt * speedBySpecies[species] * .38, directionZ / directionLength * wildlifeStepDt * speedBySpecies[species] * .38, species === "elephant" ? .78 : species === "rhino" ? .68 : species === "giraffe" ? .58 : .48, species === "elephant" ? 2.55 : species === "giraffe" ? 4.2 : species === "rhino" ? 1.95 : 1.72, true);
              animal.rotation.y = damp(animal.rotation.y, Math.atan2(-directionX, -directionZ), species === "elephant" ? 2.5 : species === "kudu" ? 4.8 : 3, wildlifeStepDt);
            }
            if (data.stateTimer <= 0 || homeDistance < 1.5) {
              data.state = "graze";
              data.stateTimer = 4 + random() * 6;
            }
          } else {
            data.stateTimer -= wildlifeStepDt;
            if (data.stateTimer <= 0) {
              if (data.state === "graze") {
                data.hungerNeed = Math.max(.08, (data.hungerNeed as number) - .34);
                data.state = "rest";
                data.stateTimer = 2 + random() * 3.5;
              } else {
                data.state = (data.hungerNeed as number) > .42 ? "graze" : "rest";
                data.stateTimer = data.state === "graze" ? 5 + random() * 6 : 2 + random() * 3;
              }
            }
            // Each animal forages around its own patch while maintaining space and
            // a loose relationship with its herd rather than standing shoulder-to-shoulder.
            if (data.state === "graze") {
              const wanderX = Math.sin(now * (.00012 + (data.temperament as number) * .00004) + data.phase) * .24 + separationX * .12;
              const wanderZ = Math.cos(now * (.00011 + (data.awareness as number) * .00003) + data.phase) * .2 + separationZ * .12;
              moveActorWithWorldCollision(animal.position, wanderX * wildlifeStepDt, wanderZ * wildlifeStepDt, species === "elephant" ? .78 : .48, species === "elephant" ? 2.55 : 1.72, true);
            }
          }
  
          const parts = herdFallbacks[i]?.userData.parts as {
            legs: THREE.Group[]; head: THREE.Group; body: THREE.Mesh;
            ears?: THREE.Group[]; trunk?: THREE.Group | null; tail?: THREE.Group | null; baseBodyY?: number;
          } | undefined;
          const moving = data.state === "flee" || data.state === "recover" || data.state === "waterApproach";
          const isElephant = species === "elephant";
          const isKudu = species === "kudu";
          const gaitAmount = data.state === "flee" ? 1 : data.state === "recover" ? .62 : data.state === "waterApproach" ? .42 : data.state === "graze" ? .2 : 0;
          if (!data.modelLoaded && parts) {
            const gaitRate = isElephant ? (data.state === "flee" ? .009 : .0052) : isKudu ? (data.state === "flee" ? .019 : .0105) : (moving ? .012 : .002);
            const gaitPhase = now * gaitRate + data.phase;
            const stridePower = isElephant ? .43 : isKudu ? .76 : .62;
            parts.legs.forEach((leg, legIndex) => {
              const phaseOffset = typeof leg.userData.phaseOffset === "number" ? leg.userData.phaseOffset : (legIndex % 2) * Math.PI;
              const phase = gaitPhase + phaseOffset;
              const swing = Math.sin(phase);
              leg.rotation.x = swing * gaitAmount * stridePower;
              const knee = leg.userData.knee as THREE.Group | undefined;
              if (knee) {
                // Bend the trailing leg on recovery and lift the leading hoof/foot.
                knee.rotation.x = Math.max(0, -swing) * gaitAmount * (isElephant ? .34 : .62);
                const foot = leg.userData.foot as THREE.Object3D | undefined;
                if (foot) foot.rotation.x = Math.max(0, swing) * gaitAmount * (isElephant ? -.12 : -.24);
              }
            });
            const grazing = data.state === "graze" ? Math.max(0, Math.sin(now * .0018 + data.phase)) : data.state === "drink" ? .72 : 0;
            const turnRate = typeof data.animationPreviousHeading === "number"
              ? Math.atan2(Math.sin(animal.rotation.y - data.animationPreviousHeading), Math.cos(animal.rotation.y - data.animationPreviousHeading)) / Math.max(wildlifeStepDt, .001)
              : 0;
            data.animationPreviousHeading = animal.rotation.y;
            const turnLean = clamp(turnRate, -2.2, 2.2);
            const headTarget = grazing * .34 + (data.state === "alert" || data.state === "alarm" ? -.12 : 0) + (moving ? Math.sin(gaitPhase) * gaitAmount * (isKudu ? .055 : .025) : 0);
            parts.head.rotation.x = damp(parts.head.rotation.x, headTarget, 4.5, wildlifeStepDt);
            parts.head.rotation.y = damp(parts.head.rotation.y, isKudu ? -turnLean * .045 : -turnLean * .025, 4, wildlifeStepDt);
            const baseBodyY = typeof parts.baseBodyY === "number" ? parts.baseBodyY : (isElephant ? 1.35 : species === "rhino" ? 1.08 : .98);
            const bob = moving ? Math.abs(Math.sin(gaitPhase * (isElephant ? 1 : 1.35))) * gaitAmount * (isElephant ? .045 : isKudu ? .075 : .08) : 0;
            parts.body.position.y = damp(parts.body.position.y, baseBodyY - (data.state === "rest" ? .08 : 0) + bob, 6, wildlifeStepDt);
            parts.body.rotation.z = damp(parts.body.rotation.z, (moving ? Math.sin(gaitPhase) * gaitAmount * (isElephant ? .018 : .035) : 0) - turnLean * (isElephant ? .012 : .02), 5, wildlifeStepDt);
            parts.ears?.forEach((ear, earIndex) => {
              const side = earIndex === 0 ? -1 : 1;
              const flap = Math.sin(now * (isElephant ? .006 : .009) + data.phase + side) * (isElephant ? .075 : .11);
              ear.rotation.z = damp(ear.rotation.z, flap + turnLean * side * .012, 4, wildlifeStepDt);
            });
            if (parts.trunk) {
              parts.trunk.rotation.x = damp(parts.trunk.rotation.x, -.08 + Math.sin(gaitPhase * .65) * (data.state === "flee" ? .16 : .075), 3.5, wildlifeStepDt);
              const trunkTip = parts.trunk.userData.tip as THREE.Group | undefined;
              if (trunkTip) trunkTip.rotation.x = damp(trunkTip.rotation.x, Math.sin(gaitPhase * .8 + .7) * .13, 3.5, wildlifeStepDt);
            }
            if (parts.tail) {
              parts.tail.rotation.x = damp(parts.tail.rotation.x, -.12 + Math.sin(gaitPhase * .7 + data.phase) * (isElephant ? .1 : .16), 3, wildlifeStepDt);
              parts.tail.rotation.z = damp(parts.tail.rotation.z, Math.sin(gaitPhase * .45) * .08 - turnLean * .018, 3, wildlifeStepDt);
            }
          }
          const mixer = data.mixer as any;
          const actions = data.animationActions as Record<string, any> | undefined;
          if (mixer && actions) {
            const requested = data.state === "flee" ? "run"
              : data.state === "recover" || data.state === "waterApproach" ? "walk"
              : data.state === "graze" ? "eat"
              : data.state === "rest" ? "sleep" : "idle";
            const desired = actions[requested] ? requested : actions.idle ? "idle" : actions.walk ? "walk" : Object.keys(actions)[0] || "idle";
            const next = actions[desired];
            if (next && data.currentAnimation !== desired) {
              next.reset().fadeIn(.18).play();
              (data.currentAnimationAction as any)?.fadeOut(.18);
              data.currentAnimation = desired;
              data.currentAnimationAction = next;
            }
            const activeAction = data.currentAnimationAction as any;
            if (desired === "run") activeAction?.setEffectiveTimeScale(clamp(speedBySpecies[species] / 6.8, .72, 1.28));
            else if (desired === "walk") activeAction?.setEffectiveTimeScale(clamp(speedBySpecies[species] * .38 / 3.2, .7, 1.25));
            const animationDistanceSq = animal.position.distanceToSquared(hunter.position);
            if (animationDistanceSq <= 58 * 58) {
              const lastAnimationUpdate = typeof data.lastAnimationUpdate === "number" ? data.lastAnimationUpdate as number : now - 50;
              if (now - lastAnimationUpdate >= 50) {
                mixer.update(Math.min(.08, Math.max(0, (now - lastAnimationUpdate) / 1000)));
                data.lastAnimationUpdate = now;
              }
            } else {
              // Keep distant mixers paused without accumulating a catch-up delta.
              data.lastAnimationUpdate = now;
            }
          }
          const modelVisual = data.modelVisual as THREE.Object3D | undefined;
          if (modelVisual && !mixer) {
            const baseY = typeof data.modelBaseY === "number" ? data.modelBaseY : 0;
            const bob = moving ? Math.abs(Math.sin(now * .014 + data.phase)) * (species === "elephant" || species === "rhino" ? .035 : .055)
              : data.state === "graze" ? Math.sin(now * .0015 + data.phase) * .008 : 0;
            modelVisual.position.y = baseY + bob;
            modelVisual.rotation.x = moving ? Math.sin(now * .012 + data.phase) * .012 : 0;
          }
          const animalGroundY = sampleKhoiTerrainHeight(animal.position.x, animal.position.z);
          animal.position.y = animalGroundY + (moving && data.state === "flee" && species !== "elephant" && species !== "rhino" && !mixer
            ? Math.abs(Math.sin(now * .014 + data.phase)) * .16
            : damp(animal.position.y - animalGroundY, 0, 5, wildlifeStepDt));
  
          if (trackingModeRef.current && flightMotion.height < 1.2 && data.state !== "hunted") {
            const dx = animal.position.x - (data.trackLastX as number);
            const dz = animal.position.z - (data.trackLastZ as number);
            data.trackDistance = (data.trackDistance as number) + Math.hypot(dx, dz);
            data.trackLastX = animal.position.x;
            data.trackLastZ = animal.position.z;
            if ((data.trackDistance as number) >= (species === "elephant" ? 2.8 : species === "rhino" ? 2.35 : species === "giraffe" ? 2.0 : 1.75)) {
              addTrackStamp(animal, animal.position.x, animal.position.z, Math.atan2(-dx, -dz));
              data.trackDistance = 0;
            }
          }
          if (trackingModeRef.current) (data.trackStamps as THREE.Group[] | undefined)?.forEach((stamp) => { stamp.visible = true; });
        });
        // A picked-up carcass remains as one visible carry prop, but it must
        // leave the active wildlife population immediately. Keeping it in the
        // herd caused the old kill location to be revisited by wildlife logic
        // and retained its animation/collision bookkeeping after collection.
        let collectedCarcass = false;
        for (let animalIndex = herd.length - 1; animalIndex >= 0; animalIndex--) {
          const animal = herd[animalIndex];
          if (!animal.userData.carried) continue;
          (animal.userData.trackStamps as THREE.Group[] | undefined)?.forEach((stamp) => scene.remove(stamp));
          animal.userData.trackStamps = [];
          const mixer = animal.userData.mixer as THREE.AnimationMixer | undefined;
          const visual = animal.userData.modelVisual as THREE.Object3D | undefined;
          if (mixer) {
            mixer.stopAllAction();
            if (visual) mixer.uncacheRoot(visual);
          }
          animal.userData.mixer = null;
          animal.userData.animationActions = null;
          animal.userData.currentAnimationAction = null;
          herd.splice(animalIndex, 1);
          herdFallbacks.splice(animalIndex, 1);
          collectedCarcass = true;
        }
        if (collectedCarcass) persistWildlifePopulation();
        rebuildActorCollisionGrid();
        wildlifeStepCostMs = performance.now() - wildlifeStepStartedAt;
      }
      // Keep carried carcasses in lockstep with the 60 Hz hunter/camera update.
      // Wildlife AI intentionally runs at 12 Hz; attaching props there caused
      // visible 83 ms position jumps while the player walked.
      if (carriedAnimals.length) {
        const carryCos = Math.cos(hunter.rotation.y), carrySin = Math.sin(hunter.rotation.y);
        carriedAnimals.forEach((animal, index) => {
          const localX = (index - 1) * .62, localZ = .48;
          animal.position.set(
            hunter.position.x + localX * carryCos + localZ * carrySin,
            hunter.position.y + 1.08 + index * .18,
            hunter.position.z - localX * carrySin + localZ * carryCos,
          );
          animal.rotation.y = hunter.rotation.y;
          animal.rotation.z = Math.PI / 2;
        });
      }
      uiTimer += dt;
      if (uiTimer > .8) {
        setSpeed(Math.round(actualSpeed * 3.6));
        setFlightStatus(oceanSwimming ? (oceanSwimState.depth > 1.8 ? "DIVING · " + getOceanDepthBand(sampleOceanDepth(hunter.position.x, hunter.position.z)).toUpperCase() : "SWIMMING") : flightMotion.state.toUpperCase());
        setHealth(Math.round(playerHealth));
        forward.set(0, 0, -1).applyQuaternion(hunter.quaternion).normalize();
        setWorldMapPlayer({ x: hunter.position.x, z: hunter.position.z, forwardX: forward.x, forwardZ: forward.z, moveX: vx, moveZ: vz });
        setWorldMapLions([{ id: 1, x: lion.position.x, z: lion.position.z, dead: lionDead }, ...extraLions.map((predator) => ({ id: predator.id, x: predator.root.position.x, z: predator.root.position.z, dead: predator.dead }))]);
        const foodStock = (() => { try { const value = Number(window.localStorage.getItem("khoi-hunt-village-resources") || 0); return Number.isFinite(value) ? Math.max(0, value) : 0; } catch { return 0; } })();
        const livingPrey = herd.filter((animal) => !animal.userData.hunted && !animal.userData.populationRetired).length;
        if (now - preyTrendSampleAt >= 30000) {
          preyTrend = livingPrey < preyTrendSampleCount ? "declining" : livingPrey > preyTrendSampleCount ? "recovering" : "stable";
          preyTrendSampleCount = livingPrey;
          preyTrendSampleAt = now;
        }
        const livingLions = (lionDead ? 0 : 1) + extraLions.filter((predator) => !predator.dead).length;
        const ecosystem = getEcosystemReading(livingPrey, livingLions);
        const predatorPressure = ecosystem.shouldReducePredators;
        setEcoReading(ecosystem);
        const preyCondition = ecosystem.stage === "critical" || ecosystem.stage === "extinct" ? "critical"
          : ecosystem.stage === "under-pressure" ? "under-pressure"
            : "balanced";
        const sticksStock = Math.max(0, Number(window.localStorage.getItem("khoi-hunt-village-sticks") || 0));
        const rocksStock = Math.max(0, Number(window.localStorage.getItem("khoi-hunt-village-rocks") || 0));
        const nextEcoTasks = generateVillageTasks({
          livingPrey,
          foodStock,
          predatorPressure,
          preyCondition,
          sticksStock,
          rocksStock,
          spearCount: spearCountRef.current,
        });
        const nextEcoTask = nextEcoTasks[0];
        const nextEcoTaskSignature = nextEcoTask ? `${nextEcoTask.id}:${nextEcoTask.priority}:${nextEcoTask.reason}` : "";
        if (nextEcoTaskSignature && nextEcoTaskSignature !== lastEcoTaskSignatureRef.current) {
          lastEcoTaskSignatureRef.current = nextEcoTaskSignature;
          // The current action is displayed persistently in the HUD; task changes are not toasts.
        }
        setEcoTasks(nextEcoTasks);
        if (trackingModeRef.current) {
          const nearest = herd.filter((animal) => !animal.userData.hunted)
            .map((animal) => ({ animal, species: animal.userData.species as HerdSpecies, distance: animal.position.distanceTo(hunter.position) }))
            .sort((a, b) => a.distance - b.distance)[0];
          if (nearest) {
            const dx = nearest.animal.position.x - hunter.position.x;
            const dz = nearest.animal.position.z - hunter.position.z;
            setTrackingMapTarget({ dx, dz, species: nearest.species, distance: nearest.distance });
            setTrackingHint(`NEAREST HERD · ${nearest.species.toUpperCase()} · ${Math.round(nearest.distance)}M AWAY`);
          } else {
            setTrackingMapTarget({ dx: 0, dz: 0, species: "", distance: 0 });
            setTrackingHint("NO FRESH TRACKS · KEEP EXPLORING");
          }
        }
        uiTimer = 0;
      }
      updateCostMs = performance.now() - frameWorkStartedAt;
      const renderStartedAt = performance.now();
      renderer.render(scene, camera);
      renderCostMs = performance.now() - renderStartedAt;
      refreshDiagnostics(now);
      raf = requestAnimationFrame(render);
    };
    const resize = () => { const w = host.clientWidth || 900, h = host.clientHeight || 560; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    const observer = new ResizeObserver(resize); observer.observe(host); resize();
    raf = requestAnimationFrame(render);
    return () => { teleportToRef.current = null; cancelAnimationFrame(raf); observer.disconnect(); window.removeEventListener("khoi-hunt-name-update", updateHunterNameTag); window.removeEventListener("khoi-hunt-status-update", updateHunterStatusTag); window.removeEventListener("error", onWindowError); window.removeEventListener("unhandledrejection", onUnhandledRejection); longTaskObserver?.disconnect(); if (console.error === wrappedConsoleError) console.error = originalConsoleError; if (diagnosticsRoot.parentElement) diagnosticsRoot.parentElement.removeChild(diagnosticsRoot); if (nameplate.parentElement === host) host.removeChild(nameplate); disposeKhoiTerrainChunkSet(terrainChunkSet); scene.traverse((o: THREE.Object3D) => { const mesh = o as THREE.Mesh; if (mesh.geometry) mesh.geometry.dispose(); if (mesh.material) (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m: THREE.Material) => m.dispose()); }); renderer.dispose(); if (renderer.domElement.parentElement === host) host.removeChild(renderer.domElement); };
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
    const clear = () => { inputRef.current = { steer: 0, throttle: 0, sprint: false, fire: false, lift: 0, aimX: 0, aimY: 0 }; (window as Window & { __impalaKeys?: Set<string> }).__impalaKeys?.clear(); };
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
      .impala-game{height:100%;min-height:0;overflow:hidden;background:#18231a;color:#f5f1df;font-family:system-ui,sans-serif;display:flex;flex-direction:column}
      .impala-top{position:relative;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 18px;background:#18231a;border-bottom:1px solid #ffffff25}
      .impala-brand{font-size:11px;font-weight:900;letter-spacing:.16em}.impala-brand span{display:block;color:#c2d99a;font-size:9px;margin-top:4px}
      .impala-stats{font-size:10px;color:#e0e6d8;letter-spacing:.08em;text-align:right}
      .impala-stage{position:relative;flex:1 1 0;min-height:0;overflow:hidden;background:#a9b5a0}
      .impala-stage canvas{display:block;width:100%;height:100%;min-height:0}
      .impala-hud{position:absolute;z-index:10;inset:8px 9px auto;display:flex;flex-wrap:wrap;align-items:center;gap:6px;width:min(560px,calc(100% - 18px));max-width:calc(100% - 18px);box-sizing:border-box;padding:5px 7px;border:1px solid #ffffff70;border-radius:9px;background:#101a14d9;box-shadow:0 3px 12px #0006;pointer-events:none}.impala-hud-collapsed{flex-wrap:nowrap}.impala-hud-collapsed>.impala-next{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:6px 8px}.impala-hud-expanded{align-items:flex-start}.impala-hud-expanded>.impala-next,.impala-hud-expanded>.impala-eco-label,.impala-hud-expanded>.impala-eco-meter{flex:1 1 100%}.impala-hud-toggle{margin-left:auto}
      .impala-hud > span{flex:0 1 auto;min-width:0;max-width:100%;overflow:visible;text-overflow:clip;white-space:normal;padding:6px 8px;border-radius:6px;background:#223126;border:1px solid #ffffff55;color:#fff;font-size:12px;font-weight:850;line-height:1.25;letter-spacing:.025em}.impala-hud > .impala-next{flex:1 1 100%;background:#c5ed7a;color:#17251b;border-color:#e3f7b9;font-size:12px}.impala-hud > .impala-eco-label{flex:1 1 100%;font-size:12px;overflow:visible;white-space:normal}.impala-hud .impala-game-over{position:absolute;inset:0;z-index:20;display:grid;place-items:center;padding:22px;background:#111b16e8;color:#f5f1df;text-align:center;pointer-events:auto}.impala-game-over>div{width:min(360px,100%);padding:24px;border:1px solid #d4e2b655;border-radius:12px;background:#17251bf7}.impala-game-over strong{font-size:20px;letter-spacing:.04em}.impala-game-over p{font-size:12px;line-height:1.5;color:#dbe5ce}.impala-game-over button{width:100%;min-height:44px;border:0;border-radius:7px;background:#c5ed7a;color:#17251b;font-weight:950}.impala-eco-meter{flex:1 1 100%;height:10px;width:min(240px,100%);border-radius:8px;background:#ffffff55;overflow:hidden;border:1px solid #ffffff66}.impala-eco-meter>div{height:100%;background:#c5ed7a;border-radius:8px;transition:width .35s ease}.impala-next{background:#c5ed7a;color:#17251b;border-color:#e3f7b9;font-size:10px}.impala-hud button{flex:0 1 auto;min-width:0;min-height:32px;padding:6px 9px;border-radius:7px;border:1px solid #ffffff90;background:#18231af5;color:#fff;font-size:10px;font-weight:950;letter-spacing:.035em;white-space:nowrap;pointer-events:auto}.impala-hud button.active{background:#c5ed7a;color:#17251b}.impala-message{position:absolute;z-index:9;top:145px;left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100% - 24px);box-sizing:border-box;padding:6px 9px;border-radius:6px;background:#18231ad9;border:1px solid #ffffff35;color:#f5f1df;font-size:9px;font-weight:700;line-height:1.3;text-align:center;pointer-events:none;animation:impala-toast-life 6s ease forwards}@keyframes impala-toast-life{0%,78%{opacity:1}100%{opacity:0;visibility:hidden}}
      .impala-track-hint{position:absolute;top:91px;left:50%;transform:translateX(-50%);max-width:calc(100% - 24px);padding:6px 10px;border-radius:5px;background:#18231ad9;color:#e7edcf;border:1px solid #ffffff35;font-size:9px;font-weight:900;letter-spacing:.08em;text-align:center;pointer-events:none}
      .impala-track-map{position:absolute;top:54px;right:12px;width:138px;padding:9px;border:1px solid #ffffff55;border-radius:9px;background:#18231af2;color:#f5f1df;pointer-events:auto;box-shadow:0 8px 24px #0005}
      .impala-track-map-plot{position:relative;width:118px;height:118px;margin:0 auto;border:1px solid #d7dfc477;border-radius:50%;background:linear-gradient(90deg,transparent 49.5%,#d7dfc433 50%,transparent 50.5%),linear-gradient(0deg,transparent 49.5%,#d7dfc433 50%,transparent 50.5%),radial-gradient(circle,#ffffff0a 0 32%,transparent 33% 65%,#ffffff0a 66% 67%,transparent 68%)}
      .impala-track-map-player{position:absolute;left:50%;top:50%;width:9px;height:9px;transform:translate(-50%,-50%);border:2px solid #fff;border-radius:50%;background:#c5ed7a;box-shadow:0 0 0 4px #c5ed7a35}
      .impala-track-map-target{position:absolute;width:9px;height:9px;transform:translate(-50%,-50%);border:1px solid #fff;border-radius:50%;background:#e49b5e;box-shadow:0 0 0 4px #e49b5e35}
      .impala-track-map-label{margin-top:7px;font-size:8px;font-weight:900;letter-spacing:.06em;text-align:center;color:#e7edcf}
      .impala-world-map{position:absolute;z-index:8;top:56px;right:10px;width:min(260px,calc(100% - 20px));max-height:calc(100% - 150px);padding:10px;border:1px solid #ffffff75;border-radius:10px;background:#17251bf5;color:#f5f1df;box-shadow:0 10px 30px #0008;pointer-events:auto}
      .impala-world-map-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;font-size:10px;font-weight:950;letter-spacing:.08em}
      .impala-world-map-head button{border:1px solid #ffffff66;border-radius:5px;background:#ffffff14;color:#fff;padding:4px 8px;font-size:9px;font-weight:900}
      .impala-world-map-plot{position:relative;width:100%;aspect-ratio:370/620;border:1px solid #d7dfc477;border-radius:6px;background:linear-gradient(90deg,transparent 49.7%,#d7dfc422 50%,transparent 50.3%),linear-gradient(0deg,transparent 49.7%,#d7dfc422 50%,transparent 50.3%),linear-gradient(180deg,#66764a 0%,#9b885d 62%,#b99f70 82%,#d5c294 91%,#347985 100%);overflow:hidden}
      .impala-world-map-marker{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;font-size:8px;font-weight:950;text-shadow:0 1px 3px #000;color:#fff}
      .impala-world-map-marker i{display:inline-block;width:7px;height:7px;margin-right:3px;border:1px solid #fff;border-radius:50%;background:#e7c66e;vertical-align:middle}
      .impala-world-map-marker.camp i{background:#f2a34b}.impala-world-map-marker.village i{background:#c5ed7a}.impala-world-map-marker.resource i{background:#d9d2bd}.impala-world-map-marker.water i{background:#6bc7d3}.impala-world-map-marker.lion-den i{background:#e87554}
      .impala-world-map-marker.lion-live{z-index:7;color:#fff;font-size:9px;text-shadow:0 1px 3px #000,0 0 4px #000}.impala-world-map-marker.lion-live i{width:10px;height:10px;margin-right:3px;background:#ff3d28;box-shadow:0 0 0 2px #fff8,0 0 9px #ff3d28}
      .impala-world-map-player{position:absolute;display:block;width:24px;height:32px;overflow:visible;transform:translate(-50%,-50%);filter:drop-shadow(0 0 2px #10170f) drop-shadow(0 0 3px #fff);z-index:6;transform-origin:50% 50%;pointer-events:none}.impala-world-map-motion{position:absolute;width:3px;height:17px;border-radius:3px;background:#f5c46d;box-shadow:0 0 3px #17251b;z-index:5;transform-origin:50% 100%;pointer-events:none}
      .impala-world-map-legend{display:flex;flex-wrap:wrap;gap:5px 10px;margin-top:7px;font-size:8px;color:#e5e9db}.impala-world-map-actions{display:flex;gap:7px;margin-top:9px}.impala-world-map-actions button{flex:1;min-height:38px;border:1px solid #d7e8b8;border-radius:6px;background:#c5ed7a;color:#17251b;font-size:9px;font-weight:950;letter-spacing:.045em}.impala-world-map-actions button:last-child{background:#26392c;color:#f5f1df;border-color:#ffffff70}.impala-village-board{position:absolute;z-index:12;top:58px;left:10px;width:min(350px,calc(100% - 20px));max-height:calc(100% - 165px);overflow:auto;padding:11px;border:1px solid #d8e7b888;border-radius:10px;background:#17251bf7;color:#f5f1df;box-shadow:0 10px 30px #0009;pointer-events:auto}.impala-village-board-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px}.impala-village-board-head strong{display:block;font-size:11px;letter-spacing:.08em}.impala-village-board-head small{display:block;margin-top:3px;color:#c5d6ad;font-size:8px;letter-spacing:.08em}.impala-village-board-head button{border:1px solid #ffffff66;border-radius:5px;background:#ffffff14;color:#fff;padding:5px 8px;font-size:9px;font-weight:900}.impala-village-task{padding:8px 0;border-top:1px solid #ffffff26}.impala-village-task-title{display:flex;align-items:center;justify-content:space-between;gap:8px}.impala-village-task-title strong{font-size:11px}.impala-village-task-title span{font-size:8px;font-weight:950;letter-spacing:.08em;padding:3px 6px;border-radius:4px;background:#ffffff20}.impala-village-task-title span.urgent{background:#8d332d;color:#fff}.impala-village-task-title span.high{background:#9a682d;color:#fff}.impala-village-task p{margin:5px 0;font-size:9px;line-height:1.35;color:#e5e9db}.impala-village-task small{display:block;margin-top:3px;font-size:8px;line-height:1.35;color:#d2dcc6}.impala-village-task small b{color:#c5ed7a;letter-spacing:.04em}.impala-village-board-note{margin-top:7px;padding-top:7px;border-top:1px solid #ffffff26;color:#c7d2bc;font-size:8px;line-height:1.4}
      .impala-interact{position:static;transform:none;min-height:36px;padding:7px 5px;border:1px solid #ffffffaa;border-radius:8px;background:#c5ed7a;color:#17251b;font-size:8px;font-weight:950;letter-spacing:.035em;pointer-events:auto}
      .impala-controls{position:absolute;left:14px;right:14px;bottom:max(14px,env(safe-area-inset-bottom));display:flex;align-items:end;justify-content:space-between;gap:12px;pointer-events:none}
      .impala-stick{flex:0 0 104px;width:104px;height:104px;border:1px solid #ffffff80;border-radius:50%;background:#18231a88;position:relative;touch-action:none;pointer-events:auto;box-shadow:inset 0 0 0 8px #ffffff12}
      .impala-stick:after{content:"";position:absolute;width:48px;height:48px;left:50%;top:50%;transform:translate(calc(-50% + var(--sx,0px)),calc(-50% + var(--sy,0px)));border-radius:50%;background:#d2e7a5;border:2px solid #fff;box-shadow:0 3px 12px #0008}
      .impala-stick-label{position:absolute;inset:auto 0 10px;text-align:center;color:#fff;font-size:8px;font-weight:900;letter-spacing:.1em}
      .impala-actions{display:flex;flex:0 1 150px;width:150px;max-width:150px;min-width:0;flex-direction:column;align-items:stretch;gap:7px;pointer-events:auto}
      .impala-actions button{width:100%;min-width:0;min-height:40px;padding:8px 6px;line-height:1.15;white-space:normal;border:1px solid #ffffff90;border-radius:8px;background:#18231af2;color:white;font-size:9px;font-weight:900;letter-spacing:.045em;touch-action:none}
      .impala-actions button.active{background:#c5ed7a;color:#17251b}
      .impala-flight{display:contents}.impala-flight button{min-width:0}
      .impala-start{position:absolute;inset:0;display:grid;place-items:center;padding:20px;background:linear-gradient(180deg,#15251b38,#15251bdc)}
      .impala-start-card{width:min(440px,100%);padding:30px;border:1px solid #d4e2b655;border-radius:14px;background:#17251bf2;text-align:center;box-shadow:0 22px 70px #0006}
      .impala-kicker{font-size:10px;letter-spacing:.2em;color:#c2d99a;font-weight:900}
      .impala-start h1{font-size:clamp(32px,7vw,52px);line-height:1;margin:12px 0;letter-spacing:-.05em}
      .impala-start p{color:#e1e6d8;font-size:13px;line-height:1.65}
      .impala-start button{width:100%;min-height:54px;margin-top:14px;border:0;border-radius:8px;background:#c5ed7a;color:#17251b;font-weight:950;letter-spacing:.08em}
      @media(max-width:600px){.impala-message{top:145px;font-size:9px;max-width:calc(100% - 20px)}.impala-top{padding:9px 12px}.impala-stats{display:none}.impala-stick{width:76px;height:76px;flex-basis:76px}.impala-controls{left:8px;right:8px;gap:5px}.impala-actions{flex:0 1 126px;width:126px;max-width:126px;gap:5px}.impala-actions button{min-height:34px;padding:6px 5px;font-size:8px}.impala-actions button{font-size:8px;min-height:36px;padding:6px 4px}.impala-hud{inset:9px 9px auto}.impala-hud span{font-size:9px;padding:7px 8px}}
    `}</style>
    <header className="impala-top"><div className="impala-brand">KHOI KHOI <span>IMPALA HUNT · BOTSWANA BUSHVELD</span></div><div className="impala-stats">FIELD HUNT · THIRD-PERSON<br/>SPEAR · SPRINT</div></header>
    <section className="impala-stage" aria-label="Three-dimensional Botswana bushveld environment">
      <div ref={mountRef} style={{ position: "absolute", inset: 0 }} />
      {started && (ecoReading.gameOver || deathGameOver) && <div className="impala-game-over"><div><strong>FIELD LOST · {deathGameOver ? "HUNTER KILLED" : "WILDLIFE EXTINCT"}</strong><p>Your field record, trophy statistics and delivery results have been archived on this device. Lifetime career statistics remain saved.</p><button type="button" onClick={() => { try { window.localStorage.removeItem("khoi-hunt-wildlife-population"); window.localStorage.removeItem("khoi-hunt-predator-state"); window.localStorage.setItem("khoi-hunt-camp-progress", JSON.stringify({ hunts: 0, deaths: 0, spears: 12, sticks: 0, rocks: 0 })); } catch { /* archived career remains separate */ } window.location.reload(); }}>START A NEW FIELD</button><button type="button" onClick={() => { startedRef.current = false; setStarted(false); setDeathGameOver(false); }}>RETURN TO TITLE / RECORDS</button></div></div>}
      {started && <><div className={`impala-hud ${hudExpanded ? "impala-hud-expanded" : "impala-hud-collapsed"}`}><span className="impala-next">WILDLIFE {ecoReading.stage.toUpperCase()} · {ecoReading.livingPrey}/{ecoReading.target}</span><button type="button" className={worldMapOpen ? "active" : ""} aria-expanded={worldMapOpen} onClick={() => setWorldMapOpen((open) => !open)}>{worldMapOpen ? "CLOSE MAP" : "WORLD MAP"}</button><button type="button" onClick={() => { teleportToRef.current?.("coast"); setWorldMapOpen(false); }}>COAST</button>{hudExpanded && <><span className="impala-eco-label">WILDLIFE POPULATION</span><div className="impala-eco-meter" role="meter" aria-label="Wildlife population" aria-valuemin={0} aria-valuemax={100} aria-valuenow={ecoReading.progress}><div style={{width:`${ecoReading.progress}%`}} /></div><span>FOOD {villageResources} · {flightStatus}</span><span>PACK {carriedCount}/3 · WOOD {carriedSticks}/5 · STONE {carriedRocks}/5 · STORE W{villageSticks}/S{villageRocks}</span><button type="button" className={villageBoardOpen ? "active" : ""} aria-expanded={villageBoardOpen} onClick={() => setVillageBoardOpen((open) => !open)}>{villageBoardOpen ? "CLOSE ECOLOGY" : "WILDLIFE"}</button></>}<button type="button" className="impala-hud-toggle" aria-expanded={hudExpanded} onClick={() => setHudExpanded((open) => !open)}>{hudExpanded ? "−" : "+"}</button></div>{message && <div key={message} className="impala-message" aria-live="polite">{message}</div>}{villageBoardOpen && <div className="impala-village-board"><div className="impala-village-board-head"><div><strong>WILDLIFE</strong><small>{ecoReading.livingPrey} PREY · {ecoReading.livingLions} LIONS</small></div><button type="button" onClick={() => setVillageBoardOpen(false)}>CLOSE</button></div></div>}{trackingMode && <><div className="impala-track-hint">{trackingHint}</div><div className="impala-track-map" hidden={!trackingMapOpen}><div className="impala-track-map-plot"><span className="impala-track-map-player" /><span className="impala-track-map-target" style={{ left: `${50 + clamp(trackingMapTarget.dx, -42, 42)}%`, top: `${50 + clamp(trackingMapTarget.dz, -42, 42)}%` }} /></div><div className="impala-track-map-label">{trackingMapTarget.species ? `${trackingMapTarget.species.toUpperCase()} · ${Math.round(trackingMapTarget.distance)}M` : "NO TRACKED HERD"}</div></div></>}{worldMapOpen && <div className="impala-world-map"><div className="impala-world-map-head"><span>BOTSWANA · WORLD OVERVIEW</span><button type="button" onClick={() => setWorldMapOpen(false)}>CLOSE</button></div><div className="impala-world-map-plot"><span className="impala-world-map-marker camp" style={{left:"50%",top:"4.84%"}}><i/>CAMP</span><span className="impala-world-map-marker village" style={{left:"24.05%",top:"14.2%"}}><i/>VILLAGE</span><span className="impala-world-map-marker resource" style={{left:"35.95%",top:"18.06%"}}><i/>ROCKS</span><span className="impala-world-map-marker resource" style={{left:"41.9%",top:"14.2%"}}><i/>STICKS</span><span className="impala-world-map-marker lion-den" style={{left:"85.14%",top:"32.26%"}}><i/>LION DEN 1</span><span className="impala-world-map-marker lion-den" style={{left:"9.46%",top:"46.77%"}}><i/>LION DEN 2</span><span className="impala-world-map-marker lion-den" style={{left:"81.08%",top:"58.87%"}}><i/>LION DEN 3</span>{worldMapLions.map((lionMarker) => <span key={`live-lion-${lionMarker.id}`} className={`impala-world-map-marker lion-live${lionMarker.dead ? " dead" : ""}`} title={`Lion ${lionMarker.id} · ${lionMarker.dead ? "carcass" : "live position"}`} style={{left:`${clamp((lionMarker.x+185)/370*100,0,100)}%`,top:`${clamp((30-lionMarker.z)/620*100,0,100)}%`}}><i/>L{lionMarker.id}{lionMarker.dead ? "†" : ""}</span>)}<span className="impala-world-map-marker water" style={{left:"56.5%",top:"19.68%"}}><i/>WATERHOLE</span><span className="impala-world-map-marker" style={{left:"62.97%",top:"28.23%"}}><i/>ROCK ARCH</span><span className="impala-world-map-marker" style={{left:"42.7%",top:"21.29%"}}><i/>CRATER</span><span className="impala-world-map-marker" style={{left:"50%",top:"95.16%"}}><i/>COAST</span><span className="impala-world-map-motion" aria-label="Movement direction" title="Gold line shows your current travel direction" style={{left:`${clamp((worldMapPlayer.x+185)/370*100,0,100)}%`,top:`${clamp((30-worldMapPlayer.z)/620*100,0,100)}%`,transform:`translate(-50%,-100%) rotate(${Math.atan2(worldMapPlayer.moveX,-worldMapPlayer.moveZ)}rad)`}}/><svg className="impala-world-map-player" role="img" aria-label="Player position and facing direction" viewBox="0 0 24 32" style={{left:`${clamp((worldMapPlayer.x+185)/370*100,0,100)}%`,top:`${clamp((30-worldMapPlayer.z)/620*100,0,100)}%`,transform:`translate(-50%,-50%) rotate(${getWorldMapFacingAngle(worldMapPlayer.forwardX,worldMapPlayer.forwardZ)}rad)`}}><title>Red arrow tip shows the hunter's actual forward direction</title><path d="M12 1 L23 17 L15.5 14.5 L15.5 30 L8.5 30 L8.5 14.5 L1 17 Z" fill="#ff554f" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round"/></svg></div><div className="impala-world-map-legend"><span>▲ Red · facing</span><span>Gold line · moving</span><span>● Camp</span><span>● Village</span><span>● Resources</span></div><div className="impala-world-map-actions"><button type="button" onClick={() => { teleportToRef.current?.("coast"); setWorldMapOpen(false); }}>TELEPORT TO COAST</button><button type="button" onClick={() => { teleportToRef.current?.("camp"); setWorldMapOpen(false); }}>RETURN TO CAMP</button></div></div>}<div className="impala-controls">
        <div className="impala-stick" style={{ ["--sx" as string]: `${stick.x * 40}px`, ["--sy" as string]: `${stick.y * 40}px` } as React.CSSProperties} onPointerDown={beginStick} onPointerMove={updateStick} onPointerUp={endStick} onPointerCancel={endStick} aria-label="Movement joystick"><div className="impala-stick-label">MOVE / TURN</div></div>
        <div className="impala-actions"><button type="button" onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); inputRef.current.sprint = true; }} onPointerUp={() => { inputRef.current.sprint = false; }} onPointerCancel={() => { inputRef.current.sprint = false; }}>HOLD TO SPRINT</button><button type="button" onPointerDown={() => { inputRef.current.fire = true; }} onPointerUp={() => { inputRef.current.fire = false; }} onPointerCancel={() => { inputRef.current.fire = false; }} onPointerLeave={() => { inputRef.current.fire = false; }}>HOLD SPEAR · RELEASE TO THROW</button><div className="impala-flight" aria-label="Flight controls"><button type="button" onPointerDown={() => { inputRef.current.lift = 1; }} onPointerUp={() => { inputRef.current.lift = 0; }} onPointerCancel={() => { inputRef.current.lift = 0; }} onPointerLeave={() => { inputRef.current.lift = 0; }}>HOLD ↑ ASCEND</button><button type="button" onPointerDown={() => { inputRef.current.lift = -1; }} onPointerUp={() => { inputRef.current.lift = 0; }} onPointerCancel={() => { inputRef.current.lift = 0; }} onPointerLeave={() => { inputRef.current.lift = 0; }}>HOLD ↓ DESCEND</button></div>{nearbyInteraction && <button type="button" className="impala-interact" onClick={() => { interactionRequestRef.current = true; }}>{nearbyInteraction === "dropoff" ? "INTERACT · DELIVER TO VILLAGE" : nearbyInteraction === "sticks" ? "INTERACT · COLLECT STICK" : nearbyInteraction === "rocks" ? "INTERACT · COLLECT STONE" : "INTERACT · CRAFT SPEARS"}</button>}</div>
      </div></>}
      {!started && <div className="impala-start"><div className="impala-start-card"><div className="impala-kicker">BOTSWANA · FIELD RECORD</div><h1>IMPALA HUNT</h1><p style={{margin:"0 0 16px"}}>Start at your original field camp or continue your saved field record.</p><label htmlFor="impala-hunter-name" style={{display:"block",textAlign:"left",fontSize:11,fontWeight:900,letterSpacing:".08em",marginTop:8,color:"#dce8c3"}}>HUNTER NAME</label><input id="impala-hunter-name" value={hunterName} maxLength={18} onChange={(event) => setHunterName(event.target.value)} placeholder="Enter your name" style={{width:"100%",boxSizing:"border-box",marginTop:7,minHeight:44,padding:"10px 12px",borderRadius:7,border:"1px solid #d4e2b6",background:"#0f1b13",color:"#f5f1df",fontSize:16}}/><button type="button" style={{marginTop:8,width:"100%",background:"#d8e2c8",color:"#17251b"}} onClick={() => { try { const d=JSON.parse(window.localStorage.getItem("khoi-hunt-death-archive")||"[]"); const e=JSON.parse(window.localStorage.getItem("khoi-hunt-extinction-archive")||"[]"); const rows=[...(Array.isArray(d)?d:[]),...(Array.isArray(e)?e:[])].map((v:any)=>({hunter:String(v.hunter||"Hunter"),lionTrophies:Number(v.lionTrophies||v.career?.lionTrophies||0),carcassesDelivered:Number(v.carcassesDelivered||v.career?.carcassesDelivered||0),animalsHunted:Number(v.animalsHunted||0),archivedAt:String(v.archivedAt||""),score:Number(v.lionTrophies||v.career?.lionTrophies||0)*100+Number(v.carcassesDelivered||v.career?.carcassesDelivered||0)*10+Number(v.animalsHunted||0)})); rows.sort((a:any,b:any)=>b.score-a.score); setHighScores(rows.slice(0,10)); } catch { setHighScores([]); } setRecordsOpen((open)=>!open); }}>{recordsOpen?"HIDE HIGH SCORES":"VIEW HIGH SCORES"}</button>{recordsOpen&&<div style={{marginTop:10,padding:10,background:"rgba(10,18,13,.85)",border:"1px solid #71865e",borderRadius:8,textAlign:"left"}}><strong style={{fontSize:12}}>FIELD RECORDS · TOP 10</strong>{highScores.length?highScores.map((v,i)=><div key={`${v.archivedAt}-${i}`} style={{display:"flex",justifyContent:"space-between",padding:"7px 0",fontSize:11}}><span>{i+1}. {v.hunter}<br/><small>{v.lionTrophies} trophies · {v.carcassesDelivered} deliveries · {v.animalsHunted} hunted</small></span><b>{v.score}</b></div>):<p style={{fontSize:11}}>No archived field records yet.</p>}</div>}<div style={{display:"flex",gap:8,marginTop:14}}><button type="button" style={{marginTop:0,flex:1}} onClick={() => { const name = hunterName.trim().slice(0, 18) || "Hunter"; try { window.localStorage.setItem("khoi-hunt-player-name", name); window.localStorage.setItem("khoi-hunt-camp-progress", JSON.stringify({hunts:0,deaths:0,spears:12,sticks:0,rocks:0})); window.localStorage.removeItem("khoi-hunt-wildlife-population"); window.localStorage.removeItem("khoi-hunt-predator-state"); } catch { /* progress can continue in this session */ } setHunterName(name); setHunts(0); setDeaths(0); setSpearCount(12); spearCountRef.current = 12; setEcoReading(getEcosystemReading(55, 3)); gameOverRef.current = false; extinctionArchivedRef.current = false; setDeathGameOver(false); resourceCarryRef.current = { sticks: 0, rocks: 0 }; setCarriedSticks(0); setCarriedRocks(0); setHasSavedGame(false); startedRef.current = true; setStarted(true); setMessage("NEW FIELD RECORD · Start at camp. Check VILLAGE TASKS for one clear job, then explore the bushveld."); }}>NEW GAME</button><button type="button" disabled={!hasSavedGame} style={{marginTop:0,flex:1,background:hasSavedGame?"#e4e9d8":"#6b7564",color:hasSavedGame?"#17251b":"#e0e4dc",opacity:hasSavedGame?1:.55}} onClick={() => { try { const record = JSON.parse(window.localStorage.getItem("khoi-hunt-camp-progress") || "{}"); setHunts(Number.isFinite(record.hunts)?Math.max(0,Math.floor(record.hunts)):0); setDeaths(Number.isFinite(record.deaths)?Math.max(0,Math.floor(record.deaths)):0); const loadedSpears=Number.isFinite(record.spears)?Math.max(0,Math.min(12,Math.floor(record.spears))):12; setSpearCount(loadedSpears); spearCountRef.current=loadedSpears; const savedName=(window.localStorage.getItem("khoi-hunt-player-name")||hunterName||"Hunter").slice(0,18); setHunterName(savedName); } catch { /* existing in-memory progress is retained */ } startedRef.current = true; setStarted(true); setMessage("FIELD RECORD LOADED · Open VILLAGE TASKS for the village's current need. Hunt only when food is needed, and leave the rest of the herd alive."); }}>LOAD GAME</button></div><p style={{fontSize:10,opacity:.78,marginBottom:0}}>Your name stays above the hunter. Begin at camp with 12 complimentary spears. The village is a separate destination for resupply and deliveries. Field records save on this device.</p></div></div>}
    </section>
  </main>;
}
