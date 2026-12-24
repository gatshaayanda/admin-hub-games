import { createRoot, type Root } from "react-dom/client";
import GGLSpaceGame from "./external/ggl-space/GGLSpaceGame";
import ImpalaHuntGame from "./external/khoi-khoi-hunt/ImpalaHuntGame";
import RacingHub from "./external/big-brothers/RacingHub";
import "./external-games.css";
type ExternalGameId = "ggl-space" | "big-brothers-racing" | "khoi-khoi-hunt";
let activeRoot: Root | null = null;
let activeHost: HTMLElement | null = null;
let activeBackHandler: (() => void) | null = null;
export function closeExternalGame() {
 if (activeBackHandler) window.removeEventListener("ahg-external-back", activeBackHandler);
 activeBackHandler = null;
 activeRoot?.unmount();
 activeRoot = null;
 activeHost?.remove();
 activeHost = null;
}
function GameSurface({ gameId }: { gameId: ExternalGameId }) {
 return <div className="ahg-external-content">{gameId === "ggl-space" ? <GGLSpaceGame embedded /> : gameId === "khoi-khoi-hunt" ? <ImpalaHuntGame /> : <RacingHub />}</div>;
}
export function launchExternalGame(gameId: ExternalGameId, onBack: () => void) {
 closeExternalGame();
 const app = document.getElementById("app");
 if (!app) return;
 const host = document.createElement("section");
 host.className = "ahg-external-host";
 host.setAttribute("aria-label", gameId === "big-brothers-racing" ? "Big Brothers Racing game" : gameId === "khoi-khoi-hunt" ? "Khoi Khoi Impala Hunt" : "GGL Space game");
 const leave = () => { closeExternalGame(); onBack(); };
 activeBackHandler = leave;
 window.addEventListener("ahg-external-back", leave);
 const back = document.createElement("button");
 back.className = "ahg-external-back";
 back.type = "button";
 back.textContent = "← GAME LIBRARY";
 back.addEventListener("click", leave);
 host.appendChild(back);
 const mount = document.createElement("div");
 mount.className = "ahg-external-mount";
 host.appendChild(mount);
 app.appendChild(host);
 activeHost = host;
 activeRoot = createRoot(mount);
 activeRoot.render(<GameSurface gameId={gameId} />);
}
