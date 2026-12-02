"use strict";

const ui = Object.fromEntries(
  ["game", "score", "combo", "best", "pause", "overlay", "title", "message", "play", "jump", "slide"]
    .map(id => [id, document.getElementById(id)])
);
const ctx = ui.game.getContext("2d");
const { width, height } = ui.game;
const ground = 407;
const playerX = 164;
const memes = [
  ["OHIO", "🌽", "#ff6acc"], ["SKIBIDI", "🚽", "#76f4ff"],
  ["RIZZ", "🗿", "#d8ff40"], ["NPC LIVE", "🤖", "#ffae52"],
  ["SIGMA", "🐺", "#9ba5ff"], ["DELULU", "👁", "#ff9aec"],
  ["BRAINROT FM", "📡", "#9bffb0"], ["-1000 AURA", "💀", "#ff856d"]
];
let best = 0;
try { best = Number(localStorage.getItem("aura-farm-best")) || 0; } catch {}
ui.best.textContent = best;

let mode = "intro";
let distance = 0;
let score = 0;
let streak = 0;
let nextWave = 0;
let speed = 360;
let y = ground;
let vy = 0;
let slide = 0;
let flash = 0;
let objects = [];
let particles = [];

function multiplier() {
  return Math.min(5, 1 + Math.floor(streak / 5));
}

function hud() {
  ui.score.textContent = score;
  ui.combo.textContent = "×" + multiplier();
}

function setMode(next) {
  mode = next;
  ui.overlay.hidden = next === "running";
  ui.pause.hidden = next !== "running";
  if (next === "paused") {
    ui.title.textContent = "PAUS";
    ui.message.textContent = "Din aura väntar.";
    ui.play.textContent = "Fortsätt →";
  }
  if (next === "over") {
    if (score > best) {
      best = score;
      ui.best.textContent = best;
      try { localStorage.setItem("aura-farm-best", best); } catch {}
    }
    ui.title.textContent = "KRASCH!";
    ui.message.textContent = `Du samlade ${score} aura. Rekord ${best}.`;
    ui.play.textContent = "Spela igen →";
  }
  if (next !== "running") ui.play.focus({ preventScroll: true });
  else if (document.activeElement === ui.play || document.activeElement === ui.pause) {
    document.activeElement.blur();
  }
}

function play() {
  if (mode === "running") return;
  if (mode !== "paused") {
    distance = score = streak = nextWave = vy = slide = flash = 0;
    speed = 360;
    y = ground;
    objects = [];
    particles = [];
    hud();
  }
  setMode("running");
}

function act(action) {
  if (mode !== "running") return;
  if (action === "jump" && y === ground && slide <= 0) vy = -665;
  if (action === "slide") {
    if (y < ground) vy = Math.max(vy, 870);
    slide = 0.54;
  }
}

function spawn() {
  const x = width + 55;
  const roll = Math.random();
  const type = distance < 35 ? "crate" : roll < 0.39 ? "crate" : roll < 0.73 ? "sign" : "safe";
  if (type === "crate") objects.push({ type, x, y: ground - 48, w: 50, h: 48 });
  if (type === "sign") objects.push({ type, x, y: ground - 93, w: 72, h: 60 });
  for (let i = -2; i <= 2; i++) {
    objects.push({ type: "orb", x: x + 25 + i * 39,
      y: type === "crate" ? ground - 104 + i * i * 10 : ground - 19, w: 20, h: 20 });
  }
  nextWave = distance + speed * (1.08 + Math.random() * 0.43);
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x &&
    a.y < b.y + b.h && a.y + a.h > b.y;
}

function update(dt) {
  speed = Math.min(710, 360 + distance / 46);
  distance += speed * dt;
  slide = Math.max(0, slide - dt);
  flash = Math.max(0, flash - dt);
  if (y < ground || vy < 0) {
    vy += 1740 * dt;
    y = Math.min(ground, y + vy * dt);
    if (y === ground) vy = 0;
  }
  if (distance >= nextWave) spawn();
  const h = slide > 0 ? 24 : 57;
  const player = { x: playerX + 6, y: y - h + 4, w: 30, h: h - 4 };

  for (const object of objects) {
    object.x -= speed * dt;
    if (object.type === "orb") {
      if (!object.collected && overlaps(player, { ...object, x: object.x - 10, y: object.y - 10 })) {
        object.collected = true;
        streak++;
        score += 10 * multiplier();
        flash = 0.15;
        for (let i = 0; i < 8; i++) {
          particles.push({ x: object.x, y: object.y, vx: (Math.random() - .5) * 250,
            vy: (Math.random() - .7) * 240, life: .36 });
        }
        hud();
      } else if (!object.collected && object.x < playerX - 14) {
        object.collected = true;
        streak = 0;
        hud();
      }
    } else if (overlaps(player, object)) {
      setMode("over");
      break;
    }
  }
  objects = objects.filter(object => !object.collected && object.x + object.w > -40);
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 440 * dt;
    p.life -= dt;
  }
  particles = particles.filter(p => p.life > 0);
}

