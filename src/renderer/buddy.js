'use strict';
// The visit: fly in, land, spin the gada, ask, bless, fly home. Used by the app and the web preview.
(function () {
  const FEET = { x: 522, y: 500 }; // where Hanuman stands
  const MID = 525; // the flying picture's centre, to mirror and tilt him
  const MIDY = 295;
  const SPIN_EVERY = 4; // while waiting: turn the gada after this many 3-second breaths
  const SVGNS = 'http://www.w3.org/2000/svg';

  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function tween(ms, step) {
    return new Promise((resolve) => {
      let start = null;
      const frame = (now) => {
        if (start === null) start = now;
        const t = Math.min(1, (now - start) / ms);
        step(t);
        if (t < 1) requestAnimationFrame(frame);
        else resolve();
      };
      requestAnimationFrame(frame);
    });
  }

  function createBuddy(el, hooks = {}) {
    el.classList.add('stage');
    el.innerHTML = `${window.BuddyArt.scene()}
      <div class="bubble" role="dialog" aria-live="polite" hidden>
        <div class="who"><b>Hanuman</b><span class="kind"></span></div>
        <p class="say"></p>
        <div class="answers"><button class="yes">Yes</button><button class="no">No</button></div>
      </div>`;
    const $ = (s) => el.querySelector(s);
    const flyer = $('.flyer');
    const fly = $('.fly');
    const idle = $('.idle');
    const spin = $('.spin');
    for (const v of [fly, idle, spin]) v.muted = true; // required before a script may start it
    const god = $('.god');
    const shadow = $('.shadow');
    const bubble = $('.bubble');
    const sparks = $('.sparks');
    let busy = false;
    let reply = null;

    /** face: 1 = facing left (as drawn), -1 = facing right. tilt: degrees, positive = nose up. */
    const flyTo = (x, y, face = 1, tilt = 0) =>
      flyer.setAttribute('transform', `translate(${x + MID} ${y + MIDY}) scale(${face} 1) rotate(${tilt}) translate(${-MID} ${-MIDY})`);
    /** Stand at a height above the ground; squash < 1 presses him down on his feet. */
    const standAt = (up, squash = 1) => {
      god.setAttribute('transform', `translate(${FEET.x} ${FEET.y - up}) scale(${2 - squash} ${squash}) translate(${-FEET.x} ${-FEET.y})`);
      shadow.style.opacity = 0.3 * Math.max(0, 1 - up / 160) * god.style.opacity;
    };

    // Two clips share one place. Show the idle one or the gada spin, always from the common pose.
    let breaths = 0;
    function show(on, off) {
      on.currentTime = 0;
      on.style.visibility = 'visible';
      off.style.visibility = 'hidden';
      off.pause();
    }
    function breathe() {
      show(idle, spin);
      idle.play().catch(() => {});
    }
    function spinGada() {
      breaths = 0;
      show(spin, idle);
      spin.play().catch(() => {});
    }
    spin.addEventListener('ended', breathe);
    idle.addEventListener('ended', () => (++breaths >= SPIN_EVERY ? spinGada() : breathe()));

    // The scene is 760 x 520 in the bottom-right corner; the screen reaches further up and left.
    const screenSize = () => ({ w: Math.max(760, el.clientWidth), h: Math.max(520, el.clientHeight) });
    const offLeft = () => -screenSize().w - 60; // x where the whole bird is past the left edge
    const nearTop = () => 560 - screenSize().h; // y where the bird flies close to the top
    function hidden() {
      flyTo(offLeft(), nearTop(), -1);
      flyer.style.opacity = 1;
      god.style.opacity = 0;
      standAt(160);
      bubble.hidden = true;
      el.dataset.phase = 'away';
      for (const v of [fly, idle, spin]) v.pause();
    }

    function phase(name) {
      el.dataset.phase = name;
      if (!hooks.clickable) return;
      if (name !== 'waiting') return hooks.clickable(null);
      const box = (node) => {
        const r = node.getBoundingClientRect();
        return { x: Math.floor(r.x) - 12, y: Math.floor(r.y) - 12, width: Math.ceil(r.width) + 24, height: Math.ceil(r.height) + 24 };
      };
      // The bubble pops in with a scale animation, so use its layout box, not its painted size.
      const bubbleBox = { x: bubble.offsetLeft - 16, y: bubble.offsetTop - 16, width: bubble.offsetWidth + 32, height: bubble.offsetHeight + 32 };
      // Everything that is drawn must be inside a rect, or Linux clips it.
      hooks.clickable([box(god), bubbleBox, box(shadow)]);
    }

    // In from the left edge, high across the screen, sweeping down to the corner.
    const flyIn = () => {
      const x0 = offLeft();
      const y0 = nearTop();
      return tween(3000 + screenSize().w * 0.8, (t) => {
        const e = 1 - Math.pow(1 - t, 2.2);
        const drop = smooth(Math.min(1, t * 1.15));
        const flare = smooth(Math.max(0, (t - 0.8) / 0.2)); // nose up to brake
        flyTo(lerp(x0, 0, e), lerp(y0, -70, drop) + Math.sin(t * Math.PI * 5) * 14 * (1 - t), -1, 12 * Math.sin(t * Math.PI * 3) * (1 - t) - 14 * (1 - flare) + 38 * flare);
      });
    };

    // Swing upright, drop to the ground, bend the knees.
    async function land() {
      show(spin, idle);
      spin.pause();
      await tween(420, (t) => {
        flyTo(0, lerp(-70, -40, t), -1, lerp(38, 62, t));
        flyer.style.opacity = 1 - smooth(Math.max(0, t - 0.35) / 0.65);
        god.style.opacity = smooth(Math.min(1, t / 0.6));
        standAt(lerp(110, 0, t * t));
      });
      await tween(380, (t) => standAt(0, 1 - 0.07 * Math.sin(t * Math.PI) * (1 - t * 0.4)));
      standAt(0);
    }

    async function takeOff() {
      await tween(260, (t) => standAt(0, 1 - 0.07 * Math.sin(t * Math.PI)));
      flyTo(0, -40, 1, 40);
      await tween(420, (t) => {
        standAt(120 * t * t);
        flyTo(0, lerp(-20, -90, t), 1, lerp(50, 24, t));
        flyer.style.opacity = smooth(Math.min(1, t / 0.6));
        god.style.opacity = 1 - smooth(Math.max(0, t - 0.35) / 0.65);
      });
    }

    // Out over the top left.
    const flyOut = () => {
      const x1 = offLeft();
      const y1 = nearTop() - 260;
      return tween(2300 + screenSize().w * 0.8, (t) => {
        const e = Math.pow(t, 2.2);
        flyTo(lerp(0, x1, e), lerp(-90, y1, e) - Math.sin(t * Math.PI) * 30, 1, lerp(24, 10, t));
      });
    };

    function shower(count) {
      const colours = ['#ffd24a', '#ff8a3d', '#e0453a', '#fff2b0'];
      for (let i = 0; i < count; i++) {
        const p = document.createElementNS(SVGNS, 'ellipse');
        p.setAttribute('rx', 5);
        p.setAttribute('ry', 8);
        p.setAttribute('cx', FEET.x - 130 + Math.random() * 260);
        p.setAttribute('cy', 120 + Math.random() * 120);
        p.setAttribute('fill', colours[i % colours.length]);
        p.style.animationDelay = `${Math.random() * 0.6}s`;
        p.classList.add('petal');
        sparks.appendChild(p);
      }
      setTimeout(() => (sparks.textContent = ''), 3000);
    }

    function answer(result) {
      if (reply) reply(result);
    }
    $('.yes').addEventListener('click', () => answer('done'));
    $('.no').addEventListener('click', () => answer('later'));
    for (const node of [bubble, god]) {
      node.addEventListener('mouseenter', () => hooks.hover && hooks.hover(true));
      node.addEventListener('mouseleave', () => hooks.hover && hooks.hover(false));
    }

    async function visit({ title, ask, patience = 60000 }) {
      if (busy) return null;
      busy = true;
      hidden();
      fly.play().catch(() => {});
      phase('flying');
      await flyIn();
      phase('landing');
      await land();
      spinGada();
      await sleep(2300); // ask as the gada comes to rest

      $('.kind').textContent = title;
      $('.say').textContent = ask;
      $('.answers').hidden = false;
      bubble.hidden = false;
      phase('waiting');

      const result = await new Promise((resolve) => {
        const timer = setTimeout(() => resolve('ignored'), patience);
        reply = (r) => {
          clearTimeout(timer);
          resolve(r);
        };
      });
      reply = null;
      if (hooks.hover) hooks.hover(false);
      $('.answers').hidden = true;

      if (result === 'done') {
        $('.say').textContent = 'Well done! My blessings. Jai Shri Ram!';
        phase('blessing');
        shower(36);
        spinGada();
        await sleep(3700); // one full spin
      } else {
        $('.say').textContent = result === 'later' ? 'All right. I will come back soon.' : 'I will return later.';
        phase('leaving');
        await sleep(1600);
      }

      bubble.hidden = true;
      phase('landing');
      fly.play().catch(() => {});
      await takeOff();
      phase('flying');
      await flyOut();
      hidden();
      busy = false;
      return result;
    }

    hidden();
    return { visit };
  }

  window.HanumanBuddy = { createBuddy };
})();
