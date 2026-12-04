import { markInstallSurfaceReady } from './pwa';

type GameMenuItem = {
  id: 'hall' | 'living-world' | 'presidents-shoes' | 'shooters-trigger' | 'wardrobe' | 'sri-lanka-league' | 'ggl-space' | 'big-brothers-racing';
  title: string;
  description: string;
  status: 'PLAY NOW' | 'IN DEVELOPMENT';
  playable: true;
};

const games: GameMenuItem[] = [
  { id: 'big-brothers-racing', title: 'BIG BROTHERS RACING', description: 'The original 500 m driving warm-up. Steer, brake, accelerate and use NOS.', status: 'PLAY NOW', playable: true },
  { id: 'hall', title: 'HALL', description: 'The Admin Hub Games world. Explore, read, leave something behind and return.', status: 'PLAY NOW', playable: true },
  { id: 'sri-lanka-league', title: 'SRI LANKA LEAGUE', description: 'A Botswana street-football challenge. Move, sprint, kick and score three goals to win.', status: 'PLAY NOW', playable: true },
  { id: 'living-world', title: 'PAWS WORLD', description: 'Name your own dog, explore the open range, care for your companion and guide sheep and goats into the safe pen.', status: 'PLAY NOW', playable: true },
  { id: 'ggl-space', title: 'GGL SPACE', description: 'Take the helm, fly between worlds, discover the 20-world system and build a civilisation. Free-roam flight · no tournament entry.', status: 'PLAY NOW', playable: true },
  { id: 'shooters-trigger', title: 'SHOOTERS TRIGGER', description: 'Paintball team training in development. Enter the field, play with your team and learn the arena.', status: 'IN DEVELOPMENT', playable: true },
  { id: 'wardrobe', title: 'WARDROBE', description: 'A character and animation lab. Inspect the Shooters Trigger player copy and prepare it for sprites, poses and future animation work.', status: 'IN DEVELOPMENT', playable: true },
  { id: 'presidents-shoes', title: "PRESIDENT'S SHOES", description: 'A fictional Botswana decision story. Choose, respond to consequences and see where your first week leads.', status: 'PLAY NOW', playable: true },
];

export function renderCatalog(onPlay: (gameId: GameMenuItem['id']) => void) {
  const app = document.getElementById('app');
  if (!app) return;
  app.className = 'ahg-catalog';
  app.querySelector('.game-menu')?.remove();
  app.insertAdjacentHTML('beforeend', `
    <main class="game-menu" aria-labelledby="game-menu-title">
      <header class="game-menu-header">
        <div class="brand"><span class="brand-mark">AH</span><span>ADMIN HUB <b>GAMES</b></span></div>
        <span class="menu-label">GAME LIBRARY</span>
      </header>
      <section class="game-menu-main">
        <div class="menu-intro">
          <p class="eyebrow">PLAY · DISCOVER · RETURN</p>
          <h1 id="game-menu-title">Choose a game.</h1>
          <p>Select a world to begin. Games marked IN DEVELOPMENT are playable foundations, not finished releases.</p>
        </div>
        <div class="menu-grid">
          ${games.map((game, index) => `
            <article class="menu-card ${game.playable ? 'is-playable' : 'is-coming'}">
              <div class="menu-card-art" aria-hidden="true"><span>0${index + 1}</span></div>
              <div class="menu-card-content">
                <div class="menu-card-meta"><span>${game.status}</span><span>WORLD</span></div>
                <h2>${game.title}</h2><p>${game.description}</p>
                <button class="menu-play" data-game-id="${game.id}" type="button">PLAY ${game.title} <span>→</span></button>
              </div>
            </article>
          `).join('')}
        </div>
      </section>
      <footer class="game-menu-footer"><span>ADMIN HUB × PHASER</span><span>5 PLAY NOW · 2 IN DEVELOPMENT</span></footer>
    </main>
  `);
  markInstallSurfaceReady();
  const menu = app.querySelector<HTMLElement>('.game-menu');
  const playButtons = Array.from(menu?.querySelectorAll<HTMLButtonElement>('.menu-play') ?? []);

  const openGglSpace = () => {
    const overlay = document.createElement('section');
    overlay.className = 'ahg-ggl-space-overlay';
    Object.assign(overlay.style, { position: 'fixed', inset: '0', zIndex: '10000', display: 'grid', gridTemplateRows: '54px minmax(0, 1fr)', background: '#080d18', color: '#f5f1e8' });
    const bar = document.createElement('header');
    Object.assign(bar.style, { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '0 16px', background: '#111a2a', borderBottom: '1px solid rgba(255,255,255,.14)', font: '600 12px/1.2 monospace', letterSpacing: '.08em' });
    const label = document.createElement('span');
    label.textContent = 'ADMIN HUB GAMES  /  GGL SPACE';
    const close = document.createElement('button');
    close.type = 'button'; close.textContent = 'BACK TO GAMES  ×';
    Object.assign(close.style, { minHeight: '38px', padding: '0 14px', border: '1px solid rgba(255,255,255,.35)', borderRadius: '4px', background: 'transparent', color: 'inherit', font: 'inherit', cursor: 'pointer' });
    close.addEventListener('click', () => { overlay.remove(); app.className = 'ahg-catalog'; renderCatalog(onPlay); });
    const frame = document.createElement('iframe');
    frame.src = 'https://adminhub-global.com/ggltournaments/game';
    frame.title = 'GGL Space — free-roam spaceship game';
    frame.allow = 'fullscreen; autoplay; gamepad';
    frame.allowFullscreen = true;
    Object.assign(frame.style, { width: '100%', height: '100%', border: '0', background: '#080d18' });
    bar.append(label, close); overlay.append(bar, frame); document.body.append(overlay); close.focus();
  };

  const startSelectedGame = (event: Event) => {
    event.preventDefault(); event.stopPropagation();
    const button = event.currentTarget as HTMLButtonElement | null;
    const gameId = button?.dataset.gameId as GameMenuItem['id'] | undefined;
    if (!menu?.isConnected || !gameId) return;
    menu.remove(); app.className = '';
    if (gameId === 'ggl-space') { openGglSpace(); return; }
    window.setTimeout(() => onPlay(gameId), 120);
  };
  for (const button of playButtons) {
    button.addEventListener('click', startSelectedGame, { once: true });
    button.addEventListener('pointerdown', (event) => { event.preventDefault(); event.stopPropagation(); });
    button.addEventListener('pointerup', (event) => { event.preventDefault(); event.stopPropagation(); });
  }
}