function rect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function label(value, x, y, font, color) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.fillText(value, x, y);
}

function drawBackdrop() {
  const sky = ctx.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, "#1b1234");
  sky.addColorStop(1, "#71365e");
  rect(0, 0, width, height, sky);
  for (let i = 0; i < 50; i++) {
    const x = ((i * 137 - distance * .035) % width + width) % width;
    rect(x, 15 + i * 41 % 195, i % 7 === 0 ? 3 : 1, 2, "#d7a7e38a");
  }
  ctx.fillStyle = "#ff8ac580";
  ctx.beginPath();
  ctx.arc(738, 128, 65, 0, Math.PI * 2);
  ctx.fill();
  for (let layer = 0; layer < 2; layer++) {
    const step = layer === 0 ? 63 : 104;
    const offset = distance * (layer === 0 ? .12 : .23);
    const first = Math.floor(offset / step);
    for (let i = first; i < first + width / step + 2; i++) {
      const x = i * step - offset;
      const top = (layer === 0 ? 184 : 234) + i * 47 % 95;
      rect(x, top, step - 7, ground - top, layer === 0 ? "#382347" : "#231a35");
      for (let row = top + 12; row < ground - 12; row += 19) {
        for (let col = 10; col < step - 12; col += 15) {
          if ((i + col + row) % 7 < 3) rect(x + col, row, 5, 8, layer === 0 ? "#6b426b" : "#ad6d8b");
        }
      }
      if (layer === 1 && i % 2 === 0) {
        const [name, emoji, color] = memes[(i / 2) % memes.length];
        const signY = top - 31;
        rect(x + 10, signY, 78, 53, color);
        rect(x + 12, signY + 2, 74, 49, "#1b1429");
        label(emoji, x + 49, signY + 30, "23px sans-serif", color);
        label(name, x + 49, signY + 45, "bold 9px monospace", color);
      }
    }
  }
  rect(0, ground, width, height - ground, "#20172d");
  rect(0, ground, width, 3, "#ff85cf");
  rect(0, ground + 12, width, 4, "#4d345e");
  rect(0, ground + 49, width, 2, "#392b49");
  for (let x = -(distance % 92); x < width; x += 92) {
    rect(x, ground + 35, 43, 3, "#a66ea1");
    rect(x + 35, ground + 65, 27, 2, "#4e365b");
  }
}

const adventurer = [
  "....OOOO....",
  "..OOHHHHO...",
  ".OHHLLLLHO..",
  ".OHLLLLHHOO.",
  ".OHLHSSSSSO.",
  ".OHHSSSESEO.",
  "..OHSSSSSSO.",
  "...OSSTSSO..",
  "....OOOOO...",
  "...OGGGO....",
  "..OGGGGGO...",
  "..OGBBGGO...",
  "..OGBBGGO...",
  "..OGGGGGO...",
  "...OOOOO...."
];
const outfit = {
  O: "#26152e", H: "#593047", L: "#a65b65", S: "#ffbf87",
  T: "#d67f67", E: "#321c35", G: "#6862c6", B: "#b69dfd"
};

function pixelArm(shoulder, elbow, hand, sleeve, skin) {
  function segment(from, to, size, color) {
    const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 2));
    for (let step = 0; step <= steps; step++) {
      const t = step / steps;
      const x = Math.round((from.x + (to.x - from.x) * t) / 2) * 2;
      const y = Math.round((from.y + (to.y - from.y) * t) / 2) * 2;
      rect(x - size / 2, y - size / 2, size, size, color);
    }
  }

  segment(shoulder, elbow, 10, outfit.O);
  segment(elbow, hand, 10, outfit.O);
  segment(shoulder, elbow, 6, sleeve);
  segment(elbow, hand, 6, skin);
}

