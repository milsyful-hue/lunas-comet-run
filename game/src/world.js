// Luna's Comet Run — the game's rules and state, with no drawing and no
// browser in it: Luna and her comet trail, the falling star shards, the void
// meteors, the shield star, the shard chain, the wave quota and the score.
// step() advances one fixed step and returns what happened as bit flags, so
// the caller can react (and play sounds) without the world knowing about
// screens or speakers. Nothing here allocates after createWorld returns.
import { FIELD, LIVES, LUNA, METEOR, POOL, SHARD, SHIELD_STAR, WAVE } from './config.js';

export const KIND_SHARD = 0;
export const KIND_METEOR = 1;
export const KIND_SHIELD_STAR = 2;

export const EVENT_SHARD = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE = 8;
export const EVENT_SHIELD = 16;

function distance(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

export function createWorld(random) {
  const luna = {
    x: FIELD.width / 2,
    y: FIELD.height - 150,
    vx: 0,
    vy: 0,
    invulnerable: 0,
    shield: false,
  };
  const trail = [];
  const shards = [];
  for (let index = 0; index < POOL.shards; index += 1) {
    shards.push({ active: false, x: 0, y: 0, speed: 0, phase: 0, spin: 0 });
  }
  const meteors = [];
  for (let index = 0; index < POOL.meteors; index += 1) {
    meteors.push({ active: false, x: 0, y: 0, radius: 0, speed: 0, drift: 0, angle: 0, spin: 0 });
  }
  const shieldStars = [];
  for (let index = 0; index < POOL.shieldStars; index += 1) {
    shieldStars.push({ active: false, x: 0, y: 0, speed: 0, phase: 0 });
  }
  const state = {
    luna,
    trail,
    shards,
    meteors,
    shieldStars,
    score: 0,
    lives: LIVES,
    wave: 1,
    quota: WAVE.quotaBase + WAVE.quotaPerWave,
    collected: 0,
    chain: 0,
    chainTimer: 0,
    multiplier: 1,
    totalShards: 0,
    wavesCleared: 0,
    banner: null,
    shake: 0,
    elapsed: 0,
    shardTimer: 0,
    meteorTimer: 0,
    shieldTimer: 0,
  };

  function reset() {
    luna.x = FIELD.width / 2;
    luna.y = FIELD.height - 150;
    luna.vx = 0;
    luna.vy = 0;
    luna.invulnerable = 0;
    luna.shield = false;
    trail.length = 0;
    for (const shard of shards) shard.active = false;
    for (const meteor of meteors) meteor.active = false;
    for (const star of shieldStars) star.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.quota = WAVE.quotaBase + WAVE.quotaPerWave;
    state.collected = 0;
    state.chain = 0;
    state.chainTimer = 0;
    state.multiplier = 1;
    state.totalShards = 0;
    state.wavesCleared = 0;
    state.banner = null;
    state.shake = 0;
    state.elapsed = 0;
    state.shardTimer = SHARD.interval;
    state.meteorTimer = METEOR.interval;
    state.shieldTimer = SHIELD_STAR.interval;
  }

  function freeShard() {
    for (let index = 0; index < shards.length; index += 1) {
      if (!shards[index].active) return shards[index];
    }
    return null;
  }

  function freeMeteor() {
    for (let index = 0; index < meteors.length; index += 1) {
      if (!meteors[index].active) return meteors[index];
    }
    return null;
  }

  function freeShieldStar() {
    for (let index = 0; index < shieldStars.length; index += 1) {
      if (!shieldStars[index].active) return shieldStars[index];
    }
    return null;
  }

  function spawnShard() {
    const shard = freeShard();
    if (shard === null) return;
    shard.active = true;
    shard.x = 30 + random() * (FIELD.width - 60);
    shard.y = -SHARD.radius;
    shard.speed = SHARD.fallMin + random() * (SHARD.fallMax - SHARD.fallMin);
    shard.phase = random() * Math.PI * 2;
    shard.spin = 0.8 + random() * 1.6;
  }

  function spawnMeteor() {
    const meteor = freeMeteor();
    if (meteor === null) return;
    meteor.active = true;
    meteor.radius = METEOR.minRadius + random() * (METEOR.maxRadius - METEOR.minRadius);
    meteor.x = 40 + random() * (FIELD.width - 80);
    meteor.y = -meteor.radius;
    meteor.speed = METEOR.speed + METEOR.speedPerWave * (state.wave - 1) + random() * METEOR.speedJitter;
    meteor.drift = (random() - 0.5) * 2 * METEOR.drift;
    meteor.angle = random() * Math.PI * 2;
    meteor.spin = (random() - 0.5) * 2 * METEOR.spin;
  }

  function spawnShieldStar() {
    const star = freeShieldStar();
    if (star === null) return;
    star.active = true;
    star.x = 60 + random() * (FIELD.width - 120);
    star.y = -SHARD.radius;
    star.speed = 90;
    star.phase = random() * Math.PI * 2;
  }

  function meteorInterval() {
    return Math.max(METEOR.minInterval, METEOR.interval * METEOR.intervalScale ** (state.wave - 1));
  }

  function collectShard(shard) {
    shard.active = false;
    state.collected += 1;
    state.totalShards += 1;
    state.chain += 1;
    state.chainTimer = SHARD.comboWindow;
    state.multiplier = Math.min(SHARD.maxMultiplier, 1 + Math.floor(state.chain / SHARD.comboStep));
    state.score += SHARD.points * state.multiplier;
    return EVENT_SHARD;
  }

  function clearWave() {
    const bonus = WAVE.clearBonus * state.wave;
    state.score += bonus;
    state.wavesCleared += 1;
    state.banner = { title: 'WAVE CLEAR!', sub: `+${bonus} bonus — wave ${state.wave + 1} ahead`, t: WAVE.bannerSeconds };
    state.wave += 1;
    state.quota = WAVE.quotaBase + WAVE.quotaPerWave * state.wave;
    state.collected = 0;
    return EVENT_WAVE;
  }

  /**
   * One fixed step. `mx` and `my` steer Luna, each -1 to 1. With `harmless`
   * set (the title screen's backdrop) shards drift and Luna hovers, but
   * nothing scores, nothing hits her, and no wave ever clears.
   */
  function step(dt, mx, my, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (state.banner !== null) {
      state.banner.t -= dt;
      if (state.banner.t <= 0) state.banner = null;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 1.6);

    // Luna: accelerate toward the steering, drag the rest away, stay in the sky.
    luna.vx += mx * LUNA.accel * dt;
    luna.vy += my * LUNA.accel * dt;
    const damp = Math.exp(-LUNA.drag * dt);
    luna.vx *= damp;
    luna.vy *= damp;
    const speed = Math.sqrt(luna.vx * luna.vx + luna.vy * luna.vy);
    if (speed > LUNA.maxSpeed) {
      luna.vx = (luna.vx / speed) * LUNA.maxSpeed;
      luna.vy = (luna.vy / speed) * LUNA.maxSpeed;
    }
    luna.x = Math.min(FIELD.width - LUNA.radius, Math.max(LUNA.radius, luna.x + luna.vx * dt));
    luna.y = Math.min(FIELD.height - LUNA.radius, Math.max(LUNA.radius, luna.y + luna.vy * dt));
    if (luna.invulnerable > 0) luna.invulnerable = Math.max(0, luna.invulnerable - dt);

    // The comet trail: a spark where Luna is, fading behind her; longer when the chain is hot.
    const trailCap = Math.min(POOL.trail, 40 + state.chain * 6);
    trail.unshift({ x: luna.x, y: luna.y, life: 1 });
    if (trail.length > trailCap) trail.length = trailCap;
    for (let index = 0; index < trail.length; index += 1) {
      trail[index].life -= dt * 1.4;
    }
    while (trail.length > 0 && trail[trail.length - 1].life <= 0) trail.pop();

    if (state.chainTimer > 0) {
      state.chainTimer -= dt;
      if (state.chainTimer <= 0) {
        state.chain = 0;
        state.multiplier = 1;
      }
    }

    state.shardTimer -= dt;
    if (state.shardTimer <= 0) {
      spawnShard();
      state.shardTimer += SHARD.interval;
    }
    state.meteorTimer -= dt;
    if (state.meteorTimer <= 0 && !harmless) {
      spawnMeteor();
      state.meteorTimer += meteorInterval();
    }
    state.shieldTimer -= dt;
    if (state.shieldTimer <= 0) {
      if (!luna.shield) spawnShieldStar();
      state.shieldTimer += SHIELD_STAR.interval;
    }

    for (let index = 0; index < shards.length; index += 1) {
      const shard = shards[index];
      if (!shard.active) continue;
      shard.y += shard.speed * dt;
      shard.x += Math.sin(state.elapsed * 1.6 + shard.phase) * SHARD.sway * dt;
      shard.phase += shard.spin * dt;
      if (shard.y > FIELD.height + 30) {
        shard.active = false;
        continue;
      }
      if (harmless) continue;
      if (distance(shard.x, shard.y, luna.x, luna.y) < SHARD.radius + LUNA.radius) {
        events |= collectShard(shard);
        if (state.collected >= state.quota) events |= clearWave();
      }
    }

    for (let index = 0; index < shieldStars.length; index += 1) {
      const star = shieldStars[index];
      if (!star.active) continue;
      star.y += star.speed * dt;
      star.x += Math.sin(state.elapsed * 1.4 + star.phase) * SHARD.sway * dt;
      if (star.y > FIELD.height + 30) {
        star.active = false;
        continue;
      }
      if (harmless) continue;
      if (distance(star.x, star.y, luna.x, luna.y) < SHARD.radius + LUNA.radius + 6) {
        star.active = false;
        luna.shield = true;
        events |= EVENT_SHIELD;
      }
    }

    for (let index = 0; index < meteors.length; index += 1) {
      const meteor = meteors[index];
      if (!meteor.active) continue;
      meteor.y += meteor.speed * dt;
      meteor.x += meteor.drift * dt;
      meteor.angle += meteor.spin * dt;
      if (meteor.y > FIELD.height + meteor.radius + 20 || meteor.x < -meteor.radius - 20 || meteor.x > FIELD.width + meteor.radius + 20) {
        meteor.active = false;
        continue;
      }
      if (harmless || luna.invulnerable > 0) continue;
      if (distance(meteor.x, meteor.y, luna.x, luna.y) < meteor.radius + LUNA.radius - 4) {
        meteor.active = false;
        if (luna.shield) {
          luna.shield = false;
          luna.invulnerable = 0.8;
          events |= EVENT_HIT;
          continue;
        }
        state.lives -= 1;
        state.chain = 0;
        state.multiplier = 1;
        state.chainTimer = 0;
        luna.invulnerable = LUNA.invulnerable;
        state.shake = 0.45;
        events |= EVENT_HIT;
        if (state.lives === 0) {
          events |= EVENT_OVER;
          break;
        }
      }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
