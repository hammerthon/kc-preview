/* KCompounds concept rebuild · the home page vial in real 3D.
   Loaded only on the home page, after the page is idle. Three.js comes from a pinned CDN build; if it or WebGL
   is unavailable the flat SVG vial simply stays. Spins a full 360°, tips forward so the cap's top shows, and can
   be dragged. Pauses when off screen or in a background tab; with reduced motion it holds still until dragged. */
export async function mountVial(host, opts) {
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
  const name = (opts && opts.name) || 'Retatrutide';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.createElement('canvas');
  canvas.className = 'v3d';
  canvas.setAttribute('aria-hidden', 'true');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  camera.position.set(0, 0.3, 9.2);
  camera.lookAt(0, 0, 0);

  // studio reflections: a dark room with soft boxes (one lime-tinted), baked into an environment map
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.BoxGeometry(30, 30, 30), new THREE.MeshBasicMaterial({ color: 0x0b0c0c, side: THREE.BackSide })));
  const box = (w, h, x, y, z, ry, rgb, k) => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(...rgb) }); m.color.multiplyScalar(k);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.lookAt(0, 0, 0); p.rotation.z += ry; room.add(p);
  };
  box(6, 16, -9, 2, 6, 0, [1, 1, 1], 7);        // tall key softbox, front left
  box(5, 14, 10, 1, 2, 0, [1, 1, 1], 4);        // fill, right
  box(14, 3, 0, 12, 0, 0, [1, 1, 1], 5);        // overhead strip
  box(4, 12, 6, 0, -10, 0, [0.76, 1, 0.46], 6); // lime rim light behind
  box(12, 3, 0, -10, 4, 0, [1, 1, 1], 1.2);     // floor bounce
  scene.environment = pmrem.fromScene(room, 0.035).texture;

  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-4, 5, 7); scene.add(key);
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));

  // ---- geometry, in vial units: body radius 0.78, overall height 3.69 (a 10 ml serum vial's proportions)
  const V = (x, y) => new THREE.Vector2(x, y);
  const bodyOuter = [V(0, 0), V(0.62, 0), V(0.74, 0.04), V(0.78, 0.15), V(0.78, 2.55), V(0.76, 2.7), V(0.64, 2.84), V(0.47, 2.92), V(0.43, 2.98), V(0.43, 3.08)];
  // clear glass: only its reflections are drawn, laid over the page as light (alpha follows brightness), so whatever is
  // behind the vial shows through untouched and the glass reads as highlights and edges, not as a grey tint
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0.03, transparent: true,
    clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 3, side: THREE.DoubleSide, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  glass.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>',
      '#include <dithering_fragment>\n  gl_FragColor.a = clamp(max(max(gl_FragColor.r, gl_FragColor.g), gl_FragColor.b), 0.0, 1.0);');
  };
  glass.customProgramCacheKey = () => 'kc-clear-glass';
  const vial = new THREE.Group();
  const body = new THREE.Mesh(new THREE.LatheGeometry(bodyOuter, 112), glass); body.renderOrder = 3; vial.add(body);

  // lyophilised cake at the bottom
  const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.74, 0.36, 72),
    new THREE.MeshStandardMaterial({ color: 0xf7f5ee, roughness: 0.95, metalness: 0 }));
  cake.position.y = 0.22; vial.add(cake);
  const cakeTop = new THREE.Mesh(new THREE.CircleGeometry(0.72, 72), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }));
  cakeTop.rotation.x = -Math.PI / 2; cakeTop.position.y = 0.401; vial.add(cakeTop);

  // wrap-around label, drawn on a canvas so the type is crisp; 2480 x 800 matches the band's circumference : height
  const lc = document.createElement('canvas'); lc.width = 2480; lc.height = 800;
  const g = lc.getContext('2d');
  try { await Promise.race([document.fonts.load('400 170px "Cal Sans"'), new Promise(r => setTimeout(r, 1500))]); await document.fonts.load('600 40px Inter'); } catch (e) { }
  const W = lc.width, H = lc.height;
  const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, '#ffffff'); grad.addColorStop(1, '#eceee9');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  g.fillStyle = '#0E100F'; g.fillRect(0, 0, W, 46);
  g.fillStyle = '#C3FF75'; g.fillRect(0, 46, W, 12);
  g.fillStyle = '#0E100F'; g.fillRect(0, H - 30, W, 30);
  // front panel, centred where the label faces the camera at rest
  const fx = 76;
  g.fillStyle = '#5D6461'; g.font = '600 40px Inter, sans-serif'; g.letterSpacing = '9px';
  g.fillText('RESEARCH COMPOUND', fx, 176);
  g.letterSpacing = '0px';
  let size = 172; g.font = `400 ${size}px "Cal Sans", Inter, sans-serif`;
  while (g.measureText(name).width > 690 && size > 90) { size -= 6; g.font = `400 ${size}px "Cal Sans", Inter, sans-serif`; }
  g.fillStyle = '#0E100F'; g.fillText(name, fx - 6, 380);
  g.fillStyle = '#4E9447'; g.fillRect(fx, 428, 190, 14);
  g.fillStyle = '#2A302D'; g.font = '500 52px Inter, sans-serif'; g.fillText('Lyophilized powder', fx, 530);
  g.fillStyle = '#5D6461'; g.font = '500 38px Inter, sans-serif'; g.fillText('For laboratory research use only', fx, 604);
  // side panel: batch line and a small mark
  const sx = 980;
  g.strokeStyle = '#D5D9D6'; g.lineWidth = 4; g.beginPath(); g.moveTo(sx - 56, 110); g.lineTo(sx - 56, H - 90); g.stroke();
  g.fillStyle = '#0E100F'; g.font = '600 48px Inter, sans-serif'; g.fillText('Batch 2612-A', sx, 214);
  g.fillStyle = '#5D6461'; g.font = '500 38px Inter, sans-serif'; g.fillText('Lot records filed on KCompounds', sx, 276); g.fillText('Store sealed, away from light', sx, 330);
  g.beginPath(); g.arc(sx + 72, 504, 66, 0, Math.PI * 2); g.fillStyle = '#0E100F'; g.fill();
  g.fillStyle = '#C3FF75'; g.font = '400 84px "Cal Sans", Inter, sans-serif'; g.textAlign = 'center'; g.fillText('K', sx + 72, 534); g.textAlign = 'left';
  g.fillStyle = '#0E100F'; g.font = '600 40px Inter, sans-serif'; g.fillText('Not for human', sx + 170, 492); g.fillText('or veterinary use', sx + 170, 544);
  // back panel: barcode
  const bx = 1720;
  for (let i = 0; i < 46; i++) { const w = (i * 7919) % 3 === 0 ? 9 : (i % 2 ? 4 : 6); g.fillStyle = '#0E100F'; g.fillRect(bx + i * 9.6, 170, w, 300); }
  g.fillStyle = '#0E100F'; g.font = '500 38px ui-monospace, Menlo, monospace'; g.fillText('0 26120 48113 7', bx + 24, 534);
  const tex = new THREE.CanvasTexture(lc);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const labelMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0, envMapIntensity: 0.7 });
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.79, 0.79, 1.6, 128, 1, true, -Math.PI * 0.335, Math.PI * 2), labelMat);
  label.position.y = 1.4; vial.add(label);

  // aluminium crimp with two rolled ridges
  const crimpPts = [V(0.38, 3.05), V(0.5, 3.05), V(0.52, 3.09), V(0.52, 3.17), V(0.505, 3.2), V(0.52, 3.23), V(0.52, 3.35), V(0.5, 3.4), V(0.38, 3.4)];
  const alu = new THREE.MeshPhysicalMaterial({ color: 0xdde3df, metalness: 1, roughness: 0.24, clearcoat: 0.4, envMapIntensity: 1.7 });
  vial.add(new THREE.Mesh(new THREE.LatheGeometry(crimpPts, 96), alu));
  // lime flip-off cap with a recessed top, so the top reads when the vial tips forward
  const capPts = [V(0, 3.69), V(0.38, 3.69), V(0.44, 3.66), V(0.47, 3.6), V(0.47, 3.42), V(0.44, 3.39), V(0, 3.39)];
  const lime = new THREE.MeshPhysicalMaterial({ color: 0xc3ff75, roughness: 0.3, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 1.1 });
  vial.add(new THREE.Mesh(new THREE.LatheGeometry(capPts, 96), lime));
  const recess = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.31, 72), new THREE.MeshPhysicalMaterial({ color: 0x9fdc4f, roughness: 0.5 }));
  recess.rotation.x = -Math.PI / 2; recess.position.y = 3.692; vial.add(recess);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.17, 64), new THREE.MeshPhysicalMaterial({ color: 0xb4f064, roughness: 0.35, clearcoat: 0.6 }));
  dot.rotation.x = -Math.PI / 2; dot.position.y = 3.686; vial.add(dot);

  vial.position.y = -1.85;               // spin about the vial's own centre
  const rig = new THREE.Group(); rig.add(vial); scene.add(rig);

  // ---- sizing: the 3D bottle takes exactly the flat vial's place (same height, same centre) at every screen size,
  // so the hand-over is seamless and it never outgrows its stage on a phone. The camera backs off to fit.
  const HV = 354 / 420, HV_MID = 213 / 420;        // the flat vial's cap-to-base height and centre, as parts of its box
  const TAN = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  let baseY = 0;
  const size_ = () => {
    // layout sizes, not screen rects, so the float and tilt transforms don't skew the fit
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const svg = host.querySelector('.hv'), sh = (svg && svg.clientHeight) || host.clientHeight;
    const want = Math.max(80, sh * HV);                         // on-screen height of the bottle, in px
    const span = 3.95 * h / want;                               // world units visible top to bottom (3.95: the vial's height as it tips)
    camera.position.set(0, 0.3 * span / 4.25, span / (2 * TAN));
    camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
    const off = sh * HV_MID - (canvas.offsetTop + h / 2);       // px the flat vial's centre sits below the canvas centre
    baseY = -off * span / h;
  };
  host.appendChild(canvas); size_();
  addEventListener('resize', size_);

  let yaw = -0.35, tilt = 0.18, vYaw = still ? 0 : 0.55, dragging = false, lx = 0, ly = 0, userTilt = null, last = performance.now(), t = 0, visible = true, raf = 0;
  const loop = now => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    if (!dragging) {
      const base = still ? 0 : 0.55;
      vYaw += (base - vYaw) * (1 - Math.exp(-dt / 1.2));       // drift back to the idle spin after a flick
      yaw += vYaw * dt;
      const auto = still ? 0.18 : 0.16 + 0.34 * (0.5 - 0.5 * Math.cos(t * 0.42));   // tips forward to show the cap, then back
      if (userTilt !== null) { userTilt += (auto - userTilt) * (1 - Math.exp(-dt / 1.6)); tilt = userTilt; if (Math.abs(userTilt - auto) < 0.002) userTilt = null; }
      else tilt = auto;
    }
    rig.rotation.set(tilt, yaw, 0);
    rig.position.y = baseY + (still ? 0 : Math.sin(t * 0.9) * 0.06);
    renderer.render(scene, camera);
    raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
  };
  const wake = () => { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  new IntersectionObserver(es => { visible = es[0].isIntersecting; wake(); }, { threshold: 0.01 }).observe(host);
  document.addEventListener('visibilitychange', wake);
  canvas.addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; ly = e.clientY; vYaw = 0; userTilt = tilt; canvas.setPointerCapture(e.pointerId); canvas.classList.add('drag'); });
  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
    yaw += dx * 0.012; vYaw = dx * 0.6; userTilt = tilt = Math.max(-0.35, Math.min(1.05, tilt + dy * 0.008));
  });
  const up = () => { dragging = false; canvas.classList.remove('drag'); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  renderer.render(scene, camera);
  host.classList.add('is3d');
  wake();
  return { renderer };
}
