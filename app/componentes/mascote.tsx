"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { prefereMenosMovimento } from "../ui/movimento";
import estilo from "./mascote.module.css";

const Robô3D = dynamic(() => import("./robo-3d").then((m) => ({ default: m.Robo3D })), { ssr: false });

const CONSULTA_MOVIMENTO = "(prefers-reduced-motion: reduce)";

function assinarMovimento(avisar: () => void) {
  const consulta = window.matchMedia?.(CONSULTA_MOVIMENTO);
  consulta?.addEventListener("change", avisar);
  return () => consulta?.removeEventListener("change", avisar);
}

function movimentoReduzido() {
  return prefereMenosMovimento();
}

const DICAS = [
  "Oi! Clique em mim quando travar numa matéria.",
  "Dica: comece perguntando o recorte — 'fotossíntese no ENEM', por exemplo.",
  "Errou um cartão? Ele volta na revisão, sem drama.",
  "No simulado do dia, cada erro vira revisão automática.",
  "Peça mapa mental quando a matéria parecer um emaranhado.",
  "Redação ENEM: cole o tema e eu corrijo por competência.",
];

export function Mascote() {
  const [indice, setIndice] = useState(0);
  const [visivel, setVisivel] = useState(false);
  const [pulando, setPulando] = useState(false);
  const [tocou, setTocou] = useState(0);
  const reduzido = useSyncExternalStore(assinarMovimento, movimentoReduzido, () => false);
  const alternarRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const base = window.setTimeout(() => setVisivel(true), 900);
    const alternar = window.setInterval(() => {
      setIndice((valor) => (valor + 1) % DICAS.length);
    }, 9000);
    alternarRef.current = alternar;
    return () => {
      window.clearTimeout(base);
      window.clearInterval(alternar);
      alternarRef.current = undefined;
    };
  }, [reduzido]);

  const aoClicar = () => {
    setTocou((valor) => valor + 1);
    setPulando(true);
    window.setTimeout(() => setPulando(false), 640);
    setVisivel(true);
    setIndice((valor) => (valor + 1) % DICAS.length);
    if (alternarRef.current) {
      window.clearInterval(alternarRef.current);
      alternarRef.current = window.setInterval(() => setIndice((valor) => (valor + 1) % DICAS.length), 9000);
    }
  };

  const balao: ReactNode = visivel || reduzido ? (
    <p className={estilo.balao} role="status">
      {DICAS[indice]}
    </p>
  ) : null;

  return (
    <div className={estilo.raiz} data-pulando={pulando || undefined} aria-hidden={false}>
      {balao}
      <button
        type="button"
        className={estilo.botao}
        onClick={aoClicar}
        aria-label="Mascote Somini: mostrar dica de estudo"
        title="Clique para uma dica"
      >
        <Robô3D impulso={tocou} />
      </button>
      <span className={estilo.fecharWrap}>
        <button
          type="button"
          className={estilo.fechar}
          aria-label="Esconder mascote"
          onClick={() => setVisivel(false)}
        >
          <X size={12} aria-hidden="true" />
        </button>
      </span>
      <span className={estilo.srOnly}>
        Dicas rápidas de estudo. <Link href="/estudo">Ir para o tutor</Link>
      </span>
    </div>
  );
}
