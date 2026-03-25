/* ══════════════════════════════════════════
   BREVE Coffee — script.js  (ES module)
══════════════════════════════════════════ */

import * as THREE from 'three';
import { GLTFLoader }  from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

/* ── Coffee variants data ───────────────── */
const COFFEES = [
  {
    name: 'Midnight Bloom', origin: 'Ethiopia · Yirgacheffe',
    notes: ['Blueberry', 'Jasmine', 'Dark Chocolate'],
    weight: '250 g', roast: 'Light Roast',
    cupHex: 0x1c1c1c, cupLabel: '#1c1c1c',
  },
  {
    name: 'Crimson Peak', origin: 'Colombia · Huila',
    notes: ['Cherry', 'Caramel', 'Hazelnut'],
    weight: '250 g', roast: 'Medium Roast',
    cupHex: 0xf0e8dc, cupLabel: '#f0e8dc',
  },
  {
    name: 'Iron Mountain', origin: 'Guatemala · Antigua',
    notes: ['Cocoa', 'Brown Sugar', 'Cedar'],
    weight: '200 g', roast: 'Dark Roast',
    cupHex: 0x5a6172, cupLabel: '#5a6172',
  },
  {
    name: 'Gold Thread', origin: 'Kenya · Nyeri',
    notes: ['Blackcurrant', 'Citrus', 'Black Tea'],
    weight: '250 g', roast: 'Medium-Light',
    cupHex: 0xc8860a, cupLabel: '#c8860a',
  },
  {
    name: 'Silk Route', origin: 'Yemen · Haraz',
    notes: ['Dried Fruit', 'Cardamom', 'Honey'],
    weight: '200 g', roast: 'Medium Roast',
    cupHex: 0x1e3a5f, cupLabel: '#1e3a5f',
  },
  {
    name: 'First Light', origin: 'Brazil · Cerrado',
    notes: ['Almond', 'Milk Chocolate', 'Vanilla'],
    weight: '300 g', roast: 'Dark Roast',
    cupHex: 0xb85c2c, cupLabel: '#b85c2c',
  },
];

/* ── Shared model cache ─────────────────── */
let _gltfCache = null;

function loadCupModel() {
  if (_gltfCache) return Promise.resolve(_gltfCache);
  const draco = new DRACOLoader();
  draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/');
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);
  return new Promise((resolve, reject) => {
    loader.load('./cup.glb', gltf => {
      _gltfCache = gltf;
      resolve(gltf);
    }, undefined, reject);
  });
}

