import Phaser from 'phaser';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { adminHubAudio } from '../audio';
import { renderCatalog } from '../catalog';

const MODEL_URLS = {
  car: 'https://www.dropbox.com/scl/fi/3kz29kzafb8qw6zdy30z1/1950s-roadster.glb?rlkey=pypdjpgxkmcs0z5okhfy9lrhi&raw=1',
  character: 'https://www.dropbox.com/scl/fi/pmo4alm6x4q26xyni6tqg/guitarist.glb?rlkey=hvc3t0rnd483v7xioqkml7pkg&raw=1',
  house: 'https://www.dropbox.com/scl/fi/mnuujtb4c358d5je6wj7z/modern-house.glb?rlkey=psqvq40kh3c73ukmwjz6q20rq&raw=1',
  tree: 'https://www.dropbox.com/scl/fi/742kq46rq8clx2l0f0f7b/baobab-tree.glb?rlkey=4rvet3ypl108i3g20kochw4ay&raw=1',
};

export class PublisherIntroScene extends Phaser.Scene {
  private leaving = false;
  private introReady = false;
  private webglRenderer?: THREE.WebGLRenderer;
  private world?: THREE.Scene;
  private camera?: THREE.PerspectiveCamera;
  private frameId = 0;
  private cleanup3d?: () => void;
  private skipHint?: Phaser.GameObjects.Text;
  private ambientBrand?: Phaser.GameObjects.Text;
  private skipOverlay?: HTMLDivElement;

  constructor() {
    super('PublisherIntroScene');
  }

  create() {
    adminHubAudio.start();
    this.cameras.main.setBackgroundColor('#101711');
    const { width, height } = this.scale;
    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);

    this.ambientBrand = this.add.text(width * 0.055, height * 0.07, 'ADMIN HUB GAMES', {
      fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold',
      color: '#f3e8ce', letterSpacing: 2.5,
    }).setDepth(30).setAlpha(0);

