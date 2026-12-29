import Phaser from 'phaser';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { adminHubAudio } from '../audio';
import { renderCatalog } from '../catalog';

// The intro uses the owner's supplied character and environment models, framed in the Khoi Khoi game's bushveld art direction.
// These are the owner's supplied GLB assets; no geometric character/vehicle substitutes.
const MODEL_URLS = {
  car: 'https://dl.dropboxusercontent.com/scl/fi/3kz29kzafb8qw6zdy30z1/1950s-roadster.glb?rlkey=pypdjpgxkmcs0z5okhfy9lrhi&dl=0',
  character: 'https://dl.dropboxusercontent.com/scl/fi/pcjlodmfob4a7do9f3yxx/guitarist-rigged.glb?rlkey=dlz8f488pikccusutkbc0uh49&dl=0',
  house: 'https://dl.dropboxusercontent.com/scl/fi/mnuujtb4c358d5je6wj7z/modern-house.glb?rlkey=psqvq40kh3c73ukmwjz6q20rq&dl=0',
  tree: 'https://dl.dropboxusercontent.com/scl/fi/742kq46rq8clx2l0f0f7b/baobab-tree.glb?rlkey=4rvet3ypl108i3g20kochw4ay&dl=0',
};

export class PublisherIntroScene extends Phaser.Scene {
  private leaving = false;
  private introReady = false;
  private webglRenderer?: THREE.WebGLRenderer;
  private camera?: THREE.PerspectiveCamera;
  private frameId = 0;
  private cleanup3d?: () => void;
  private skipHint?: Phaser.GameObjects.Text;
  private ambientBrand?: Phaser.GameObjects.Text;
  private skipOverlay?: HTMLDivElement;

  constructor() { super('PublisherIntroScene'); }