/* ══════════════════════════════════════════
   BOOT
══════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  // Start loading model early (parallel with preloader)
  const modelPromise = loadCupModel();

  initPreloader(modelPromise);
  initNav();
  initReveal();
  initStatsTrigger();
  initForm();
  initLangSwitcher();

  // After preloader hides, init 3D sections
  modelPromise.then(gltf => {
    initHeroCup(gltf);
    initCatalog(gltf);
  }).catch(() => {
    // Model failed — catalog still works without 3D
    initCatalog(null);
  });
});

/* ══════════════════════════════════════════
   PRELOADER — procedural Three.js cup
══════════════════════════════════════════ */
function initPreloader(modelPromise) {
  const preloader = document.getElementById('preloader');
  const canvas    = document.getElementById('preloaderCanvas');
  const percentEl = document.getElementById('preloaderPercent');
  if (!preloader) return;

  document.body.classList.add('preloader-active');

  const W = 200, H = 220;
  canvas.width  = W * devicePixelRatio;
  canvas.height = H * devicePixelRatio;
  canvas.style.width  = W + 'px';
  canvas.style.height = H + 'px';

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(devicePixelRatio);
  renderer.setSize(W, H);
  renderer.localClippingEnabled = true;

  const scene  = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 100);
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0.15, 0);

  scene.add(new THREE.AmbientLight(0xfff5e0, 0.7));
  const dir = new THREE.DirectionalLight(0xc8860a, 1.6);
  dir.position.set(2, 3, 4);
  scene.add(dir);
  const fill = new THREE.PointLight(0xffffff, 0.5, 10);
  fill.position.set(-2, 2, 3);
  scene.add(fill);

  const g  = new THREE.Group();
  scene.add(g);
  const mat = new THREE.MeshStandardMaterial({ color: 0xf5e6d0, roughness: 0.3 });

  // Cup body
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.52, 1.4, 64, 1, true), mat));
  // Bottom
  const bot = new THREE.Mesh(new THREE.CircleGeometry(0.52, 64), mat);
  bot.rotation.x = -Math.PI / 2; bot.position.y = -0.7;
  g.add(bot);
  // Rim
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.735, 0.72, 0.05, 64), mat);
  rim.position.y = 0.7; g.add(rim);
  // Handle
  const hnd = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.065, 16, 48, Math.PI), mat);
  hnd.position.set(0.72, 0, 0); hnd.rotation.z = -Math.PI / 2; g.add(hnd);

  // Liquid with clip plane
  const clipPlane  = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.68);
  const liquidMat  = new THREE.MeshStandardMaterial({
    color: 0x3d1a00, roughness: 0.6,
    clippingPlanes: [clipPlane], clipShadows: true,
  });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.67, 0.48, 1.36, 64), liquidMat));
  const surf = new THREE.Mesh(new THREE.CircleGeometry(0.67, 64),
    new THREE.MeshStandardMaterial({ color: 0x5a2800, roughness: 0.4, clippingPlanes: [clipPlane] }));
  surf.rotation.x = -Math.PI / 2;
  g.add(surf);

  g.rotation.y = -0.4;

  let fill_ = 0, target_ = 0, running = true, last = null;

  function updateFill(p) {
    clipPlane.constant = 0.68 - (p / 100) * 1.34;
    surf.position.y    = -clipPlane.constant;
    percentEl.textContent = Math.floor(p) + '%';
  }

  function loop(t) {
    if (!running) return;
    requestAnimationFrame(loop);
    if (last === null) last = t;
    const dt = Math.min(t - last, 50); last = t;
    if (fill_ < target_) { fill_ = Math.min(fill_ + dt * 0.04, target_); updateFill(fill_); }
    g.rotation.y += 0.006;
    renderer.render(scene, camera);
  }
  target_ = 70;
  requestAnimationFrame(loop);

  let done = false;
  function finish() {
    if (done) return; done = true;
    target_ = 100;
    const iv = setInterval(() => {
      if (fill_ < 99.5) return;
      clearInterval(iv);
      updateFill(100);
      setTimeout(() => {
        running = false;
        renderer.dispose();
        document.body.classList.remove('preloader-active');
        preloader.classList.add('preloader--hidden');
        preloader.addEventListener('transitionend', () => { preloader.style.display = 'none'; }, { once: true });
      }, 400);
    }, 50);
  }

  if (document.readyState === 'complete') setTimeout(finish, 300);
  else {
    window.addEventListener('load', () => setTimeout(finish, 200));
    // Also finish when model is loaded (whichever comes last)
    modelPromise.then(() => setTimeout(finish, 300)).catch(() => setTimeout(finish, 300));
    setTimeout(finish, 5000); // hard cap
  }
}

