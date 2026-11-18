import { useEffect, useRef } from 'react';

export default function StarfieldCanvas() {
  const canvasRef = useRef(null);
  const animRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Check reduced motion
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = window.innerWidth;
    let h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;

    const PARTICLE_COUNT = 180;
    const particles = [];

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const rand = Math.random();
      let color;
      if (rand < 0.7) color = '#ffffff';
      else if (rand < 0.9) color = '#00e5cc';
      else color = '#add8e6';

      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        size: Math.random() < 0.7 ? 1 : Math.random() < 0.9 ? 1.5 : 2,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        color,
        opacity: 0.2 + Math.random() * 0.8,
        twinkleSpeed: 2000 + Math.random() * 3000,
        twinkleOffset: Math.random() * Math.PI * 2,
      });
    }

    const draw = (time) => {
      ctx.fillStyle = '#050a18';
      ctx.fillRect(0, 0, w, h);

      for (const p of particles) {
        if (!prefersReduced) {
          p.x += p.vx;
          p.y += p.vy;

          // Edge wrapping
          if (p.x < 0) p.x = w;
          if (p.x > w) p.x = 0;
          if (p.y < 0) p.y = h;
          if (p.y > h) p.y = 0;

          // Twinkle
          const twinkle = Math.sin((time / p.twinkleSpeed) + p.twinkleOffset);
          p.opacity = 0.2 + (twinkle + 1) * 0.4; // 0.2 to 1.0
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.opacity;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);

    const handleResize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w;
      canvas.height = h;
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full"
      style={{ zIndex: 0 }}
    />
  );
}
