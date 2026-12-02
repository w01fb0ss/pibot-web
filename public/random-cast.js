// Homepage cast: the small Bots around Pi are drawn fresh on every visit from the app's own
// shapes, colours and eyes, like a newly created Bot. Pi stays fixed as the brand.
// Inline SVG instead of data: URLs because the site's CSP only allows same-origin images.
import {colors, eyes, shapes} from './avatar-parts.js';

const SVG = 'http://www.w3.org/2000/svg';

function pick(list, used) {
  const free = list.filter(item => !used.has(item));
  const item = (free.length ? free : list)[Math.floor(Math.random() * (free.length || list.length))];
  used.add(item);
  return item;
}

function node(name, attrs) {
  const el = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
  return el;
}

// Same drawing rules as scripts/sync-avatars.mjs, so random Bots match the static avatars.
function avatar(shape, color, eyeKind) {
  const {d, ey, ex} = shapes[shape];
  const fill = colors[color];
  const ink = color === 'gray' ? '#141414' : '#ffffff';
  const svg = node('svg', {viewBox: '0 0 100 100', 'aria-hidden': 'true', focusable: 'false'});
  svg.append(node('path', {d, fill, stroke: fill, 'stroke-width': 6, 'stroke-linejoin': 'round'}));
  const xs = [50 - ex, 50 + ex];
  if (eyeKind === 'marks' || eyeKind === 'sleepy') {
    const path = eyeKind === 'marks'
      ? xs.map((x, i) => {
        const tilt = i === 0 ? -2 : 2;
        return `M${x + tilt} ${ey - 7} L${x - tilt} ${ey + 5}`;
      }).join(' ')
      : xs.map(x => `M${x - 6} ${ey} Q${x} ${ey + 5} ${x + 6} ${ey}`).join(' ');
    svg.append(node('path', {
      d: path, fill: 'none', stroke: ink, 'stroke-width': eyeKind === 'marks' ? 7 : 5,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }));
  } else {
    for (const x of xs) {
      svg.append(eyeKind === 'pixel'
        ? node('rect', {x: x - 4.5, y: ey - 4.5, width: 9, height: 9, fill: ink})
        : node('ellipse', {
          cx: x, cy: ey, rx: eyeKind === 'oval' ? 4.5 : 5.5, ry: eyeKind === 'oval' ? 7 : 5.5, fill: ink,
        }));
    }
  }
  return svg;
}

export function shuffleCast() {
  const cast = document.querySelector('.cast');
  if (!cast) return;
  const dark = document.documentElement.dataset.theme === 'dark';
  // Black Bots vanish on the dark page and pale gray ones on the light page.
  const palette = Object.keys(colors).filter(color => color !== (dark ? 'ink' : 'gray'));
  const usedShapes = new Set();
  const usedColors = new Set();
  cast.querySelectorAll(':scope > :not(.cast-pi)').forEach(old => {
    const svg = avatar(pick(Object.keys(shapes), usedShapes), pick(palette, usedColors), pick(eyes, new Set()));
    svg.setAttribute('class', old.getAttribute('class'));
    svg.setAttribute('width', old.getAttribute('width'));
    svg.setAttribute('height', old.getAttribute('height'));
    old.replaceWith(svg);
  });
}
