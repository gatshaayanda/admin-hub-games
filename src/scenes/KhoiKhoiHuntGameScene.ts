import Phaser from 'phaser';

type Impala = { x: number; y: number; vx: number; vy: number; alert: number; alive: boolean; graphic: Phaser.GameObjects.Graphics };
type Spear = { x: number; y: number; vx: number; vy: number; graphic: Phaser.GameObjects.Graphics };

export class KhoiKhoiHuntGameScene extends Phaser.Scene {
  private hunterX = 0;
  private hunterY = 0;
  private moveX = 0;
  private moveY = 0;
  private stamina = 100;
  private hunger = 100;
  private hunts = 0;
  private player!: Phaser.GameObjects.Graphics;
  private ground!: Phaser.GameObjects.Graphics;
  private hud!: Phaser.GameObjects.Text;
  private message!: Phaser.GameObjects.Text;
  private throwButton!: Phaser.GameObjects.Text;
  private impalas: Impala[] = [];
  private spears: Spear[] = [];
  private trackDots: Phaser.GameObjects.Arc[] = [];
  private lastTrack = 0;
  private worldWidth = 1800;
  private worldHeight = 1100;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private spaceHeld = false;
  private joystickBase!: Phaser.GameObjects.Graphics;
  private joystickKnob!: Phaser.GameObjects.Graphics;
  private joystickPointerId: number | null = null;
  private joystickX = 0;
  private joystickY = 0;
  private aimBase!: Phaser.GameObjects.Graphics;
  private aimKnob!: Phaser.GameObjects.Graphics;
  private aimPointerId: number | null = null;
  private aimX = 0;
  private aimY = 0;
  private aimCenterX = 0;
  private aimCenterY = 0;
  private aimRadius = 42;
  private joystickCenterX = 82;
  private joystickCenterY = 0;
  private joystickRadius = 42;

