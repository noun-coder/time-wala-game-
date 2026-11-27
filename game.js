const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const arena = document.getElementById("arena");
const overlay = document.getElementById("overlay");
const startButton = document.getElementById("startButton");
const timeEl = document.getElementById("time");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const comboEl = document.getElementById("combo");
const comboCard = document.getElementById("comboCard");
const shieldBoostEl = document.getElementById("shieldBoost");
const speedBoostEl = document.getElementById("speedBoost");
const boostCard = document.getElementById("boostCard");
const playerImage = new Image();
playerImage.src = "player.png";
playerImage.onload = draw;
const healColor = "#57e389";
const dangerColor = "#ff4d5a";
const boostColors = { shield: "#57e389", speed: "#ffe66d" };

let running = false;
let last = 0;
let timeLeft = 30;
let score = 0;
let combo = 1;
let comboTimer = 0;
let shake = 0;
let flash = 0;
let spawnTimer = 0;
let hazardTimer = 0;
let boosterSpawnTimer = randomBoosterDelay();
let shieldTime = 0;
let speedTime = 0;
let best = Number(localStorage.getItem("chronoDashBest") || 0);
bestEl.textContent = pad(best);

const player = { x: 450, y: 260, r: 20, speed: 290, facing: 1 };
let shards = [];
let hazards = [];
let booster = null;
let particles = [];
const keys = {};

function pad(value) {
  return String(Math.floor(value)).padStart(5, "0");
}

function resizeCanvas() {
  const rect = arena.getBoundingClientRect();
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * scale);
  canvas.height = Math.round(rect.height * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  canvas.logicalWidth = rect.width;
  canvas.logicalHeight = rect.height;
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

window.addEventListener("keydown", event => {
  keys[event.key.toLowerCase()] = true;
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(event.key.toLowerCase())) {
    event.preventDefault();
  }
  if (event.key === " " && !running) startGame();
});
window.addEventListener("keyup", event => { keys[event.key.toLowerCase()] = false; });

function preventEvent(event) {
  event.preventDefault();
}

startButton.addEventListener("click", startGame);

function startGame() {
  running = true;
  timeLeft = 30;
  score = 0;
  combo = 1;
  comboTimer = 0;
  spawnTimer = 0;
  hazardTimer = 0;
  boosterSpawnTimer = randomBoosterDelay();
  shieldTime = 0;
  speedTime = 0;
  booster = null;
  player.x = canvas.logicalWidth / 2;
  player.y = canvas.logicalHeight / 2;
  shards = [];
  hazards = [];
  particles = [];
  overlay.classList.add("hidden");
  last = performance.now();
  for (let i = 0; i < 5; i++) spawnShard();
  requestAnimationFrame(loop);
}

function randomEdge() {
  const w = canvas.logicalWidth;
  const h = canvas.logicalHeight;
  const side = Math.floor(Math.random() * 4);
  if (side === 0) return { x: Math.random() * w, y: -20 };
  if (side === 1) return { x: w + 20, y: Math.random() * h };
  if (side === 2) return { x: Math.random() * w, y: h + 20 };
  return { x: -20, y: Math.random() * h };
}

function spawnShard() {
  const margin = 35;
  shards.push({
    x: margin + Math.random() * (canvas.logicalWidth - margin * 2),
    y: 80 + Math.random() * (canvas.logicalHeight - 115),
    r: 11,
    pulse: Math.random() * Math.PI * 2
  });
}

function spawnBooster() {
  const margin = 45;
  booster = {
    x: margin + Math.random() * (canvas.logicalWidth - margin * 2),
    y: 120 + Math.random() * (canvas.logicalHeight - 155),
    r: 13,
    pulse: Math.random() * Math.PI * 2,
    life: 10,
    kind: Math.random() < 0.5 ? "shield" : "speed"
  };
}

function randomBoosterDelay() {
  return 8 + Math.random() * 8;
}

function spawnHazard() {
  const pos = randomEdge();
  const cx = player.x;
  const cy = player.y;
  const angle = Math.atan2(cy - pos.y, cx - pos.x);
  const speed = 95 + Math.random() * 45 + Math.min(score / 400, 70);
  hazards.push({
    x: pos.x,
    y: pos.y,
    r: 13 + Math.random() * 7,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    spin: Math.random() * Math.PI,
    kind: Math.random() < 0.5 ? "virus" : "bacteria"
  });
}

function burst(x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 50 + Math.random() * 150;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.4 + Math.random() * 0.4,
      color
    });
  }
}

