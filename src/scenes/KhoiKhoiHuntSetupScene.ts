import Phaser from 'phaser';

export class KhoiKhoiHuntSetupScene extends Phaser.Scene {
  constructor() { super('KhoiKhoiHuntSetupScene'); }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#252b1c');
    this.add.text(width / 2, height * 0.16, 'YOUR FIRST TRACK', {
      fontFamily: 'monospace', fontSize: '22px', color: '#e6d4a3', fontStyle: 'bold',
      letterSpacing: 2,
    }).setOrigin(0.5);
    this.add.text(width / 2, height * 0.38,
      'Find the impala herd across the open grassland.\nStay steady, follow the tracks, and manage your stamina.',
      { fontFamily: 'sans-serif', fontSize: Math.max(15, Math.min(22, width * 0.03)) + 'px',
        color: '#f4f0e5', align: 'center', lineSpacing: 9, wordWrap: { width: width * 0.82 } }
    ).setOrigin(0.5);
    this.add.text(width / 2, height * 0.61,
      'MOVE  LEFT STICK / WASD / ARROWS\nAIM  RIGHT STICK · THROW  SPACE / BUTTON\nTRACKS  LOOK FOR FRESH HOOFPRINTS',
      { fontFamily: 'monospace', fontSize: Math.max(12, Math.min(17, width * 0.023)) + 'px',
        color: '#d7c58f', align: 'center', lineSpacing: 10 }
    ).setOrigin(0.5);
    const start = this.add.text(width / 2, height * 0.83, 'START THE HUNT  →', {
      fontFamily: 'monospace', fontSize: '18px', color: '#252b1c',
      backgroundColor: '#d9bf7e', padding: { x: 24, y: 15 }, fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    start.on('pointerdown', () => this.scene.start('KhoiKhoiHuntGameScene'));
    this.input.keyboard?.once('keydown-ENTER', () => this.scene.start('KhoiKhoiHuntGameScene'));
  }
}
