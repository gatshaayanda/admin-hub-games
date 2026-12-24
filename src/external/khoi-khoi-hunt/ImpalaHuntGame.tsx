"use client";

import { useEffect, useRef, useState } from "react";

type Point = { x: number; y: number };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function drawImpala(ctx: CanvasRenderingContext2D, x: number, ground: number, scale: number, facing: number) {
  ctx.save();
  ctx.translate(x, ground);
  ctx.scale(scale * facing, scale);
  ctx.fillStyle = "#9b6840";
  ctx.beginPath();
  ctx.ellipse(0, -25, 27, 12, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(17, -30); ctx.lineTo(28, -48); ctx.lineTo(37, -53); ctx.lineTo(41, -48);
  ctx.lineTo(34, -40); ctx.lineTo(29, -22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ead9b6";
  ctx.beginPath(); ctx.ellipse(3, -17, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#503b2b"; ctx.lineWidth = 3; ctx.lineCap = "round";
  for (const leg of [-17, -5, 13, 22]) {
    ctx.beginPath(); ctx.moveTo(leg, -20); ctx.lineTo(leg + (leg > 0 ? 2 : -2), 0); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-25, -28); ctx.lineTo(-36, -34); ctx.lineTo(-40, -30); ctx.stroke();
  ctx.strokeStyle = "#4a3828"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(34, -50); ctx.quadraticCurveTo(42, -72, 34, -82); ctx.moveTo(36, -50); ctx.quadraticCurveTo(53, -67, 47, -79); ctx.stroke();
  ctx.fillStyle = "#201b16"; ctx.beginPath(); ctx.arc(38, -48, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = "#59452f"; ctx.fillRect(-4, -46, 8, 48);
  ctx.fillStyle = "#536744";
  ctx.beginPath(); ctx.ellipse(0, -56, 32, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-18, -47, 22, 12, -.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(19, -48, 23, 13, .2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export default function ImpalaHuntGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const movement = useRef({ x: 0, y: 0 });
  const position = useRef<Point>({ x: 0, y: 0 });
  const [started, setStarted] = useState(false);
  const [message, setMessage] = useState("Find the herd. Move quietly and observe the range.");
  const [distance, setDistance] = useState(180);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    let width = 0;
    let height = 0;
    let raf = 0;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width; height = rect.height;
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    const render = () => {
      frame += 1;
      const w = width; const h = height;
      const driftX = position.current.x;
      const driftY = position.current.y;
      const sky = ctx.createLinearGradient(0, 0, 0, h * .68);
      sky.addColorStop(0, "#8fc0d0"); sky.addColorStop(.68, "#d9d4ad"); sky.addColorStop(1, "#e9c98b");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#f6df9a"; ctx.beginPath(); ctx.arc(w * .79, h * .2, Math.min(w, h) * .055, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#8d9b70"; ctx.beginPath(); ctx.moveTo(0, h * .55); ctx.quadraticCurveTo(w * .24, h * .42, w * .48, h * .55); ctx.quadraticCurveTo(w * .72, h * .43, w, h * .54); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
      ctx.fillStyle = "#b49b64"; ctx.beginPath(); ctx.moveTo(0, h * .63); ctx.quadraticCurveTo(w * .35, h * .53, w * .62, h * .65); ctx.quadraticCurveTo(w * .84, h * .57, w, h * .64); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
      const horizon = h * (.61 + driftY * .025);
      for (let i = 0; i < 8; i++) {
        const x = ((i * 173 + driftX * 34) % (w + 160) + w + 160) % (w + 160) - 80;
        drawTree(ctx, x, horizon + 9 + (i % 3) * 5, .42 + (i % 4) * .1);
      }
      ctx.fillStyle = "#9a824f"; ctx.fillRect(0, horizon + 12, w, h - horizon);
      for (let i = 0; i < 170; i++) {
        const x = (i * 47 + (driftX * (i % 2 ? 15 : 7)) + w * 4) % w;
        const y = horizon + 22 + ((i * 31) % Math.max(1, h - horizon - 15));
        ctx.strokeStyle = i % 3 ? "#657b43" : "#d2b46e"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 2, y - 5 - (i % 5)); ctx.stroke();
      }
      const herdX = w * .65 - driftX * 18;
      const herdY = horizon + h * .13 + driftY * 7;
      drawImpala(ctx, herdX, herdY, Math.max(.55, Math.min(1.35, h / 520)), -1);
      drawImpala(ctx, herdX + 70, herdY + 11, Math.max(.38, Math.min(1.05, h / 650)), 1);
      drawImpala(ctx, herdX - 75, herdY + 18, Math.max(.32, Math.min(.9, h / 720)), -1);
      const vignette = ctx.createRadialGradient(w / 2, h / 2, h * .22, w / 2, h / 2, h * .8);
      vignette.addColorStop(0, "transparent"); vignette.addColorStop(1, "rgba(26,34,20,.28)");
      ctx.fillStyle = vignette; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(w / 2 - 12, h / 2); ctx.lineTo(w / 2 - 4, h / 2); ctx.moveTo(w / 2 + 4, h / 2); ctx.lineTo(w / 2 + 12, h / 2); ctx.moveTo(w / 2, h / 2 - 12); ctx.lineTo(w / 2, h / 2 - 4); ctx.moveTo(w / 2, h / 2 + 4); ctx.lineTo(w / 2, h / 2 + 12); ctx.stroke();
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => { cancelAnimationFrame(raf); observer.disconnect(); };
  }, []);

  useEffect(() => {
    if (!started) return;
    const onKey = (event: KeyboardEvent) => {
      const keys: Record<string, keyof typeof movement.current> = { ArrowLeft: "x", a: "x", ArrowRight: "x", d: "x", ArrowUp: "y", w: "y", ArrowDown: "y", s: "y" };
      const axis = keys[event.key];
      if (!axis) return;
      event.preventDefault();
      if (axis === "x") movement.current.x = event.key === "ArrowLeft" || event.key === "a" ? -1 : 1;
      else movement.current.y = event.key === "ArrowUp" || event.key === "w" ? -1 : 1;
    };
    const clear = () => { movement.current = { x: 0, y: 0 }; };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", clear);
    const interval = window.setInterval(() => {
      position.current.x = clamp(position.current.x + movement.current.x * .06, -8, 8);
      position.current.y = clamp(position.current.y + movement.current.y * .04, -5, 5);
    }, 32);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("keyup", clear); window.clearInterval(interval); };
  }, [started]);

  const move = (x: number, y: number) => {
    movement.current = { x, y };
    position.current.x = clamp(position.current.x + x * .35, -8, 8);
    position.current.y = clamp(position.current.y + y * .25, -5, 5);
  };

  return <main className="impala-game">
    <style>{`
      .impala-game{min-height:100svh;background:#17251b;color:#f5f1df;font-family:system-ui,sans-serif;display:flex;flex-direction:column}
      .impala-top{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 18px;background:#17251b;border-bottom:1px solid #ffffff20}
      .impala-brand{font-size:11px;font-weight:900;letter-spacing:.16em}.impala-brand span{display:block;color:#b9d18b;font-size:9px;margin-top:4px}
      .impala-stats{font-size:10px;color:#d7dfc9;letter-spacing:.08em;text-align:right}
      .impala-stage{position:relative;flex:1;min-height:420px;overflow:hidden;background:#8fa36e}
      .impala-stage canvas{display:block;width:100%;height:100%;min-height:420px}
      .impala-message{position:absolute;left:14px;top:14px;padding:9px 12px;border:1px solid #ffffff66;border-radius:7px;background:#17251bd9;color:#f5f1df;font-size:11px;max-width:min(360px,calc(100% - 28px))}
      .impala-controls{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);display:flex;gap:8px}
      .impala-controls button{width:48px;height:48px;border:1px solid #ffffff90;border-radius:9px;background:#17251bdc;color:white;font-size:18px;font-weight:800;touch-action:none}
      .impala-start{position:absolute;inset:0;display:grid;place-items:center;padding:20px;background:linear-gradient(180deg,#15251b45,#15251be8)}
      .impala-start-card{width:min(430px,100%);padding:30px;border:1px solid #d4e2b655;border-radius:14px;background:#17251bf2;text-align:center;box-shadow:0 22px 70px #0006}
      .impala-kicker{font-size:10px;letter-spacing:.2em;color:#c2d99a;font-weight:900}
      .impala-start h1{font-size:clamp(32px,7vw,52px);line-height:1;margin:12px 0;letter-spacing:-.05em}
      .impala-start p{color:#d8e0d1;font-size:13px;line-height:1.65}
      .impala-start button{width:100%;min-height:54px;margin-top:14px;border:0;border-radius:8px;background:#c5ed7a;color:#17251b;font-weight:950;letter-spacing:.08em}
      @media(min-width:760px){.impala-stage{min-height:540px}.impala-stage canvas{min-height:540px}}
    `}</style>
    <header className="impala-top"><div className="impala-brand">KHOI KHOI <span>IMPALA HUNT · BOTSWANA RANGE</span></div><div className="impala-stats">FIELD EXPLORATION<br/>DAYLIGHT · SAVANNA</div></header>
    <section className="impala-stage" aria-label="Impala Hunt savanna environment">
      <canvas ref={canvasRef} aria-label="A first-person view across a Botswana-inspired savanna with a small impala herd" />
      {started && <><div className="impala-message" aria-live="polite">{message}</div><div className="impala-controls" aria-label="Movement controls">
        <button aria-label="Move left" onPointerDown={() => move(-1,0)} onPointerUp={() => move(0,0)} onPointerCancel={() => move(0,0)}>←</button>
        <button aria-label="Move forward" onPointerDown={() => move(0,-1)} onPointerUp={() => move(0,0)} onPointerCancel={() => move(0,0)}>↑</button>
        <button aria-label="Move backward" onPointerDown={() => move(0,1)} onPointerUp={() => move(0,0)} onPointerCancel={() => move(0,0)}>↓</button>
        <button aria-label="Move right" onPointerDown={() => move(1,0)} onPointerUp={() => move(0,0)} onPointerCancel={() => move(0,0)}>→</button>
      </div></>}
      {!started && <div className="impala-start"><div className="impala-start-card"><div className="impala-kicker">THE RANGE IS OPEN</div><h1>IMPALA HUNT</h1><p>Enter the Botswana bushveld. Find the herd, move carefully and learn the landscape. This is the first field-exploration build.</p><button type="button" onClick={() => { setStarted(true); setMessage("Use the arrows or WASD to move through the range. Observe the impala herd."); }}>ENTER TO START</button></div></div>}
    </section>
  </main>;
}
