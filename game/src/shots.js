// The screenshot scenes behind ?shot=title|play|wave|over. Each one plays the
// real rules forward from a fresh world for a fixed stretch, steered by a
// simple autopilot (chase the nearest shard, keep clear of meteors), so the
// frame is what a short game really looks like and the same seed always
// gives the same frame. The wave scene stops just after a wave clears, so
// its banner is up; the over scene flies at the meteors until Luna is out
// of lives, so its game-over panel shows a real final score.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER, EVENT_WAVE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 5;
const PLAY_SECONDS = 26;
const OVER_WARMUP_SECONDS = 20;
const OVER_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
const AVOID_RADIUS = 150;

/** The nearest active shard to Luna, or null when the sky is empty. */
function nearestShard(state) {
  let best = null;
  let bestDistance = Infinity;
  for (let index = 0; index < state.shards.length; index += 1) {
    const shard = state.shards[index];
    if (!shard.active) continue;
    const dx = shard.x - state.luna.x;
    const dy = shard.y - state.luna.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = shard;
    }
  }
  return best;
}

/** The nearest active meteor to Luna, or null when the sky is empty. */
function nearestMeteor(state) {
  let best = null;
  let bestDistance = Infinity;
  for (let index = 0; index < state.meteors.length; index += 1) {
    const meteor = state.meteors[index];
    if (!meteor.active) continue;
    const dx = meteor.x - state.luna.x;
    const dy = meteor.y - state.luna.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = meteor;
    }
  }
  return best;
}

function normalize(x, y) {
  const length = Math.sqrt(x * x + y * y);
  if (length < 0.001) return { x: 0, y: 0 };
  return { x: x / length, y: y / length };
}

/**
 * Steer Luna: toward the nearest shard, pushed away from any meteor inside
 * the avoid radius. With `suicidal` set, steer at the nearest meteor
 * instead — the over scene's way to a genuine game over.
 */
function autopilot(state, suicidal) {
  const luna = state.luna;
  if (suicidal) {
    const meteor = nearestMeteor(state);
    if (meteor === null) return { x: 0, y: 1 };
    return normalize(meteor.x - luna.x, meteor.y - luna.y);
  }
  let x = 0;
  let y = 0;
  const shard = nearestShard(state);
  if (shard !== null) {
    const toward = normalize(shard.x - luna.x, shard.y - luna.y);
    x += toward.x;
    y += toward.y;
  }
  const meteor = nearestMeteor(state);
  if (meteor !== null) {
    const dx = luna.x - meteor.x;
    const dy = luna.y - meteor.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance < AVOID_RADIUS) {
      const push = (AVOID_RADIUS - distance) / AVOID_RADIUS;
      const away = normalize(dx, dy);
      x += away.x * push * 2.8;
      y += away.y * push * 2.8;
    }
  }
  const steering = normalize(x, y);
  // Ease off near the field's edges so the pilot does not pin Luna to a wall.
  if (luna.x < 60 && steering.x < 0) steering.x = 0;
  if (luna.x > FIELD.width - 60 && steering.x > 0) steering.x = 0;
  if (luna.y < 60 && steering.y < 0) steering.y = 0;
  if (luna.y > FIELD.height - 60 && steering.y > 0) steering.y = 0;
  return steering;
}

/**
 * Set `world` to the named scene (title, play, wave or over; any other name
 * is title) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'over') {
    for (let index = 0; index < TITLE_SECONDS / STEP; index += 1) world.step(STEP, 0, 0, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'over') {
    // Fly well first, so the final score is a real run's score, then fly at
    // the meteors until Luna is out of lives.
    for (let index = 0; index < OVER_WARMUP_SECONDS / STEP; index += 1) {
      const steering = autopilot(world.state, false);
      if (world.step(STEP, steering.x, steering.y, false) & EVENT_OVER) {
        return { screen: SCREEN_OVER, best: world.state.score };
      }
    }
    for (let index = 0; index < OVER_LIMIT_SECONDS / STEP; index += 1) {
      const steering = autopilot(world.state, true);
      if (world.step(STEP, steering.x, steering.y, false) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  if (name === 'wave') {
    for (let index = 0; index < 120 / STEP; index += 1) {
      const steering = autopilot(world.state, false);
      if (world.step(STEP, steering.x, steering.y, false) & EVENT_WAVE) {
        for (let extra = 0; extra < 0.5 / STEP; extra += 1) {
          world.step(STEP, 0, 0, false);
        }
        break;
      }
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
    const steering = autopilot(world.state, false);
    if (world.step(STEP, steering.x, steering.y, false) & EVENT_OVER) break;
  }
  return { screen: SCREEN_PLAY, best: world.state.score };
}