function drawPlayer() {
  const phase = distance / 54;
  const crouched = slide > 0;
  const airborne = y < ground;
  const stride = airborne ? 3 : Math.round(Math.sin(distance / 13) * 3) * 2;
  const x = playerX + (crouched ? 11 : 0);
  const top = y - (crouched ? 35 : 57);
  const shoulderY = top + (crouched ? 28 : 33);
  const sweep = Math.sin(phase);
  const lift = Math.cos(phase);
  const backHand = { x: x + 24 - sweep * 13, y: shoulderY - 5 - lift * 9 };
  const frontHand = { x: x + 25 + sweep * 15, y: shoulderY - 5 + lift * 12 };

  pixelArm({ x: x + 13, y: shoulderY }, { x: x + 5, y: shoulderY + 5 },
    backHand, "#514a93", "#d67f67");

  if (crouched) {
    rect(x - 17, y - 11, 34, 9, outfit.O);
    rect(x - 13, y - 9, 29, 5, "#9894df");
    rect(x - 19, y - 8, 8, 8, "#f5deba");
  } else {
    rect(x + 9 - stride, y - 16, 10, 13, outfit.O);
    rect(x + 11 - stride, y - 16, 6, 9, "#9894df");
    rect(x + 8 - stride, y - 6, 13, 6, "#f5deba");
    rect(x + 20 + stride, y - 16, 10, 13, outfit.O);
    rect(x + 22 + stride, y - 16, 6, 9, "#b0a5ed");
    rect(x + 19 + stride, y - 6, 13, 6, "#f5deba");
  }

  adventurer.forEach((row, rowIndex) => {
    const pixelHeight = crouched && rowIndex >= 8 ? 1 : 3;
    const pixelY = top + (pixelHeight === 1 ? 24 + rowIndex - 8 : rowIndex * 3);
    [...row].forEach((pixel, col) => {
      if (outfit[pixel]) rect(x + col * 3, pixelY, 3, pixelHeight, outfit[pixel]);
    });
  });

  pixelArm({ x: x + 17, y: shoulderY }, { x: x + 20 + sweep * 7, y: shoulderY + 8 },
    frontHand, outfit.B, outfit.S);

  const sparkX = Math.round(frontHand.x + 7);
  const sparkY = Math.round(frontHand.y - 5);
  ctx.save();
  ctx.globalAlpha = flash > 0 ? 1 : 0.62 + lift * 0.22;
  rect(sparkX - 2, sparkY, 6, 2, "#e5ff78");
  rect(sparkX, sparkY - 2, 2, 6, "#e5ff78");
  rect(backHand.x + 4, backHand.y - 7, 2, 2, "#8bf6ff");
  ctx.restore();
}

function draw() {
  drawBackdrop();
  for (const o of objects) {
    if (o.type === "orb") {
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.rotate(Math.PI / 4);
      ctx.shadowColor = "#d8ff40";
      ctx.shadowBlur = 16;
      rect(-7, -7, 14, 14, "#d8ff40");
      rect(-3, -3, 6, 6, "#fffbd2");
      ctx.restore();
    } else if (o.type === "crate") {
      rect(o.x, o.y, o.w, o.h, "#f873ac");
      rect(o.x + 4, o.y + 4, o.w - 8, o.h - 8, "#4a2349");
      label("!", o.x + 25, o.y + 33, "bold 28px monospace", "#ffa4ce");
    } else {
      rect(o.x, o.y, o.w, o.h, "#78f4ff");
      rect(o.x + 3, o.y + 3, o.w - 6, o.h - 6, "#252347");
      label("NPC", o.x + 36, o.y + 25, "bold 18px monospace", "#78f4ff");
      label("▼ ▼", o.x + 36, o.y + 46, "bold 15px monospace", "#78f4ff");
    }
  }
  drawPlayer();
  for (const p of particles) {
    ctx.globalAlpha = p.life / .36;
    rect(p.x, p.y, 4, 4, "#eaff7b");
  }
  ctx.globalAlpha = 1;
}

ui.play.addEventListener("click", play);
ui.pause.addEventListener("click", () => setMode("paused"));
ui.jump.addEventListener("pointerdown", () => act("jump"));
ui.slide.addEventListener("pointerdown", () => act("slide"));
ui.jump.addEventListener("click", event => { if (event.detail === 0) act("jump"); });
ui.slide.addEventListener("click", event => { if (event.detail === 0) act("slide"); });
window.addEventListener("keydown", event => {
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
  const key = event.key.toLowerCase();
  if (key === "p" || key === "escape") {
    if (mode === "running") setMode("paused");
    else if (mode === "paused") play();
    return;
  }
  if (key === "arrowup" || key === "w" || (key === " " && event.target.tagName !== "BUTTON")) {
    event.preventDefault();
    if (mode === "running") act("jump");
    else play();
  }
  if (key === "arrowdown" || key === "s") {
    event.preventDefault();
    act("slide");
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && mode === "running") setMode("paused");
});

let last = 0;
function frame(now) {
  const dt = Math.min((now - last) / 1000, 1 / 30);
  last = now;
  if (mode === "running") update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
