import Phaser from 'phaser';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { adminHubAudio } from '../audio';
import { renderCatalog } from '../catalog';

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
  private loadingTitle?: Phaser.GameObjects.Text;
  private loadingDescriptor?: Phaser.GameObjects.Text;
  private loadingStatus?: Phaser.GameObjects.Text;

  constructor() { super('PublisherIntroScene'); }

  create() {
    adminHubAudio.start();
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#17231f');
    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.ambientBrand = this.add.text(width * 0.055, height * 0.07, 'ADMIN HUB GAMES', {
      fontFamily: 'system-ui, sans-serif', fontSize: '12px', fontStyle: 'bold',
      color: '#f5f1df', letterSpacing: 2.5,
    }).setDepth(30).setAlpha(0);
    this.skipHint = this.add.text(width * 0.95, height * 0.92, 'TAP TO ENTER', {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', fontStyle: 'bold',
      color: '#f5f1df', letterSpacing: 1.5,
    }).setOrigin(1, 0.5).setDepth(90).setAlpha(0);
    this.loadingTitle = this.add.text(width / 2, height * 0.46, 'ADMIN HUB GAMES', {
      fontFamily: 'system-ui, sans-serif', fontSize: Math.max(26, Math.min(54, Math.min(width, height) * 0.085)) + 'px',
      fontStyle: 'bold', color: '#fbf8ec', letterSpacing: 2, align: 'center',
    }).setOrigin(0.5).setDepth(70);
    this.loadingDescriptor = this.add.text(width / 2, height * 0.55, 'PLAYABLE IDEAS  ·  BUILT TO WORK', {
      fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: '#c7d99a',
      letterSpacing: 2, align: 'center',
    }).setOrigin(0.5).setDepth(70);
    this.loadingStatus = this.add.text(width / 2, height * 0.62, 'PREPARING THE WORKSPACE', {
      fontFamily: 'system-ui, sans-serif', fontSize: '9px', color: '#d6e1bd',
      letterSpacing: 1.5, align: 'center',
    }).setOrigin(0.5).setDepth(70);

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
      this.clearLoadingIntro();
      if (!this.leaving && this.ambientBrand) this.showPublisherCard(this.ambientBrand, this.scale.width, this.scale.height);
    });
  }

  private async startCinematic(width: number, height: number) {
    const parent = this.game.canvas.parentElement;
    if (!parent) throw new Error('Phaser canvas parent is unavailable');

    // Load the owner's downloaded CC0 models from this repository. The
    // home-office GLB is the complete room/workstation; the chair, shelf and
    // plant are separate authored assets placed into that room.
    const urls = {
      office: '/assets/intro/home-office/home-office.glb',
      chair: '/assets/intro/office-chair/office-chair.glb',
      pc: '/assets/intro/desktop-pc/desktop-pc.glb',
      mouse: '/assets/intro/computer-mouse/computer-mouse.glb',
      shelf: '/assets/intro/binder-shelf/binder-shelf.glb',
      plant: '/assets/intro/monstera-plant/monstera-plant.glb',
    };
    const loader = new GLTFLoader();
    const loaded: Array<readonly [string, THREE.Group]> = [];
    let loadTimeout: ReturnType<typeof setTimeout> | undefined;
    const loadAllModels = Promise.all(Object.entries(urls).map(async ([key, url]) => {
      try {
        const gltf = await loader.loadAsync(url);
        loaded.push([key, gltf.scene]);
      } catch (error) {
        // A single third-party asset failure must not discard the other supplied models.
        console.warn(`[PublisherIntro] Could not load supplied intro model: ${key}`, error);
      }
    }));
    try {
      await Promise.race([
        loadAllModels,
        new Promise<never>((_, reject) => {
          loadTimeout = setTimeout(() => reject(new Error('Intro environment model loading timed out')), 15000);
        }),
      ]);
    } finally {
      if (loadTimeout) clearTimeout(loadTimeout);
    }
    if (this.leaving || !this.game.canvas.parentElement) return;
    const models = Object.fromEntries(loaded) as Record<string, THREE.Group>;
    if (!models.office) {
      throw new Error('The supplied home-office environment could not be loaded');
    }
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
    this.clearLoadingIntro();

    const skipOverlay = document.createElement('div');
    skipOverlay.textContent = 'TAP TO ENTER';
    skipOverlay.style.cssText = 'position:absolute;right:5%;bottom:7%;z-index:7;color:#f5f1df;font:700 10px system-ui,sans-serif;letter-spacing:1.5px;opacity:0;pointer-events:none;text-shadow:0 1px 5px #222;';
    parent.appendChild(skipOverlay);
    this.skipOverlay = skipOverlay;
    const pointerSkip = () => this.skipIntro();
    renderer.domElement.addEventListener('pointerdown', pointerSkip);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#d7d8d0');
    scene.fog = new THREE.Fog('#d7d8d0', 12, 28);
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(3.1, 2.65, 5.6);
    camera.lookAt(0, 1.15, -0.25);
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

    // The supplied home-office model includes the room floor and walls.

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

    // Preserve the authored room proportions. The source model includes its
    // own desk, monitor, keyboard, lamps and printer; only complementary
    // standalone assets are added so no furniture is duplicated.
    placeModel(models.office, { x: 4, y: 3, z: 4 }, { x: 0, y: 0, z: 0 });
    if (models.chair) placeModel(models.chair, { x: 0.70, y: 1.08, z: 0.67 }, { x: 0.20, y: 0, z: -0.72 });
    if (models.pc) placeModel(models.pc, { x: 0.22, y: 0.43, z: 0.42 }, { x: 0.88, y: 0.96, z: -1.18 });
    if (models.mouse) placeModel(models.mouse, { x: 0.08, y: 0.045, z: 0.12 }, { x: 0.56, y: 0.96, z: -1.17 });
    if (models.shelf) placeModel(models.shelf, { x: 0.70, y: 1.10, z: 0.40 }, { x: -1.48, y: 0, z: -1.24 });
    if (models.plant) placeModel(models.plant, { x: 0.72, y: 1.05, z: 0.72 }, { x: 1.48, y: 0, z: -1.22 });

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
    const screenTexture = models.office ? new THREE.CanvasTexture(screenCanvas) : undefined;
    if (screenTexture) screenTexture.colorSpace = THREE.SRGBColorSpace;
    const screen = screenTexture ? new THREE.Mesh(
      new THREE.PlaneGeometry(0.49, 0.285),
      new THREE.MeshBasicMaterial({ map: screenTexture, transparent: false }),
    ) : undefined;
    if (screen) {
      screen.position.set(0.32, 1.225, -1.574);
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
    const target = new THREE.Vector3(0, 1.15, -0.25);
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

  private clearLoadingIntro() {
    this.loadingTitle?.destroy();
    this.loadingDescriptor?.destroy();
    this.loadingStatus?.destroy();
    this.loadingTitle = undefined;
    this.loadingDescriptor = undefined;
    this.loadingStatus = undefined;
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
