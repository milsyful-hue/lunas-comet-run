// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin
// filled with the backdrop colour. Flat shapes and canvas text for the HUD and
// the panels; the glow is a radial gradient, never a shadow, so a frame
// stays cheap. Text that holds a number is rebuilt only when the number
// changes, so a frame allocates nothing.
import { FIELD, FONT, LIVES, LUNA, PALETTE, SHARD } from './config.js';
import { KIND_METEOR, KIND_SHARD, KIND_SHIELD_STAR } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines: room for the title, the lines and the prompt. */
const PANEL = { width: 640, top: 118, line: 32, bottom: 64 };
const HEART_SIZE = 22;
const HEART_GAP = 8;

function mulberry(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function cachedLabel(prefix, pad) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + (pad ? String(next).padStart(pad, '0') : next);
    }
    return text;
  };
}

/** A four-point star path, centred, for shards and the shield star. */
function starPath(context, x, y, outer, inner, rotation) {
  context.beginPath();
  for (let point = 0; point < 8; point += 1) {
    const angle = rotation + (point * Math.PI) / 4;
    const radius = point % 2 === 0 ? outer : inner;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (point === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.closePath();
}

function heartPath(context, x, y, size) {
  context.beginPath();
  context.moveTo(x, y + size * 0.32);
  context.bezierCurveTo(x, y, x - size * 0.5, y - size * 0.1, x - size * 0.5, y + size * 0.18);
  context.bezierCurveTo(x - size * 0.5, y + size * 0.42, x - size * 0.2, y + size * 0.62, x, y + size * 0.9);
  context.bezierCurveTo(x + size * 0.2, y + size * 0.62, x + size * 0.5, y + size * 0.42, x + size * 0.5, y + size * 0.18);
  context.bezierCurveTo(x + size * 0.5, y - size * 0.1, x, y, x, y + size * 0.32);
  context.closePath();
}

export function createRenderer(canvas, seed) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ', 6);
  const waveLabel = cachedLabel('WAVE ', 0);
  const shardsLabel = cachedLabel('SHARDS ', 0);
  const comboLabel = cachedLabel('COMBO ×', 0);
  const finalLabel = cachedLabel('FINAL SCORE ', 6);
  const bestLabel = cachedLabel('BEST ', 6);

  // The night sky: three layers of stars and two nebula clouds, placed once
  // from the seed so every screenshot of a seed shows the same sky.
  const skyRandom = mulberry(seed);
  const stars = [];
  for (let layer = 0; layer < 3; layer += 1) {
    const count = 46 - layer * 12;
    for (let index = 0; index < count; index += 1) {
      stars.push({
        x: skyRandom() * FIELD.width,
        y: skyRandom() * FIELD.height,
        radius: 0.8 + layer * 0.7 + skyRandom() * 0.9,
        phase: skyRandom() * Math.PI * 2,
        speed: 0.6 + layer * 0.5,
      });
    }
  }
  const nebulas = [
    { x: 300, y: 180, radius: 260, color: PALETTE.nebulaA },
    { x: 980, y: 480, radius: 300, color: PALETTE.nebulaB },
    { x: 700, y: 90, radius: 180, color: PALETTE.nebulaA },
  ];

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawSky(elapsed) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const nebula of nebulas) {
      const glow = context.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius);
      glow.addColorStop(0, nebula.color);
      glow.addColorStop(1, 'rgba(11,16,38,0)');
      context.globalAlpha = 0.16;
      context.fillStyle = glow;
      context.fillRect(nebula.x - nebula.radius, nebula.y - nebula.radius, nebula.radius * 2, nebula.radius * 2);
      context.globalAlpha = 1;
    }
    // The moon, high on the right, clear of the lives corner.
    const moonGlow = context.createRadialGradient(1120, 128, 0, 1120, 128, 96);
    moonGlow.addColorStop(0, 'rgba(232,236,247,0.20)');
    moonGlow.addColorStop(1, 'rgba(232,236,247,0)');
    context.fillStyle = moonGlow;
    context.fillRect(1024, 32, 192, 192);
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(1120, 128, 34, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(11,16,38,0.18)';
    context.beginPath();
    context.arc(1108, 120, 7, 0, Math.PI * 2);
    context.arc(1132, 138, 5, 0, Math.PI * 2);
    context.arc(1124, 112, 4, 0, Math.PI * 2);
    context.fill();
    for (const star of stars) {
      context.globalAlpha = 0.45 + 0.4 * Math.sin(elapsed * star.speed + star.phase);
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawShard(x, y, rotation, gold) {
    const glow = context.createRadialGradient(x, y, 0, x, y, SHARD.radius * 2.2);
    glow.addColorStop(0, gold ? 'rgba(242,201,76,0.45)' : 'rgba(89,216,230,0.45)');
    glow.addColorStop(1, 'rgba(242,201,76,0)');
    context.fillStyle = glow;
    context.fillRect(x - SHARD.radius * 2.2, y - SHARD.radius * 2.2, SHARD.radius * 4.4, SHARD.radius * 4.4);
    starPath(context, x, y, SHARD.radius, SHARD.radius * 0.42, rotation);
    context.fillStyle = gold ? PALETTE.shard : PALETTE.shield;
    context.fill();
    starPath(context, x, y, SHARD.radius * 0.5, SHARD.radius * 0.2, rotation);
    context.fillStyle = gold ? PALETTE.shardCore : '#d8fbff';
    context.fill();
  }

  function drawMeteor(meteor) {
    context.fillStyle = PALETTE.meteor;
    context.beginPath();
    context.arc(meteor.x, meteor.y, meteor.radius, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.meteorDark;
    context.beginPath();
    context.arc(meteor.x, meteor.y, meteor.radius * 0.82, 0, Math.PI * 2);
    context.fill();
    const crater = (dx, dy, r) => {
      context.fillStyle = PALETTE.crater;
      context.beginPath();
      context.arc(meteor.x + dx, meteor.y + dy, r, 0, Math.PI * 2);
      context.fill();
    };
    const c = meteor.radius;
    crater(-c * 0.3, -c * 0.2, c * 0.24);
    crater(c * 0.32, c * 0.18, c * 0.19);
    crater(c * 0.05, c * 0.42, c * 0.14);
    // A faint ember rim on the side the rock is falling toward.
    context.strokeStyle = 'rgba(229,83,75,0.55)';
    context.lineWidth = 2.5;
    context.beginPath();
    context.arc(meteor.x, meteor.y, meteor.radius * 0.94, Math.PI * 0.15, Math.PI * 0.85);
    context.stroke();
  }

  function drawLuna(state) {
    const luna = state.luna;
    // The comet trail: fading sparks where Luna has been, longer when the chain is hot.
    for (let index = state.trail.length - 1; index >= 0; index -= 1) {
      const spark = state.trail[index];
      if (spark.life <= 0) continue;
      const size = 3 + spark.life * 9;
      context.globalAlpha = spark.life * 0.55;
      context.fillStyle = PALETTE.trail;
      context.beginPath();
      context.arc(spark.x, spark.y, size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    // Blink while invulnerable after a hit: hidden on every other tenth of a second.
    if (luna.invulnerable === 0 || Math.floor(luna.invulnerable * 10) % 2 === 1) {
      const glow = context.createRadialGradient(luna.x, luna.y, 0, luna.x, luna.y, LUNA.radius * 3);
      glow.addColorStop(0, 'rgba(255,214,106,0.55)');
      glow.addColorStop(1, 'rgba(255,214,106,0)');
      context.fillStyle = glow;
      context.fillRect(luna.x - LUNA.radius * 3, luna.y - LUNA.radius * 3, LUNA.radius * 6, LUNA.radius * 6);
      context.fillStyle = PALETTE.lunaCore;
      context.beginPath();
      context.arc(luna.x, luna.y, LUNA.radius * 0.62, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.luna;
      context.beginPath();
      context.arc(luna.x, luna.y, LUNA.radius, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.lunaCore;
      context.beginPath();
      context.arc(luna.x - 4, luna.y - 4, LUNA.radius * 0.34, 0, Math.PI * 2);
      context.fill();
      // Two small fins, swept back like a comet's wings.
      context.fillStyle = PALETTE.luna;
      context.beginPath();
      context.moveTo(luna.x - LUNA.radius * 0.4, luna.y - LUNA.radius * 0.7);
      context.lineTo(luna.x - LUNA.radius * 1.5, luna.y - LUNA.radius * 1.6);
      context.lineTo(luna.x - LUNA.radius * 1.1, luna.y - LUNA.radius * 0.2);
      context.closePath();
      context.fill();
      context.beginPath();
      context.moveTo(luna.x - LUNA.radius * 0.4, luna.y + LUNA.radius * 0.7);
      context.lineTo(luna.x - LUNA.radius * 1.5, luna.y + LUNA.radius * 1.6);
      context.lineTo(luna.x - LUNA.radius * 1.1, luna.y + LUNA.radius * 0.2);
      context.closePath();
      context.fill();
      if (luna.shield) {
        context.strokeStyle = PALETTE.shield;
        context.lineWidth = 3;
        context.beginPath();
        context.arc(luna.x, luna.y, LUNA.radius + 9, 0, Math.PI * 2);
        context.stroke();
      }
    }
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    // Score, top left, with the wave's shard quota and the chain beneath it.
    text(scoreLabel(state.score), 24, 18, 30, PALETTE.text, 'left', true);
    text(`${shardsLabel(state.collected)}/${state.quota}`, 24, 56, 19, PALETTE.muted, 'left', false);
    if (state.chain > 1) {
      text(comboLabel(state.multiplier), 24, 80, 20, PALETTE.gold, 'left', true);
    }
    // Wave, top centre.
    text(waveLabel(state.wave), FIELD.width / 2, 18, 30, PALETTE.text, 'center', true);
    // Lives, top right corner: a label and one heart per life.
    const heartsWidth = LIVES * HEART_SIZE + (LIVES - 1) * HEART_GAP;
    const firstHeart = FIELD.width - 24 - heartsWidth;
    text('LIVES', firstHeart - 14, 20, 26, PALETTE.text, 'right', true);
    for (let life = 0; life < LIVES; life += 1) {
      const cx = firstHeart + life * (HEART_SIZE + HEART_GAP) + HEART_SIZE / 2;
      heartPath(context, cx, 24, HEART_SIZE);
      context.fillStyle = life < state.lives ? PALETTE.luna : '#2a3040';
      context.fill();
    }
    if (state.luna.shield) {
      text('SHIELD', FIELD.width - 24, 56, 19, PALETTE.shield, 'right', true);
    }
  }

  function drawBanner(banner) {
    if (banner === null) return;
    const alpha = Math.min(1, banner.t / 0.4);
    context.globalAlpha = alpha;
    context.textBaseline = 'alphabetic';
    text(banner.title, FIELD.width / 2, 250, 54, PALETTE.gold, 'center', true);
    text(banner.sub, FIELD.width / 2, 292, 24, PALETTE.text, 'center', false);
    context.globalAlpha = 1;
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 76, 46, PALETTE.text, 'center', true);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center', false);
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.gold, 'center', true);
  }

  const TITLE_LINES = [
    'Luna, the night sky\u2019s star courier, rides her comet',
    'to gather the scattered star shards before the void',
    'meteors swallow them. Chain shards for a combo,',
    'clear each wave\u2019s quota, and grab the shield star.',
    '',
    'Score, Lives, Wave Counter, Shard Combo, Comet Trail,',
    'Meteor Storm, Shield Star, Wave Clear.',
    '',
  ];
  const PAUSED_LINES = ['The meteors will wait for you.'];
  const OVER_LINES = ['', '', '', ''];

  /** Paint one frame: the sky, then the field, the HUD and a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 22 : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 22 : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    drawSky(state.elapsed);
    for (let index = 0; index < state.shards.length; index += 1) {
      const shard = state.shards[index];
      if (!shard.active) continue;
      drawShard(shard.x, shard.y, shard.phase, true);
    }
    for (let index = 0; index < state.shieldStars.length; index += 1) {
      const star = state.shieldStars[index];
      if (!star.active) continue;
      context.strokeStyle = PALETTE.shield;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(star.x, star.y, SHARD.radius + 9, 0, Math.PI * 2);
      context.stroke();
      drawShard(star.x, star.y, star.phase, false);
    }
    for (let index = 0; index < state.meteors.length; index += 1) {
      const meteor = state.meteors[index];
      if (!meteor.active) continue;
      drawMeteor(meteor);
    }
    drawLuna(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[8] = bestLabel(best);
      drawPanel('LUNA\u2019S COMET RUN', TITLE_LINES, 'Press Space or click to fly');
      return;
    }
    drawHud(state);
    drawBanner(state.banner);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = bestLabel(best);
      OVER_LINES[2] = `WAVES CLEARED ${state.wavesCleared}  ·  SHARDS ${state.totalShards}`;
      OVER_LINES[3] = '';
      drawPanel('GAME OVER', OVER_LINES, 'Press Space or click to fly again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
