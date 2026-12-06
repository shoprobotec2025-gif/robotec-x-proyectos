/* Fondo espacial interactivo: estrellas que avanzan, estrellas fugaces y reacción al cursor. */
{
  const cv = document.getElementById('cielo');
  if (cv) {
    const cx = cv.getContext('2d');
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, st = [], fug = [];
    const raton = { x: -999, y: -999, px: 0, py: 0, activo: false };
    const RADIO = 150;

    function tam() {
      const r = devicePixelRatio || 1;
      W = innerWidth; H = innerHeight;
      cv.width = W * r; cv.height = H * r;
      cx.setTransform(r, 0, 0, r, 0, 0);
      st = Array.from({ length: Math.round(W * H / 2400) }, () => ({
        x: Math.random() * W, y: Math.random() * H, z: Math.random() * 0.9 + 0.1,
        t: Math.random() * 6.28, dx: 0, dy: 0
      }));
    }

    function cuadro() {
      cx.clearRect(0, 0, W, H);
      // paralaje suave hacia la posición del cursor
      const ox = raton.activo ? (raton.x - W / 2) : 0, oy = raton.activo ? (raton.y - H / 2) : 0;
      raton.px += (ox - raton.px) * 0.05; raton.py += (oy - raton.py) * 0.05;

      if (raton.activo && !quieto) {
        const g = cx.createRadialGradient(raton.x, raton.y, 0, raton.x, raton.y, RADIO * 1.4);
        g.addColorStop(0, 'rgba(90,150,255,.22)'); g.addColorStop(1, 'rgba(90,150,255,0)');
        cx.fillStyle = g; cx.fillRect(raton.x - RADIO * 1.5, raton.y - RADIO * 1.5, RADIO * 3, RADIO * 3);
      }

      for (const s of st) {
        if (!quieto) {
          s.y += s.z * 0.35; s.x += s.z * 0.12; s.t += 0.03;
          if (s.y > H) s.y = 0; if (s.x > W) s.x = 0;
        }
        let x = s.x - raton.px * s.z * 0.03, y = s.y - raton.py * s.z * 0.03;
        let brillo = 0;
        if (raton.activo && !quieto) {
          const vx = x - raton.x, vy = y - raton.y, d = Math.hypot(vx, vy);
          if (d < RADIO) {
            const f = (1 - d / RADIO);
            s.dx += (vx / (d || 1)) * f * 2.2; s.dy += (vy / (d || 1)) * f * 2.2;
            brillo = f;
            cx.globalAlpha = f * 0.5 * s.z; cx.strokeStyle = '#8fb6ff'; cx.lineWidth = 1;
            cx.beginPath(); cx.moveTo(raton.x, raton.y); cx.lineTo(x + s.dx, y + s.dy); cx.stroke();
          }
        }
        s.dx *= 0.9; s.dy *= 0.9;
        x += s.dx; y += s.dy;
        const a = 0.45 + 0.55 * Math.abs(Math.sin(s.t));
        cx.globalAlpha = Math.min(1, a * s.z + brillo);
        cx.fillStyle = brillo > 0.3 ? '#cfe0ff' : (s.z > 0.8 ? '#ffe9a8' : '#ffffff');
        cx.beginPath(); cx.arc(x, y, s.z * 1.7 + brillo * 1.5, 0, 6.283); cx.fill();
      }

      if (!quieto && Math.random() < 0.006) fug.push({ x: Math.random() * W, y: Math.random() * H * 0.5, v: 7 + Math.random() * 5, l: 1 });
      for (const f of fug) {
        cx.globalAlpha = f.l; cx.strokeStyle = '#fff'; cx.lineWidth = 2;
        cx.beginPath(); cx.moveTo(f.x, f.y); cx.lineTo(f.x - f.v * 9, f.y - f.v * 4); cx.stroke();
        f.x += f.v; f.y += f.v * 0.45; f.l -= 0.02;
      }
      fug = fug.filter(f => f.l > 0);
      cx.globalAlpha = 1;
      if (!quieto) requestAnimationFrame(cuadro);
    }

    addEventListener('pointermove', ev => { raton.x = ev.clientX; raton.y = ev.clientY; raton.activo = true; }, { passive: true });
    addEventListener('mouseout', ev => { if (!ev.relatedTarget) raton.activo = false; });
    addEventListener('pointerup', ev => { if (ev.pointerType !== 'mouse') raton.activo = false; });
    addEventListener('blur', () => { raton.activo = false; });
    tam(); cuadro();
    addEventListener('resize', () => { tam(); if (quieto) cuadro(); });
  }
}

/* Botón de pantalla completa (también con la tecla F). */
{
  const b = document.getElementById('pantalla');
  const raiz = document.documentElement;
  const pedir = raiz.requestFullscreen || raiz.webkitRequestFullscreen;
  const salir = document.exitFullscreen || document.webkitExitFullscreen;
  const actual = () => document.fullscreenElement || document.webkitFullscreenElement;
  if (b && pedir) {
    b.hidden = false;
    const alternar = () => {
      try {
        const r = actual() ? salir.call(document) : pedir.call(raiz);
        if (r && r.catch) r.catch(() => {});
      } catch (err) { /* el navegador no lo permite */ }
    };
    const pintar = () => {
      const on = !!actual();
      b.classList.toggle('activa', on);
      b.setAttribute('aria-label', on ? 'Salir de pantalla completa' : 'Pantalla completa');
      b.title = on ? 'Salir de pantalla completa (F)' : 'Pantalla completa (F)';
    };
    b.addEventListener('click', alternar);
    document.addEventListener('fullscreenchange', pintar);
    document.addEventListener('webkitfullscreenchange', pintar);
    addEventListener('keydown', ev => {
      if ((ev.key === 'f' || ev.key === 'F') && !ev.ctrlKey && !ev.metaKey && !ev.altKey &&
          !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName || '')) alternar();
    });
  }
}
