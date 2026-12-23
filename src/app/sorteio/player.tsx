"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { LiveDraw } from "@/lib/live-draw";
import "./sorteio.css";

const clock = (date: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(new Date(date));
export function LiveDrawPlayer({ draw, test = false }: { draw: LiveDraw; test?: boolean }) {
  const total = draw.assignments.length + draw.groupOrder.length;
  const [step, setStep] = useState(-1);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [fast, setFast] = useState(false);
  const [sound, setSound] = useState(false);
  const [spin, setSpin] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const audio = useRef<AudioContext | null>(null);
  const flight = useRef<{ chip: HTMLElement; animation: Animation } | null>(null);
  const removeFlight = () => { flight.current?.animation.cancel(); flight.current?.chip.remove(); flight.current = null; };
  const reduced = useRef(false);
  useEffect(() => { reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches; setReady(true); }, []);
  useEffect(() => {
    if (!playing || step >= total) return;
    const timer = window.setTimeout(() => setStep(value => value + 1), step < 0 ? 1400 : reduced.current ? (fast ? 500 : 1500) : (fast ? 850 : 3900));
    return () => window.clearTimeout(timer);
  }, [playing, step, total, fast]);
  useEffect(() => {
    if (!playing || step < 0 || step >= draw.assignments.length || reduced.current) return;
    const timer = window.setInterval(() => setSpin(value => value + 1), fast ? 90 : 160);
    return () => window.clearInterval(timer);
  }, [playing, step, fast, draw.assignments.length]);
  useEffect(() => {
    if (!sound || !playing || step < 0 || step >= total) return;
    try {
      audio.current ??= new AudioContext();
      const context = audio.current;
      const oscillator = context.createOscillator(); const gain = context.createGain();
      oscillator.type = "sine"; oscillator.frequency.value = step < draw.assignments.length ? 520 : 700;
      gain.gain.setValueAtTime(0.035, context.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.18);
      oscillator.connect(gain).connect(context.destination); oscillator.start(); oscillator.stop(context.currentTime + 0.2);
    } catch { /* Áudio é opcional. */ }
  }, [step, sound, playing, total, draw.assignments.length]);
  useEffect(() => {
    if (!playing || reduced.current || step < 0 || step >= draw.assignments.length) return;
    const timer = window.setTimeout(() => {
      const source = root.current?.querySelector(".draw-reveal");
      const target = root.current?.querySelector(`[data-team-index="${draw.assignments[step].teamIndex}"] .draw-team-head`);
      if (!source || !target) return;
      const from = source.getBoundingClientRect(); const to = target.getBoundingClientRect();
      // O nome já apareceu. O chip parte da borda inferior, abaixo do destaque grande.
      const left = from.left + 16; const top = from.bottom - 2;
      const chip = document.createElement("span"); chip.className = "draw-flight"; chip.textContent = draw.assignments[step].player.name;
      chip.style.left = `${left}px`; chip.style.top = `${top}px`;
      document.body.append(chip);
      const animation = chip.animate([{ opacity: 0, transform: "translate(0, 0) scale(.9)" }, { opacity: 1, offset: .2 }, { opacity: 0, transform: `translate(${to.left - left}px, ${to.top - top}px) scale(.3)` }], { duration: fast ? 650 : 1100, easing: "ease-in-out", fill: "forwards" });
      flight.current = { chip, animation };
      animation.onfinish = () => { chip.remove(); if (flight.current?.chip === chip) flight.current = null; };
    }, fast ? 500 : 1050);
    return () => { window.clearTimeout(timer); flight.current?.animation.cancel(); flight.current?.chip.remove(); flight.current = null; };
  }, [step, playing, fast, draw.assignments]);
  const complete = step >= total;
  const playerStep = Math.min(Math.max(step + 1, 0), draw.assignments.length);
  const groupStep = Math.min(Math.max(step - draw.assignments.length + 1, 0), draw.groupOrder.length);
  const active = step >= 0 && step < draw.assignments.length ? draw.assignments[step] : null;
  const spinning = draw.assignments.length ? draw.assignments[(Math.max(step, 0) + spin) % draw.assignments.length].player.name : "";
  const start = () => { removeFlight(); setStep(-1); setPlaying(true); setSpin(0); };
  return <div className="draw-stage" ref={root}>{test && <div className="test-draw-banner">SORTEIO DE TESTE — NÃO FOI SALVO</div>}
    <div className="draw-heading"><div><p className="eyebrow">VILA SÃO JOÃO · 27/12/2026</p><h1>Sorteio ao vivo</h1><p className="draw-subtitle">{test ? "Prévia sem gravação" : `Sorteio nº ${draw.number}, realizado às ${clock(draw.createdAt)}`}</p></div><div className="draw-counter"><strong>{draw.assignments.length}</strong> jogadores <span>·</span> <strong>{draw.teams.length}</strong> times <span>·</span> <strong>{draw.groupCount}</strong> grupos</div></div>
    <p className="draw-seed">Código do sorteio (semente): <code>{draw.seed}</code></p>
    {draw.replaySource === "saved" && <p className="draw-note">O elenco mudou após o sorteio. Esta reprodução mostra os times gravados, em ordem estável; a ordem original de saída não está mais disponível.</p>}
    <div className="draw-controls" aria-label="Controles do sorteio"><button onClick={start} disabled={!ready}>{complete ? "Assistir de novo" : step < 0 ? "Iniciar" : "Recomeçar"}</button><button onClick={() => { if (playing) removeFlight(); setPlaying(value => !value); }} disabled={step < 0 || complete}>{playing ? "Pausar" : "Continuar"}</button><button onClick={() => setFast(value => !value)} aria-pressed={fast}>Velocidade: {fast ? "rápida" : "normal"}</button><button onClick={() => { removeFlight(); setStep(total); setPlaying(false); }}>Pular para o resultado</button><button onClick={() => root.current?.requestFullscreen?.()}>Tela cheia</button><button onClick={() => setSound(value => !value)} aria-pressed={sound}>Som: {sound ? "ligado" : "desligado"}</button></div>
    {!complete && <div className="draw-progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.max(step + 1, 0)} aria-label="Progresso do sorteio"><span style={{ width: `${Math.max(step + 1, 0) / total * 100}%` }} /></div>}
    {step < 0 ? <section className="draw-intro"><div className="draw-pot" aria-hidden="true">★</div><h2>Os nomes estão no pote</h2><p>Toque em Iniciar para revelar cada jogador e, depois, os grupos.</p></section> : <>
      {!complete && <div className="draw-feature" aria-live="polite"><div className="draw-pot"><span className="draw-pot-label">{step < draw.assignments.length ? "POTE DE JOGADORES" : "POTE DE TIMES"}</span><span className="draw-spin">{step < draw.assignments.length ? spinning : draw.teams[draw.groupOrder[Math.min(groupStep - 1, draw.groupOrder.length - 1)]].name}</span></div><div className="draw-reveal" key={step}><span>{active ? `Jogador ${playerStep} de ${draw.assignments.length}` : `Grupo ${groupStep} de ${draw.groupOrder.length}`}</span><strong>{active?.player.name ?? draw.teams[draw.groupOrder[Math.min(groupStep - 1, draw.groupOrder.length - 1)]].name}</strong><span>{active ? `→ ${draw.teams[active.teamIndex].name}` : `→ Grupo ${draw.teams[draw.groupOrder[Math.min(groupStep - 1, draw.groupOrder.length - 1)]].group}`}</span></div></div>}
      {complete && <div className="draw-finale"><p className="eyebrow">{test ? "RESULTADO DE TESTE" : "RESULTADO PUBLICADO"}</p><h2>Grupos e elencos definidos</h2><p>{test ? "Prévia sem gravação" : `Sorteio nº ${draw.number} · ${clock(draw.createdAt)}`} · Código do sorteio (semente): <code>{draw.seed}</code></p></div>}
      <div className="draw-team-grid">{draw.teams.map((team, index) => <article className="draw-team" data-team-index={index} style={{ "--team-color": team.color } as React.CSSProperties} key={team.id}><div className="draw-team-head"><span className="draw-team-dot" /><div><h3>{team.name}</h3><p>{groupStep > draw.groupOrder.indexOf(index) || complete ? `Grupo ${team.group}` : "Grupo a revelar"}</p></div><strong>{draw.assignments.slice(0, playerStep).filter(a => a.teamIndex === index).length}/{team.players.length}</strong></div><ol>{draw.assignments.slice(0, playerStep).filter(a => a.teamIndex === index).map(a => <li key={a.player.id}>{a.player.name}{a.player.isGoalkeeper && <small>Goleiro</small>}</li>)}</ol></article>)}</div>
      {complete && !test && <div className="draw-end-links"><Link href="/times">Ver times publicados</Link><Link href="/jogos">Ver jogos</Link></div>}
    </>}
  </div>;
}
