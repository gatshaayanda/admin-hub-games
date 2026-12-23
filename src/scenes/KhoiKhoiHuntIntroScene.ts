import Phaser from 'phaser';

export class KhoiKhoiHuntIntroScene extends Phaser.Scene {
  constructor() { super('KhoiKhoiHuntIntroScene'); }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#b99a59');
    const art = this.add.graphics();
    art.fillStyle(0xd9bf7e, 1).fillRect(0, height * 0.48, width, height * 0.52);
    art.fillStyle(0x8a7544, 1);
    art.fillTriangle(0, height * 0.58, width * 0.30, height * 0.30, width * 0.55, height * 0.58);
    art.fillTriangle(width * 0.38, height * 0.58, width * 0.72, height * 0.35, width, height * 0.58);
    art.fillStyle(0x6d7841, 1);
    for (let i = 0; i < 14; i++) {
      const x = (i * 97 + 24) % width;
      const y = height * (0.58 + ((i * 13) % 28) / 100);
      art.fillEllipse(x, y, 18 + (i % 4) * 5, 5);
    }
    this.add.text(width / 2, height * 0.14, 'TTT SERIES · GRASSLAND', {
      fontFamily: 'monospace', fontSize: '14px', color: '#493a20', fontStyle: 'bold',
      letterSpacing: 3, align: 'center',
    }).setOrigin(0.5);
    this.add.text(width / 2, height * 0.27, 'THE IMPALA HUNT', {
      fontFamily: 'sans-serif', fontSize: Math.min(48, width * 0.075) + 'px',
      color: '#201b12', fontStyle: 'bold', align: 'center',
    }).setOrigin(0.5);
    this.add.text(width / 2, height * 0.39,
      'A fictional southern African grassland hunting game\nInspired by the tracking traditions of the region.',
      { fontFamily: 'sans-serif', fontSize: Math.max(14, Math.min(19, width * 0.026)) + 'px',
        color: '#493a20', align: 'center', lineSpacing: 7, wordWrap: { width: width * 0.82 } }
    ).setOrigin(0.5);
    const button = this.add.text(width / 2, height * 0.84, 'ENTER THE GRASSLAND  →', {
      fontFamily: 'monospace', fontSize: Math.max(15, Math.min(20, width * 0.03)) + 'px',
      color: '#f8f0d8', backgroundColor: '#3d4828', padding: { x: 22, y: 15 },
      fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    button.on('pointerdown', () => this.scene.start('KhoiKhoiHuntSetupScene'));
    this.input.keyboard?.once('keydown-ENTER', () => this.scene.start('KhoiKhoiHuntSetupScene'));
  }
}