/* ══════════════════════════════════════════
   HERO CUP — GLB model
══════════════════════════════════════════ */
function initHeroCup(gltf) {
  const canvas = document.getElementById('heroCanvas');
  if (!canvas) return;

  const wrap = canvas.parentElement;
  function sz() { return { w: wrap.offsetWidth, h: wrap.offsetHeight }; }
  let { w, h } = sz();

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene  = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 100);

  scene.add(new THREE.AmbientLight(0xfff5e0, 0.5));
  const key = new THREE.DirectionalLight(0xc8860a, 1.4);
  key.position.set(3, 4, 5); scene.add(key);
  const fill = new THREE.DirectionalLight(0x3d1a00, 0.4);
  fill.position.set(-3, 0, 2); scene.add(fill);
  const rim = new THREE.PointLight(0xffd07a, 0.6, 15);
  rim.position.set(-2, 3, -2); scene.add(rim);

  // Clone model so catalog can also use it
  const model = gltf.scene.clone(true);
  scene.add(model);

  // Measure and centre
  const box    = new THREE.Box3().setFromObject(model);
  const centre = box.getCenter(new THREE.Vector3());
  const size   = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z);
  const scale  = 3.5 / maxDim;
  model.scale.setScalar(scale);
  model.position.sub(centre.multiplyScalar(scale));
  model.position.y -= 0.2;

  // Camera distance to fit
  camera.position.set(0, 1.2, 5.5);
  camera.lookAt(0, 0, 0);

  // Steam particles
  const steamCount = 20;
  const sPos = new Float32Array(steamCount * 3);
  const sVel = Array.from({ length: steamCount }, () => ({
    x: (Math.random() - 0.5) * 0.003,
    y: 0.007 + Math.random() * 0.005,
    life: Math.random(),
  }));
  for (let i = 0; i < steamCount; i++) {
    sPos[i*3]   = (Math.random() - 0.5) * 0.5;
    sPos[i*3+1] = 1.4 + Math.random() * 1.0;
    sPos[i*3+2] = (Math.random() - 0.5) * 0.3;
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  const sMat = new THREE.PointsMaterial({ color: 0xf5e6d0, size: 0.06, transparent: true, opacity: 0.15 });
  scene.add(new THREE.Points(sGeo, sMat));

  // Drag
  let isDrag = false, prevX = 0, prevY = 0, vY = 0.003, vX = 0;
  canvas.addEventListener('mousedown', e => { isDrag = true; prevX = e.clientX; prevY = e.clientY; });
  window.addEventListener('mousemove', e => {
    if (!isDrag) return;
    vY = (e.clientX - prevX) * 0.012;
    vX = (e.clientY - prevY) * 0.008;
    prevX = e.clientX; prevY = e.clientY;
  });
  window.addEventListener('mouseup', () => { isDrag = false; });
  canvas.addEventListener('touchstart', e => { isDrag = true; prevX = e.touches[0].clientX; prevY = e.touches[0].clientY; }, { passive: true });
  canvas.addEventListener('touchmove', e => {
    if (!isDrag) return;
    vY = (e.touches[0].clientX - prevX) * 0.012;
    vX = (e.touches[0].clientY - prevY) * 0.008;
    prevX = e.touches[0].clientX; prevY = e.touches[0].clientY;
  }, { passive: true });
  canvas.addEventListener('touchend', () => { isDrag = false; });

  // Resize
  window.addEventListener('resize', () => {
    const s = sz();
    camera.aspect = s.w / s.h;
    camera.updateProjectionMatrix();
    renderer.setSize(s.w, s.h);
  });

  let rafId;
  function animate() {
    rafId = requestAnimationFrame(animate);
    if (!isDrag) { vY += (0.003 - vY) * 0.05; vX += (0 - vX) * 0.08; vY = Math.max(vY, 0.001); }
    model.rotation.y += vY;
    model.rotation.x = Math.max(-0.35, Math.min(0.35, model.rotation.x + vX));
    if (!isDrag) { vY *= 0.92; vX *= 0.92; }
    // Steam
    const p = sGeo.attributes.position.array;
    for (let i = 0; i < steamCount; i++) {
      p[i*3]   += sVel[i].x; p[i*3+1] += sVel[i].y;
      sVel[i].life += 0.007;
      if (sVel[i].life > 1) {
        sVel[i].life = 0; sVel[i].x = (Math.random() - 0.5) * 0.003;
        p[i*3]   = (Math.random() - 0.5) * 0.5;
        p[i*3+1] = 1.4;
        p[i*3+2] = (Math.random() - 0.5) * 0.3;
      }
    }
    sGeo.attributes.position.needsUpdate = true;
    sMat.opacity = 0.1 + Math.sin(Date.now() * 0.001) * 0.05;
    renderer.render(scene, camera);
  }
  animate();

  // Pause when out of view
  const heroSec = document.getElementById('hero');
  if (heroSec && 'IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) { if (!rafId) animate(); }
      else { cancelAnimationFrame(rafId); rafId = null; }
    }, { threshold: 0 }).observe(heroSec);
  }
}