function loop(now) {
  if (!running) return;
  const dt = Math.min((now - last) / 1000, 0.034);
  last = now;
  update(dt);
  draw();
  if (running) requestAnimationFrame(loop);
}

function update(dt) {
  timeLeft -= dt;
  shieldTime = Math.max(0, shieldTime - dt);
  speedTime = Math.max(0, speedTime - dt);
  comboTimer -= dt;
  if (comboTimer <= 0) combo = 1;
  comboCard.classList.toggle("active", combo > 1);
  comboEl.textContent = "x" + combo;
  boostCard.classList.toggle("active", shieldTime > 0 || speedTime > 0);
  shieldBoostEl.textContent = shieldTime > 0 ? shieldTime.toFixed(1) + "s" : "—";
  speedBoostEl.textContent = speedTime > 0 ? speedTime.toFixed(1) + "s" : "—";

  let dx = 0, dy = 0;
  if (keys.arrowleft || keys.a) dx--;
  if (keys.arrowright || keys.d) dx++;
  if (keys.arrowup || keys.w) dy--;
  if (keys.arrowdown || keys.s) dy++;
  if (keys.arrowleft || keys.a) player.facing = 1;
  if (keys.arrowright || keys.d) player.facing = -1;
  if (dx && dy) { dx *= 0.707; dy *= 0.707; }
  const movementSpeed = player.speed * (speedTime > 0 ? 1.7 : 1);
  player.x = Math.max(20, Math.min(canvas.logicalWidth - 20, player.x + dx * movementSpeed * dt));
  player.y = Math.max(20, Math.min(canvas.logicalHeight - 20, player.y + dy * movementSpeed * dt));

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnHazard();
    spawnTimer = Math.max(0.42, 1.15 - score / 1800);
  }

  hazardTimer -= dt;
  if (hazardTimer <= 0) {
    if (hazards.length > 12) hazards.shift();
    hazardTimer = 4;
  }

  if (booster) {
    booster.life -= dt;
    booster.pulse += dt * 5;
    if (booster.life <= 0) booster = null;
  } else {
    boosterSpawnTimer -= dt;
    if (boosterSpawnTimer <= 0) {
      spawnBooster();
      boosterSpawnTimer = randomBoosterDelay();
    }
  }

  for (let i = shards.length - 1; i >= 0; i--) {
    const shard = shards[i];
    shard.pulse += dt * 5;
    if (distance(player, shard) < player.r + shard.r) {
      shards.splice(i, 1);
      combo = comboTimer > 0 ? Math.min(combo + 1, 9) : 1;
      comboTimer = 2.1;
      score += 100 * combo;
      timeLeft = Math.min(45, timeLeft + 2);
      burst(shard.x, shard.y, healColor);
      spawnShard();
    }
  }

  if (booster && distance(player, booster) < player.r + booster.r) {
    if (booster.kind === "shield") {
      shieldTime = 5;
    } else {
      speedTime = 5;
    }
    burst(booster.x, booster.y, boostColors[booster.kind], 20);
    booster = null;
  }

  for (let i = hazards.length - 1; i >= 0; i--) {
    const h = hazards[i];
    h.x += h.vx * dt;
    h.y += h.vy * dt;
    h.spin += dt * 4;
    if (distance(player, h) < player.r + h.r * 0.72) {
      hazards.splice(i, 1);
      if (shieldTime > 0) {
        burst(h.x, h.y, boostColors.shield);
      } else {
        timeLeft -= 4;
        combo = 1;
        comboTimer = 0;
        shake = 10;
        flash = 0.2;
        burst(player.x, player.y, dangerColor, 24);
      }
    } else if (h.x < -60 || h.x > canvas.logicalWidth + 60 || h.y < -60 || h.y > canvas.logicalHeight + 60) {
      hazards.splice(i, 1);
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  shake *= 0.85;
  flash -= dt;
  timeEl.textContent = Math.max(0, timeLeft).toFixed(1);
  timeEl.closest(".time-card").classList.toggle("critical", timeLeft <= 10);
  scoreEl.textContent = pad(score);

  if (timeLeft <= 0) endGame();
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function draw() {
  const w = canvas.logicalWidth;
  const h = canvas.logicalHeight;
  ctx.save();
  if (shake > 0.3) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

  ctx.fillStyle = "#091523";
  ctx.fillRect(-20, -20, w + 40, h + 40);

  ctx.strokeStyle = "rgba(87, 173, 188, 0.12)";
  ctx.lineWidth = 1;
  const grid = 40;
  for (let x = 0; x < w; x += grid) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let y = 0; y < h; y += grid) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }

  ctx.strokeStyle = "rgba(87, 227, 137, 0.05)";
  ctx.beginPath();
  ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
  ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
  ctx.stroke();

  for (const shard of shards) {
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.shadowBlur = 18;
    ctx.shadowColor = healColor;
    ctx.fillStyle = healColor;
    const pulse = 1 + Math.sin(shard.pulse) * 0.08;
    ctx.scale(pulse, pulse);
    ctx.fillRect(-3.5, -shard.r, 7, shard.r * 2);
    ctx.fillRect(-shard.r, -3.5, shard.r * 2, 7);
    ctx.restore();
  }

  if (booster) {
    ctx.save();
    ctx.translate(booster.x, booster.y);
    ctx.rotate(Math.PI / 4);
    const pulse = 1 + Math.sin(booster.pulse) * 0.1;
    ctx.scale(pulse, pulse);
    ctx.shadowBlur = 20;
    ctx.shadowColor = boostColors[booster.kind];
    ctx.fillStyle = boostColors[booster.kind];
    ctx.fillRect(-booster.r, -booster.r, booster.r * 2, booster.r * 2);
    ctx.fillStyle = "#091523";
    if (booster.kind === "shield") {
      ctx.fillRect(-2, -booster.r * 0.65, 4, booster.r * 1.3);
      ctx.fillRect(-booster.r * 0.65, -2, booster.r * 1.3, 4);
    } else {
      ctx.beginPath();
      ctx.moveTo(2, -booster.r * 0.7);
      ctx.lineTo(-5, 1);
      ctx.lineTo(0, 1);
      ctx.lineTo(-2, booster.r * 0.7);
      ctx.lineTo(5, -1);
      ctx.lineTo(0, -1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  for (const h of hazards) {
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(h.spin);
    ctx.shadowBlur = 14;
    ctx.shadowColor = dangerColor;
    ctx.fillStyle = dangerColor;
    if (h.kind === "virus") {
      ctx.beginPath();
      ctx.arc(0, 0, h.r * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = dangerColor;
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        const inner = h.r * 0.55;
        const outer = h.r * 0.95;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
        ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * outer, Math.sin(angle) * outer, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#091523";
      ctx.beginPath();
      ctx.arc(-h.r * 0.2, -h.r * 0.15, 2, 0, Math.PI * 2);
      ctx.arc(h.r * 0.2, h.r * 0.15, 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(0, 0, h.r * 0.95, h.r * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#091523";
      ctx.beginPath();
      ctx.arc(-h.r * 0.35, -h.r * 0.15, 2.2, 0, Math.PI * 2);
      ctx.arc(0, h.r * 0.18, 2.2, 0, Math.PI * 2);
      ctx.arc(h.r * 0.35, -h.r * 0.1, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  for (const p of particles) {
    ctx.globalAlpha = Math.min(1, p.life * 2);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(player.x, player.y);
  if (shieldTime > 0) {
    ctx.beginPath();
    ctx.arc(0, 0, player.r + 12 + Math.sin(performance.now() / 100) * 2, 0, Math.PI * 2);
    ctx.strokeStyle = boostColors.shield;
    ctx.lineWidth = 3;
    ctx.shadowBlur = 18;
    ctx.shadowColor = boostColors.shield;
    ctx.stroke();
  }
  ctx.scale(player.facing, 1);
  ctx.shadowBlur = 24;
  ctx.shadowColor = speedTime > 0 ? boostColors.speed : "rgba(87, 227, 137, 0.8)";
  if (playerImage.complete && playerImage.naturalWidth > 0) {
    const size = 82;
    ctx.drawImage(playerImage, -size / 2, -size / 2, size, size);
  }
  ctx.restore();

  if (flash > 0) {
    ctx.fillStyle = `rgba(255, 77, 90, ${flash * 2})`;
    ctx.fillRect(-20, -20, w + 40, h + 40);
  }
  ctx.restore();
}

function endGame() {
  running = false;
  if (score > best) {
    best = score;
    localStorage.setItem("chronoDashBest", String(best));
  }
  bestEl.textContent = pad(best);
  document.getElementById("panelKicker").textContent = "NICE TRY";
  document.getElementById("panelTitle").textContent = "टपक गई";
  document.getElementById("panelText").innerHTML = `Final score: <strong>${pad(score)}</strong><br>Best score: <strong>${pad(best)}</strong>`;
  startButton.textContent = "RUN AGAIN";
  overlay.classList.remove("hidden");
  draw();
}

draw();
