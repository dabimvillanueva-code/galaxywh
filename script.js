const c = document.getElementById('g');
const ctx = c.getContext('2d');
const hint = document.getElementById('hint');

let W, H, cx, cy, R;
function resize() {
  W = c.width = window.innerWidth;
  H = c.height = window.innerHeight;
  cx = W / 2; cy = H / 2;
  R = Math.min(W, H) * 0.38;
}
resize();

let rotX = 0.42, rotY = 0, spin = 0;
let drag = false, lx = 0, ly = 0;

let zoom = 1, targetZoom = 1;
const MAX_ZOOM = 15, HEART_ZOOM = 8;

c.addEventListener('wheel', e => {
  e.preventDefault();
  targetZoom = Math.min(MAX_ZOOM, Math.max(1, targetZoom - e.deltaY * 0.008));
  hint.style.opacity = 0;
}, { passive: false });

let lastPinchDist = null;
c.addEventListener('touchstart', e => {
  if (e.touches.length === 2) lastPinchDist = null;
  else { drag = true; lx = e.touches[0].clientX; ly = e.touches[0].clientY; }
});
c.addEventListener('touchmove', e => {
  e.preventDefault();
  if (e.touches.length === 2) {
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    const dist = Math.sqrt(dx*dx + dy*dy);
    if (lastPinchDist !== null) {
      targetZoom = Math.min(MAX_ZOOM, Math.max(1, targetZoom + (dist - lastPinchDist) * 0.02));
      hint.style.opacity = 0;
    }
    lastPinchDist = dist; drag = false;
  } else if (drag) {
    rotX += (e.touches[0].clientY - ly) * 0.008;
    rotY += (e.touches[0].clientX - lx) * 0.008;
    lx = e.touches[0].clientX; ly = e.touches[0].clientY;
  }
}, { passive: false });
c.addEventListener('touchend', () => { drag = false; lastPinchDist = null; });

c.addEventListener('mousedown', e => { drag = true; lx = e.clientX; ly = e.clientY; });
window.addEventListener('mousemove', e => {
  if (!drag) return;
  rotX += (e.clientY - ly) * 0.008;
  rotY += (e.clientX - lx) * 0.008;
  lx = e.clientX; ly = e.clientY;
});
window.addEventListener('mouseup', () => drag = false);

function proj(x, y, z, fov) {
  const safeZ = z + fov;
  const s = fov / (safeZ <= 0 ? 0.001 : safeZ);
  return { sx: cx + x * s, sy: cy + y * s, s };
}
function rx(x, y, z, a) {
  const co = Math.cos(a), si = Math.sin(a);
  return { x, y: y*co - z*si, z: y*si + z*co };
}
function ry(x, y, z, a) {
  const co = Math.cos(a), si = Math.sin(a);
  return { x: x*co + z*si, y, z: -x*si + z*co };
}

// ── Galaxy particles ──────────────────────────────────────
const pts = [];
for (let i = 0; i < 1800; i++) {
  const arm = i % 3;
  const t = Math.pow(Math.random(), 0.7);
  const d = 15 + t * R;
  const base = (arm / 3) * Math.PI * 2;
  const spread = (Math.random() - 0.5) * 0.5 * (1 - t * 0.5);
  const a = base + t * Math.PI * 3 + spread;
  const X = Math.cos(a) * d, Z = Math.sin(a) * d;
  const Y = (Math.random() - 0.5) * 18 * (1 - t * 0.8);
  let cr, cg, cb;
  if (t < 0.12)      { cr=255; cg=250; cb=210; }
  else if (t < 0.4) { cr=255; cg=150+Math.random()*80|0; cb=150+Math.random()*60|0; }
  else              { cr=200+Math.random()*55|0; cg=50+Math.random()*70|0; cb=80+Math.random()*80|0; }
  pts.push({ ox:X, oy:Y, oz:Z, r:0.5+Math.random()*(t<0.15?2:1.2), cr, cg, cb,
    ospeed:(0.0003+Math.random()*0.0004)/(0.3+t), angle:Math.random()*Math.PI*2 });
}

// ── Stars ─────────────────────────────────────────────────
const stars = Array.from({length:500}, () => ({
  x:(Math.random()-0.5)*window.innerWidth*2.5,
  y:(Math.random()-0.5)*window.innerHeight*2.5,
  z:(Math.random()-0.5)*1500, r:0.4+Math.random()*1.2
}));

// ── Inner dust ────────────────────────────────────────────
const innerDust = Array.from({length:60}, (_,i) => ({
  angle:(i/60)*Math.PI*2, dist:8+Math.random()*22,
  speed:(0.003+Math.random()*0.004)*(Math.random()<0.5?1:-1),
  r:0.8+Math.random()*1.8,
  cr:255, cg:120+Math.random()*100|0, cb:160+Math.random()*80|0
}));

