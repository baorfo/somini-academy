"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

type Corpo = { mesh: THREE.Mesh; baseY: number; fase: number };

export function Robo3D({ impulso = 0 }: { impulso?: number }) {
  const caixaRef = useRef<HTMLDivElement>(null);
  const impulsoRef = useRef(impulso);

  useEffect(() => {
    impulsoRef.current = impulso;
  }, [impulso]);

  useEffect(() => {
    const caixa = caixaRef.current;
    if (!caixa) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      caixa.dataset.falhou = "true";
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(132, 132);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute("aria-hidden", "true");
    caixa.appendChild(renderer.domElement);

    const cena = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
    camera.position.set(0, 1.1, 6.4);

    cena.add(new THREE.HemisphereLight(0xffffff, 0x1a1033, 1.15));
    const chave = new THREE.DirectionalLight(0xffffff, 2.2);
    chave.position.set(3.5, 5, 4);
    cena.add(chave);
    const rim = new THREE.DirectionalLight(0x7cFFCB, 1.2);
    rim.position.set(-4, 2, -3);
    cena.add(rim);
    const baixo = new THREE.PointLight(0x00cfff, 12, 12);
    baixo.position.set(0, -1.5, 3);
    cena.add(baixo);

    const grupo = new THREE.Group();
    cena.add(grupo);

    const barro = (cor: number) =>
      new THREE.MeshStandardMaterial({ color: cor, roughness: 0.82, metalness: 0.04 });
    const brilho = new THREE.MeshStandardMaterial({
      color: 0x1b1030,
      emissive: 0x00cfff,
      emissiveIntensity: 1.6,
      roughness: 0.25,
    });

    const materiais: THREE.Material[] = [barro(0xf2c9a0), barro(0xe8b07d), brilho];
    const geometrias: THREE.BufferGeometry[] = [];

    const esfera = (r: number, x: number, y: number, z: number, material: THREE.Material, yEscala = 1) => {
      const geo = new THREE.SphereGeometry(r, 40, 32);
      geometrias.push(geo);
      const mesh = new THREE.Mesh(geo, material);
      mesh.position.set(x, y, z);
      mesh.scale.set(1, yEscala, 1);
      grupo.add(mesh);
      materiais.push(material);
      return mesh;
    };

    const corpo = esfera(0.72, 0, 0.55, 0, barro(0xf2c9a0), 0.92);
    const pescoco = esfera(0.22, 0, 1.28, 0, barro(0xe8b07d), 0.8);
    const cabeca = esfera(0.95, 0, 2.35, 0, barro(0xf6d3ab), 0.92);

    const visorGeo = new THREE.SphereGeometry(0.78, 40, 28, -0.72, 1.44, 0.95, 1.05);
    geometrias.push(visorGeo);
    const visor = new THREE.Mesh(visorGeo, brilho);
    visor.position.set(0, 2.38, 0.28);
    visor.rotation.set(0.12, 0, 0);
    grupo.add(visor);
    materiais.push(brilho);

    const olhos: THREE.Mesh[] = [];
    for (const lado of [-1, 1]) {
      const olho = esfera(0.15, lado * 0.34, 2.5, 0.98, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2.2, roughness: 0.2 }), 1.35);
      olhos.push(olho);
    }

    const antenaGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.55, 12);
    geometrias.push(antenaGeo);
    const antena = new THREE.Mesh(antenaGeo, barro(0xe8b07d));
    antena.position.set(0, 3.45, 0);
    antena.rotation.z = -0.18;
    grupo.add(antena);
    const bola = esfera(0.17, 0.1, 3.78, 0, new THREE.MeshStandardMaterial({ color: 0x7cFFCB, emissive: 0x7cFFCB, emissiveIntensity: 1.4, roughness: 0.3 }));

    const bracos: Corpo[] = [];
    for (const lado of [-1, 1]) {
      const ombro = esfera(0.3, lado * 0.78, 0.85, 0, barro(0xf2c9a0));
      const mao = esfera(0.24, lado * 1.02, 0.08, 0.1, barro(0xe8b07d));
      bracos.push({ mesh: ombro, baseY: ombro.position.y, fase: lado < 0 ? 0 : Math.PI });
      bracos.push({ mesh: mao, baseY: mao.position.y, fase: lado < 0 ? 0.4 : Math.PI + 0.4 });
    }

    const pes: THREE.Mesh[] = [];
    for (const lado of [-1, 1]) {
      const pe = esfera(0.34, lado * 0.38, -0.18, 0.18, barro(0xe8b07d), 0.55);
      pes.push(pe);
    }

    const sombraGeo = new THREE.CircleGeometry(1.25, 40);
    geometrias.push(sombraGeo);
    const sombra = new THREE.Mesh(
      sombraGeo,
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 }),
    );
    sombra.rotation.x = -Math.PI / 2;
    sombra.position.y = -0.58;
    cena.add(sombra);
    const sombraMat = sombra.material as THREE.MeshBasicMaterial;

    grupo.position.y = -0.35;

    const ponteiro = { x: 0, y: 0, ativo: false };
    const aoMover = (evento: globalThis.PointerEvent) => {
      ponteiro.x = (evento.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      ponteiro.y = (evento.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      ponteiro.ativo = true;
    };
    const aoSair = () => {
      ponteiro.ativo = false;
    };
    window.addEventListener("pointermove", aoMover, { passive: true });
    document.documentElement.addEventListener("pointerleave", aoSair);

    let raf = 0;
    let piscar = 0;
    let ultimoImpulso = impulsoRef.current;
    let pulo = 0;
    const inicio = performance.now();
    const relogio = new THREE.Clock();
    relogio.autoStart = false;
    let tempoAcumulado = 0;
    let ultimoQuadro = performance.now();

    let rodando = true;
    const aoPerder = () => {
      rodando = false;
      window.cancelAnimationFrame(raf);
    };
    renderer.domElement.addEventListener("webglcontextlost", aoPerder);

    const quadro = () => {
      if (!rodando) return;
      raf = window.requestAnimationFrame(quadro);
      const agoraMs = performance.now();
      const delta = Math.min(agoraMs - ultimoQuadro, 100) / 1000;
      ultimoQuadro = agoraMs;
      const reduzidoAgora = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
      tempoAcumulado += delta * (reduzidoAgora ? 0.35 : 1);
      const t = tempoAcumulado;
      const agora = agoraMs;

      if (impulsoRef.current !== ultimoImpulso) {
        ultimoImpulso = impulsoRef.current;
        pulo = agora;
      }
      const desdePulo = agora - pulo;
      const salto = pulo && desdePulo < 640 ? Math.sin((desdePulo / 640) * Math.PI) * 0.55 : 0;

      const alvoY = ponteiro.ativo ? THREE.MathUtils.clamp(-ponteiro.y, -1, 1) * 0.22 : 0;
      const alvoX = ponteiro.ativo ? THREE.MathUtils.clamp(ponteiro.x, -1, 1) * 0.38 : 0;
      cabeca.rotation.y += (alvoX - cabeca.rotation.y) * 0.07;
      cabeca.rotation.x += (alvoY - cabeca.rotation.x) * 0.07;
      visor.rotation.y = cabeca.rotation.y;
      visor.rotation.x = cabeca.rotation.x + 0.12;
      for (const olho of olhos) {
        olho.position.y = 2.5 + cabeca.rotation.x * 0.18;
        olho.position.x = (olho.position.x < 0 ? -0.34 : 0.34) + cabeca.rotation.y * 0.14;
      }

      const andar = Math.sin(t * 2.1);
      grupo.position.y = -0.35 + Math.abs(Math.sin(t * 4.2)) * 0.06 + salto;
      grupo.rotation.z = andar * 0.045;
      corpo.rotation.z = andar * 0.03;
      cabeca.position.y = 2.35 + Math.sin(t * 2.1) * 0.045 + salto * 0.25;
      cabeca.rotation.z = Math.sin(t * 1.4) * 0.04;
      bola.position.y = 3.78 + Math.sin(t * 3) * 0.05;
      antena.rotation.z = -0.18 + Math.sin(t * 2.3) * 0.08;

      for (let i = 0; i < bracos.length; i++) {
        const braco = bracos[i]!;
        const acena = salto > 0.02 && i === 3;
        braco.mesh.position.y = braco.baseY + Math.sin(t * 4.2 + braco.fase) * (acena ? 0.6 : 0.12) + (acena ? Math.sin(t * 18) * 0.05 : 0);
      }
      pescoco.scale.y = 0.8 + Math.sin(t * 2.1) * 0.05;
      pes[0]!.position.y = -0.18 + (andar > 0 ? Math.abs(andar) * 0.08 : 0);
      pes[1]!.position.y = -0.18 + (andar < 0 ? Math.abs(andar) * 0.08 : 0);

      const proxPiscada = 2600 + ((Math.floor(t * 10) * 37) % 1800);
      if (t > piscar + proxPiscada / 1000) piscar = t;
      const piscando = t - piscar < 0.12;
      for (const olho of olhos) olho.scale.set(1, piscando ? 0.1 : 1.35, 1);

      const escalaSombra = 1 + salto * 0.35;
      sombra.scale.set(escalaSombra, escalaSombra, 1);
      sombraMat.opacity = 0.35 - salto * 0.12;

      camera.position.x += ((ponteiro.ativo ? ponteiro.x * 0.7 : 0) - camera.position.x) * 0.04;
      camera.position.y += ((ponteiro.ativo ? 1.1 - ponteiro.y * 0.35 : 1.1) - camera.position.y) * 0.04;
      camera.lookAt(0, 1.5, 0);

      void inicio;
      renderer.render(cena, camera);
    };
    quadro();

    return () => {
      rodando = false;
      window.cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", aoMover);
      document.documentElement.removeEventListener("pointerleave", aoSair);
      renderer.domElement.removeEventListener("webglcontextlost", aoPerder);
      for (const geo of geometrias) geo.dispose();
      for (const mat of materiais) mat.dispose();
      sombraMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={caixaRef} className="robo3d-caixa" aria-hidden="true" />;
}
