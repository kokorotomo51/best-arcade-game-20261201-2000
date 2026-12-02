// Sparks, shockwave rings and floating score texts: the feedback that makes
// every break, breach and wave feel answered. Nothing here touches the
// rules; it only shows what the rules just did.

export function createParticles() {
  return { sparks: [], rings: [], texts: [] };
}

export function clearParticles(particles) {
  particles.sparks.length = 0;
  particles.rings.length = 0;
  particles.texts.length = 0;
}

export function burst(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const velocity = speed * (0.4 + Math.random() * 0.8);
    particles.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      life: 0.45 + Math.random() * 0.25,
      age: 0,
      color,
      size: 2 + Math.random() * 3,
    });
  }
  // A long run must not grow the list without bound: drop the oldest sparks.
  if (particles.sparks.length > 500) {
    particles.sparks.splice(0, particles.sparks.length - 500);
  }
}

export function ring(particles, x, y, maxRadius, color) {
  particles.rings.push({ x, y, maxRadius, age: 0, life: 0.35, color });
}

export function floatText(particles, x, y, text, color) {
  particles.texts.push({ x, y, text, color, age: 0, life: 0.9 });
}

export function stepParticles(particles, dt) {
  for (const spark of particles.sparks) {
    spark.age += dt;
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vx *= 0.92;
    spark.vy *= 0.92;
  }
  particles.sparks = particles.sparks.filter((spark) => spark.age < spark.life);
  for (const item of particles.rings) item.age += dt;
  particles.rings = particles.rings.filter((item) => item.age < item.life);
  for (const item of particles.texts) {
    item.age += dt;
    item.y -= 42 * dt;
  }
  particles.texts = particles.texts.filter((item) => item.age < item.life);
}