// ── Heartbeat rhythm ──────────────────────────────────────
function heartbeat(t) {
  const cycle = (t % 1.4) / 1.4;
  if (cycle < 0.08) return 1 + Math.sin(cycle / 0.08 * Math.PI) * 0.22;
  if (cycle < 0.22) return 1 + Math.sin((cycle - 0.12) / 0.10 * Math.PI) * 0.13;
  return 1;
}

// ── Heart path ────────────────────────────────────────────
function heartPath() {
  ctx.beginPath();
  ctx.moveTo(0, 16);
  ctx.bezierCurveTo(-4,   7, -28,   5, -28, -13);
  ctx.bezierCurveTo(-28, -31, 0, -29, 0, -9);
  ctx.bezierCurveTo(0, -29, 28, -31, 28, -13);
  ctx.bezierCurveTo(28, 5, 4, 7, 0, 16);
  ctx.closePath();
}

// ── Draw heart ────────────────────────────────────────────
function drawHeart(alpha, sx, sy, scale, t) {
  const beat = heartbeat(t);
  const s = scale * beat;

  // Se fija scaleX en 1 para eliminar el giro sobre su propio eje
  const scaleX = 1;
  const isFront = true;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(s * scaleX, s);

  // Halo
  const glowR = 58 * beat / Math.max(0.15, Math.abs(scaleX));
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, glowR);
  glow.addColorStop(0,   `rgba(255,80,150,${alpha * 0.38 * beat})`);
  glow.addColorStop(0.5, `rgba(255,40,110,${alpha * 0.12})`);
  glow.addColorStop(1,   'rgba(200,20,90,0)');
  ctx.beginPath(); ctx.arc(0, 0, glowR, 0, Math.PI*2);
  ctx.fillStyle = glow; ctx.fill();

  // Saturn ring — back half
  const rX = 42, rY = 12, ringTilt = 0.28;
  ctx.save(); ctx.rotate(ringTilt);
  ctx.beginPath();
  ctx.ellipse(0, 2, rX, rY, 0, Math.PI, Math.PI*2);
  ctx.strokeStyle = `rgba(180,120,230,${alpha * 0.5})`;
  ctx.lineWidth = 4 / Math.abs(scaleX * s); ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 2, rX*1.2, rY*1.2, 0, Math.PI, Math.PI*2);
  ctx.strokeStyle = `rgba(230,170,255,${alpha * 0.22})`;
  ctx.lineWidth = 1.6 / Math.abs(scaleX * s); ctx.stroke();
  ctx.restore();

  // Heart fill & stroke
  const strokeColor = `rgba(255,160,210,${alpha * 0.95})`;
  const fillColor = `rgba(255,100,160,${alpha * 0.08})`;

  heartPath();
  ctx.fillStyle = fillColor; ctx.fill();
  heartPath();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.1 / Math.abs(scaleX * s); ctx.stroke();

  // Specular shine (front only)
  if (isFront) {
    heartPath();
    ctx.save(); ctx.clip();
    const shine = ctx.createRadialGradient(-9, -17, 0, -9, -17, 14);
    shine.addColorStop(0, `rgba(255,255,255,${alpha * 0.28})`);
    shine.addColorStop(1, 'rgba(255,200,230,0)');
    ctx.beginPath(); ctx.arc(-9, -17, 14, 0, Math.PI*2);
    ctx.fillStyle = shine; ctx.fill();
    ctx.restore();
  }

  // Saturn ring — front half
  ctx.save(); ctx.rotate(ringTilt);
  ctx.beginPath();
  ctx.ellipse(0, 2, rX, rY, 0, 0, Math.PI);
  ctx.strokeStyle = `rgba(220,160,255,${alpha * 0.9})`;
  ctx.lineWidth = 4 / Math.abs(scaleX * s); ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 2, rX*1.2, rY*1.2, 0, 0, Math.PI);
  ctx.strokeStyle = `rgba(255,210,255,${alpha * 0.4})`;
  ctx.lineWidth = 1.6 / Math.abs(scaleX * s); ctx.stroke();
  ctx.restore();

  ctx.restore();
}

// ── Main loop ─────────────────────────────────────────────
let lastTime = performance.now();
let spinSpeed = 0.002;
let heartTime = 0;