/* ══════════════════════════════════════════
   CATALOG — interactive 3D cup
══════════════════════════════════════════ */
function initCatalog(gltf) {
  const canvas   = document.getElementById('catalogCanvas');
  const navBtns  = document.querySelectorAll('.catalog__nav-btn');
  const content  = document.getElementById('catalogContent');
  if (!navBtns.length) return;

  let currentIndex = 0;

  // Build color swatches
  const swatchRow = document.getElementById('catalogSwatchRow');
  if (swatchRow) {
    COFFEES.forEach((c, i) => {
      const sw = document.createElement('button');
      sw.className = 'color-swatch' + (i === 0 ? ' color-swatch--active' : '');
      sw.style.background = c.cupLabel;
      sw.style.border = '2px solid ' + (i === 0 ? '#c8860a' : 'transparent');
      sw.title = c.name;
      sw.addEventListener('click', () => selectCoffee(i));
      swatchRow.appendChild(sw);
    });
  }

  // Nav buttons
  navBtns.forEach(btn => {
    btn.addEventListener('click', () => selectCoffee(parseInt(btn.dataset.index)));
  });

  function selectCoffee(index) {
    if (index === currentIndex) return;
    currentIndex = index;
    updateUI(index);
    if (cupMat) {
      targetColor.setHex(COFFEES[index].cupHex);
    }
  }

  function updateUI(index) {
    const c = COFFEES[index];

    // Update counter
    const cur = document.getElementById('catalogCurrent');
    if (cur) cur.textContent = String(index + 1).padStart(2, '0');

    // Animate content out → update → in
    if (content) {
      content.classList.add('is-changing');
      setTimeout(() => {
        document.getElementById('catalogOrigin').textContent = c.origin;
        document.getElementById('catalogName').textContent   = c.name;
        const notesEl = document.getElementById('catalogNotes');
        notesEl.innerHTML = c.notes.map(n => `<span class="note-tag">${n}</span>`).join('');
        document.getElementById('catalogWeight').innerHTML = `${c.weight} &nbsp;·&nbsp; ${c.roast}`;
        content.classList.remove('is-changing');
      }, 300);
    }

    // Nav buttons
    navBtns.forEach((btn, i) => btn.classList.toggle('catalog__nav-btn--active', i === index));

    // Swatches
    if (swatchRow) {
      swatchRow.querySelectorAll('.color-swatch').forEach((sw, i) => {
        sw.classList.toggle('color-swatch--active', i === index);
        sw.style.borderColor = i === index ? '#c8860a' : 'transparent';
      });
    }
  }

  // ── 3D scene ──────────────────────────────
  if (!canvas || !gltf) return;

  const wrap = canvas.parentElement;
  function sz() { return { w: wrap.offsetWidth, h: wrap.offsetHeight }; }
  let { w, h } = sz();

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene  = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);

  // Lighting — softer, more studio-like
  scene.add(new THREE.AmbientLight(0xfff5e0, 0.6));
  const top  = new THREE.DirectionalLight(0xffffff, 1.0);
  top.position.set(0, 5, 3); scene.add(top);
  const side = new THREE.DirectionalLight(0xc8860a, 0.8);
  side.position.set(4, 1, 2); scene.add(side);
  const back = new THREE.DirectionalLight(0x3d1a00, 0.3);
  back.position.set(-2, 2, -3); scene.add(back);

  const model = gltf.scene.clone(true);
  scene.add(model);

  // Scale & centre
  const box    = new THREE.Box3().setFromObject(model);
  const centre = box.getCenter(new THREE.Vector3());
  const size   = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z);
  const scale  = 3.2 / maxDim;
  model.scale.setScalar(scale);
  model.position.sub(centre.multiplyScalar(scale));

  // Camera from above-front to show coffee surface
  camera.position.set(0, 2.8, 4.2);
  camera.lookAt(0, 0.3, 0);

  // Find cup mesh material to tint
  let cupMat      = null;
  let targetColor = new THREE.Color(COFFEES[0].cupHex);
  let currentColor = new THREE.Color(COFFEES[0].cupHex);

  model.traverse(child => {
    if (!child.isMesh) return;
    if (child.name.includes('Coffee_Cup')) {
      // Clone material so we can modify color independently
      child.material = child.material.clone();
      cupMat = child.material;
      // Apply initial color as a tint (multiplied with texture if any)
      cupMat.color.setHex(COFFEES[0].cupHex);
    }
  });

  // Drag rotation
  let isDrag = false, prevX = 0, vY = 0.004;
  canvas.addEventListener('mousedown', e => { isDrag = true; prevX = e.clientX; });
  window.addEventListener('mousemove', e => { if (isDrag) { vY = (e.clientX - prevX) * 0.01; prevX = e.clientX; } });
  window.addEventListener('mouseup', () => { isDrag = false; });
  canvas.addEventListener('touchstart', e => { isDrag = true; prevX = e.touches[0].clientX; }, { passive: true });
  canvas.addEventListener('touchmove', e => { if (isDrag) { vY = (e.touches[0].clientX - prevX) * 0.01; prevX = e.touches[0].clientX; } }, { passive: true });
  canvas.addEventListener('touchend', () => { isDrag = false; });

  // Resize
  window.addEventListener('resize', () => {
    const s = sz();
    camera.aspect = s.w / s.h; camera.updateProjectionMatrix();
    renderer.setSize(s.w, s.h);
  });

  let catalogRaf;
  function animate() {
    catalogRaf = requestAnimationFrame(animate);
    // Auto-rotate
    if (!isDrag) { vY += (0.004 - vY) * 0.04; vY = Math.max(vY, 0.0005); }
    model.rotation.y += vY;
    if (!isDrag) vY *= 0.94;
    // Lerp cup color toward target
    if (cupMat) currentColor.lerp(targetColor, 0.05), cupMat.color.copy(currentColor);
    renderer.render(scene, camera);
  }
  animate();

  // Pause when off-screen
  const catalogSec = document.getElementById('catalog');
  if (catalogSec && 'IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) { if (!catalogRaf) animate(); }
      else { cancelAnimationFrame(catalogRaf); catalogRaf = null; }
    }, { threshold: 0 }).observe(catalogSec);
  }
}