  constructor() { super('KhoiKhoiHuntGameScene'); }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#c9b176');
    this.ground = this.add.graphics();
    this.drawGrassland();
    this.hunterX = this.worldWidth * 0.48;
    this.hunterY = this.worldHeight * 0.72;
    this.player = this.add.graphics().setDepth(20);
    this.drawHunter();
    this.spawnImpalas();
    this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    this.cameras.main.setZoom(Math.min(1.15, Math.max(0.72, width / 900)));
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE') as Record<string, Phaser.Input.Keyboard.Key>;
    this.hud = this.add.text(16, 14, '', { fontFamily: 'monospace', fontSize: '14px',
      color: '#fff6dc', backgroundColor: '#202719cc', padding: { x: 10, y: 8 }, lineSpacing: 5 })
      .setScrollFactor(0).setDepth(100);
    this.message = this.add.text(width / 2, height * 0.17, 'TRACK THE HERD · KEEP DOWNWIND', {
      fontFamily: 'monospace', fontSize: '16px', color: '#fff6dc',
      backgroundColor: '#202719cc', padding: { x: 12, y: 8 }, align: 'center',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(100);
    this.throwButton = this.add.text(width - 18, height - 22, 'THROW SPEAR', {
      fontFamily: 'monospace', fontSize: '15px', color: '#fff6dc', backgroundColor: '#4c3822',
      padding: { x: 16, y: 13 }, fontStyle: 'bold',
    }).setOrigin(1, 1).setScrollFactor(0).setDepth(100).setInteractive({ useHandCursor: true });
    this.throwButton.on('pointerdown', () => this.throwSpear());

    // Mobile twin-axis virtual joystick, fixed to the lower-left of the screen.
    this.joystickCenterY = height - 88;
    this.aimCenterX = width - 100;
    this.aimCenterY = height - 190;
    this.aimBase = this.add.graphics().setScrollFactor(0).setDepth(110);
    this.aimKnob = this.add.graphics().setScrollFactor(0).setDepth(111);
    this.drawAimJoystick();
    this.joystickBase = this.add.graphics().setScrollFactor(0).setDepth(110);
    this.joystickKnob = this.add.graphics().setScrollFactor(0).setDepth(111);
    this.drawJoystick();
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const jx = pointer.x - this.joystickCenterX;
      const jy = pointer.y - this.joystickCenterY;
      if (Math.hypot(pointer.x - this.aimCenterX, pointer.y - this.aimCenterY) <= this.aimRadius + 22) {
        this.aimPointerId = pointer.id;
        this.updateAimJoystick(pointer);
        return;
      }
      if (Math.hypot(jx, jy) <= this.joystickRadius + 22) {
        this.joystickPointerId = pointer.id;
        this.moveX = 0;
        this.moveY = 0;
        this.updateJoystick(pointer);
        return;
      }
      if (pointer.x < width - 170 || pointer.y < height - 100) {
        const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        this.moveX = world.x;
        this.moveY = world.y;
      }
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.joystickPointerId === pointer.id && pointer.isDown) this.updateJoystick(pointer);
      if (this.aimPointerId === pointer.id && pointer.isDown) this.updateAimJoystick(pointer);
    });
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.aimPointerId === pointer.id) {
        this.aimPointerId = null;
        this.aimX = 0;
        this.aimY = 0;
        this.drawAimJoystick();
      }
      if (this.joystickPointerId === pointer.id) {
        this.joystickPointerId = null;
        this.joystickX = 0;
        this.joystickY = 0;
        this.drawJoystick();
      }
    });
    this.scale.on(Phaser.Scale.Events.RESIZE, this.resizeHud, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, this.resizeHud, this));
  }

  private drawGrassland() {
    const g = this.ground;
    g.clear();
    g.fillStyle(0xc9b176, 1).fillRect(0, 0, this.worldWidth, this.worldHeight);
    g.fillStyle(0xb79d62, 0.8);
    for (let i = 0; i < 70; i++) {
      const x = (i * 173 + 41) % this.worldWidth;
      const y = (i * 127 + 29) % this.worldHeight;
      g.fillEllipse(x, y, 100 + (i % 5) * 22, 24 + (i % 3) * 8);
    }
    g.fillStyle(0x8d8050, 0.9);
    for (let i = 0; i < 24; i++) {
      const x = (i * 211 + 90) % this.worldWidth;
      const y = (i * 181 + 60) % this.worldHeight;
      g.fillTriangle(x - 30, y + 12, x, y - 55 - (i % 4) * 8, x + 30, y + 12);
      g.fillRect(x - 4, y + 8, 8, 24);
    }
    g.lineStyle(2, 0x9c884f, 0.28);
    for (let i = 0; i < 180; i++) {
      const x = (i * 97 + 10) % this.worldWidth;
      const y = (i * 71 + 15) % this.worldHeight;
      g.lineBetween(x, y, x + (i % 2 ? 3 : -3), y - 8 - (i % 7));
    }
  }

  private spawnImpalas() {
    for (let i = 0; i < 6; i++) {
      const x = this.worldWidth * 0.62 + (i % 3) * 70;
      const y = this.worldHeight * 0.58 + Math.floor(i / 3) * 70;
      const graphic = this.add.graphics().setDepth(12);
      const impala: Impala = { x, y, vx: 0, vy: 0, alert: 0, alive: true, graphic };
      this.drawImpala(impala);
      this.impalas.push(impala);
    }
  }

  private drawImpala(animal: Impala) {
    const g = animal.graphic;
    g.clear();
    if (!animal.alive) {
      g.fillStyle(0x55452b, 0.5).fillEllipse(0, 0, 34, 12);
      g.setPosition(animal.x, animal.y);
      return;
    }
    g.fillStyle(0x5a4026, 0.24).fillEllipse(0, 13, 34, 10);
    g.fillStyle(0x9b6b3c, 1).fillEllipse(0, 0, 32, 18);
    g.fillStyle(0xf0dfb4, 1).fillEllipse(1, 4, 20, 7);
    g.fillStyle(0x8d5e35, 1).fillEllipse(14, -5, 12, 10);
    g.fillStyle(0x7c512e, 1).fillTriangle(12, -8, 10, -20, 14, -10);
    g.fillTriangle(17, -8, 20, -22, 18, -10);
    g.fillStyle(0x33291c, 1).fillCircle(17, -6, 1.5);
    g.fillStyle(0x4b3823, 1).fillRect(-11, 6, 3, 13).fillRect(5, 6, 3, 13);
    g.fillStyle(0x5a4026, 1).fillTriangle(-15, -2, -24, -9, -13, 2);
    g.setPosition(animal.x, animal.y);
  }

  private drawHunter() {
    const g = this.player;
    g.clear();
    g.fillStyle(0x4b3824, 0.28).fillEllipse(0, 13, 28, 10);
    g.fillStyle(0x4c4c2c, 1).fillEllipse(0, 0, 22, 24);
    g.fillStyle(0x9a7048, 1).fillCircle(0, -13, 8);
    g.fillStyle(0x29251c, 1).fillRect(-7, -20, 14, 4);
    g.lineStyle(3, 0x4b2f19, 1).lineBetween(8, -1, 25, -20);
    g.fillStyle(0xd8c49a, 1).fillTriangle(22, -24, 28, -20, 23, -16);
    g.setPosition(this.hunterX, this.hunterY);
  }

  private throwSpear() {
    if (this.stamina < 12) { this.message.setText('TOO TIRED · REST A MOMENT'); return; }
    this.stamina = Math.max(0, this.stamina - 12);
    const target = this.impalas.filter(a => a.alive).sort((a, b) =>
      Phaser.Math.Distance.Between(this.hunterX, this.hunterY, a.x, a.y) -
      Phaser.Math.Distance.Between(this.hunterX, this.hunterY, b.x, b.y))[0];
    const angle = Math.hypot(this.aimX, this.aimY) > 0.18 ? Math.atan2(this.aimY, this.aimX) : (target ? Phaser.Math.Angle.Between(this.hunterX, this.hunterY, target.x, target.y) : -Math.PI / 4);
    const graphic = this.add.graphics().setDepth(22);
    const spear: Spear = { x: this.hunterX, y: this.hunterY - 5, vx: Math.cos(angle) * 540,
      vy: Math.sin(angle) * 540, graphic };
    this.drawSpear(spear);
    this.spears.push(spear);
    this.message.setText('SPEAR RELEASED · WATCH ITS FLIGHT');
  }

  private drawSpear(spear: Spear) {
    spear.graphic.clear();
    spear.graphic.lineStyle(4, 0x4a2d17, 1).lineBetween(-18, 0, 18, 0);
    spear.graphic.fillStyle(0xd9d0b6, 1).fillTriangle(18, 0, 9, -4, 9, 4);
    spear.graphic.setPosition(spear.x, spear.y);
    spear.graphic.setRotation(Math.atan2(spear.vy, spear.vx));
  }

  private updateJoystick(pointer: Phaser.Input.Pointer) {
    const dx = pointer.x - this.joystickCenterX;
    const dy = pointer.y - this.joystickCenterY;
    const distance = Math.hypot(dx, dy);
    const scale = distance > this.joystickRadius ? this.joystickRadius / distance : 1;
    this.joystickX = (dx * scale) / this.joystickRadius;
    this.joystickY = (dy * scale) / this.joystickRadius;
    this.drawJoystick();
  }

  private updateAimJoystick(pointer: Phaser.Input.Pointer) {
    const dx = pointer.x - this.aimCenterX;
    const dy = pointer.y - this.aimCenterY;
    const distance = Math.hypot(dx, dy);
    const scale = distance > this.aimRadius ? this.aimRadius / distance : 1;
    this.aimX = (dx * scale) / this.aimRadius;
    this.aimY = (dy * scale) / this.aimRadius;
    this.drawAimJoystick();
  }

  private drawAimJoystick() {
    if (!this.aimBase || !this.aimKnob) return;
    this.aimBase.clear();
    this.aimBase.fillStyle(0x202719, 0.58).fillCircle(this.aimCenterX, this.aimCenterY, this.aimRadius + 17);
    this.aimBase.lineStyle(3, 0xfff6dc, 0.72).strokeCircle(this.aimCenterX, this.aimCenterY, this.aimRadius + 17);
    this.aimBase.fillStyle(0xfff6dc, 0.16).fillCircle(this.aimCenterX, this.aimCenterY, this.aimRadius);
    this.aimKnob.clear();
    this.aimKnob.fillStyle(0xc98d58, 0.94).fillCircle(this.aimCenterX + this.aimX * this.aimRadius, this.aimCenterY + this.aimY * this.aimRadius, 20);
    this.aimKnob.lineStyle(2, 0x4b3824, 0.9).strokeCircle(this.aimCenterX + this.aimX * this.aimRadius, this.aimCenterY + this.aimY * this.aimRadius, 20);
  }

  private drawJoystick() {
    if (!this.joystickBase || !this.joystickKnob) return;
    this.joystickBase.clear();
    this.joystickBase.fillStyle(0x202719, 0.58).fillCircle(this.joystickCenterX, this.joystickCenterY, this.joystickRadius + 17);
    this.joystickBase.lineStyle(3, 0xfff6dc, 0.72).strokeCircle(this.joystickCenterX, this.joystickCenterY, this.joystickRadius + 17);
    this.joystickBase.fillStyle(0xfff6dc, 0.16).fillCircle(this.joystickCenterX, this.joystickCenterY, this.joystickRadius);
    this.joystickKnob.clear();
    this.joystickKnob.fillStyle(0xd8c49a, 0.94).fillCircle(
      this.joystickCenterX + this.joystickX * this.joystickRadius,
      this.joystickCenterY + this.joystickY * this.joystickRadius,
      20,
    );
    this.joystickKnob.lineStyle(2, 0x4b3824, 0.9).strokeCircle(
      this.joystickCenterX + this.joystickX * this.joystickRadius,
      this.joystickCenterY + this.joystickY * this.joystickRadius,
      20,
    );
  }

  private resizeHud(width: number, height: number) {
    this.throwButton.setPosition(width - 18, height - 22);
    this.message.setPosition(width / 2, height * 0.17);
    this.joystickCenterY = height - 88;
    this.aimCenterX = width - 100;
    this.aimCenterY = height - 190;
    this.drawJoystick();
    this.drawAimJoystick();
  }

  update(time: number, delta: number) {
    const dt = Math.min(delta / 1000, 0.05);
    let dx = this.joystickX, dy = this.joystickY;
    if (this.keys?.W.isDown || this.keys?.UP.isDown) dy -= 1;
    if (this.keys?.S.isDown || this.keys?.DOWN.isDown) dy += 1;
    if (this.keys?.A.isDown || this.keys?.LEFT.isDown) dx -= 1;
    if (this.keys?.D.isDown || this.keys?.RIGHT.isDown) dx += 1;
    if (this.keys?.SPACE.isDown && !this.spaceHeld) this.throwSpear();
    this.spaceHeld = !!this.keys?.SPACE.isDown;
    if (dx || dy) {
      const len = Math.hypot(dx, dy) || 1;
      this.hunterX += dx / len * 210 * dt;
      this.hunterY += dy / len * 210 * dt;
    } else if (this.moveX || this.moveY) {
      const vx = this.moveX - this.hunterX, vy = this.moveY - this.hunterY;
      const distance = Math.hypot(vx, vy);
      if (distance > 8) {
        this.hunterX += vx / distance * 180 * dt;
        this.hunterY += vy / distance * 180 * dt;
      } else { this.moveX = 0; this.moveY = 0; }
    }
    this.hunterX = Phaser.Math.Clamp(this.hunterX, 30, this.worldWidth - 30);
    this.hunterY = Phaser.Math.Clamp(this.hunterY, 30, this.worldHeight - 30);
    this.drawHunter();

    for (const animal of this.impalas) {
      if (!animal.alive) continue;
      const distance = Phaser.Math.Distance.Between(this.hunterX, this.hunterY, animal.x, animal.y);
      if (distance < 230) animal.alert = Math.min(1, animal.alert + dt * (distance < 120 ? 2.5 : 0.8));
      else animal.alert = Math.max(0, animal.alert - dt * 0.25);
      if (animal.alert > 0.2) {
        const angle = Phaser.Math.Angle.Between(this.hunterX, this.hunterY, animal.x, animal.y);
        animal.vx = Math.cos(angle) * (150 + animal.alert * 160);
        animal.vy = Math.sin(angle) * (150 + animal.alert * 160);
      } else {
        animal.vx *= 0.94; animal.vy *= 0.94;
      }
      animal.x = Phaser.Math.Clamp(animal.x + animal.vx * dt, 35, this.worldWidth - 35);
      animal.y = Phaser.Math.Clamp(animal.y + animal.vy * dt, 35, this.worldHeight - 35);
      this.drawImpala(animal);
    }

    for (const spear of [...this.spears]) {
      spear.x += spear.vx * dt; spear.y += spear.vy * dt;
      this.drawSpear(spear);
      const hit = this.impalas.find(a => a.alive && Phaser.Math.Distance.Between(spear.x, spear.y, a.x, a.y) < 19);
      if (hit) {
        hit.alive = false; this.drawImpala(hit); this.hunts += 1;
        this.message.setText(this.impalas.some(a => a.alive) ? 'HUNT COMPLETE · '+this.hunts+' IMPALA · RECOVER YOUR SPEAR' : 'HERD CLEARED · HUNT COMPLETE · '+this.hunts+' IMPALA');
        spear.graphic.destroy(); this.spears = this.spears.filter(s => s !== spear);
      } else if (spear.x < 0 || spear.y < 0 || spear.x > this.worldWidth || spear.y > this.worldHeight) {
        spear.graphic.destroy(); this.spears = this.spears.filter(s => s !== spear);
        this.message.setText('THE SPEAR MISSED · TRACK THE HERD AGAIN');
      }
    }

    this.stamina = Math.min(100, this.stamina + dt * 3.2);
    this.hunger = Math.max(0, this.hunger - dt * 0.12);
    if (time - this.lastTrack > 1300) {
      this.lastTrack = time;
      for (const animal of this.impalas.filter(a => a.alive)) {
        const leftPrint = this.add.circle(animal.x - 7, animal.y + 12, 2.5, 0x65502d, 0.48).setDepth(5);
        const rightPrint = this.add.circle(animal.x + 7, animal.y + 12, 2.5, 0x65502d, 0.48).setDepth(5);
        this.trackDots.push(leftPrint, rightPrint);
      }
      while (this.trackDots.length > 60) this.trackDots.shift()?.destroy();
    }
    const remaining = this.impalas.filter(a => a.alive).length;
    this.hud.setText('IMPALA HUNT  ·  TTT GRASSLAND\nSTAMINA  '+Math.round(this.stamina)+'%   FOOD  '+Math.round(this.hunger)+'%\nHUNTS  '+this.hunts+'   HERD  '+remaining+' REMAINING');
  }
}
