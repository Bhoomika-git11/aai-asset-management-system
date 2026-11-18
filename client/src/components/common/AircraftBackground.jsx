import { useEffect, useRef } from 'react';

export default function AircraftBackground({ isDayMode = false }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const mouseRef = useRef({ x: -200, y: -200, prevX: -200, prevY: -200, active: false, speed: 0 });
  const isDayRef = useRef(isDayMode);

  useEffect(() => {
    isDayRef.current = isDayMode;
  }, [isDayMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = window.innerWidth;
    let h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;

    // Mouse movement listener for AAI Radar cursor effect
    const handleMouseMove = (e) => {
      const dx = e.clientX - mouseRef.current.x;
      const dy = e.clientY - mouseRef.current.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      mouseRef.current.prevX = mouseRef.current.x;
      mouseRef.current.prevY = mouseRef.current.y;
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
      mouseRef.current.active = true;
      mouseRef.current.speed = dist;

      // Add jet beacon spark particles on mouse movement
      if (dist > 3 && cursorSparks.length < 60) {
        cursorSparks.push({
          x: e.clientX,
          y: e.clientY,
          vx: (Math.random() - 0.5) * 1.5 - dx * 0.1,
          vy: (Math.random() - 0.5) * 1.5 - dy * 0.1,
          size: Math.random() * 2.5 + 1,
          life: 1,
          maxLife: 30 + Math.random() * 20,
          color: isDayRef.current ? '#0284c7' : (Math.random() < 0.5 ? '#38bdf8' : '#fbbf24'),
        });
      }
    };

    const handleMouseLeave = () => {
      mouseRef.current.active = false;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);

    // Cursor beacon sparks array
    const cursorSparks = [];

    // Background Sky / Cloud particles
    const PARTICLE_COUNT = 140;
    const particles = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        size: Math.random() < 0.7 ? 1 : Math.random() < 0.9 ? 1.8 : 2.5,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        color: Math.random() < 0.7 ? '#ffffff' : Math.random() < 0.9 ? '#38bdf8' : '#818cf8',
        opacity: 0.2 + Math.random() * 0.8,
        twinkleSpeed: 2000 + Math.random() * 3000,
        twinkleOffset: Math.random() * Math.PI * 2,
      });
    }

    // Daytime cloud structures
    const clouds = [
      { x: w * 0.1, y: h * 0.2, rx: 120, ry: 40, speed: 0.2 },
      { x: w * 0.55, y: h * 0.15, rx: 180, ry: 50, speed: 0.15 },
      { x: w * 0.8, y: h * 0.3, rx: 140, ry: 45, speed: 0.25 },
    ];

    // Aircraft fleet
    const aircraftFleet = [
      {
        id: 'AI-204',
        callsign: 'FL380 · AI-204 (DEL-BOM)',
        scale: 0.85,
        speed: 1.2,
        x: -100,
        y: h * 0.22,
        angle: Math.PI * 0.05,
        trail: [],
        maxTrailLength: 50,
        colorNight: '#38bdf8',
        colorDay: '#0284c7',
        lightsOffset: 0,
      },
      {
        id: 'AAI-001',
        callsign: 'FL320 · AAI-INSPECTION',
        scale: 0.65,
        speed: 0.8,
        x: w + 120,
        y: h * 0.45,
        angle: Math.PI * 1.02,
        trail: [],
        maxTrailLength: 60,
        colorNight: '#818cf8',
        colorDay: '#0369a1',
        lightsOffset: Math.PI / 2,
      },
      {
        id: 'IGO-881',
        callsign: 'FL290 · 6E-881 (DEL-BLR)',
        scale: 0.55,
        speed: 0.6,
        x: -80,
        y: h * 0.7,
        angle: -Math.PI * 0.02,
        trail: [],
        maxTrailLength: 35,
        colorNight: '#34d399',
        colorDay: '#059669',
        lightsOffset: Math.PI,
      },
      {
        id: 'JET-EXPRESS',
        callsign: 'FL410 · AAI-CARGO',
        scale: 1.05,
        speed: 1.5,
        x: w * 0.2,
        y: -150,
        angle: Math.PI * 0.26,
        trail: [],
        maxTrailLength: 55,
        colorNight: '#fbbf24',
        colorDay: '#d97706',
        lightsOffset: Math.PI * 1.5,
      }
    ];

    // Helper to draw aircraft
    const drawAircraft = (ctx, plane, time, isDay) => {
      const { scale, lightsOffset } = plane;
      const color = isDay ? plane.colorDay : plane.colorNight;

      ctx.save();
      ctx.translate(plane.x, plane.y);
      ctx.rotate(plane.angle);

      // Jet Engine Contrail Stream
      ctx.beginPath();
      for (let i = 0; i < plane.trail.length; i++) {
        const pt = plane.trail[i];
        const alpha = (i / plane.trail.length) * (isDay ? 0.6 : 0.45);
        const trailWidth = (1 - i / plane.trail.length) * (7 * scale) + 1;

        const dx = pt.x - plane.x;
        const dy = pt.y - plane.y;
        const localX = dx * Math.cos(-plane.angle) - dy * Math.sin(-plane.angle);
        const localY = dx * Math.sin(-plane.angle) + dy * Math.cos(-plane.angle);

        if (i === 0) ctx.moveTo(localX, localY);
        else ctx.lineTo(localX, localY);

        ctx.strokeStyle = isDay ? 'rgba(255,255,255,0.7)' : color;
        ctx.lineWidth = trailWidth;
        ctx.globalAlpha = alpha;
      }
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Glow behind engine
      const glowGrad = ctx.createRadialGradient(0, 0, 2 * scale, 0, 0, 25 * scale);
      glowGrad.addColorStop(0, isDay ? 'rgba(255,255,255,0.8)' : color);
      glowGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 25 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Aircraft Fuselage & Wings
      ctx.fillStyle = isDay ? '#1e293b' : '#f8fafc';
      ctx.strokeStyle = isDay ? '#0284c7' : '#38bdf8';
      ctx.lineWidth = 1;

      ctx.beginPath();
      ctx.moveTo(35 * scale, 0);
      ctx.lineTo(-5 * scale, 28 * scale);
      ctx.lineTo(-10 * scale, 8 * scale);
      ctx.lineTo(-25 * scale, 12 * scale);
      ctx.lineTo(-30 * scale, 0);
      ctx.lineTo(-25 * scale, -12 * scale);
      ctx.lineTo(-10 * scale, -8 * scale);
      ctx.lineTo(-5 * scale, -28 * scale);
      ctx.closePath();
      ctx.fill();

      // Cockpit Glass
      ctx.fillStyle = isDay ? '#38bdf8' : '#0f172a';
      ctx.beginPath();
      ctx.moveTo(25 * scale, 0);
      ctx.lineTo(15 * scale, 3 * scale);
      ctx.lineTo(15 * scale, -3 * scale);
      ctx.closePath();
      ctx.fill();

      // Strobes & Nav Lights
      const strobeTime = (time / 400 + lightsOffset) % (Math.PI * 2);
      const isStrobeOn = Math.sin(strobeTime) > 0.5;

      // Red Left Wingtip
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(-5 * scale, -28 * scale, 3 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Green Right Wingtip
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(-5 * scale, 28 * scale, 3 * scale, 0, Math.PI * 2);
      ctx.fill();

      // White Tail Strobe
      if (isStrobeOn) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-30 * scale, 0, 4 * scale, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // Callsign HUD Tag
      ctx.save();
      ctx.font = `600 ${Math.max(10, Math.round(11 * scale))}px monospace`;
      ctx.fillStyle = isDay ? '#0369a1' : color;
      ctx.globalAlpha = isDay ? 0.9 : 0.75;
      ctx.fillText(plane.callsign, plane.x + 35 * scale, plane.y - 15 * scale);

      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.moveTo(plane.x + 35 * scale, plane.y - 12 * scale);
      ctx.lineTo(plane.x + 95 * scale, plane.y - 12 * scale);
      ctx.strokeStyle = isDay ? '#0284c7' : color;
      ctx.lineWidth = 0.8;
      ctx.stroke();

      ctx.restore();
    };

    // Draw AAI Cursor Radar Target Effect
    const drawAAICursorRadar = (ctx, time, isDay) => {
      const mouse = mouseRef.current;
      if (!mouse.active) return;

      const mainColor = isDay ? '#0284c7' : '#38bdf8';
      const accentColor = isDay ? '#0369a1' : '#fbbf24';

      ctx.save();

      // Draw Cursor Spark Trails
      for (let i = cursorSparks.length - 1; i >= 0; i--) {
        const s = cursorSparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life++;

        const alpha = (1 - s.life / s.maxLife);
        if (alpha <= 0) {
          cursorSparks.splice(i, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * alpha, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.globalAlpha = alpha * (isDay ? 0.8 : 0.9);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Rotating Radar Scope Ring around Cursor
      const radarRadius = 26;
      const angle = (time / 1000) % (Math.PI * 2);

      // Outer dashed ring
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.arc(mouse.x, mouse.y, radarRadius, 0, Math.PI * 2);
      ctx.strokeStyle = mainColor;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.setLineDash([]);

      // Rotating Radar Sweep Hand
      ctx.beginPath();
      ctx.moveTo(mouse.x, mouse.y);
      ctx.lineTo(
        mouse.x + Math.cos(angle) * (radarRadius + 4),
        mouse.y + Math.sin(angle) * (radarRadius + 4)
      );
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Crosshair lines
      ctx.beginPath();
      ctx.moveTo(mouse.x - radarRadius - 8, mouse.y);
      ctx.lineTo(mouse.x - radarRadius + 2, mouse.y);
      ctx.moveTo(mouse.x + radarRadius - 2, mouse.y);
      ctx.lineTo(mouse.x + radarRadius + 8, mouse.y);

      ctx.moveTo(mouse.x, mouse.y - radarRadius - 8);
      ctx.lineTo(mouse.x, mouse.y - radarRadius + 2);
      ctx.moveTo(mouse.x, mouse.y + radarRadius - 2);
      ctx.lineTo(mouse.x, mouse.y + radarRadius + 8);
      ctx.strokeStyle = mainColor;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Center target dot
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = accentColor;
      ctx.fill();

      // Find closest aircraft to draw AAI Intercept Vector Line
      let closestPlane = null;
      let minDistance = 9999;

      for (const p of aircraftFleet) {
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < minDistance) {
          minDistance = dist;
          closestPlane = p;
        }
      }

      if (closestPlane && minDistance < 400) {
        ctx.beginPath();
        ctx.setLineDash([2, 5]);
        ctx.moveTo(mouse.x, mouse.y);
        ctx.lineTo(closestPlane.x, closestPlane.y);
        ctx.strokeStyle = isDay ? 'rgba(2, 132, 199, 0.4)' : 'rgba(56, 189, 248, 0.5)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // HUD Radar Telemetry Box
      const estimatedAlt = Math.max(1200, Math.round((h - mouse.y) * 35));
      const lat = (28.5562 + (h / 2 - mouse.y) * 0.0001).toFixed(4);
      const lon = (77.1000 + (mouse.x - w / 2) * 0.0001).toFixed(4);

      ctx.font = '600 10px monospace';
      ctx.fillStyle = isDay ? '#0284c7' : '#38bdf8';
      ctx.fillText(`AAI ATC RADAR`, mouse.x + radarRadius + 10, mouse.y - 12);
      ctx.fillStyle = isDay ? '#0369a1' : '#94a3b8';
      ctx.fillText(`POS: ${lat}°N ${lon}°E`, mouse.x + radarRadius + 10, mouse.y + 2);
      ctx.fillText(`ALT: ${estimatedAlt} FT`, mouse.x + radarRadius + 10, mouse.y + 15);

      ctx.restore();
    };

    // Main Animation Loop
    const draw = (time = performance.now()) => {
      const isDay = isDayRef.current;

      // Render Sky Background
      if (isDay) {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
        skyGrad.addColorStop(0, '#0284c7');  // Vibrant Sky Blue
        skyGrad.addColorStop(0.5, '#38bdf8');
        skyGrad.addColorStop(1, '#e0f2fe');  // Soft Daylight Azure
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, h);

        // Render Daylight Clouds
        for (const cloud of clouds) {
          if (!prefersReduced) {
            cloud.x += cloud.speed;
            if (cloud.x - cloud.rx > w) cloud.x = -cloud.rx;
          }
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(cloud.x, cloud.y, cloud.rx, cloud.ry, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
          ctx.fill();
          ctx.restore();
        }
      } else {
        // Night Sky
        ctx.fillStyle = '#030712';
        ctx.fillRect(0, 0, w, h);

        // Night Grid Lines
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.03)';
        ctx.lineWidth = 1;
        const step = 80;
        for (let x = 0; x < w; x += step) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
        }
        for (let y = 0; y < h; y += step) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }

        // Radar Sweep Rings
        const centerX = w / 2;
        const centerY = h * 1.1;
        ctx.strokeStyle = 'rgba(14, 165, 233, 0.05)';
        ctx.lineWidth = 1.5;
        [w * 0.25, w * 0.5, w * 0.75].forEach((r) => {
          ctx.beginPath(); ctx.arc(centerX, centerY, r, Math.PI, 0); ctx.stroke();
        });

        // Stars
        for (const p of particles) {
          if (!prefersReduced) {
            p.x += p.vx; p.y += p.vy;
            if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
            if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;

            const twinkle = Math.sin(time / p.twinkleSpeed + p.twinkleOffset);
            p.opacity = 0.2 + (twinkle + 1) * 0.35;
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.opacity;
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Render Aircraft Fleet
      for (const plane of aircraftFleet) {
        if (!prefersReduced) {
          plane.trail.unshift({ x: plane.x, y: plane.y });
          if (plane.trail.length > plane.maxTrailLength) {
            plane.trail.pop();
          }

          plane.x += Math.cos(plane.angle) * plane.speed;
          plane.y += Math.sin(plane.angle) * plane.speed;

          const margin = 200;
          if (plane.x > w + margin || plane.x < -margin || plane.y > h + margin || plane.y < -margin) {
            if (plane.angle > -Math.PI / 2 && plane.angle < Math.PI / 2) {
              plane.x = -margin;
              plane.y = Math.random() * (h * 0.8) + h * 0.1;
            } else if (plane.angle === Math.PI * 0.26) {
              plane.x = Math.random() * (w * 0.5) - 100;
              plane.y = -margin;
            } else {
              plane.x = w + margin;
              plane.y = Math.random() * (h * 0.8) + h * 0.1;
            }
            plane.trail = [];
          }
        }

        drawAircraft(ctx, plane, time, isDay);
      }

      // Draw AAI Mouse Cursor Radar Tracker
      drawAAICursorRadar(ctx, time, isDay);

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
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 0 }}
    />
  );
}
