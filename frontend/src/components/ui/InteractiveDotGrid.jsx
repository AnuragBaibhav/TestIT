"use client";

import { useEffect, useRef } from "react";

export default function InteractiveDotGrid() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const spacing = 24;
    const influenceRadius = 155;
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let animId = 0;

    const mouse = {
      targetX: -9999,
      targetY: -9999,
      x: -9999,
      y: -9999,
      normX: 0,
      normY: 0,
      active: false,
    };

    const getPalette = () => {
      const isDark =
        document.documentElement.getAttribute("data-theme") !== "light";
      return {
        isDark,
        baseDot: isDark ? "rgba(255, 255, 255, 0.15)" : "rgba(17, 17, 17, 0.15)",
        blueRgb: isDark ? "59, 130, 246" : "47, 128, 237",
        yellowRgb: "255, 210, 63",
        glowInner: isDark
          ? "rgba(47, 128, 237, 0.11)"
          : "rgba(47, 128, 237, 0.08)",
        glowEdge: isDark
          ? "rgba(255, 210, 63, 0.04)"
          : "rgba(255, 210, 63, 0.05)",
      };
    };

    let palette = getPalette();

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reducedMotion) drawStatic();
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = palette.baseDot;
      for (let x = 12; x < width + spacing; x += spacing) {
        for (let y = 12; y < height + spacing; y += spacing) {
          ctx.beginPath();
          ctx.arc(x, y, 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const renderFrame = () => {
      // Smooth spring damping toward target pointer
      mouse.x += (mouse.targetX - mouse.x) * 0.16;
      mouse.y += (mouse.targetY - mouse.y) * 0.16;

      ctx.clearRect(0, 0, width, height);

      // Subtle ambient radial halo following cursor
      if (mouse.active && mouse.x > -500) {
        const grad = ctx.createRadialGradient(
          mouse.x,
          mouse.y,
          0,
          mouse.x,
          mouse.y,
          influenceRadius * 1.45,
        );
        grad.addColorStop(0, palette.glowInner);
        grad.addColorStop(0.55, palette.glowEdge);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Subtle global field drift tied smoothly to pointer position
      const shiftX = mouse.active ? -mouse.normX * 8 : 0;
      const shiftY = mouse.active ? -mouse.normY * 8 : 0;

      for (let gx = -spacing; gx < width + spacing * 2; gx += spacing) {
        for (let gy = -spacing; gy < height + spacing * 2; gy += spacing) {
          const baseX = gx + 12 + shiftX;
          const baseY = gy + 12 + shiftY;

          let drawX = baseX;
          let drawY = baseY;
          let radius = 1.15;

          if (mouse.active && mouse.x > -500) {
            const dx = baseX - mouse.x;
            const dy = baseY - mouse.y;
            const distSq = dx * dx + dy * dy;

            if (distSq < influenceRadius * influenceRadius) {
              const dist = Math.sqrt(distSq) || 1;
              const strength = 1 - dist / influenceRadius;
              const eased = strength * strength;

              // Dynamic radial push + scale up
              const push = eased * 7.5;
              drawX += (dx / dist) * push;
              drawY += (dy / dist) * push;
              radius = 1.15 + eased * 1.95;

              const isInnerYellow = strength > 0.68 && (gx + gy) % 48 === 0;
              ctx.fillStyle = isInnerYellow
                ? `rgba(${palette.yellowRgb}, ${0.35 + strength * 0.65})`
                : `rgba(${palette.blueRgb}, ${0.22 + strength * 0.72})`;

              ctx.beginPath();
              ctx.arc(drawX, drawY, radius, 0, Math.PI * 2);
              ctx.fill();
              continue;
            }
          }

          ctx.fillStyle = palette.baseDot;
          ctx.beginPath();
          ctx.arc(drawX, drawY, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      animId = requestAnimationFrame(renderFrame);
    };

    const onPointerMove = (e) => {
      mouse.targetX = e.clientX;
      mouse.targetY = e.clientY;
      mouse.normX = (e.clientX / (width || 1) - 0.5) * 2;
      mouse.normY = (e.clientY / (height || 1) - 0.5) * 2;
      if (!mouse.active) {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
        mouse.active = true;
      }
    };

    const onPointerLeave = () => {
      mouse.active = false;
    };

    const themeObserver = new MutationObserver(() => {
      palette = getPalette();
      if (reducedMotion) drawStatic();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class"],
    });

    resize();
    window.addEventListener("resize", resize);

    if (!reducedMotion) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.addEventListener("mouseleave", onPointerLeave);
      animId = requestAnimationFrame(renderFrame);
    } else {
      drawStatic();
    }

    return () => {
      cancelAnimationFrame(animId);
      themeObserver.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0"
    />
  );
}
