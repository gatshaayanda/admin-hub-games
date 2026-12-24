import './style.css';
import './mobile-controls';
import { closeExternalGame, launchExternalGame } from './external-games';
function startHall() {
  const boot = async () => {
    const [
      { default: Phaser },
      { registerPwa },
      { BootScene },
      { PublisherIntroScene },
      { NameEntryScene },
      { HallIntroScene },
      { GameShellScene },
      { PresidentsShoesIntroScene },
      { PresidentsShoesSetupScene },
      { PresidentsShoesGameScene },
      { ShootersTriggerIntroScene },
      { ShootersTriggerSetupScene },
      { ShootersTriggerTrainingScene },
      { ShootersTriggerLobbyScene },
      { ShootersTriggerMediaScene },
      { ShootersTriggerArenaScene },
      { ShootersTriggerOnlineScene },
      { WardrobeIntroScene, WardrobeLabScene },
      { LivingWorldIntroScene },
      { LivingWorldSetupScene },
      { LivingWorldGameScene },
      { SriLankaLeagueIntroScene },
      { SriLankaLeagueSetupScene },
      { SriLankaLeagueGameScene },
      { KhoiKhoiHuntIntroScene },
      { KhoiKhoiHuntSetupScene },
      { KhoiKhoiHuntGameScene },
      { SuperHubLifeScene },
    ] = await Promise.all([
      import('phaser'),
      import('./pwa'),
      import('./scenes/BootScene'),
      import('./scenes/PublisherIntroScene'),
      import('./scenes/NameEntryScene'),
      import('./scenes/HallIntroScene'),
      import('./scenes/GameShellScene'),
      import('./scenes/PresidentsShoesIntroScene'),
      import('./scenes/PresidentsShoesSetupScene'),
      import('./scenes/PresidentsShoesGameScene'),
      import('./scenes/ShootersTriggerIntroScene'),
      import('./scenes/ShootersTriggerSetupScene'),
      import('./scenes/ShootersTriggerTrainingScene'),
      import('./scenes/ShootersTriggerLobbyScene'),
      import('./scenes/ShootersTriggerMediaScene'),
      import('./scenes/ShootersTriggerArenaScene'),
      import('./scenes/ShootersTriggerOnlineScene'),
      import('./scenes/WardrobeIntroScene'),
      import('./scenes/LivingWorldIntroScene'),
      import('./scenes/LivingWorldSetupScene'),
      import('./scenes/LivingWorldGameScene'),
      import('./scenes/SriLankaLeagueIntroScene'),
      import('./scenes/SriLankaLeagueSetupScene'),
      import('./scenes/SriLankaLeagueGameScene'),
      import('./scenes/KhoiKhoiHuntIntroScene'),
      import('./scenes/KhoiKhoiHuntSetupScene'),
      import('./scenes/KhoiKhoiHuntGameScene'),
      import('./scenes/SuperHubLifeScene'),
    ]);

    registerPwa();

    const config: Phaser.Types.Core.GameConfig = {
      type: (window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0)
        ? Phaser.CANVAS
        : Phaser.AUTO,
      parent: 'app',
      width: 960,
      height: 540,
      backgroundColor: '#16120f',
      input: { activePointers: 3 },
      dom: { createContainer: true },
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
        expandParent: true,
        width: 960,
        height: 540,
        min: { width: 320, height: 180 },
        max: { width: 0, height: 0 },
      },
      scene: [BootScene, PublisherIntroScene, NameEntryScene, HallIntroScene, GameShellScene, PresidentsShoesIntroScene, PresidentsShoesSetupScene, PresidentsShoesGameScene, ShootersTriggerIntroScene, ShootersTriggerSetupScene, ShootersTriggerTrainingScene, ShootersTriggerLobbyScene, ShootersTriggerMediaScene, ShootersTriggerArenaScene, ShootersTriggerOnlineScene, WardrobeIntroScene, WardrobeLabScene, LivingWorldIntroScene, LivingWorldSetupScene, LivingWorldGameScene, SriLankaLeagueIntroScene, SriLankaLeagueSetupScene, SriLankaLeagueGameScene, KhoiKhoiHuntIntroScene, KhoiKhoiHuntSetupScene, KhoiKhoiHuntGameScene, SuperHubLifeScene],
    };

    const game = new Phaser.Game(config);
    const w = window as Window & { __AHG_GAME__?: unknown; __AHG_PLAY_EXTERNAL__?: (id: 'ggl-space' | 'big-brothers-racing' | 'khoi-khoi-hunt') => void };
    w.__AHG_GAME__ = game;
    w.__AHG_PLAY_EXTERNAL__ = (id) => {
      game.scene.pause('PublisherIntroScene');
      const canvas = game.canvas;
      if (canvas) canvas.style.visibility = 'hidden';
      launchExternalGame(id, () => {
        closeExternalGame();
        if (canvas) canvas.style.visibility = 'visible';
        game.scene.stop('PublisherIntroScene');
        game.scene.start('PublisherIntroScene');
      });
    };
  };

  void boot().catch(() => {
    const app = document.getElementById('app');
    if (!app) return;
    app.innerHTML = '<main class="ahg-fallback"><p>ADMIN HUB GAMES COULD NOT START.</p><button type="button" id="ahg-return-menu">BACK TO GAMES</button></main>';
    document.getElementById('ahg-return-menu')?.addEventListener('click', () => {
      window.location.href = '/';
    });
  });
}

startHall();
