"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent } from "react";
import { IconeSomini } from "../componentes/marca";
import estilo from "./abertura.module.css";

const CHAVE = "somini-abertura-vista";
const TITULO = "Somini Academy";

type Ponto = { x: number; y: number; vx: number; vy: number; r: number };

const CONSULTA_MOVIMENTO = "(prefers-reduced-motion: reduce)";

function assinarMovimento(avisar: () => void) {
  const consulta = window.matchMedia?.(CONSULTA_MOVIMENTO);
  consulta?.addEventListener("change", avisar);
  return () => consulta?.removeEventListener("change", avisar);
}

function prefereMenosMovimento() {
  return window.matchMedia?.(CONSULTA_MOVIMENTO).matches === true;
}

function jaVista() {
  try {
    return window.sessionStorage.getItem(CHAVE) === "1";
  } catch {
    return false;
  }
}

export function Abertura() {
  const [saiu, setSaiu] = useState(false);
  const [desmontou, setDesmontou] = useState(false);
  const reduzido = useSyncExternalStore(assinarMovimento, prefereMenosMovimento, () => false);
  const vista = useSyncExternalStore(() => () => {}, jaVista, () => false);
  const montada = !vista && !desmontou;
  const raizRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const seloRef = useRef<HTMLDivElement>(null);
  const botaoRef = useRef<HTMLButtonElement>(null);

  const fechar = useCallback(() => {
    try {
      window.sessionStorage.setItem(CHAVE, "1");
    } catch {
      // sessão sem storage: a abertura só some nesta visita
    }
    setSaiu(true);
    window.setTimeout(() => setDesmontou(true), reduzido ? 0 : 520);
  }, [reduzido]);

  useEffect(() => {
    if (!montada) return;
    botaoRef.current?.focus({ preventScroll: true });
    const aoTecla = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") fechar();
    };
    window.addEventListener("keydown", aoTecla);
    return () => window.removeEventListener("keydown", aoTecla);
  }, [fechar, montada]);

  // campo de partículas que reage ao ponteiro (estilo originkit interactive-elements)
  useEffect(() => {
    if (!montada) return;
    const fator = reduzido ? 0.3 : 1;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let largura = 0;
    let altura = 0;
    let raf = 0;
    const mouse = { x: -9999, y: -9999 };
    let pontos: Ponto[] = [];

    const redimensionar = () => {
      const caixa = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      largura = caixa.width;
      altura = caixa.height;
      canvas.width = Math.floor(largura * dpr);
      canvas.height = Math.floor(altura * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const total = Math.max(28, Math.min(90, Math.floor((largura * altura) / 16000)));
      pontos = Array.from({ length: total }, () => ({
        x: Math.random() * largura,
        y: Math.random() * altura,
        vx: (Math.random() - 0.5) * 0.35 * fator,
        vy: (Math.random() - 0.5) * 0.35 * fator,
        r: 1 + Math.random() * 1.8,
      }));
    };

    const desenhar = () => {
      ctx.clearRect(0, 0, largura, altura);
      for (const p of pontos) {
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 120 && dist > 0.01) {
          p.x += (dx / dist) * 0.9 * fator;
          p.y += (dy / dist) * 0.9 * fator;
        }
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -10) p.x = largura + 10;
        if (p.x > largura + 10) p.x = -10;
        if (p.y < -10) p.y = altura + 10;
        if (p.y > altura + 10) p.y = -10;
      }
      ctx.lineWidth = 1;
      for (let i = 0; i < pontos.length; i++) {
        for (let j = i + 1; j < pontos.length; j++) {
          const a = pontos[i]!;
          const b = pontos[j]!;
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 110) {
            ctx.strokeStyle = `rgba(56,189,248,${(1 - d / 110) * 0.22})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      for (const p of pontos) {
        ctx.fillStyle = "rgba(124,255,203,0.75)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = window.requestAnimationFrame(desenhar);
    };

    const aoMover = (evento: globalThis.PointerEvent) => {
      const caixa = canvas.getBoundingClientRect();
      mouse.x = evento.clientX - caixa.left;
      mouse.y = evento.clientY - caixa.top;
    };
    const aoSair = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };

    redimensionar();
    desenhar();
    window.addEventListener("resize", redimensionar);
    window.addEventListener("pointermove", aoMover);
    window.addEventListener("pointerleave", aoSair);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", redimensionar);
      window.removeEventListener("pointermove", aoMover);
      window.removeEventListener("pointerleave", aoSair);
    };
  }, [montada, reduzido]);

  // spotlight + inclinacao do painel + selo magnetico seguem o ponteiro
  const aoMoverNoPainel = (evento: PointerEvent<HTMLDivElement>) => {
    const raiz = raizRef.current;
    if (!raiz) return;
    const caixa = raiz.getBoundingClientRect();
    const x = ((evento.clientX - caixa.left) / caixa.width) * 100;
    const y = ((evento.clientY - caixa.top) / caixa.height) * 100;
    raiz.style.setProperty("--mx", `${x}%`);
    raiz.style.setProperty("--my", `${y}%`);
    raiz.style.setProperty("--rx", `${(50 - y) * 0.06}deg`);
    raiz.style.setProperty("--ry", `${(x - 50) * 0.08}deg`);
    const selo = seloRef.current;
    if (selo) {
      const centro = selo.getBoundingClientRect();
      const dx = evento.clientX - (centro.left + centro.width / 2);
      const dy = evento.clientY - (centro.top + centro.height / 2);
      const dist = Math.hypot(dx, dy);
      const forca = dist < 180 ? (1 - dist / 180) * 14 : 0;
      selo.style.transform = dist > 0.01 ? `translate(${(dx / dist) * forca}px, ${(dy / dist) * forca}px)` : "";
    }
  };

  const aoSairDoPainel = () => {
    const raiz = raizRef.current;
    if (raiz) {
      raiz.style.setProperty("--rx", "0deg");
      raiz.style.setProperty("--ry", "0deg");
    }
    const selo = seloRef.current;
    if (selo) selo.style.transform = "";
  };

  if (!montada) return null;

  return (
    <div
      ref={raizRef}
      className={estilo.abertura}
      data-saiu={saiu || undefined}
      role="dialog"
      aria-modal="true"
      aria-label="Boas-vindas à Somini Academy"
      onPointerMove={aoMoverNoPainel}
      onPointerLeave={aoSairDoPainel}
    >
      <canvas ref={canvasRef} className={estilo.campo} aria-hidden="true" />
      <div className={estilo.brilho} aria-hidden="true" />
      <button type="button" className={estilo.pular} onClick={fechar}>
        Pular introdução
      </button>
      <div className={estilo.painel}>
        <div ref={seloRef} className={estilo.selo}>
          <span className={estilo.anilho} aria-hidden="true" />
          <IconeSomini tamanho={88} animacao="falando" />
        </div>
        <p className={estilo.kicker}>
          <Sparkles size={14} aria-hidden="true" /> Tutor de IA para ENEM e vestibular
        </p>
        <h1 className={estilo.titulo} aria-label={TITULO}>
          {TITULO.split("").map((letra, indice) => (
            <span key={indice} className={estilo.letra} style={{ "--i": indice } as CSSProperties} aria-hidden="true">
              {letra === " " ? "\u00A0" : letra}
            </span>
          ))}
        </h1>
        <p className={estilo.sub}>
          Pergunte qualquer dúvida. A Somini explica com fonte e transforma em aula, prova e revisão — no seu ritmo.
        </p>
        <button ref={botaoRef} type="button" className={estilo.entrar} onClick={fechar}>
          Entrar na Somini Academy
          <ArrowRight size={18} aria-hidden="true" />
        </button>
        <p className={estilo.dica}>Mova o mouse: a tela reage a você. Pressione Esc para pular.</p>
      </div>
    </div>
  );
}