function draw(currentTime) {
  const dt = Math.min(50, currentTime - lastTime) / 16.666;
  lastTime = currentTime;

  // Rotación automática desactivada permanentemente:
  // spin += spinSpeed * dt; 
  
  zoom += (targetZoom - zoom) * 0.06 * dt;

  const fov = 600 / zoom;
  const tilt = rotX * (1 - Math.min(0.85, (zoom - 1) / (MAX_ZOOM * 0.9)));

  ctx.fillStyle = '#06030f';
  ctx.fillRect(0, 0, W, H);

  // Render Stars
  stars.forEach(s => {
    let p = ry(s.x, s.y, s.z, rotY * 0.05);
    p = rx(p.x, p.y, p.z, rotX * 0.05);
    const { sx, sy, s: sc } = proj(p.x, p.y, p.z, fov);
    if (sx < 0 || sx > W || sy < 0 || sy > H) return;
    ctx.beginPath(); ctx.arc(sx, sy, Math.max(0.1, s.r * sc), 0, Math.PI*2);
    ctx.fillStyle = 'rgb(255,220,130)'; ctx.fill();
  });

  let corePos = rx(0, 0, 0, tilt);
  corePos = ry(corePos.x, corePos.y, corePos.z, rotY);
  const coreProj = proj(corePos.x, corePos.y, corePos.z, fov);

  const buf = [];
  
  // Update & Push Galaxy Particles
  pts.forEach(p => {
    p.angle += p.ospeed * dt;
    const co = Math.cos(p.angle), si = Math.sin(p.angle);
    let x = p.ox*co - p.oz*si, z = p.ox*si + p.oz*co;
    let v = ry(x, p.oy, z, spin);
    v = rx(v.x, v.y, v.z, tilt);
    v = ry(v.x, v.y, v.z, rotY);
    const { sx, sy, s } = proj(v.x, v.y, v.z, fov);
    if (s <= 0) return;
    buf.push({ type:'particle', sx, sy, s, r:p.r, cr:p.cr, cg:p.cg, cb:p.cb, _z:v.z });
  });

  // Update & Push Inner Dust
  const dustAlpha = Math.max(0, (zoom - 2) / 5);
  if (dustAlpha > 0) {
    innerDust.forEach(d => {
      d.angle += d.speed * dt;
      let x = Math.cos(d.angle)*d.dist, z = Math.sin(d.angle)*d.dist;
      let v = rx(x, 0, z, tilt);
      v = ry(v.x, v.y, v.z, rotY);
      const { sx, sy, s } = proj(v.x, v.y, v.z, fov);
      if (s <= 0) return;
      buf.push({ type:'dust', sx, sy, s, r:d.r, cr:d.cr, cg:d.cg, cb:d.cb, _z:v.z });
    });
  }

  // Draw Depth Sorted Elements
  buf.sort((a, b) => a._z - b._z);
  buf.forEach(b => {
    if (b.type === 'particle') {
      const r = Math.max(0.3, b.r * b.s);
      ctx.beginPath(); ctx.arc(b.sx, b.sy, r, 0, Math.PI*2);
      ctx.fillStyle = `rgb(${b.cr},${b.cg},${b.cb})`; ctx.fill();
    } else {
      const r = Math.max(0.3, b.r * b.s * (zoom * 0.04));
      ctx.beginPath(); ctx.arc(b.sx, b.sy, r, 0, Math.PI*2);
      ctx.fillStyle = `rgba(${b.cr},150,180,${Math.min(dustAlpha, 0.7)})`; ctx.fill();
    }
  });

  // Core Glow
  if (coreProj.s > 0) {
    const sf = coreProj.s;
    const g1 = ctx.createRadialGradient(coreProj.sx, coreProj.sy, 0, coreProj.sx, coreProj.sy, 90*sf);
    g1.addColorStop(0, 'rgba(255,230,200,0.55)');
    g1.addColorStop(0.4, 'rgba(255,160,180,0.2)');
    g1.addColorStop(1, 'rgba(255,100,140,0)');
    ctx.beginPath(); ctx.arc(coreProj.sx, coreProj.sy, 90*sf, 0, Math.PI*2);
    ctx.fillStyle = g1; ctx.fill();

    const g2 = ctx.createRadialGradient(coreProj.sx, coreProj.sy, 0, coreProj.sx, coreProj.sy, 28*sf);
    g2.addColorStop(0, 'rgba(255,255,255,1)');
    g2.addColorStop(0.5, 'rgba(255,220,200,0.8)');
    g2.addColorStop(1, 'rgba(255,180,160,0)');
    ctx.beginPath(); ctx.arc(coreProj.sx, coreProj.sy, 28*sf, 0, Math.PI*2);
    ctx.fillStyle = g2; ctx.fill();
  }

  // Easter Egg Core Display
  const heartProgress = Math.max(0, (zoom - HEART_ZOOM) / (MAX_ZOOM - HEART_ZOOM));
  if (heartProgress > 0 && coreProj.s > 0) {
    heartTime += (1 / 60) * dt;
    drawHeart(heartProgress, coreProj.sx, coreProj.sy, heartProgress * 1.8 * coreProj.s, heartTime);
  }

  requestAnimationFrame(draw);
}

requestAnimationFrame(draw);
setTimeout(() => hint.style.opacity = 0, 4000);
window.addEventListener('resize', resize);