/* ══════════════════════════════════════════
   NAVIGATION
══════════════════════════════════════════ */
function initNav() {
  const nav    = document.getElementById('mainNav');
  const burger = document.getElementById('navBurger');
  if (!nav) return;

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => { nav.classList.toggle('nav--scrolled', scrollY > 80); ticking = false; });
      ticking = true;
    }
  });

  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const t = document.querySelector(a.getAttribute('href'));
      if (!t) return;
      e.preventDefault();
      t.scrollIntoView({ behavior: 'smooth' });
      nav.classList.remove('nav--open');
    });
  });

  burger?.addEventListener('click', () => nav.classList.toggle('nav--open'));
  document.addEventListener('click', e => { if (nav.classList.contains('nav--open') && !nav.contains(e.target)) nav.classList.remove('nav--open'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') nav.classList.remove('nav--open'); });
}

/* ══════════════════════════════════════════
   SCROLL REVEAL
══════════════════════════════════════════ */
function initReveal() {
  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('reveal--visible'));
    return;
  }
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      setTimeout(() => el.classList.add('reveal--visible'), parseInt(el.dataset.delay) || 0);
      obs.unobserve(el);
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
}

/* ══════════════════════════════════════════
   STATS COUNT-UP
══════════════════════════════════════════ */
function initStatsTrigger() {
  if (!('IntersectionObserver' in window)) return;
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target.querySelector('.stats__number');
      if (el) countUp(el);
      obs.unobserve(e.target);
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('.stats__item').forEach(el => obs.observe(el));
}

function countUp(el) {
  const target = parseInt(el.dataset.target) || 0;
  const suffix = el.dataset.suffix || '';
  const dur    = 1800;
  let start    = null;
  const ease   = t => 1 - Math.pow(1 - t, 4);
  function step(ts) {
    if (!start) start = ts;
    const p = Math.min((ts - start) / dur, 1);
    el.textContent = Math.round(ease(p) * target) + suffix;
    if (p < 1) requestAnimationFrame(step);
    else el.textContent = target + suffix;
  }
  requestAnimationFrame(step);
}

/* ══════════════════════════════════════════
   CONTACT FORM
══════════════════════════════════════════ */
function initForm() {
  const form   = document.getElementById('contactForm');
  const status = document.getElementById('formStatus');
  if (!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    form.querySelectorAll('[required]').forEach(f => {
      f.closest('.form-field').classList.toggle('form-field--error', !f.value.trim());
      if (!f.value.trim()) ok = false;
    });
    if (!ok) {
      if (status) { status.textContent = 'Please fill in all required fields.'; status.className = 'form-status form-status--error'; }
      return;
    }
    if (status) { status.textContent = "Message sent! We'll be in touch shortly."; status.className = 'form-status form-status--success'; }
    form.reset();
    setTimeout(() => { if (status) status.textContent = ''; }, 5000);
  });
  form.querySelectorAll('[required]').forEach(f => {
    f.addEventListener('input', () => f.closest('.form-field').classList.remove('form-field--error'));
  });
}

/* ══════════════════════════════════════════
   LANG SWITCHER
══════════════════════════════════════════ */
function initLangSwitcher() {
  document.querySelectorAll('.nav__lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav__lang-btn').forEach(b => b.classList.remove('nav__lang-btn--active'));
      btn.classList.add('nav__lang-btn--active');
    });
  });
}
