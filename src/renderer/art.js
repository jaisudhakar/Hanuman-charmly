'use strict';
// Photo-real artwork (AI-generated for this project). Stage is 760 x 520, ground at y = 500.
(function () {
  // The web preview sets BUDDY_IMG to inline the clips; the app loads them from disk.
  const src = (name) => (window.BUDDY_IMG && window.BUDDY_IMG[name]) || `img/${name}.webm`;
  const clip = (name, x, y, width, height, extra = '') =>
    `<foreignObject class="${name}-box" x="${x}" y="${y}" width="${width}" height="${height}"><video class="${name}" src="${src(name)}" width="${width}" height="${height}" muted playsinline preload="auto" ${extra}></video></foreignObject>`;

  window.BuddyArt = {
    // idle: breathing, tail swaying. spin: turns the gada. Both start and end in the same pose.
    scene: () => `<svg viewBox="0 0 760 520" preserveAspectRatio="xMaxYMax meet">
      <defs><radialGradient id="halo"><stop offset=".35" stop-color="#ffe0a0" stop-opacity=".8"/><stop offset="1" stop-color="#ff9a3d" stop-opacity="0"/></radialGradient></defs>
      <ellipse class="shadow" cx="522" cy="499" rx="62" ry="8" fill="#000"/>
      <g class="god">
        <circle class="halo" cx="521" cy="257" r="78" fill="url(#halo)"/>
        ${clip('idle', 440, 178, 289, 330)}
        ${clip('spin', 440, 178, 289, 330)}
      </g>
      <g class="flyer"><g class="soar">${clip('fly', 290, 180, 470, 229, 'loop')}</g></g>
      <g class="sparks"></g>
    </svg>`
  };
})();
