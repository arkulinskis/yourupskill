/* YourUpskill landing: "The Journey" engine (window.YUJourney.start(root) / .stop()).
   The page's scroll stages (data-stage on sections), progress bar, outfit dock, jump buttons (data-jump -> data-anchor)
   and the 3D scene: two travellers on a glowing platform whose outfits change per stage (theme/assets/yu-<guy|girl>-<1..5>.glb,
   made by blender-studio/ride/build.py), a striped sunset sun, floating shapes, sparks and a burst on each change.
   three.js 0.170 is bundled in theme/assets (three.module.min.js + GLTFLoader, BufferGeometryUtils, RoomEnvironment). */
(function () {
  'use strict';
  const MODELS_V = '2';
  const STAGES = ['Day one: onesies', 'Everyday life: weekend tees', 'Money sense: smart casual', 'Getting hired: office wear', 'Boardroom: suits'];
  let run = null;

  function start(root) { stop(); if (root) run = makeRun(root); }
  function stop() { if (run) { run.dispose(); run = null; } }
  window.YUJourney = { start, stop };

  function makeRun(root) {
    const base = new URL('_/theme/', document.baseURI).href;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
    const offs = [];
    const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offs.push(() => t.removeEventListener(ev, fn, o)); };
    document.documentElement.classList.add('jr-on');
    const trip = { stage: 0, scroll: 0, subs: [], alive: true };

    // ---- page: stages, progress, dock, jumps
    const secs = $$('[data-stage]'), xp = $('.jr-xp i'), pips = $$('.jr-pips button');
    const nEl = $('.jr-n'), nmEl = $('.jr-dock-nm'), loadEl = $('.jr-load');
    const behavior = reduce ? 'auto' : 'smooth';
    const setStage = s => {
      if (s === trip.stage) return;
      trip.stage = s;
      if (nEl) nEl.textContent = String(s);
      if (nmEl) nmEl.textContent = STAGES[s - 1];
      pips.forEach((b, i) => { b.classList.toggle('on', i < s); b.setAttribute('aria-pressed', i === s - 1 ? 'true' : 'false'); });
      trip.subs.forEach(f => f(s));
    };
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      trip.scroll = max > 0 ? Math.min(1, scrollY / max) : 0;
      if (xp) xp.style.transform = 'scaleX(' + trip.scroll + ')';
      const y = innerHeight * 0.55; let s = 1;
      for (const el of secs) if (el.getBoundingClientRect().top < y) s = +el.dataset.stage;
      setStage(s);
    };
    on(window, 'scroll', onScroll, { passive: true });
    on(window, 'resize', onScroll);
    on(root, 'click', e => {
      const j = e.target.closest('[data-jump]');
      if (j) { const t = root.querySelector('[data-anchor="' + j.dataset.jump + '"]'); if (t) t.scrollIntoView({ behavior, block: 'start' }); return; }
      const g = e.target.closest('[data-go]');
      if (g) { const t = secs.find(el => el.dataset.stage === g.dataset.go); if (t) t.scrollIntoView({ behavior, block: 'start' }); }
    });
    onScroll();

    // ---- 3D
    let dispose3d = () => {};
    const cv = $('.jr-gl');
    const no3d = msg => { root.classList.add('jr-no3d'); if (loadEl) loadEl.textContent = msg; };
    Promise.all([import(base + 'three.module.min.js'), import(base + 'GLTFLoader.js'), import(base + 'RoomEnvironment.js')])
      .then(([THREE, { GLTFLoader }, { RoomEnvironment }]) => { if (trip.alive) dispose3d = scene(THREE, GLTFLoader, RoomEnvironment); })
      .catch(err => { console.error('YUJourney 3D', err); no3d('The 3D travellers could not load'); });

    function scene(THREE, GLTFLoader, RoomEnvironment) {
      let R;
      try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); }
      catch (e) { no3d('3D needs WebGL'); return () => {}; }
      const small = innerWidth < 900;
      R.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
      R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
      R.outputColorSpace = THREE.SRGBColorSpace;
      const S = new THREE.Scene();
      S.fog = new THREE.Fog(0x2a1830, 10, 26);
      const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
      const pm = new THREE.PMREMGenerator(R);
      S.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
      S.environmentIntensity = 0.35;

      // sky: plum overhead, warm coral at the horizon
      S.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec3 p;void main(){float h=p.y;vec3 top=vec3(.114,.075,.125),mid=vec3(.30,.13,.26),low=vec3(.70,.30,.34);vec3 c=mix(mid,top,smoothstep(.05,.45,h));c=mix(low,c,smoothstep(-.1,.16,h));gl_FragColor=vec4(c,1.);}'
      })));
      // striped sunset sun behind the travellers
      const sunU = { t: { value: 0 } };
      const sun = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, fog: false, uniforms: sunU,
        vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec2 v;uniform float t;void main(){vec2 q=v*2.-1.;float r=length(q);vec3 c=mix(vec3(1.,.42,.48),vec3(1.,.80,.40),smoothstep(-.5,.5,q.y));float disc=smoothstep(.5,.49,r);float y=q.y;float gap=y<.05?step(.32+y*.9,fract(y*9.-t*.15)):1.;float glow=exp(-r*r*5.)*.45;float a=max(disc*gap,glow*(1.-disc*gap));gl_FragColor=vec4(mix(c*.85,c,disc*gap),a);}'
      }));
      sun.position.set(0, 2.2, -16); S.add(sun);

      // platform
      const stage = new THREE.Group(); S.add(stage);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.7, 0.14, 72), new THREE.MeshStandardMaterial({ color: 0x281A2D, roughness: 0.32, metalness: 0.5 }));
      disc.position.y = -0.07; stage.add(disc);
      const ringMat = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.022, 10, 160), ringMat(0xFFB454));
      ring1.rotation.x = Math.PI / 2; ring1.position.y = 0.005; stage.add(ring1);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.01, 8, 120, Math.PI * 1.4), ringMat(0xC9A7FF));
      ring2.rotation.x = Math.PI / 2; ring2.position.y = 0.006; stage.add(ring2);
      const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: dotTex, color: 0xFF9A5A, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
      pool.rotation.x = -Math.PI / 2; pool.position.y = 0.012; stage.add(pool);

      // lights
      S.add(new THREE.HemisphereLight(0xFFD8C2, 0x2B1D2F, 0.9));
      const key = new THREE.DirectionalLight(0xFFE2C4, 2.3); key.position.set(2.5, 4, 4); S.add(key);
      const rimA = new THREE.DirectionalLight(0xC9A7FF, 2.6); rimA.position.set(-3, 3, -4); S.add(rimA);
      const rimB = new THREE.DirectionalLight(0xFF8A7A, 2.0); rimB.position.set(3, 2, -3); S.add(rimB);

      // floating shapes in the line colours, kept off the text column
      const geos = [new THREE.IcosahedronGeometry(0.32), new THREE.TorusGeometry(0.28, 0.1, 12, 32), new THREE.OctahedronGeometry(0.3), new THREE.TorusKnotGeometry(0.2, 0.07, 64, 8), new THREE.BoxGeometry(0.36, 0.36, 0.36)];
      const cols = [0xFF8A7A, 0xC9A7FF, 0xFFD166, 0x8FE3C8];
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const shapes = [];
      for (let i = 0; i < (small ? 12 : 20); i++) {
        const side = i % 2 ? 1 : -1, c = cols[i % 4];
        const m = new THREE.Mesh(geos[i % 5], new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.18, roughness: 0.35, metalness: 0.15, flatShading: true }));
        m.position.set(side > 0 ? 1.6 + rnd() * 3.6 : -0.6 - rnd() * 2.2, -1 + rnd() * 6.5, side > 0 ? -1.2 - rnd() * 5 : -4 - rnd() * 5);
        m.scale.setScalar(0.6 + rnd() * 0.9);
        m.userData = { y: m.position.y, k: 0.6 + rnd() * 1.6, sp: (rnd() - .5) * 1.2, ph: rnd() * 6 };
        S.add(m); shapes.push(m);
      }
      // drifting sparks
      const NS = small ? 220 : 480, sp = new Float32Array(NS * 3);
      for (let i = 0; i < NS; i++) { sp[i * 3] = (rnd() - .5) * 16; sp[i * 3 + 1] = rnd() * 7; sp[i * 3 + 2] = -1 - rnd() * 12; }
      const sparkG = new THREE.BufferGeometry(); sparkG.setAttribute('position', new THREE.BufferAttribute(sp, 3));
      S.add(new THREE.Points(sparkG, new THREE.PointsMaterial({ size: 0.07, map: dotTex, color: 0xFFC27A, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })));
      // outfit-change burst
      const NB = 220, bp = new Float32Array(NB * 3), bv = new Float32Array(NB * 3);
      const burstG = new THREE.BufferGeometry(); burstG.setAttribute('position', new THREE.BufferAttribute(bp, 3));
      const burstM = new THREE.PointsMaterial({ size: 0.09, map: dotTex, color: 0xFFD166, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      S.add(new THREE.Points(burstG, burstM));
      let burstT = 9;
      const burst = c => {
        if (reduce) return;
        for (let i = 0; i < NB; i++) {
          const a = rnd() * Math.PI * 2, r = 0.6 + rnd() * 2.2;
          bp[i * 3] = (i % 2 ? -0.45 : 0.45) + Math.cos(a) * 0.2; bp[i * 3 + 1] = 0.2 + rnd() * 1.6; bp[i * 3 + 2] = Math.sin(a) * 0.2;
          bv[i * 3] = Math.cos(a) * r; bv[i * 3 + 1] = 0.5 + rnd() * 2.2; bv[i * 3 + 2] = Math.sin(a) * r;
        }
        burstM.color.setHex(c); burstT = 0;
      };

      // the travellers
      const loader = new GLTFLoader(), cache = {}, got = {};
      const PLACE = { guy: [-0.45, 0.18], girl: [0.45, -0.18] };
      const hold = {}, live = {};
      for (const k in PLACE) { const g = new THREE.Group(); g.position.x = PLACE[k][0]; g.rotation.y = PLACE[k][1]; stage.add(g); hold[k] = g; }
      let firstDone = false;
      const showProgress = () => {
        if (firstDone || !loadEl) return;
        let a = 0, b = 0; for (const id of ['guy_1', 'girl_1']) if (got[id]) { a += got[id][0]; b += got[id][1] || 0; }
        loadEl.textContent = b ? 'Loading the travellers · ' + (a / 1048576).toFixed(1) + ' of ' + (b / 1048576).toFixed(1) + ' MB' : 'Loading the travellers';
      };
      const load = (c, s) => {
        const id = c + '_' + s;
        return cache[id] || (cache[id] = new Promise((res, rej) => loader.load(base + 'yu-' + c + '-' + s + '.glb?v=' + MODELS_V, g => {
          g.scene.traverse(o => { if (o.isMesh) { o.frustumCulled = false; if (o.material) o.material.envMapIntensity = 0.6; } });
          const mixer = new THREE.AnimationMixer(g.scene);
          const clip = re => g.animations.find(a => re.test(a.name));
          const idle = mixer.clipAction(clip(/idle/i) || g.animations[0]);
          const wv = clip(/wave/i), wave = wv && mixer.clipAction(wv);
          if (wave) { wave.setLoop(THREE.LoopOnce, 1); wave.clampWhenFinished = false; }
          mixer.addEventListener('finished', e => { if (e.action === wave) { idle.reset().fadeIn(0.35).play(); wave.fadeOut(0.35); } });
          g.rig = { mixer, idle, wave };
          res(g);
        }, e => { got[id] = [e.loaded, e.total]; showProgress(); }, err => { delete cache[id]; rej(err); })));
      };
      const tweens = [];
      const tween = (o, d, fn, done) => tweens.push({ o, t: 0, d: reduce ? 0.0001 : d, fn, done });
      const outBack = x => 1 + 2.70158 * (x - 1) ** 3 + 1.70158 * (x - 1) ** 2;
      const wave = only => {
        for (const k in live) {
          if (only && k !== only) continue;
          const r = live[k].rig; if (!r.wave) continue;
          r.wave.reset().fadeIn(0.3).play(); r.idle.fadeOut(0.3);
        }
      };
      const timers = [];
      const later = (fn, ms) => timers.push(setTimeout(fn, ms));
      const STAGE_COL = [0, 0xBFE3FF, 0x8FE3C8, 0xFFD166, 0xC9A7FF, 0xFF8A7A];
      const show = async (c, s) => {
        let g; try { g = await load(c, s); } catch (e) { if (loadEl) loadEl.textContent = 'The 3D travellers could not load'; return; }
        if (!trip.alive || trip.stage !== s) return;
        const old = live[c];
        if (old === g) return;
        live[c] = g;
        const h = hold[c];
        if (old) tween(old.scene, 0.28, (o, k) => { o.scale.setScalar(Math.max(0.001, 1 - k)); o.rotation.y = k * Math.PI; }, o => { if (live[c] !== old) h.remove(o); });
        g.scene.scale.setScalar(old ? 0.001 : 1); g.scene.rotation.y = 0;
        h.add(g.scene);
        g.rig.idle.reset().play();
        if (old) later(() => {
          if (live[c] !== g) return;
          tween(g.scene, 0.7, (o, k) => { o.scale.setScalar(Math.max(0.001, outBack(k))); o.rotation.y = (1 - k) * -Math.PI * 2; });
          if (c === 'guy') burst(STAGE_COL[s]);
          if (!reduce && s > 1) later(() => live[c] === g && wave(c), c === 'guy' ? 750 : 1050);
        }, reduce ? 0 : 260);
        if (!firstDone && live.guy && live.girl) { firstDone = true; if (loadEl) loadEl.textContent = 'Click the travellers to say hi'; }
      };
      const go = s => { show('guy', s); show('girl', s); if (s < 5) { load('guy', s + 1).catch(() => {}); load('girl', s + 1).catch(() => {}); } };
      trip.subs.push(go);
      go(trip.stage || 1);
      const hi = $('.jr-hi');
      if (hi) on(hi, 'click', () => wave());
      on(cv, 'click', () => wave());

      // camera: travellers on the right on wide screens, low and centred on phones
      const camBase = new THREE.Vector3(), look = new THREE.Vector3();
      const size = () => {
        const w = innerWidth, h = innerHeight;
        R.setSize(w, h, false); cam.aspect = w / h;
        if (w >= 900) { cam.setViewOffset(w, h, -w * 0.22, 0, w, h); camBase.set(0, 1.15, 7.2); look.set(0, 0.92, 0); }
        else { cam.clearViewOffset(); camBase.set(0, 1.3, w / h < 0.7 ? 9.6 : 7.5); look.set(0, 2.15, 0); }
        cam.updateProjectionMatrix();
      };
      size(); on(window, 'resize', size);
      const mouse = { x: 0, y: 0 };
      on(window, 'pointermove', e => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5; }, { passive: true });

      const clock = new THREE.Clock();
      R.setAnimationLoop(() => {
        if (document.hidden) return;
        const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime, sc = trip.scroll;
        for (const k in live) live[k].rig.mixer.update(dt);
        for (let i = tweens.length - 1; i >= 0; i--) {
          const w = tweens[i]; w.t += dt; const k = Math.min(1, w.t / w.d);
          w.fn(w.o, k); if (k >= 1) { tweens.splice(i, 1); if (w.done) w.done(w.o); }
        }
        const m = reduce ? 0 : 1;
        cam.position.set(camBase.x + mouse.x * 0.5 * m, camBase.y - mouse.y * 0.25 * m, camBase.z);
        cam.lookAt(look);
        stage.rotation.y = Math.sin(sc * Math.PI * 2) * 0.12 * m;
        ring1.rotation.z = t * 0.2 * m; ring2.rotation.z = -t * (firstDone ? 0.35 : 2.5) * m;
        sunU.t.value = t * m; sun.position.y = 2.6 - sc * 1.6;
        for (const s of shapes) {
          const u = s.userData;
          s.rotation.x = t * u.sp * m + u.ph; s.rotation.y = t * u.sp * 0.7 * m;
          const y = u.y + sc * u.k * 6 + Math.sin(t * 0.6 + u.ph) * 0.12 * m;
          s.position.y = ((y + 1.5) % 8 + 8) % 8 - 1.5;
        }
        if (m) {
          const a = sparkG.attributes.position;
          for (let i = 0; i < NS; i++) { let y = a.array[i * 3 + 1] + dt * (0.12 + (i % 7) * 0.03); if (y > 7) y = 0; a.array[i * 3 + 1] = y; }
          a.needsUpdate = true;
        }
        if (burstT < 1.4) {
          burstT += dt;
          for (let i = 0; i < NB; i++) { bp[i * 3] += bv[i * 3] * dt; bp[i * 3 + 1] += bv[i * 3 + 1] * dt; bp[i * 3 + 2] += bv[i * 3 + 2] * dt; bv[i * 3 + 1] -= 2.2 * dt; }
          burstG.attributes.position.needsUpdate = true;
          burstM.opacity = Math.max(0, 1 - burstT / 1.4);
        }
        R.render(S, cam);
      });
      window.YUJourney.debug = { live, stage: () => trip.stage };
      return () => {
        R.setAnimationLoop(null);
        timers.forEach(clearTimeout);
        S.traverse(o => { if (o.geometry) o.geometry.dispose(); });
        pm.dispose(); R.dispose();
      };
    }

    return {
      dispose() {
        trip.alive = false;
        offs.forEach(f => f());
        dispose3d();
        document.documentElement.classList.remove('jr-on');
      }
    };
  }
})();
