/* The main user journey, run inside the real app (Anvil App Server) by tools/ui_test.py through tools/live/drive.mjs.
   Resolves to {ok, log}. Keep log lines ASCII (the Windows console). ADD THE APP'S OWN JOURNEYS HERE as you build
   features: every page reached, every main button pressed, the result checked on screen. */
(async function () {
  const log = [], t0 = Date.now();
  const say = (m) => log.push(((Date.now() - t0) / 1000).toFixed(1) + 's ' + m);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function until(fn, what, ms) {
    const end = Date.now() + (ms || 20000);
    while (Date.now() < end) { try { const v = fn(); if (v) return v; } catch (e) {} await sleep(150); }
    throw new Error('timed out waiting for: ' + what);
  }
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const byText = (sel, text) => $$(sel).find((e) => e.textContent.trim().replace(/\s+/g, ' ') === text);
  async function click(sel, text) {
    const el = await until(() => (text ? byText(sel, text) : $(sel)), sel + (text ? ' "' + text + '"' : ''));
    el.scrollIntoView({ block: 'center' });
    el.click();
    return el;
  }
  function type(input, value) {
    input.focus();
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  async function page(hash, ready, what) {
    if (location.hash !== hash) window.UI_READY = false;  // the old page stays until the router runs
    location.hash = hash;
    await until(() => window.UI_READY && location.hash === hash && ready(), what || hash, 30000);
    await sleep(300);
  }
  const ok = (cond, msg) => { if (!cond) throw new Error('FAILED: ' + msg); say('ok   ' + msg); };

  try {
    // ---- landing (visitors)
    await page('#landing', () => $('.jr-hero'), 'landing');
    await until(() => $$('.jr-stop').length === 18, 'eighteen stops on the journey');
    ok($$('.jr-stop').every((a) => /^\/[a-z]+$/.test(a.getAttribute('href'))), 'landing: every stop links through the hub redirect (/key)');
    ok(/powerpipes/.test($$('.jr-stop')[0].getAttribute('href')) && /csuitecoach/.test($$('.jr-stop')[17].getAttribute('href')), 'landing: the journey starts with everyday life and ends in the boardroom');
    ok(/Free/.test($('.jr-facts').textContent) && /free while the academy grows/.test($('.jr-end').textContent), 'landing: free for now, said in the hero and at the end');
    ok($$('.jr-stop').every((a) => /Start course/.test(a.textContent) && /Level ?\d\d/.test(a.textContent.replace(/\s+/g, ' '))), 'landing: every card has a level and a Start course call');
    ok($$('.jr-route button').length === 4 && $$('.jr-wardrobe [data-try]').length === 5, 'landing: four-leg index and the five-outfit wardrobe');
    ok(/parapeet\.com/.test($('.jr-stop[href="/parapeet"]').textContent), 'landing: an own-domain stop shows its domain');
    ok($$('.jr-leg').length === 4 && $$('.jr-pips button').length === 5, 'landing: four legs, five outfit pips');
    ok(/great career/.test($('.jr-col').textContent) && /More stops are on the way/.test($('.jr-col').textContent), 'landing: career + personal life, more courses coming');
    ok(!/\brid(e|er|ers|ing)\b/i.test($('.jr').textContent), 'landing: journey wording, never riding');
    await until(() => document.documentElement.classList.contains('jr-on') && window.YUJourney, 'the journey engine runs');
    await until(() => /say hi|could not load|needs WebGL/i.test($('.jr-load').textContent), 'the 3D travellers load (or say why not)', 60000);
    say('info 3D: ' + $('.jr-load').textContent);
    $('[data-jump="leg3"]').click();
    await until(() => Math.abs($('[data-anchor="leg3"]').getBoundingClientRect().top) < innerHeight, 'the leg index jumps to Build and test');
    await until(() => $$('.jr-pips button.on').length >= 4, 'scrolling down upgrades the outfit');
    ok(true, 'landing: jump button scrolls and the outfit dock follows the scroll');
    $('[data-anchor="journey"]').scrollIntoView();
    await new Promise((r) => setTimeout(r, 400));
    $('[data-try="2"]').click();
    await until(() => $('[data-try="2"]').getAttribute('aria-pressed') === 'true' && /Weekend tees/.test($('.jr-dock-name').textContent), 'trying on weekend tees in Your personal journey');
    if (window.YUJourney.debug && window.YUJourney.debug.toss) {
      window.YUJourney.debug.toss('topameal');
      await until(() => /1 of \d+ collected/.test($('.jr-got').textContent), 'collecting a course shape counts it (and dresses a traveller)', 30000);
    }
    scrollTo(0, 0);
    const res = await fetch('/ai', { redirect: 'manual' });
    ok(res.type === 'opaqueredirect' || res.status === 302, 'redirect: /ai answers with a redirect');
    ok($('.ui-header .ui-btn.primary'), 'landing: Courses button in the header');

    // ---- members-only page sends visitors to sign in, then back
    await page('#profile', () => true);
    await until(() => window.UI_READY && $$('.au-card input').length >= 2, 'redirected to sign in');
    ok(true, 'a members-only page asks visitors to sign in');

    // ---- sign up
    await click('.au-card .ui-seg button', 'Create account');
    await until(() => $$('.au-card input[type=password]').length && $$('.au-card input').filter((i) => i.offsetParent).length >= 3, 'sign-up form');
    const inputs = $$('.au-card input[type=text], .au-card input[type=email], .au-card input[type=password]').filter((i) => i.offsetParent);
    type(inputs[0], 'Flow Tester'); type(inputs[1], 'flow' + Date.now() + '@example.com'); type(inputs[2], 'Hb-' + Math.random().toString(36).slice(2) + '-Kq7');
    const tick = $('.au-card input[type=checkbox]');
    if (tick && !tick.checked) tick.click();
    await click('.anvil-role-btn-block button', 'Create account');
    await until(() => location.hash === '#profile' && window.UI_READY && $('.pf-grid'), 'back on the page they wanted', 40000);
    ok(true, 'sign-up: signed in and sent on to the page they asked for');
    ok($('.anvil-role-avatar button') && /FT/.test($('.anvil-role-avatar button').textContent), 'header: account button with initials');

    // ---- home: the course cards for signed-in people
    await page('#home', () => $$('.yu-course').length === 18, 'home');
    ok($('.yu-course[href="/cafguide"]'), 'home: the eighteen courses as links through the redirect');

    // ---- profile: change the name
    await page('#profile', () => $('.pf-grid'), 'profile');
    type($('.pf-grid input'), 'Flow Tester Two');
    await click('.pf-grid .anvil-role-btn-primary button', 'Save');
    await until(() => /Flow Tester Two/.test($('.pf-head').textContent), 'name saved');
    ok(true, 'profile: name saved');

    // ---- light / dark switch in the account menu
    await click('.anvil-role-avatar button');
    await click('.ui-menu .ui-seg button', 'Dark');
    ok(document.documentElement.classList.contains('ui-dark'), 'menu: Dark switches the theme');
    await click('.ui-menu .ui-seg button', 'Auto');

    // ---- sign out
    await click('.ui-menu button', 'Sign out');
    await until(() => location.hash === '#landing' && window.UI_READY && $('.ui-header .ui-btn.primary'), 'signed out');
    ok(true, 'sign out: back to the landing page as a visitor');

    say('PASSED');
    return { ok: true, log: log };
  } catch (e) {
    say(String(e && e.message || e));
    return { ok: false, log: log };
  }
})();