  create() {
    adminHubAudio.start();
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#b9d0d0');
    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.ambientBrand = this.add.text(width * 0.055, height * 0.07, 'ADMIN HUB GAMES', {
      fontFamily: 'system-ui, sans-serif', fontSize: '12px', fontStyle: 'bold',
      color: '#f5f1df', letterSpacing: 2.5,
    }).setDepth(30).setAlpha(0);
    this.skipHint = this.add.text(width * 0.95, height * 0.92, 'TAP TO ENTER', {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', fontStyle: 'bold',
      color: '#f5f1df', letterSpacing: 1.5,
    }).setOrigin(1, 0.5).setDepth(90).setAlpha(0);

    const skip = () => this.skipIntro();
    this.input.keyboard?.on('keydown', skip);
    this.input.on('pointerdown', skip);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
      this.input.keyboard?.off('keydown', skip);
      this.input.off('pointerdown', skip);
      this.destroy3d();
    });

    this.startCinematic(width, height).catch((error) => {
      console.error('[PublisherIntro] Supplied GLB intro could not load; restoring the previous intro.', error);
      this.destroy3d();
      this.startLegacyIntro(this.scale.width, this.scale.height);
    });
  }

  private async startCinematic(width: number, height: number) {
    const parent = this.game.canvas.parentElement;
    if (!parent) throw new Error('Phaser canvas parent is unavailable');

    const loader = new GLTFLoader();
    // Load every authored model before replacing the working intro. If a source
    // URL fails, the old intro remains the safe fallback rather than fake meshes.
    const [carAsset, personAsset, houseAsset, treeAsset] = await Promise.all([
      loader.loadAsync(MODEL_URLS.car),
      loader.loadAsync(MODEL_URLS.character),
      loader.loadAsync(MODEL_URLS.house),
      loader.loadAsync(MODEL_URLS.tree),
    ]);
    if (this.leaving || !this.game.canvas.parentElement) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:5;display:block;opacity:1;transition:opacity 900ms ease;';
    parent.style.position = 'relative';
    parent.appendChild(renderer.domElement);
    this.game.canvas.style.visibility = 'hidden';
    this.webglRenderer = renderer;

    const skipOverlay = document.createElement('div');
    skipOverlay.textContent = 'TAP TO ENTER';
    skipOverlay.style.cssText = 'position:absolute;right:5%;bottom:7%;z-index:7;color:#f5f1df;font:700 10px system-ui,sans-serif;letter-spacing:1.5px;opacity:0;pointer-events:none;text-shadow:0 1px 5px #222;';
    parent.appendChild(skipOverlay);
    this.skipOverlay = skipOverlay;
    const pointerSkip = () => this.skipIntro();
    renderer.domElement.addEventListener('pointerdown', pointerSkip);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#b9d0d0');
    scene.fog = new THREE.Fog('#c5c5a1', 42, 190);
    const camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 260);
    camera.position.set(-4, 6.5, 17);
    camera.lookAt(0, 1.5, -5);
    this.camera = camera;

    scene.add(new THREE.HemisphereLight('#e5f0ed', '#746044', 2.1));
    const sun = new THREE.DirectionalLight('#fff0cf', 2.6);
    sun.position.set(-35, 65, -24);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(sun);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(700, 700),
      new THREE.MeshStandardMaterial({ color: '#a58a59', roughness: 1 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.08;
    ground.receiveShadow = true;
    scene.add(ground);

    // A dusty bushveld track, not an asphalt road: same warm earth palette as
    // the actual Impala Hunt environment.
    const track = new THREE.Mesh(
      new THREE.PlaneGeometry(100, 10),
      new THREE.MeshStandardMaterial({ color: '#92784f', roughness: 1 }),
    );
    track.rotation.x = -Math.PI / 2;
    track.position.set(0, -0.055, 3.4);
    scene.add(track);

    const hillMaterial = new THREE.MeshStandardMaterial({ color: '#87906a', roughness: 1 });
    for (let i = 0; i < 9; i += 1) {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10), hillMaterial);
      hill.scale.set(22 + (i % 3) * 8, 5 + (i % 2) * 2, 10);
      hill.position.set(-110 + i * 28, 2, -95 - (i % 3) * 13);
      scene.add(hill);
    }

    // Bushveld grass uses the same restrained low-poly treatment as the game.
    const grassMaterial = new THREE.MeshStandardMaterial({ color: '#77834c', roughness: 1 });
    const grassGeometry = new THREE.ConeGeometry(0.055, 0.6, 4);
    let seed = 19;
    const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 650; i += 1) {
      const tuft = new THREE.Mesh(grassGeometry, grassMaterial);
      tuft.position.set((random() - 0.5) * 220, 0.28, -18 - random() * 180);
      tuft.rotation.z = (random() - 0.5) * 0.4;
      scene.add(tuft);
    }

    const fit = (object: THREE.Object3D, targetSize: number) => {
      const bounds = new THREE.Box3().setFromObject(object);
      const size = bounds.getSize(new THREE.Vector3());
      const largest = Math.max(size.x, size.y, size.z) || 1;
      object.scale.multiplyScalar(targetSize / largest);
      const fitted = new THREE.Box3().setFromObject(object);
      const center = fitted.getCenter(new THREE.Vector3());
      object.position.x -= center.x;
      object.position.z -= center.z;
      object.position.y -= fitted.min.y;
    };
    const fitHeight = (object: THREE.Object3D, targetHeight: number) => {
      const bounds = new THREE.Box3().setFromObject(object);
      const size = bounds.getSize(new THREE.Vector3());
      object.scale.multiplyScalar(targetHeight / (size.y || 1));
      const fitted = new THREE.Box3().setFromObject(object);
      const center = fitted.getCenter(new THREE.Vector3());
      object.position.x -= center.x;
      object.position.z -= center.z;
      object.position.y -= fitted.min.y;
    };
    const prepare = (root: THREE.Object3D) => root.traverse((node: any) => {
      const mesh = node as THREE.Mesh;
      if (mesh.isMesh) { mesh.castShadow = true; mesh.receiveShadow = true; }
    });

    const car = carAsset.scene;
    fit(car, 5.1);
    prepare(car);
    car.position.set(-22, 0, 3.4);
    car.rotation.y = Math.PI / 2;
    scene.add(car);

    const house = houseAsset.scene;
    fit(house, 9);
    prepare(house);
    house.position.set(12, 0, -20);
    scene.add(house);

    const baobab = treeAsset.scene;
    fit(baobab, 8);
    prepare(baobab);
    baobab.position.set(-11, 0, -17);
    scene.add(baobab);

    // Use the newly supplied rigged character. Keep its root attached to the
    // vehicle during arrival, then stage a door-open / exit / walk sequence.
    const character = personAsset.scene;
    fitHeight(character, 1.55);
    prepare(character);
    character.rotation.y = car.rotation.y;
    character.position.set(car.position.x + 0.15, 0.42, car.position.z);
    character.visible = true;
    scene.add(character);

    const mixer = new THREE.AnimationMixer(character);
    const clips = personAsset.animations;
    const findClip = (...patterns: RegExp[]) => clips.find((clip: any) => patterns.some((pattern) => pattern.test(clip.name)));
    const sitClip = findClip(/sit|seat|drive|driv/i);
    const standClip = findClip(/stand|get.?up|rise|exit/i);
    const walkClip = findClip(/walk|locomot/i);
    const idleClip = findClip(/idle|stand/i);
    let activeAction: any = null;
    const playClip = (clip: any, fade = 0.22, loop = (THREE as any).LoopRepeat) => {
      if (!clip) return;
      const next = mixer.clipAction(clip);
      next.reset();
      next.setLoop(loop, loop === (THREE as any).LoopOnce ? 1 : Infinity);
      next.clampWhenFinished = loop === (THREE as any).LoopOnce;
      next.fadeIn(fade).play();
      if (activeAction && activeAction !== next) activeAction.fadeOut(fade);
      activeAction = next;
    };
    // If the rig contains authored clips, use them rather than translating a
    // rigid mesh and pretending that is locomotion.
    playClip(sitClip ?? idleClip ?? clips[0], 0.01);

    // Open a real authored door node when the roadster exposes one. We do not
    // invent a replacement door mesh if the source model has none.
    const doors: THREE.Object3D[] = [];
    car.traverse((node: THREE.Object3D) => {
      if (/door/i.test(node.name)) doors.push(node);
    });
    const doorRotations = doors.map((door) => ({ door, y: door.rotation.y, z: door.rotation.z }));
    const clock = new THREE.Clock();
    const start = performance.now();
    let completed = false;
    let exitStarted = false;
    const exitStart = new THREE.Vector3();
    const animate = () => {
      if (!this.webglRenderer || this.leaving) return;
      const elapsed = (performance.now() - start) / 1000;
      const dt = Math.min(clock.getDelta(), 0.04);
      mixer.update(dt);

      if (elapsed < 4.2) {
        const t = THREE.MathUtils.clamp(elapsed / 4.2, 0, 1);
        const eased = t * t * (3 - 2 * t);
        car.position.x = THREE.MathUtils.lerp(-22, -1.5, eased);
        car.position.y = Math.sin(elapsed * 7) * 0.018 * (1 - eased);
        character.position.set(car.position.x + 0.15, 0.42, car.position.z);
        character.rotation.y = car.rotation.y;
        camera.position.x = THREE.MathUtils.lerp(-4, -1.5, eased);
        camera.lookAt(car.position.x, 1.25, car.position.z);
      } else if (elapsed < 5.0) {
        // Brake, settle, and open the door before the character leaves.
        if (!exitStarted) {
          exitStarted = true;
          playClip(standClip ?? idleClip, 0.18, standClip ? (THREE as any).LoopOnce : (THREE as any).LoopRepeat);
          exitStart.set(car.position.x + 0.15, 0, car.position.z + 0.85);
        }
        const t = THREE.MathUtils.clamp((elapsed - 4.2) / 0.8, 0, 1);
        doors.forEach(({ rotation }, index) => {
          const original = doorRotations[index];
          if (original) {
            rotation.y = THREE.MathUtils.lerp(original.y, original.y + 0.92, t);
            rotation.z = original.z;
          }
        });
        character.position.lerpVectors(
          new THREE.Vector3(car.position.x + 0.15, 0.42, car.position.z),
          new THREE.Vector3(exitStart.x, 0.0, exitStart.z),
          t,
        );
        camera.position.lerp(new THREE.Vector3(-3.2, 3.1, 10.5), t * 0.08);
        camera.lookAt(car.position.x, 1.05, car.position.z);
      } else if (elapsed < 6.4) {
        const t = THREE.MathUtils.clamp((elapsed - 5.0) / 1.4, 0, 1);
        // The stand/get-up clip articulates the rig while the root clears the
        // doorway. If the file has no such clip, hold an honest idle pose.
        character.position.set(exitStart.x + t * 0.28, 0, exitStart.z + t * 0.15);
        if (!standClip && t > 0.05) playClip(idleClip, 0.2);
        camera.position.lerp(new THREE.Vector3(-2.8, 3.4, 9.5), 0.035);
        camera.lookAt(character.position.x, 1.0, character.position.z);
      } else if (elapsed < 8.1) {
        const t = THREE.MathUtils.clamp((elapsed - 6.4) / 1.7, 0, 1);
        if (walkClip && activeAction?.getClip() !== walkClip) playClip(walkClip, 0.25);
        character.position.x = exitStart.x + 0.28 + t * 0.95;
        character.position.z = exitStart.z + 0.15 + t * 0.3;
        character.rotation.y = car.rotation.y;
        camera.position.lerp(new THREE.Vector3(1.8, 4.5, 12.5), 0.025);
        camera.lookAt(character.position.x, 1.05, character.position.z);
      } else {
        if (activeAction?.getClip() !== idleClip && idleClip) playClip(idleClip, 0.25);
        if (!completed) {
          completed = true;
          this.introReady = true;
          skipOverlay.style.opacity = '0.9';
          this.skipHint?.setAlpha(0.85);
          if (this.skipHint) this.tweens.add({ targets: this.skipHint, alpha: 0.35, duration: 900, yoyo: true, repeat: -1 });
          this.time.delayedCall(700, () => this.revealBrand());
        }
        const reveal = THREE.MathUtils.clamp((elapsed - 8.1) / 2.8, 0, 1);
        camera.position.x = THREE.MathUtils.lerp(1.8, 4.5, reveal);
        camera.position.y = THREE.MathUtils.lerp(4.5, 5.3, reveal);
        camera.position.z = THREE.MathUtils.lerp(12.5, 20, reveal);
        camera.lookAt(1, 1.5, -7);
      }

      renderer.render(scene, camera);
      this.frameId = requestAnimationFrame(animate);
    };
    animate();

    this.cleanup3d = () => {
      cancelAnimationFrame(this.frameId);
      mixer.stopAllAction();
      renderer.domElement.removeEventListener('pointerdown', pointerSkip);
      renderer.dispose();
      renderer.domElement.remove();
      skipOverlay.remove();
      this.skipOverlay = undefined;
      this.webglRenderer = undefined;
      this.camera = undefined;
      this.game.canvas.style.visibility = 'visible';
    };
  }

  private startLegacyIntro(width: number, height: number) {
    this.game.canvas.style.visibility = 'visible';
    this.cameras.main.setBackgroundColor('#070b1d');
    this.drawLegacyWorld(width, height);
    const player = this.createLegacyPlayer(-48, height * 0.72).setDepth(20);
    const shadow = this.add.ellipse(-48, height * 0.75, 28, 9, 0x000000, 0.35).setDepth(19);
    const ambient = this.add.text(width * 0.075, height * 0.085, 'ADMIN HUB GAMES', {
      fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#a9b8d6', letterSpacing: 2.5,
    }).setDepth(30);
    this.tweens.add({
      targets: [player, shadow], x: '+=' + width * 0.5, duration: 3000, ease: 'Sine.easeInOut',
      onUpdate: () => { player.y = height * 0.72 + Math.sin(this.time.now / 110) * 1.8; shadow.x = player.x; },
      onComplete: () => {
        this.introReady = true;
        this.showPublisherCard(ambient, width, height);
      },
    });
  }

  private revealBrand() {
    if (this.leaving || !this.ambientBrand) return;
    if (this.webglRenderer?.domElement) {
      this.webglRenderer.domElement.style.opacity = '0';
      this.time.delayedCall(950, () => {
        this.destroy3d();
        this.showPublisherCard(this.ambientBrand!, this.scale.width, this.scale.height);
      });
      return;
    }
    this.showPublisherCard(this.ambientBrand, this.scale.width, this.scale.height);
  }

  private showPublisherCard(ambientBrand: Phaser.GameObjects.Text, width: number, height: number) {
    if (this.leaving) return;
    const veil = this.add.rectangle(width / 2, height / 2, width, height, 0x101a13, 0.62).setDepth(80).setAlpha(0);
    const ruleWidth = Math.min(width * 0.38, 280);
    const rule = this.add.rectangle(width / 2, height * 0.405, ruleWidth, 2, 0xc7d99a, 0.95).setDepth(81).setScale(0, 1);
    const titleSize = Math.max(26, Math.min(54, Math.min(width, height) * 0.085));
    const eyebrow = this.add.text(width / 2, height * 0.435, 'AN ADMIN HUB ORIGINAL', {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', fontStyle: 'bold',
      color: '#c7d99a', letterSpacing: 3, align: 'center',
    }).setOrigin(0.5).setDepth(82).setAlpha(0);
    const title = this.add.text(width / 2, height * 0.515, 'ADMIN HUB GAMES', {
      fontFamily: 'system-ui, sans-serif', fontSize: titleSize + 'px', fontStyle: 'bold',
      color: '#fbf8ec', letterSpacing: Math.max(1, Math.round(titleSize * 0.045)), align: 'center',
    }).setOrigin(0.5).setDepth(82).setAlpha(0).setScale(0.97);
    const presents = this.add.text(width / 2, height * 0.585, 'presents', {
      fontFamily: 'Georgia, serif', fontSize: Math.max(17, Math.min(25, Math.min(width, height) * 0.04)) + 'px',
      color: '#d6e1bd', fontStyle: 'italic', align: 'center',
    }).setOrigin(0.5).setDepth(82).setAlpha(0);
    const descriptor = this.add.text(width / 2, height * 0.655, 'WORLDS TO EXPLORE  ·  STORIES TO PLAY', {
      fontFamily: 'system-ui, sans-serif', fontSize: '9px', color: '#e5e8dc',
      letterSpacing: 2, align: 'center',
    }).setOrigin(0.5).setDepth(82).setAlpha(0);
    this.tweens.add({ targets: veil, alpha: 1, duration: 700, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: [eyebrow, title, presents, descriptor], alpha: 1, duration: 650, delay: 220, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: [title], scale: 1, duration: 900, delay: 180, ease: 'Back.easeOut' });
    this.tweens.add({ targets: rule, scaleX: 1, duration: 750, delay: 180, ease: 'Sine.easeOut' });
    this.time.delayedCall(2500, () => {
      this.tweens.add({
        targets: [veil, rule, eyebrow, title, presents, descriptor], alpha: 0, duration: 850, ease: 'Sine.easeInOut',
        onComplete: () => {
          veil.destroy(); rule.destroy(); eyebrow.destroy(); title.destroy(); presents.destroy(); descriptor.destroy();
          ambientBrand.setAlpha(1);
          this.time.delayedCall(250, () => this.leaveIntro());
        },
      });
    });
  }

  private skipIntro() {
    if (this.leaving || !this.introReady) return;
    this.leaveIntro();
  }

  private handleResize(width: number, height: number) {
    if (this.leaving) return;
    if (this.camera && this.webglRenderer) {
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
      this.webglRenderer.setSize(width, height);
    }
  }

  private destroy3d() {
    this.cleanup3d?.();
    this.cleanup3d = undefined;
    if (this.webglRenderer) {
      this.webglRenderer.dispose();
      this.webglRenderer.domElement.remove();
      this.webglRenderer = undefined;
      this.game.canvas.style.visibility = 'visible';
    }
    this.skipOverlay?.remove();
    this.skipOverlay = undefined;
  }

  private drawLegacyWorld(width: number, height: number) {
    const g = this.add.graphics();
    g.fillStyle(0x070b1d, 1).fillRect(0, 0, width, height);
    g.fillStyle(0x111a42, 1).fillRect(0, height * 0.30, width, height * 0.40);
    g.fillStyle(0x0d1830, 1).fillRect(0, height * 0.70, width, height * 0.30);
    for (let i = 0; i < 64; i += 1) {
      const x = (i * 173.7) % width, y = (i * 83.9) % (height * 0.60);
      g.fillStyle(i % 7 === 0 ? 0xe2bd67 : 0xdce7ff, i % 5 === 0 ? 0.90 : 0.58);
      g.fillCircle(x, y, i % 9 === 0 ? 1.5 : i % 3 === 0 ? 1.0 : 0.65);
    }
    g.fillStyle(0x050816, 1);
    g.beginPath(); g.moveTo(0, height * 0.68); g.lineTo(width * 0.14, height * 0.61);
    g.lineTo(width * 0.28, height * 0.66); g.lineTo(width * 0.42, height * 0.57);
    g.lineTo(width * 0.56, height * 0.65); g.lineTo(width * 0.70, height * 0.56);
    g.lineTo(width * 0.86, height * 0.63); g.lineTo(width, height * 0.57);
    g.lineTo(width, height); g.lineTo(0, height); g.closePath(); g.fillPath();
    this.drawLegacyTree(width * 0.16, height * 0.29, 1);
    this.drawLegacyTree(width * 0.40, height * 0.28, 0.7);
    this.drawLegacyTree(width * 0.95, height * 0.43, 0.62);
  }

  private drawLegacyTree(x: number, y: number, scale: number) {
    const g = this.add.graphics();
    g.fillStyle(0x17213f, 1).fillRect(x - 5 * scale, y + 18 * scale, 10 * scale, 52 * scale);
    g.fillStyle(0x1f3155, 1);
    g.fillRect(x - 46 * scale, y, 92 * scale, 17 * scale);
    g.fillRect(x - 34 * scale, y - 11 * scale, 68 * scale, 16 * scale);
    g.fillRect(x - 17 * scale, y - 21 * scale, 34 * scale, 13 * scale);
    g.fillStyle(0x31546a, 1).fillRect(x - 33 * scale, y - 4 * scale, 66 * scale, 8 * scale);
  }

  private createLegacyPlayer(x: number, y: number) {
    const container = this.add.container(x, y);
    const g = this.add.graphics();
    g.fillStyle(0x11182f, 1).fillRect(-10, -22, 20, 10);
    g.fillStyle(0xe6c982, 1).fillRect(-9, -14, 18, 14);
    g.fillStyle(0x1b8f8a, 1).fillRect(-11, 0, 22, 19);
    g.fillStyle(0x55d6c2, 0.90).fillRect(-3, 2, 6, 17);
    g.fillStyle(0xe2bd67, 1).fillRect(-9, 19, 7, 13);
    g.fillStyle(0xe2bd67, 1).fillRect(2, 19, 7, 13);
    g.fillStyle(0x10172d, 1).fillRect(-12, 30, 10, 5);
    g.fillStyle(0x10172d, 1).fillRect(2, 30, 10, 5);
    g.fillStyle(0xe2bd67, 1).fillRect(10, 3, 6, 16);
    g.fillStyle(0x55d6c2, 1).fillCircle(13, 1, 5);
    container.add(g);
    return container;
  }

  private leaveIntro() {
    if (this.leaving) return;
    this.leaving = true;
    this.destroy3d();
    this.cameras.main.fadeOut(450, 22, 18, 14);
    this.time.delayedCall(450, () => {
      renderCatalog((gameId) => {
        if (gameId === 'super-hub-life') this.scene.start('SuperHubLifeScene');
        if (gameId === 'hall') this.scene.start('HallIntroScene');
        if (gameId === 'living-world') this.scene.start('LivingWorldIntroScene');
        if (gameId === 'presidents-shoes') this.scene.start('PresidentsShoesIntroScene');
        if (gameId === 'shooters-trigger') this.scene.start('ShootersTriggerIntroScene');
        if (gameId === 'wardrobe') this.scene.start('WardrobeIntroScene');
        if (gameId === 'sri-lanka-league') this.scene.start('SriLankaLeagueIntroScene');
        if (gameId === 'khoi-khoi-hunt') {
          const launch = (window as Window & { __AHG_PLAY_EXTERNAL__?: (id: 'ggl-space' | 'big-brothers-racing' | 'khoi-khoi-hunt') => void }).__AHG_PLAY_EXTERNAL__;
          launch?.(gameId);
        }
        if (gameId === 'ggl-space' || gameId === 'big-brothers-racing') {
          const launch = (window as Window & { __AHG_PLAY_EXTERNAL__?: (id: 'ggl-space' | 'big-brothers-racing') => void }).__AHG_PLAY_EXTERNAL__;
          launch?.(gameId);
        }
      });
    });
  }
}
