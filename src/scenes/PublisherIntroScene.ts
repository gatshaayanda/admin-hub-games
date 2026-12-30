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
      console.error('[PublisherIntro] Workstation intro could not initialize.', error);
      this.destroy3d();
      this.showAssetLoadFailure(this.scale.width, this.scale.height);
    });
  }

  private async startCinematic(width: number, height: number) {
    const parent = this.game.canvas.parentElement;
    if (!parent) throw new Error('Phaser canvas parent is unavailable');

    // Grab3D CC0 GLBs: a coherent, compact game-development workspace.
    // Keep these remote so the intro can use the owner's supplied downloads
    // without copying or duplicating their source files in this repository.
    const urls = {
      desk: 'https://grab3d.com/dl/office-desk/office-desk.glb',
      chair: 'https://grab3d.com/dl/office-chair/office-chair.glb',
      monitor: 'https://grab3d.com/dl/computer-monitor/computer-monitor.glb',
      pc: 'https://grab3d.com/dl/desktop-pc/desktop-pc.glb',
      keyboard: 'https://grab3d.com/dl/keyboard/keyboard.glb',
      mouse: 'https://grab3d.com/dl/computer-mouse/computer-mouse.glb',
      lamp: 'https://grab3d.com/dl/desk-lamp/desk-lamp.glb',
      shelf: 'https://grab3d.com/dl/binder-shelf/binder-shelf.glb',
      plant: 'https://grab3d.com/dl/monstera-plant/monstera-plant.glb',
    };
    const loader = new GLTFLoader();
    const loaded: Array<readonly [string, THREE.Group]> = [];
    await Promise.all(Object.entries(urls).map(async ([key, url]) => {
      try {
        const gltf = await loader.loadAsync(url);
        loaded.push([key, gltf.scene]);
      } catch (error) {
        // A single third-party asset failure must not discard the other supplied models.
        console.warn(`[PublisherIntro] Could not load workstation model: ${key}`, error);
      }
    }));
    if (this.leaving || !this.game.canvas.parentElement) return;
    if (loaded.length === 0) throw new Error('None of the workstation GLB assets could be loaded');

    const models = Object.fromEntries(loaded) as Record<string, THREE.Group>;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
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
    scene.background = new THREE.Color('#d7d8d0');
    scene.fog = new THREE.Fog('#d7d8d0', 10, 24);
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(3.1, 2.65, 5.6);
    camera.lookAt(0, 1.0, -0.05);
    this.camera = camera;

    scene.add(new THREE.HemisphereLight('#fffaf0', '#66594a', 2.0));
    const keyLight = new THREE.DirectionalLight('#fff0d9', 3.0);
    keyLight.position.set(-3.5, 7, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight('#d9e8ef', 1.15);
    fillLight.position.set(4, 3, -3);
    scene.add(fillLight);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ color: '#b7ad9c', roughness: 0.94 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.025;
    floor.receiveShadow = true;
    scene.add(floor);

    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 6),
      new THREE.MeshStandardMaterial({ color: '#d5d0c4', roughness: 1 }),
    );
    backWall.position.set(0, 3, -2.15);
    scene.add(backWall);

    const prepare = (root: THREE.Object3D) => root.traverse((node: THREE.Object3D) => {
      const mesh = node as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    const placeModel = (
      root: THREE.Object3D,
      target: { x: number; y: number; z: number },
      position: { x: number; y: number; z: number },
    ) => {
      const before = new THREE.Box3().setFromObject(root);
      const size = before.getSize(new THREE.Vector3());
      root.scale.set(
        target.x / (size.x || 1),
        target.y / (size.y || 1),
        target.z / (size.z || 1),
      );
      const fitted = new THREE.Box3().setFromObject(root);
      root.position.set(
        position.x - fitted.getCenter(new THREE.Vector3()).x,
        position.y - fitted.min.y,
        position.z - fitted.getCenter(new THREE.Vector3()).z,
      );
      prepare(root);
      scene.add(root);
    };

    // Desk and chair are fitted from their measured model bounds, not guessed
    // global scale multipliers. All other pieces are placed relative to desk height.
    if (models.desk) placeModel(models.desk, { x: 1.60, y: 0.74, z: 0.80 }, { x: 0, y: 0, z: 0 });
    if (models.chair) placeModel(models.chair, { x: 0.70, y: 1.08, z: 0.67 }, { x: 0, y: 0, z: -0.88 });
    if (models.shelf) placeModel(models.shelf, { x: 1.21, y: 1.10, z: 0.41 }, { x: -1.75, y: 0, z: -1.28 });
    if (models.plant) placeModel(models.plant, { x: 0.76, y: 1.09, z: 0.76 }, { x: 1.78, y: 0, z: -1.18 });

    // Desktop setup sits on the 0.74 m desk. Keep each object independent so
    // we can animate the monitor and light without altering the source GLBs.
    if (models.monitor) placeModel(models.monitor, { x: 0.56, y: 0.45, z: 0.17 }, { x: -0.10, y: 0.74, z: -0.20 });
    if (models.pc) placeModel(models.pc, { x: 0.20, y: 0.45, z: 0.44 }, { x: 0.60, y: 0.74, z: -0.10 });
    if (models.keyboard) placeModel(models.keyboard, { x: 0.37, y: 0.04, z: 0.21 }, { x: -0.06, y: 0.75, z: 0.23 });
    if (models.mouse) placeModel(models.mouse, { x: 0.06, y: 0.04, z: 0.12 }, { x: 0.25, y: 0.75, z: 0.23 });
    if (models.lamp) placeModel(models.lamp, { x: 0.22, y: 0.55, z: 0.60 }, { x: -0.62, y: 0.74, z: -0.12 });

    // A clean, readable portfolio display on the monitor. The three panels
    // name real playable projects rather than inventing fake game footage.
    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 1024;
    screenCanvas.height = 640;
    const ctx = screenCanvas.getContext('2d');
    if (ctx) {
      const gradient = ctx.createLinearGradient(0, 0, 1024, 640);
      gradient.addColorStop(0, '#101d25');
      gradient.addColorStop(1, '#243d3b');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 1024, 640);
      ctx.fillStyle = '#d5e3d1';
      ctx.font = '700 34px system-ui, sans-serif';
      ctx.fillText('ADMIN HUB GAMES', 58, 74);
      ctx.fillStyle = '#91b6a1';
      ctx.font = '22px system-ui, sans-serif';
      ctx.fillText('PLAYABLE IDEAS. BUILT TO WORK.', 60, 112);
      const panels = [
        { x: 58, title: 'SHOOTERS TRIGGER', sub: 'ACTION  /  MULTIPLAYER', color: '#b87548' },
        { x: 374, title: "PRESIDENT'S SHOES", sub: 'STORY  /  DECISIONS', color: '#9caa75' },
        { x: 690, title: 'HALL', sub: 'WORLD  /  EXPLORATION', color: '#608e9a' },
      ];
      for (const panel of panels) {
        ctx.fillStyle = panel.color;
        ctx.fillRect(panel.x, 174, 276, 270);
        ctx.fillStyle = 'rgba(9,18,22,.36)';
        ctx.fillRect(panel.x, 174, 276, 270);
        ctx.fillStyle = '#f7f4e9';
        ctx.font = '700 22px system-ui, sans-serif';
        ctx.fillText(panel.title, panel.x + 16, 386);
        ctx.fillStyle = '#e1e8dd';
        ctx.font = '13px system-ui, sans-serif';
        ctx.fillText(panel.sub, panel.x + 16, 416);
      }
      ctx.fillStyle = '#d5e3d1';
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText('IDEA  →  BUILD  →  TEST  →  IMPROVE', 60, 530);
    }
    const screenTexture = models.monitor ? new THREE.CanvasTexture(screenCanvas) : undefined;
    if (screenTexture) screenTexture.colorSpace = THREE.SRGBColorSpace;
    const screen = screenTexture ? new THREE.Mesh(
      new THREE.PlaneGeometry(0.43, 0.27),
      new THREE.MeshBasicMaterial({ map: screenTexture, transparent: false }),
    ) : undefined;
    if (screen) {
      screen.position.set(-0.10, 1.025, -0.105);
      screen.rotation.y = 0;
      scene.add(screen);
      screen.scale.setScalar(0.92);
      screen.visible = false;
    }


    const clock = new THREE.Clock();
    const start = performance.now();
    let revealed = false;
    let completed = false;
    const initialCamera = new THREE.Vector3(3.1, 2.65, 5.6);
    const closeCamera = new THREE.Vector3(2.25, 2.05, 4.25);
    const target = new THREE.Vector3(0, 1.0, -0.05);
    const animate = () => {
      if (!this.webglRenderer || this.leaving) return;
      const elapsed = (performance.now() - start) / 1000;
      const dt = Math.min(clock.getDelta(), 0.04);
      const approach = THREE.MathUtils.smoothstep(elapsed, 0.2, 4.8);
      camera.position.lerpVectors(initialCamera, closeCamera, approach);
      camera.lookAt(target);
      if (elapsed > 2.0) {
        if (screen) screen.visible = true;
      }
      if (elapsed > 5.8 && !revealed) {
        revealed = true;
        this.introReady = true;
        skipOverlay.style.opacity = '0.9';
        this.skipHint?.setAlpha(0.85);
        if (this.skipHint) this.tweens.add({ targets: this.skipHint, alpha: 0.35, duration: 900, yoyo: true, repeat: -1 });
        this.time.delayedCall(350, () => this.revealBrand());
      }
      if (elapsed > 6.5 && !completed) completed = true;
      renderer.render(scene, camera);
      this.frameId = requestAnimationFrame(animate);
    };
    animate();

    this.cleanup3d = () => {
      cancelAnimationFrame(this.frameId);
      screenTexture?.dispose();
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

  private showAssetLoadFailure(width: number, height: number) {
    // Never disguise a failed 3D asset load by silently replaying the retired intro.
    this.game.canvas.style.visibility = 'visible';
    this.cameras.main.setBackgroundColor('#17231f');
    this.add.text(width / 2, height * 0.34, 'ADMIN HUB GAMES', {
      fontFamily: 'system-ui, sans-serif', fontSize: '12px', fontStyle: 'bold',
      color: '#c7d99a', letterSpacing: 3, align: 'center',
    }).setOrigin(0.5).setDepth(80);
    this.add.text(width / 2, height * 0.47, 'WORKSPACE SCENE UNAVAILABLE', {
      fontFamily: 'system-ui, sans-serif', fontSize: Math.max(16, Math.min(25, width * 0.045)) + 'px',
      fontStyle: 'bold', color: '#fbf8ec', align: 'center', wordWrap: { width: width * 0.82 },
    }).setOrigin(0.5).setDepth(80);
    this.add.text(width / 2, height * 0.57, 'The 3D assets could not be reached. Please try again.', {
      fontFamily: 'system-ui, sans-serif', fontSize: '12px',
      color: '#d6e1bd', align: 'center', wordWrap: { width: width * 0.82 },
    }).setOrigin(0.5).setDepth(80);
    this.time.delayedCall(2400, () => {
      if (!this.leaving) this.showPublisherCard(this.ambientBrand!, width, height);
    });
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
    const descriptor = this.add.text(width / 2, height * 0.655, 'PLAYABLE IDEAS  ·  BUILT TO WORK', {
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