    this.skipHint = this.add.text(width * 0.95, height * 0.92, 'TAP TO ENTER', {
      fontFamily: 'monospace', fontSize: '10px', fontStyle: 'bold',
      color: '#f3e8ce', letterSpacing: 1.5,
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
      console.error('[PublisherIntro] 3D intro failed; using fallback scene.', error);
      this.destroy3d();
      this.showFallback(width, height);
    });
  }

  private async startCinematic(width: number, height: number) {
    const parent = this.game.canvas.parentElement;
    if (!parent) throw new Error('Phaser canvas parent is unavailable');

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:5;display:block;opacity:1;transition:opacity 900ms ease;';
    parent.style.position = 'relative';
    parent.appendChild(renderer.domElement);
    const skipOverlay = document.createElement('div');
    skipOverlay.textContent = 'TAP TO ENTER';
    skipOverlay.style.cssText = 'position:absolute;right:5%;bottom:7%;z-index:7;color:#f3e8ce;font:700 10px monospace;letter-spacing:1.5px;opacity:0;pointer-events:none;transition:opacity 300ms ease;text-shadow:0 1px 5px #222;';
    parent.appendChild(skipOverlay);
    this.skipOverlay = skipOverlay;
    const pointerSkip = () => this.skipIntro();
    renderer.domElement.addEventListener('pointerdown', pointerSkip);
    this.game.canvas.style.visibility = 'hidden';
    this.webglRenderer = renderer;

    const world = new THREE.Scene();
    world.background = new THREE.Color('#d4a36e');
    world.fog = new THREE.Fog('#d4a36e', 24, 95);
    this.world = world;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 180);
    camera.position.set(-10, 6.2, 13);
    camera.lookAt(0, 1.2, 0);
    this.camera = camera;

    world.add(new THREE.HemisphereLight(0xffe7c5, 0x33412d, 2.0));
    const sun = new THREE.DirectionalLight(0xffd29a, 3.2);
    sun.position.set(-8, 13, 7);
    sun.castShadow = true;
    world.add(sun);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180),
      new THREE.MeshStandardMaterial({ color: '#77734b', roughness: 1 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.04;
    ground.receiveShadow = true;
    world.add(ground);

    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(100, 12),
      new THREE.MeshStandardMaterial({ color: '#393a34', roughness: 0.95 }),
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.005, 2.5);
    world.add(road);
    const roadLine = new THREE.Mesh(
      new THREE.PlaneGeometry(100, 0.12),
      new THREE.MeshBasicMaterial({ color: '#d6bd83' }),
    );
    roadLine.rotation.x = -Math.PI / 2;
    roadLine.position.set(0, 0.012, 2.5);
    world.add(roadLine);

    // Warm Botswana-inspired open landscape: low horizon, distant ridges and a
    // single destination house. The provided GLBs replace these simple fallbacks
    // as soon as Dropbox serves the model files to the browser.
    const ridgeMaterial = new THREE.MeshStandardMaterial({ color: '#77704e', roughness: 1 });
    for (let i = 0; i < 7; i += 1) {
      const ridge = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10), ridgeMaterial);
      ridge.scale.set(9 + (i % 3) * 3, 1.7 + (i % 2), 3.5);
      ridge.position.set(-27 + i * 9, -0.2, -31 - (i % 3) * 5);
      world.add(ridge);
    }

    const car = this.makeCarFallback();
    car.position.set(-18, 0, 2.5);
    world.add(car);

    const house = this.makeHouseFallback();
    house.position.set(10, 0, -12);
    world.add(house);

    const tree = this.makeBaobabFallback();
    tree.position.set(-9, 0, -10);
    world.add(tree);

    const character = this.makeCharacterFallback();
    character.visible = false;
    world.add(character);

    const loader = new GLTFLoader();
    const loadModel = async (url: string) => {
      const gltf = await loader.loadAsync(url);
      const model = gltf.scene;
      model.traverse((node: any) => {
        if ((node as THREE.Mesh).isMesh) {
          const mesh = node as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
        }
      });
      return { model, animations: gltf.animations };
    };
    const fit = (object: THREE.Object3D, maxSize: number) => {
      const box = new THREE.Box3().setFromObject(object);
      const size = box.getSize(new THREE.Vector3());
      const largest = Math.max(size.x, size.y, size.z) || 1;
      object.scale.multiplyScalar(maxSize / largest);
      const fitted = new THREE.Box3().setFromObject(object);
      object.position.y -= fitted.min.y;
    };

    // Keep cinematic startup resilient: each supplied model is independent.
    const [carAsset, houseAsset, treeAsset] = await Promise.all([
      loadModel(MODEL_URLS.car).catch((e) => { console.warn('Roadster GLB unavailable', e); return null; }),
      loadModel(MODEL_URLS.house).catch((e) => { console.warn('House GLB unavailable', e); return null; }),
      loadModel(MODEL_URLS.tree).catch((e) => { console.warn('Baobab GLB unavailable', e); return null; }),
    ]);

    if (this.leaving || !this.webglRenderer) return;
    if (carAsset) {
      world.remove(car);
      fit(carAsset.model, 4.8);
      carAsset.model.rotation.y = Math.PI / 2;
      carAsset.model.position.set(0, 0, 2.5);
      world.add(carAsset.model);
      car.position.copy(carAsset.model.position);
      car.visible = false;
    }
    if (houseAsset) {
      world.remove(house);
      fit(houseAsset.model, 9);
      houseAsset.model.position.set(10, 0, -12);
      world.add(houseAsset.model);
    }
    if (treeAsset) {
      world.remove(tree);
      fit(treeAsset.model, 7);
      treeAsset.model.position.set(-9, 0, -10);
      world.add(treeAsset.model);
    }

    let personMixer: THREE.AnimationMixer | null = null;
    loadModel(MODEL_URLS.character).then((personAsset) => {
      if (this.leaving || !this.webglRenderer) return;
      fit(personAsset.model, 1.8);
      personAsset.model.rotation.y = Math.PI;
      character.clear();
      character.add(personAsset.model);
      if (personAsset.animations.length) {
        personMixer = new THREE.AnimationMixer(personAsset.model);
        if (character.visible) personMixer.clipAction(personAsset.animations[0]).play();
      }
    }).catch((error) => console.warn('Guitarist GLB unavailable; using the lightweight character fallback.', error));

    const carRoot = carAsset?.model ?? car;
    const clock = new THREE.Clock();
    const start = performance.now();
    let finished = false;
    const animate = () => {
      if (!this.webglRenderer || !this.world || !this.camera) return;
      const elapsed = (performance.now() - start) / 1000;
      const dt = Math.min(clock.getDelta(), 0.05);
      if (personMixer) personMixer.update(dt);

      if (elapsed < 4.3) {
        const t = Math.min(1, elapsed / 4.3);
        carRoot.position.x = THREE.MathUtils.lerp(-18, 0, t * t * (3 - 2 * t));
        carRoot.position.z = 2.5;
        carRoot.rotation.y = Math.PI / 2;
      } else if (elapsed < 5.5) {
        if (!character.visible) {
          character.visible = true;
          character.position.set(0.4, 0, 3.5);
          // The supplied character may still be loading; it joins the scene as soon as ready.
        }
        const exitProgress = THREE.MathUtils.clamp((elapsed - 4.3) / 1.2, 0, 1);
        character.position.x = 0.4 + Math.sin(exitProgress * Math.PI) * 0.25;
        character.position.z = THREE.MathUtils.lerp(3.5, 4.8, exitProgress);
      } else {
        character.position.z = 4.8;
        if (!finished) {
          finished = true;
          this.introReady = true;
          if (this.skipOverlay) this.skipOverlay.style.opacity = '0.9';
          this.skipHint?.setAlpha(0.85);
          if (this.skipHint) this.tweens.add({ targets: this.skipHint, alpha: 0.35, duration: 900, yoyo: true, repeat: -1 });
          this.time.delayedCall(1000, () => this.revealBrand());
        }
        const reveal = THREE.MathUtils.clamp((elapsed - 5.5) / 3.6, 0, 1);
        camera.position.x = THREE.MathUtils.lerp(-10, 4.5, reveal);
        camera.position.y = THREE.MathUtils.lerp(6.2, 4.8, reveal);
        camera.position.z = THREE.MathUtils.lerp(13, 18, reveal);
        camera.lookAt(1, 1.2, -5);
      }
      // Subtle wheel/arrival suspension movement without turning the intro into gameplay.
      if (elapsed < 4.3) carRoot.position.y = Math.abs(Math.sin(elapsed * 8)) * 0.025;
      renderer.render(world, camera);
      this.frameId = requestAnimationFrame(animate);
    };
    animate();

    this.cleanup3d = () => {
      cancelAnimationFrame(this.frameId);
      personMixer?.stopAllAction();
      renderer.domElement.removeEventListener('pointerdown', pointerSkip);
      renderer.dispose();
      renderer.domElement.remove();
      skipOverlay.remove();
      this.skipOverlay = undefined;
      this.webglRenderer = undefined;
      this.world = undefined;
      this.camera = undefined;
      this.game.canvas.style.visibility = 'visible';
    };
  }

  private makeCarFallback() {
    const group = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: '#b44e2d', metalness: 0.55, roughness: 0.3 });
    const dark = new THREE.MeshStandardMaterial({ color: '#202426', roughness: 0.7 });
    const glass = new THREE.MeshStandardMaterial({ color: '#b9d0d0', metalness: 0.3, roughness: 0.18 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.72, 1.9), paint);
    body.position.y = 0.78;
    group.add(body);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.38, 1.82), paint);
    hood.position.set(1.45, 1.16, 0);
    group.add(hood);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.8, 1.55), paint);
    cabin.position.set(-0.45, 1.42, 0);
    group.add(cabin);
    const windscreen = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.54, 1.48), glass);
    windscreen.position.set(0.05, 1.43, 0);
    group.add(windscreen);
    for (const x of [-1.45, 1.45]) for (const z of [-0.98, 0.98]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.22, 20), dark);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0.5, z);
      group.add(wheel);
    }
    return group;
  }

  private makeHouseFallback() {
    const group = new THREE.Group();
    const walls = new THREE.MeshStandardMaterial({ color: '#d8c8a5', roughness: 0.9 });
    const roof = new THREE.MeshStandardMaterial({ color: '#51483c', roughness: 0.95 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(7, 3.2, 5), walls);
    base.position.y = 1.6;
    group.add(base);
    const top = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.3, 4), roof);
    top.rotation.y = Math.PI / 4;
    top.position.y = 4.25;
    group.add(top);
    return group;
  }

  private makeBaobabFallback() {
    const group = new THREE.Group();
    const bark = new THREE.MeshStandardMaterial({ color: '#64523b', roughness: 1 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.25, 5.8, 12), bark);
    trunk.position.y = 2.9;
    group.add(trunk);
    for (let i = 0; i < 6; i += 1) {
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 2.2, 8), bark);
      branch.position.set(Math.cos(i) * 1.1, 5.1, Math.sin(i) * 0.8);
      branch.rotation.z = Math.cos(i) * 0.65;
      branch.rotation.x = Math.sin(i) * 0.45;
      group.add(branch);
    }
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(2.1, 14, 10),
      new THREE.MeshStandardMaterial({ color: '#66714a', roughness: 1 }),
    );
    crown.scale.set(1.5, 0.55, 1.2);
    crown.position.y = 6.2;
    group.add(crown);
    return group;
  }

  private makeCharacterFallback() {
    const group = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({ color: '#9b694c', roughness: 0.85 });
    const clothes = new THREE.MeshStandardMaterial({ color: '#283c35', roughness: 0.9 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), skin);
    head.position.y = 1.55;
    group.add(head);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.65, 5, 10), clothes);
    torso.position.y = 0.95;
    group.add(torso);
    for (const x of [-0.13, 0.13]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.7, 8), clothes);
      leg.position.set(x, 0.35, 0);
      group.add(leg);
    }
    return group;
  }

  private showFallback(width: number, height: number) {
    this.game.canvas.style.visibility = 'visible';
    this.drawWorld(width, height);
    const car = this.add.rectangle(-80, height * 0.72, 150, 48, 0xa94d2d).setDepth(20);
    const roof = this.add.rectangle(-80, height * 0.685, 70, 30, 0x283b3c).setDepth(21);
    this.tweens.add({
      targets: [car, roof], x: width * 0.48, duration: 2800, ease: 'Sine.easeInOut',
      onComplete: () => {
        this.introReady = true;
        this.skipHint?.setAlpha(0.85);
        this.time.delayedCall(700, () => this.revealBrand());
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
    const veil = this.add.rectangle(width / 2, height / 2, width, height, 0x101711, 0.48).setDepth(80).setAlpha(0);
    const panelWidth = Math.min(width * 0.84, 760);
    const panelHeight = Math.min(height * 0.38, 220);
    const panel = this.add.rectangle(width / 2, height * 0.49, panelWidth, panelHeight, 0x17231b, 0.94)
      .setStrokeStyle(Math.max(2, Math.min(width, height) * 0.004), 0xc5a36a, 0.95)
      .setDepth(81).setAlpha(0).setScale(0.94);
    const titleSize = Math.max(30, Math.min(62, Math.min(width, height) * 0.10));
    const title = this.add.text(width / 2, height * 0.455, 'ADMIN HUB GAMES', {
      fontFamily: 'monospace', fontSize: `${titleSize}px`, fontStyle: 'bold',
      color: '#f7f1e5', letterSpacing: Math.max(2, Math.round(titleSize * 0.06)), align: 'center',
    }).setOrigin(0.5).setDepth(82).setAlpha(0).setScale(0.96);
    const presents = this.add.text(width / 2, height * 0.575, 'presents', {
      fontFamily: 'sans-serif', fontSize: `${Math.max(15, Math.min(25, Math.min(width, height) * 0.04))}px`,
      color: '#e6c58b', fontStyle: 'italic', align: 'center',
    }).setOrigin(0.5).setDepth(82).setAlpha(0);
    const descriptor = this.add.text(width / 2, height * 0.635, 'BUILD  ·  PLAY  ·  RETURN', {
      fontFamily: 'monospace', fontSize: '11px', color: '#d4c9ae', letterSpacing: 2, align: 'center',
    }).setOrigin(0.5).setDepth(82).setAlpha(0);
    this.tweens.add({ targets: [veil, panel, title, presents, descriptor], alpha: 1, duration: 850, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: [panel, title], scale: 1, duration: 850, ease: 'Sine.easeOut' });
    this.time.delayedCall(2500, () => {
      this.tweens.add({
        targets: [veil, panel, title, presents, descriptor], alpha: 0, duration: 900, ease: 'Sine.easeInOut',
        onComplete: () => {
          veil.destroy(); panel.destroy(); title.destroy(); presents.destroy(); descriptor.destroy();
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
  }

  private drawWorld(width: number, height: number) {
    const g = this.add.graphics();
    g.fillStyle(0x8e815c, 1).fillRect(0, 0, width, height);
    g.fillStyle(0xc58f5b, 1).fillRect(0, 0, width, height * 0.52);
    g.fillStyle(0x4e573b, 1).fillRect(0, height * 0.58, width, height * 0.42);
    g.fillStyle(0x343a32, 1).fillRect(width * 0.38, height * 0.55, width * 0.24, height * 0.45);
    this.drawTree(width * 0.18, height * 0.48, 1);
    this.drawTree(width * 0.83, height * 0.43, 0.72);
  }

  private drawTree(x: number, y: number, scale: number) {
    const g = this.add.graphics();
    g.fillStyle(0x514531, 1).fillRect(x - 7 * scale, y, 14 * scale, 65 * scale);
    g.fillStyle(0x4d603d, 1).fillEllipse(x, y - 8 * scale, 105 * scale, 38 * scale);
    g.fillStyle(0x637449, 1).fillEllipse(x - 18 * scale, y - 20 * scale, 60 * scale, 24 * scale);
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
