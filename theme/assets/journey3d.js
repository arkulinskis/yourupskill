/* YourUpskill landing: "The Journey" engine (window.YUJourney.start(root) / .stop()).
   The page's scroll stages (data-stage on sections), progress bar, outfit dock, jump buttons (data-jump -> data-anchor)
   and the 3D scene: two travellers on a glowing platform whose outfits change per stage (theme/assets/yu-<guy|girl>-<1..5>.glb,
   made by blender-studio/ride/build.py), a striped sunset sun, floating shapes, sparks and a burst on each change.
   The mocap idle is calmed in the browser (tidyClip: calmest frame, a third of the motion, smoothed, half speed, upright).
   Each course card (.jr-stop[data-key]) gets a small 3D shape beside it (makeProp); click it and it is tossed onto the
   platform at the travellers' feet, where it stays for the visit, and the nearer traveller puts on a matching look
   (makeLook: headphones for PowerPipes, a beret for Parapeet, a chef's hat for Topameal...), worn over every outfit.
   three.js 0.170 is bundled in theme/assets (three.module.min.js + GLTFLoader, BufferGeometryUtils, RoomEnvironment). */
(function () {
  'use strict';
  const MODELS_V = '2';
  const STAGES = [['Onesies', 'day one'], ['Weekend tees', 'speak, sing, cook and love'], ['Smart casual', 'money and service'], ['Office wear', 'build and test'], ['Suits', 'lead and sell']];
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
    const trip = { stage: 0, scroll: 0, subs: [], alive: true, pin: 0 };

    // ---- page: stages, progress, dock, jumps
    const secs = $$('[data-stage]'), xp = $('.jr-xp i'), pips = $$('.jr-pips button');
    const nEl = $('.jr-n'), nmEl = $('.jr-dock-name'), legEl = $('.jr-dock-leg'), loadEl = $('.jr-load'), tries = $$('[data-try]'), pinSec = $('[data-pin]');
    const behavior = reduce ? 'auto' : 'smooth';
    const setStage = s => {
      if (s === trip.stage) return;
      trip.stage = s;
      if (nEl) nEl.textContent = String(s);
      if (nmEl) nmEl.textContent = STAGES[s - 1][0];
      if (legEl) legEl.textContent = ', ' + STAGES[s - 1][1];
      pips.forEach((b, i) => { b.classList.toggle('on', i < s); b.classList.toggle('now', i === s - 1); b.setAttribute('aria-pressed', i === s - 1 ? 'true' : 'false'); });
      tries.forEach(b => b.setAttribute('aria-pressed', +b.dataset.try === s ? 'true' : 'false'));
      root.dataset.stage = String(s);
      trip.subs.forEach(f => f(s));
    };
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      trip.scroll = max > 0 ? Math.min(1, scrollY / max) : 0;
      if (xp) xp.style.transform = 'scaleX(' + trip.scroll + ')';
      root.style.setProperty('--jr-scrim', String(Math.max(0, 1 - scrollY / (innerHeight * 0.7))));   // phones: overlay only behind the hero
      const y = innerHeight * 0.55; let s = 1;
      for (const el of secs) if (el.getBoundingClientRect().top < y) s = +el.dataset.stage;
      if (trip.pin) {   // an outfit tried on in "Your personal journey" holds while that section is on screen
        const r = pinSec && pinSec.getBoundingClientRect();
        if (r && r.top < innerHeight && r.bottom > 0) s = trip.pin; else trip.pin = 0;
      }
      setStage(s);
    };
    on(window, 'scroll', onScroll, { passive: true });
    on(window, 'resize', onScroll);
    on(root, 'click', e => {
      const j = e.target.closest('[data-jump]');
      if (j) { const t = root.querySelector('[data-anchor="' + j.dataset.jump + '"]'); if (t) t.scrollIntoView({ behavior, block: 'start' }); return; }
      const tr = e.target.closest('[data-try]');
      if (tr) { trip.pin = +tr.dataset.try; setStage(trip.pin); return; }
      const g = e.target.closest('[data-go]');
      if (g) { trip.pin = 0; const t = secs.find(el => el.dataset.stage === g.dataset.go); if (t) t.scrollIntoView({ behavior, block: 'start' }); }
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
      S.fog = new THREE.Fog(0x2a1830, 9, 24);
      const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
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
      // platform: a low, dark plinth that grounds the travellers without competing with them
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.36, 0.08, 72), new THREE.MeshStandardMaterial({ color: 0x1F1424, roughness: 0.75, metalness: 0.1 }));
      disc.position.y = -0.04; stage.add(disc);
      const ringMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, opacity: o });
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.33, 0.008, 8, 160), ringMat(0xFFB454, 0.55));
      ring1.rotation.x = Math.PI / 2; ring1.position.y = 0.002; stage.add(ring1);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.005, 6, 120, Math.PI * 1.4), ringMat(0xC9A7FF, 0.4));
      ring2.rotation.x = Math.PI / 2; ring2.position.y = 0.004; stage.add(ring2);
      let pulse = 9;   // a soft ring of light runs out from the travellers' feet when they level up
      const wave3 = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 120), ringMat(0xFFD166, 0));
      wave3.rotation.x = Math.PI / 2; wave3.position.y = 0.006; stage.add(wave3);
      const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: dotTex, color: 0xFF9A5A, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }));
      pool.rotation.x = -Math.PI / 2; pool.position.y = 0.008; stage.add(pool);
      for (const x of [-0.42, 0.42]) {   // contact shadows under each traveller
        const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.62), new THREE.MeshBasicMaterial({ map: dotTex, color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false }));
        sh.rotation.x = -Math.PI / 2; sh.position.set(x, 0.01, 0); stage.add(sh);
      }

      // lights
      S.add(new THREE.HemisphereLight(0xFFD8C2, 0x2B1D2F, 0.75));
      const key = new THREE.DirectionalLight(0xFFE0BE, 2.1); key.position.set(2.2, 4.2, 4.5); S.add(key);
      const fill = new THREE.DirectionalLight(0xF2D6FF, 0.55); fill.position.set(-3, 1.4, 4); S.add(fill);
      const rimA = new THREE.DirectionalLight(0xC9A7FF, 2.6); rimA.position.set(-3, 3, -4); S.add(rimA);
      const rimB = new THREE.DirectionalLight(0xFF8A7A, 2.0); rimB.position.set(3, 2, -3); S.add(rimB);

      // floating shapes in the line colours, kept off the text column
      const geos = [new THREE.IcosahedronGeometry(0.32), new THREE.TorusGeometry(0.28, 0.1, 12, 32), new THREE.OctahedronGeometry(0.3), new THREE.TorusKnotGeometry(0.2, 0.07, 64, 8), new THREE.BoxGeometry(0.36, 0.36, 0.36)];
      const cols = [0xFF8A7A, 0xC9A7FF, 0xFFD166, 0x8FE3C8];
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const shapes = [];
      for (let i = 0; i < (small ? 4 : 7); i++) {   // a few distant shapes for depth; the course shapes are the stars
        const side = i % 2 ? 1 : -1, c = cols[i % 4];
        const m = new THREE.Mesh(geos[i % 5], new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.1, roughness: 0.45, metalness: 0.15, flatShading: true }));
        m.position.set(side > 0 ? 2.6 + rnd() * 3.4 : 0.4 + rnd() * 1.6, side > 0 ? -0.5 + rnd() * 6 : 3.6 + rnd() * 2.4, -5 - rnd() * 6);   // right of and above the travellers, never behind the text
        m.scale.setScalar(0.45 + rnd() * 0.5);
        m.userData = { y: m.position.y, k: 0.6 + rnd() * 1.6, sp: (rnd() - .5) * 1.2, ph: rnd() * 6 };
        S.add(m); shapes.push(m);
      }
      // drifting sparks
      const NS = small ? 120 : 220, sp = new Float32Array(NS * 3);
      for (let i = 0; i < NS; i++) { sp[i * 3] = (rnd() - .5) * 16; sp[i * 3 + 1] = rnd() * 7; sp[i * 3 + 2] = -1 - rnd() * 12; }
      const sparkG = new THREE.BufferGeometry(); sparkG.setAttribute('position', new THREE.BufferAttribute(sp, 3));
      S.add(new THREE.Points(sparkG, new THREE.PointsMaterial({ size: 0.055, map: dotTex, color: 0xFFC27A, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })));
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
        burstM.color.setHex(c); burstT = 0; pulse = 0; wave3.material.color.setHex(c);
      };

      // course shapes: one floats beside each course card; click it and it lands at the travellers' feet
      const props = [], plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2.6), hitP = new THREE.Vector3();
      const TRACK_COL = { everyday: 0x8FE3C8, life: 0xFFD166, tech: 0xC9A7FF, lead: 0xFF8A7A };
      let hover = null;
      $$('.jr-stop[data-key]').forEach((card, i) => {
        const obj = makeProp(THREE, card.dataset.key, TRACK_COL[card.dataset.track] || 0xFFB454);
        const box = new THREE.Box3().setFromObject(obj);
        obj.add(new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), new THREE.MeshBasicMaterial({ visible: false })));   // generous click target
        const p = { card, obj, i, tossed: false, foot: -box.min.y, ph: i * 1.7, s: 1 };
        obj.userData.prop = p; obj.visible = false;
        obj.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
        S.add(obj); props.push(p);
      });
      let landed = 0;
      const spot = n => {   // in front of and between the travellers' feet, filling outwards
        const a = ((n * 0.618) % 1 - 0.5) * 2.6, r = 0.42 + (n % 4) * 0.2;
        return new THREE.Vector3(Math.sin(a) * r, 0, 0.25 + Math.cos(a) * r * 0.7);
      };
      // skill looks: collecting a course's shape dresses the nearer traveller in something from that skill
      const worn = { guy: {}, girl: {} }, handP = new THREE.Vector3();
      const HEAD_SCALE = { guy: 1, girl: 0.94 };
      const place = (c, it) => {
        const g = live[c];
        if (it.slot === 'hand') { if (it.obj.parent !== stage) stage.add(it.obj); return; }
        if (g && g.bones.head) g.bones.head.add(it.obj);
      };
      const wear = (c, key) => {
        const it = makeLook(THREE, key, HEAD_SCALE[c]);
        if (!it) return;
        const old = worn[c][it.slot];
        if (old && old.obj.parent) old.obj.parent.remove(old.obj);
        worn[c][it.slot] = it; place(c, it);
        it.obj.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
        const s1 = it.obj.scale.x;
        tween(it.obj, 0.5, (o, k) => o.scale.setScalar(Math.max(0.001, s1 * easeOut(k))));
      };
      const redress = c => { for (const slot in worn[c]) place(c, worn[c][slot]); };
      const gotEl = $('.jr-got');
      const toss = p => {
        p.tossed = true; const o = p.obj;
        if (gotEl) gotEl.textContent = landed + 1 === 1 ? '1 of ' + props.length + ' collected so far.' : (landed + 1) + ' of ' + props.length + ' collected so far.';
        p.card.classList.add('jr-taken');
        const from = o.position.clone(), s0 = o.scale.x, local = spot(landed++), s1 = 0.22;
        const to = stage.localToWorld(local.clone());
        const ry = o.rotation.y % (Math.PI * 2), spin = Math.PI * 2 - ry + (p.i % 5 - 2) * 0.25;
        tween(o, 1.15, (q, k) => {
          const e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
          q.position.lerpVectors(from, to, e); q.position.y += Math.sin(Math.PI * k) * 1.1 + p.foot * s1 * e;
          q.scale.setScalar(s0 + (s1 - s0) * e); q.rotation.set(Math.sin(Math.PI * k) * 0.6, ry + spin * e, 0);
        }, q => {
          stage.attach(q); q.position.set(local.x, p.foot * s1, local.z); q.rotation.set(0, (p.i % 5 - 2) * 0.25, 0);   // face the viewer
          tween(q, 0.45, (w, k) => { w.position.y = p.foot * s1 + Math.abs(Math.sin(Math.PI * 2 * k)) * 0.06 * (1 - k); });
          const who = local.x < 0 ? 'guy' : 'girl';
          wear(who, p.card.dataset.key);
          wave(who);
        });
      };

      // the travellers
      const loader = new GLTFLoader(), cache = {}, got = {};
      const PLACE = { guy: [-0.42, 0.16], girl: [0.42, -0.16] };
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
          const clip = re => g.animations.find(a => re.test(a.name));
          // the mocap idle leans and gestures: settle it on its calmest frame, keep a third of the motion, smooth it, stand it up
          const idleClip = tidyClip(THREE, g.scene, clip(/idle/i) || g.animations[0], { amp: 0.3, rad: 7, calm: true, loop: true, arms: 0.6 });
          const wv = clip(/wave/i), waveClip = wv && tidyClip(THREE, g.scene, wv, { amp: 1, rad: 2 });
          const mixer = new THREE.AnimationMixer(g.scene);
          const idle = mixer.clipAction(idleClip); idle.timeScale = 0.5;
          const wave = waveClip && mixer.clipAction(waveClip);
          if (wave) { wave.setLoop(THREE.LoopOnce, 1); wave.clampWhenFinished = false; wave.timeScale = 0.8; }
          mixer.addEventListener('finished', e => { if (e.action === wave) { idle.reset().fadeIn(0.8).play(); wave.fadeOut(0.8); } });
          const bone = re => { let b = null; g.scene.traverse(x => { if (!b && x.isBone && re.test(x.name)) b = x; }); return b; };
          g.bones = { head: bone(/head$/i), hand: bone(/lefthand$/i) };   // the wave lifts the right hand, so held looks go in the left
          g.rig = { mixer, idle, wave };
          res(g);
        }, e => { got[id] = [e.loaded, e.total]; showProgress(); }, err => { delete cache[id]; rej(err); })));
      };
      const tweens = [];
      const tween = (o, d, fn, done) => tweens.push({ o, t: 0, d: reduce ? 0.0001 : d, fn, done });
      const easeOut = x => 1 - (1 - x) ** 3;
      const wave = only => {
        for (const k in live) {
          if (only && k !== only) continue;
          const r = live[k].rig; if (!r.wave) continue;
          r.wave.reset().fadeIn(0.6).play(); r.idle.fadeOut(0.6);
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
        redress(c);
        const h = hold[c];
        if (old) tween(old.scene, 0.45, (o, k) => { o.scale.setScalar(Math.max(0.001, 1 - k * k)); }, o => { if (live[c] !== old) h.remove(o); });
        g.scene.scale.setScalar(old ? 0.001 : 1); g.scene.rotation.y = 0;
        h.add(g.scene);
        g.rig.idle.reset().play();
        if (old) later(() => {
          if (live[c] !== g) return;
          tween(g.scene, 0.9, (o, k) => { o.scale.setScalar(Math.max(0.001, easeOut(k))); });
          if (c === 'guy') burst(STAGE_COL[s]);
          if (!reduce && s > 1) later(() => live[c] === g && wave(c), c === 'guy' ? 750 : 1050);
        }, reduce ? 0 : 260);
        if (!firstDone && live.guy && live.girl) { firstDone = true; if (loadEl) loadEl.textContent = 'Toss a course\u2019s shape to them, or say hi'; }
      };
      const go = s => { show('guy', s); show('girl', s); if (s < 5) { load('guy', s + 1).catch(() => {}); load('girl', s + 1).catch(() => {}); } };
      trip.subs.push(go);
      go(trip.stage || 1);
      const hi = $('.jr-hi');
      if (hi) on(hi, 'click', () => wave());
      const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
      const pick = e => {
        ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
        ray.setFromCamera(ndc, cam);
        const hit = ray.intersectObjects(props.filter(p => !p.tossed && p.obj.visible).map(p => p.obj), true)[0];
        if (!hit) return null;
        let o = hit.object; while (o && !o.userData.prop) o = o.parent;
        return o && o.userData.prop;
      };
      on(cv, 'click', e => { const p = pick(e); if (p) toss(p); else wave(); });
      on(cv, 'pointermove', e => { hover = pick(e); cv.style.cursor = hover ? 'grab' : 'pointer'; }, { passive: true });

      // camera: travellers on the right on wide screens, low and centred on phones
      const camBase = new THREE.Vector3(), look = new THREE.Vector3();
      const size = () => {
        const w = innerWidth, h = innerHeight;
        R.setSize(w, h, false); cam.aspect = w / h;
        if (w >= 900) { cam.setViewOffset(w, h, -w * 0.25, 0, w, h); camBase.set(0, 1.1, 6.6); look.set(0, 0.9, 0); }
        else { cam.clearViewOffset(); camBase.set(0, 1.25, w / h < 0.7 ? 9.4 : 7.4); look.set(0, 2.25, 0); }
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
        stage.rotation.y = Math.sin(sc * Math.PI * 2) * 0.06 * m;
        cam.updateMatrixWorld();
        const wide = innerWidth >= 900;
        for (const p of props) {
          if (p.tossed) continue;
          const r = p.card.getBoundingClientRect();
          const show = r.bottom > 70 && r.top < innerHeight - 40;
          p.obj.visible = show; if (!show) continue;
          ndc.set((r.right + (wide ? 74 : 30)) / innerWidth * 2 - 1, -((r.top + Math.min(r.height / 2, 96)) / innerHeight) * 2 + 1);
          ray.setFromCamera(ndc, cam);
          if (!ray.ray.intersectPlane(plane, hitP)) continue;
          p.s += ((hover === p || p.card.matches(':hover, :focus-visible') ? 1.2 : 1) - p.s) * Math.min(1, dt * 6);
          p.obj.position.copy(hitP); p.obj.position.y += Math.sin(t * 0.7 + p.ph) * 0.03 * m;
          p.obj.rotation.set(Math.sin(t * 0.4 + p.ph) * 0.12 * m, t * 0.35 * m + p.ph, 0);
          p.obj.scale.setScalar((wide ? 0.3 : 0.4) * p.s);
        }
        ring1.rotation.z = t * 0.2 * m; ring2.rotation.z = -t * (firstDone ? 0.15 : 1.5) * m;
        if (pulse < 1.6) { pulse += dt; const k = pulse / 1.6; wave3.scale.setScalar(0.4 + k * 1.1); wave3.material.opacity = 0.7 * (1 - k) * (1 - k); }
        sunU.t.value = t * m; sun.position.y = 2.3 - sc * 1.4;
        for (const s of shapes) {
          const u = s.userData;
          s.rotation.x = t * u.sp * 0.4 * m + u.ph; s.rotation.y = t * u.sp * 0.3 * m;
          const y = u.y + sc * u.k * 3 + Math.sin(t * 0.5 + u.ph) * 0.1 * m;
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
        for (const c in worn) {
          const it = worn[c].hand, g = live[c];
          if (!it || !g || !g.bones.hand) continue;
          g.bones.hand.getWorldPosition(handP); stage.worldToLocal(handP);
          it.obj.position.copy(handP); it.obj.rotation.set(0, hold[c].rotation.y, 0);
        }
        R.render(S, cam);
      });
      window.YUJourney.debug = { live, stage: () => trip.stage, wear, toss: key => { const p = props.find(q => q.card.dataset.key === key); if (p && !p.tossed) toss(p); } };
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

  /* Rework a mocap clip: optional calm base frame (hands low, feet close, upright), motion kept at o.amp around it,
     Gaussian-smoothed over o.rad frames, and the whole body turned so the head sits over the feet (one fixed
     correction for the clip, feet kept at their height). Returns a new AnimationClip; the GLB's own clip is untouched. */
  function tidyClip(THREE, root, clip, o) {
    const bone = re => { let b = null; root.traverse(x => { if (!b && x.isBone && re.test(x.name)) b = x; }); return b; };
    const hips = bone(/hips$/i), head = bone(/head$/i), lf = bone(/leftfoot$/i), rf = bone(/rightfoot$/i), lh = bone(/lefthand$/i), rh = bone(/righthand$/i);
    const tr = clip.tracks.map(t => { const n = THREE.PropertyBinding.parseTrackName(t.name); return { t, obj: root.getObjectByName(n.nodeName), prop: n.propertyName }; })
      .filter(x => x.obj && x.obj[x.prop] && x.obj[x.prop].fromArray);
    const at = (x, time) => Array.from(x.t.createInterpolant().evaluate(time));
    const pose = vals => { tr.forEach((x, i) => x.obj[x.prop].fromArray(vals[i])); root.updateMatrixWorld(true); };
    const W = (b, v = new THREE.Vector3()) => b.getWorldPosition(v);
    const lean = () => { const f = W(lf).add(W(rf)).multiplyScalar(.5), h = W(head); return Math.hypot(h.x - f.x, h.z - f.z); };
    let t0 = 0;
    if (o.calm && hips && head && lf && rf && lh && rh) {
      let best = 1e9;
      for (let k = 0; k < 60; k++) {
        const time = clip.duration * k / 60; pose(tr.map(x => at(x, time)));
        const sc = W(lh).y + W(rh).y + 3 * lean() + 0.8 * W(lf).distanceTo(W(rf));
        if (sc < best) { best = sc; t0 = time; }
      }
    }
    const base = tr.map(x => at(x, t0));
    const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qs = new THREE.Quaternion();
    const sig = Math.max(1, o.rad / 2);
    const tracks = tr.map((x, ti) => {
      const src = x.t.values, n = x.t.times.length, sz = src.length / n, out = new Float32Array(src.length), isQ = sz === 4;
      for (let i = 0; i < n; i++) {
        const acc = [0, 0, 0, 0]; let wsum = 0;
        for (let d = -o.rad; d <= o.rad; d++) {
          let j = i + d; j = o.loop ? (j % n + n) % n : Math.min(n - 1, Math.max(0, j));
          const w = Math.exp(-d * d / (2 * sig * sig)); let flip = 1;
          if (isQ) { let dot = 0; for (let c = 0; c < 4; c++) dot += src[j * 4 + c] * src[i * 4 + c]; if (dot < 0) flip = -1; }
          for (let c = 0; c < sz; c++) acc[c] += src[j * sz + c] * w * flip;
          wsum += w;
        }
        if (isQ) {
          qs.set(acc[0], acc[1], acc[2], acc[3]).normalize();
          qa.fromArray(base[ti]); qa.slerp(qs, o.amp).toArray(out, i * 4);
        } else for (let c = 0; c < sz; c++) out[i * sz + c] = base[ti][c] + (acc[c] / wsum - base[ti][c]) * o.amp;
      }
      return { x, out, sz };
    });
    const first = () => tracks.map(k => Array.from(k.out.slice(0, k.sz)));
    if (hips && head && lf && rf) {
      pose(first());
      const f = W(lf).add(W(rf)).multiplyScalar(.5), footY0 = Math.min(W(lf).y, W(rf).y);
      const dir = W(head).sub(f).normalize();
      const qW = new THREE.Quaternion().setFromUnitVectors(dir, new THREE.Vector3(0, 1, 0));
      const qp = hips.parent.getWorldQuaternion(new THREE.Quaternion());
      const qc = qp.clone().invert().multiply(qW).multiply(qp);
      const hq = tracks.find(k => k.x.obj === hips && k.x.prop === 'quaternion');
      if (hq) for (let i = 0; i < hq.out.length; i += 4) qb.fromArray(hq.out, i).premultiply(qc).toArray(hq.out, i);
      pose(first());
      const dy = footY0 - Math.min(W(lf).y, W(rf).y);
      const hp = tracks.find(k => k.x.obj === hips && k.x.prop === 'position');
      if (hp && Math.abs(dy) > 1e-5) {
        const p0 = hips.parent.worldToLocal(W(hips)), d = hips.parent.worldToLocal(W(hips).add(new THREE.Vector3(0, dy, 0))).sub(p0);
        for (let i = 0; i < hp.out.length; i += 3) { hp.out[i] += d.x; hp.out[i + 1] += d.y; hp.out[i + 2] += d.z; }
      }
    }
    if (o.calm) {   // the base pose holds the arms out a little; let them hang closer to the body
      for (const side of ['left', 'right']) {
        const arm = bone(new RegExp(side + 'arm$', 'i')), fore = bone(new RegExp(side + 'forearm$', 'i'));
        const aq = arm && fore && tracks.find(k => k.x.obj === arm && k.x.prop === 'quaternion');
        if (!aq) continue;
        pose(first());
        const dir = W(fore).sub(W(arm)).normalize(), to = new THREE.Vector3(dir.x * o.arms, dir.y, dir.z).normalize();
        if (to.y > -0.5) continue;   // only for arms that already hang down
        const qW = new THREE.Quaternion().setFromUnitVectors(dir, to);
        const qp = arm.parent.getWorldQuaternion(new THREE.Quaternion());
        const qc = qp.clone().invert().multiply(qW).multiply(qp);
        for (let i = 0; i < aq.out.length; i += 4) qb.fromArray(aq.out, i).premultiply(qc).toArray(aq.out, i);
      }
    }
    const made = tracks.map(k => new k.x.t.constructor(k.x.t.name, Array.from(k.x.t.times), Array.from(k.out)));
    return new THREE.AnimationClip(clip.name, clip.duration, made);
  }

  /* A skill look for a course: { slot, obj }. Head looks are built in the head bone's frame (metres, Y up, Z forward,
     origin at the base of the skull: the pacifier sits at 0, 0.017, 0.146), hand looks hang from the left wrist, upright. */
  function makeLook(THREE, key, s) {
    const g = new THREE.Group();
    const mat = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.45, metalness: 0.15 }, o));
    const add = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
    const rod = (a, b, r, m) => {   // a thin cylinder from point a to point b
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
      const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m);
      o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(o); return o;
    };
    const dark = mat(0x22182A, { roughness: 0.35 }), gold = mat(0xFFC94A, { metalness: 0.6, roughness: 0.3 });
    const band = (m) => add(new THREE.TorusGeometry(0.122, 0.007, 8, 40, Math.PI), m, 0, 0.078, 0.012);
    const cup = (x, m) => add(new THREE.CylinderGeometry(0.036, 0.036, 0.026, 20), m, x, 0.075, 0.014, 0, 0, Math.PI / 2);
    const frames = (lens, rim) => {   // glasses: two lenses, a bridge and two arms back to the ears
      [-1, 1].forEach(sx => { lens(sx * 0.034); rod([sx * 0.06, 0.092, 0.118], [sx * 0.072, 0.092, 0.02], 0.003, rim); });
      rod([-0.012, 0.094, 0.122], [0.012, 0.094, 0.122], 0.003, rim);
    };
    let slot = 'head';
    switch (key) {
      case 'powerpipes': { slot = 'ears'; const m = mat(0x8FE3C8); band(dark); cup(0.122, m); cup(-0.122, m); break; }       // headphones
      case 'salesobjections': case 'mrbigstage': { slot = 'ears'; const m = mat(key === 'mrbigstage' ? 0xFFB454 : 0xFF8A7A);   // headset with a boom mic
        band(dark); cup(0.122, m); rod([0.12, 0.06, 0.03], [0.04, 0.02, 0.14], 0.004, dark); add(new THREE.SphereGeometry(0.012, 10, 8), m, 0.04, 0.02, 0.142); break; }
      case 'parapeet': add(new THREE.SphereGeometry(0.118, 24, 12), mat(0xC8434F, { roughness: 0.8 }), 0.015, 0.192, -0.005, 0, 0, -0.22).scale.set(1, 0.32, 1.02);   // beret
        add(new THREE.CylinderGeometry(0.006, 0.008, 0.02, 8), mat(0xC8434F), 0.008, 0.232, -0.005); break;
      case 'topameal': { const w = mat(0xFBF6F0, { roughness: 0.85 });   // chef's hat
        add(new THREE.CylinderGeometry(0.1, 0.098, 0.075, 24), w, 0, 0.19, 0.0); add(new THREE.SphereGeometry(0.118, 20, 12), w, 0, 0.262, 0.0).scale.set(1, 0.62, 1); break; }
      case 'csuitecoach': add(new THREE.CylinderGeometry(0.088, 0.088, 0.04, 24, 1, true), gold, 0, 0.212, 0, 0, 0, 0).material.side = THREE.DoubleSide;   // a small gold crown
        for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; add(new THREE.ConeGeometry(0.014, 0.036, 6), gold, Math.sin(a) * 0.084, 0.248, Math.cos(a) * 0.084); } break;
      case 'sayback': slot = 'eyes'; frames(x => add(new THREE.BoxGeometry(0.05, 0.03, 0.008), mat(0x1A1620, { roughness: 0.1, metalness: 0.5 }), x, 0.09, 0.122), dark); break;   // driving sunglasses
      case 'masterinvestor': slot = 'eyes'; frames(x => add(new THREE.TorusGeometry(0.022, 0.003, 8, 24), gold, x, 0.09, 0.122), gold); break;   // gold round spectacles
      case 'aiexpert': { slot = 'eyes'; const v = add(new THREE.CylinderGeometry(0.128, 0.128, 0.036, 32, 1, true, -1.15, 2.3),   // AR visor
        mat(0xC9A7FF, { transparent: true, opacity: 0.6, emissive: 0xC9A7FF, emissiveIntensity: 0.35, side: THREE.DoubleSide, roughness: 0.1 }), 0, 0.09, 0.0); v.renderOrder = 2; break; }
      case 'innovationlead': slot = 'hand'; add(new THREE.BoxGeometry(0.02, 0.16, 0.16), mat(0xF2B705, { roughness: 0.7 }), 0, -0.14, 0); break;   // a sticky note in hand
      case 'dealcraft': slot = 'hand'; add(new THREE.BoxGeometry(0.08, 0.24, 0.32), mat(0x6B3E2E, { roughness: 0.6 }), 0, -0.25, 0);   // briefcase by the handle
        add(new THREE.TorusGeometry(0.035, 0.008, 8, 16, Math.PI), dark, 0, -0.13, 0, 0, Math.PI / 2, 0); add(new THREE.BoxGeometry(0.084, 0.012, 0.3), gold, 0, -0.2, 0); break;
      case 'osinty': slot = 'hand'; rod([0, -0.04, 0.02], [0, -0.17, 0.05], 0.012, dark);   // magnifying glass
        add(new THREE.TorusGeometry(0.055, 0.009, 10, 28), mat(0xC9A7FF), 0, -0.23, 0.065); add(new THREE.CircleGeometry(0.052, 24), mat(0xBFE3FF, { transparent: true, opacity: 0.45, side: THREE.DoubleSide }), 0, -0.23, 0.065); break;
      default: return null;
    }
    if (slot !== 'hand') g.scale.setScalar(s);
    return { slot: slot === 'hand' ? 'hand' : slot, obj: g };
  }

  /* A small low-poly object for each course, about one unit tall, centred on its origin. */
  function makeProp(THREE, key, accent) {
    const g = new THREE.Group();
    const mat = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.15, roughness: 0.4, metalness: 0.2, flatShading: true });
    const A = mat(accent), Wh = mat(0xFBEFEA), D = mat(0x3A2A40), G = mat(0xFFC94A), M = mat(0xB8B2C8), Gl = mat(0xBFE3FF);
    const add = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
    const C = (rt, rb, h, s = 16) => new THREE.CylinderGeometry(rt, rb, h, s), B = (w, h, d) => new THREE.BoxGeometry(w, h, d), Sp = (r, s = 14) => new THREE.SphereGeometry(r, s, Math.round(s * 0.7));
    const star = (r1, r2, depth) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? r2 : r1, a = i * Math.PI / 5 + Math.PI / 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2); };
    switch (key) {
      case 'powerpipes': add(Sp(0.26), M, 0, 0.75); add(C(0.11, 0.07, 0.6), D, 0, 0.3); add(C(0.17, 0.17, 0.08), A, 0, 0.55); break; // microphone
      case 'parapeet': add(Sp(0.42), Wh, 0, 0.55).scale.set(1.2, 0.8, 0.5); add(new THREE.ConeGeometry(0.12, 0.3, 8), Wh, -0.25, 0.18, 0, 0, 0, 0.6);
        [-0.2, 0, 0.2].forEach(x => add(Sp(0.06), A, x, 0.55, 0.2)); break; // speech bubble
      case 'sayback': add(B(0.9, 0.25, 0.45), A, 0, 0.3); add(B(0.5, 0.22, 0.42), Wh, -0.05, 0.53);
        [[-0.28, 0.24], [0.28, 0.24], [-0.28, -0.24], [0.28, -0.24]].forEach(([x, z]) => add(C(0.12, 0.12, 0.08), D, x, 0.12, z, Math.PI / 2)); break; // car
      case 'topameal': add(C(0.42, 0.36, 0.12, 20), D, 0, 0.06); add(B(0.5, 0.06, 0.08), D, 0.65, 0.1); add(C(0.2, 0.2, 0.03), Wh, 0, 0.13); add(Sp(0.08), G, 0.02, 0.15); break; // pan + egg
      case 'masterinvestor': [0, 1, 2, 3].forEach(i => add(C(0.32, 0.32, 0.1, 20), G, (i % 2) * 0.04, 0.05 + i * 0.11)); add(C(0.32, 0.32, 0.1, 20), A, -0.5, 0.05); break; // coins
      case 'businessbuddy': add(B(0.7, 0.5, 0.5), Wh, 0, 0.25); add(C(0.01, 0.55, 0.35, 4), A, 0, 0.67, 0, 0, Math.PI / 4); add(B(0.22, 0.3, 0.02), D, 0, 0.15, 0.26); break; // shop
      case 'cafguide': add(star(0.4, 0.17, 0.12), G, 0, 0.42); add(B(0.16, 0.3, 0.04), A, -0.12, 0.85, 0, 0, 0, 0.3); add(B(0.16, 0.3, 0.04), A, 0.12, 0.85, 0, 0, 0, -0.3); break; // medal
      case 'aiexpert': add(B(0.7, 0.12, 0.7), D, 0, 0.12); add(B(0.32, 0.05, 0.32), A, 0, 0.2);
        for (let i = -2; i <= 2; i++) { add(B(0.05, 0.05, 0.16), M, i * 0.13, 0.1, 0.42); add(B(0.05, 0.05, 0.16), M, i * 0.13, 0.1, -0.42); } break; // chip
      case 'qamastery': add(Sp(0.3), A, 0, 0.3).scale.set(1, 0.8, 1.35); add(Sp(0.16), D, 0, 0.35, 0.42);
        [-1, 1].forEach(s => [-0.2, 0, 0.2].forEach(z => add(C(0.025, 0.025, 0.4, 6), D, s * 0.3, 0.18, z, 0, 0, s * 1.1))); break; // bug
      case 'jevbuddy': add(B(0.6, 0.6, 0.6), Wh, 0, 0.3, 0, 0, 0.4); [[0, 0.61, 0], [0.12, 0.61, 0.12], [-0.12, 0.61, -0.12]].forEach(([x, y, z]) => add(Sp(0.06), D, x, y, z)); break; // die
      case 'osinty': add(new THREE.TorusGeometry(0.3, 0.06, 10, 28), A, 0, 0.6); add(C(0.28, 0.28, 0.02, 24), Gl, 0, 0.6, 0, Math.PI / 2); add(C(0.06, 0.07, 0.45, 8), D, 0.32, 0.18, 0, 0, 0, 0.7); break; // magnifier
      case 'productexpert': add(C(0.18, 0.2, 0.6), Wh, 0, 0.45); add(new THREE.ConeGeometry(0.18, 0.3, 16), A, 0, 0.9); add(Sp(0.07), Gl, 0, 0.55, 0.17);
        [0, 1, 2].forEach(i => add(B(0.04, 0.2, 0.2), A, Math.sin(i * 2.09) * 0.2, 0.2, Math.cos(i * 2.09) * 0.2, 0, i * 2.09, 0)); break; // rocket
      case 'innovationlead': [0, 1, 2].forEach(i => add(B(0.18, 0.5 - i * 0.14, 0.18), Wh, -0.24 + i * 0.24, (0.5 - i * 0.14) / 2)); add(B(0.32, 0.03, 0.32), G, 0.15, 0.62, 0, 0, 0.3, 0.12); break; // roadmap bars + sticky note
      case 'dealcraft': add(B(0.75, 0.5, 0.25), A, 0, 0.25); add(new THREE.TorusGeometry(0.12, 0.035, 8, 16, Math.PI), D, 0, 0.5); add(B(0.75, 0.04, 0.26), D, 0, 0.32); break; // briefcase
      case 'salesobjections': { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.38, 0.2, 0.36, 0.75); s.lineTo(-0.36, 0.75); s.quadraticCurveTo(-0.38, 0.2, 0, 0);
        add(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }), A, 0, 0, -0.06); add(star(0.15, 0.07, 0.04), Wh, 0, 0.42, 0.08); break; } // shield
      case 'marguru': add(C(0.32, 0.1, 0.6, 16), A, 0, 0.45, 0, 0, 0, Math.PI / 2); add(B(0.08, 0.3, 0.08), D, -0.1, 0.15); add(C(0.33, 0.33, 0.04, 16), Wh, 0.31, 0.45, 0, 0, 0, Math.PI / 2); break; // megaphone
      case 'mrbigstage': add(C(0.2, 0.32, 0.75, 4), D, 0, 0.375, 0, 0, Math.PI / 4); add(B(0.55, 0.05, 0.35), A, 0, 0.78, 0, 0.3); add(Sp(0.06), M, 0, 0.95, -0.1); break; // lectern
      case 'csuitecoach': add(C(0.35, 0.35, 0.25, 20), G, 0, 0.12); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; add(new THREE.ConeGeometry(0.09, 0.3, 6), G, Math.sin(a) * 0.3, 0.38, Math.cos(a) * 0.3); add(Sp(0.05), A, Math.sin(a) * 0.36, 0.14, Math.cos(a) * 0.36); } break; // crown
      case 'twoinlove': { const h = new THREE.Shape(); h.moveTo(0, -0.32); h.bezierCurveTo(-0.42, -0.04, -0.42, 0.34, -0.19, 0.34);
        h.bezierCurveTo(-0.08, 0.34, 0, 0.27, 0, 0.17); h.bezierCurveTo(0, 0.27, 0.08, 0.34, 0.19, 0.34); h.bezierCurveTo(0.42, 0.34, 0.42, -0.04, 0, -0.32);
        const heart = () => new THREE.ExtrudeGeometry(h, { depth: 0.12, bevelEnabled: false }).translate(0, 0, -0.06);
        add(heart(), A, -0.13, 0.42, 0, 0, 0, 0.22); add(heart(), Wh, 0.17, 0.36, -0.14, 0, 0, -0.22).scale.set(0.8, 0.8, 0.8); break; } // two hearts
      default: add(new THREE.IcosahedronGeometry(0.4), A, 0, 0.4);
    }
    const c = new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3());   // centre it, so the click target sits on the anchor
    g.children.forEach(ch => ch.position.sub(c));
    return g;
  }
})();
