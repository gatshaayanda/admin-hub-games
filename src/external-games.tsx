import { createRoot, type Root } from "react-dom/client";
import { useEffect } from "react";
import GGLSpaceGame from "./external/ggl-space/GGLSpaceGame";
import RacingHub from "./external/big-brothers/RacingHub";
import "./external-games.css";
type ExternalGameId = "ggl-space" | "big-brothers-racing";
let activeRoot: Root | null = null;
let activeHost: HTMLElement | null = null;
function GameSurface({ gameId }: { gameId: ExternalGameId }) {
 useEffect(() => { const back=()=>window.dispatchEvent(new CustomEvent("ahg-external-back")); window.addEventListener("ahg-external-back",back); return()=>window.removeEventListener("ahg-external-back",back); },[]);
 return <div className="ahg-external-content">{gameId==="ggl-space"?<GGLSpaceGame embedded/>:<RacingHub/>}</div>;
}
export function launchExternalGame(gameId:ExternalGameId,onBack:()=>void){
 activeRoot?.unmount(); activeHost?.remove();
 const app=document.getElementById("app"); if(!app)return;
 const host=document.createElement("section"); host.className="ahg-external-host"; host.setAttribute("aria-label",gameId==="ggl-space"?"GGL Space game":"Big Brothers Racing game");
 const back=document.createElement("button"); back.className="ahg-external-back"; back.type="button"; back.textContent="← GAME LIBRARY"; back.addEventListener("click",onBack); host.appendChild(back);
 const mount=document.createElement("div"); mount.className="ahg-external-mount"; host.appendChild(mount); app.appendChild(host);
 activeHost=host; activeRoot=createRoot(mount); activeRoot.render(<GameSurface gameId={gameId}/>);
}
