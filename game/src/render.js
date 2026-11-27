// Everything the eye sees, drawn with canvas paths: the turkey, the farmer,
// the farmyard, the barn and the kitchen, the HUD and every screen. No image
// files, no fonts to fetch: the whole look is code, so the game loads with
// no network at all. The playfield is a fixed 1280x720 logical area, scaled
// to the canvas; the camera follows the turkey's track-x.
import { FIELD, PALETTE, FONT, STAGES } from './config.js';
import { KIND_CORN, KIND_FEATHER, KIND_PIE, KIND_KNIFE_THROWN, KIND_KNIFE_SWING, KIND_PUMPKIN, KIND_GAP, KIND_HAY, KIND_OVEN, KIND_GATE } from './level.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

const TAU = Math.PI * 2;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || FIELD.width;
    const h = canvas.clientHeight || FIELD.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
  }

  function sky(stage, time) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    grad.addColorStop(0, stage.sky[0]);
    grad.addColorStop(1, stage.sky[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // The sun (or the kitchen's hanging lamp glow): a soft disc low in the sky.
    const sunX = 1050;
    const sunY = 120;
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 180);
    glow.addColorStop(0, 'rgba(255, 236, 170, 0.9)');
    glow.addColorStop(1, 'rgba(255, 236, 170, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 180, sunY - 180, 360, 360);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 46, 0, TAU);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 244, 214, 0.75)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 360 + time * 12) % (FIELD.width + 320)) - 160;
      const cy = 70 + i * 42;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 22, 0, 0, TAU);
      ctx.ellipse(cx + 48, cy + 8, 48, 16, 0, 0, TAU);
      ctx.fill();
    }
  }

  function distantFarm(camX) {
    // A far barn and fence line, scrolling slowly: the farm the turkey is leaving.
    ctx.fillStyle = 'rgba(90, 52, 30, 0.55)';
    const bx = 900 - (camX * 0.25) % 1600;
    ctx.fillRect(bx, FIELD.groundY - 150, 220, 150);
    ctx.beginPath();
    ctx.moveTo(bx - 20, FIELD.groundY - 150);
    ctx.lineTo(bx + 110, FIELD.groundY - 220);
    ctx.lineTo(bx + 240, FIELD.groundY - 150);
    ctx.closePath();
    ctx.fill();
    // Fence posts marching past.
    ctx.fillStyle = 'rgba(70, 42, 22, 0.6)';
    const start = Math.floor(camX * 0.5 / 90) * 90;
    for (let x = start; x < camX + FIELD.width + 90; x += 90) {
      ctx.fillRect(x - camX * 0.5, FIELD.groundY - 52, 10, 52);
    }
    ctx.fillRect(0, FIELD.groundY - 52, FIELD.width, 8);
  }

  function ground(stage, camX) {
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = stage.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 14);
    // Grass tufts and pebbles, seeded by position so they never jump.
    for (let x = Math.floor(camX / 46) * 46; x < camX + FIELD.width + 46; x += 46) {
      const h = 6 + ((x * 7919) % 13);
      ctx.fillStyle = x % 92 === 0 ? '#4a7a3a' : stage.grass;
      ctx.fillRect(x - camX, FIELD.groundY + 16, 4, h);
      ctx.fillRect(x - camX + 12, FIELD.groundY + 30, 5, 4);
    }
  }

  function drawTurkey(x, y, pose, phase, invulnerable, time) {
    // y is the ground line under the turkey; the bird stands on it.
    ctx.save();
    ctx.translate(x, y);
    if (invulnerable && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
    const bob = pose === 'run' ? Math.sin(phase) * 3 : 0;
    const squash = pose === 'slide' ? 0.55 : 1;
    ctx.scale(1, squash);
    ctx.translate(0, bob);
    // Tail: a fan of autumn feathers.
    ctx.save();
    ctx.translate(-26, -34);
    const tailColours = PALETTE.turkeyTail;
    for (let i = 0; i < 5; i += 1) {
      const angle = -0.9 + i * 0.45 + (pose === 'run' ? Math.sin(phase + i) * 0.06 : 0);
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = tailColours[i % tailColours.length];
      ctx.beginPath();
      ctx.ellipse(0, -22, 9, 26, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath();
      ctx.ellipse(0, -40, 4, 7, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    // Body: a plump oval, wing on top.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, -26, 30, 24, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(-4, -24, 18, 12, -0.4 + (pose === 'jump' ? -0.5 : 0), 0, TAU);
    ctx.fill();
    // Legs: two scissoring lines while running, tucked while jumping.
    ctx.strokeStyle = '#f2a93b';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const legSwing = pose === 'run' ? Math.sin(phase) * 10 : 0;
    ctx.beginPath();
    ctx.moveTo(-8, -6);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(8, -6);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();
    // Head, wattle and beak: the face that does the escaping.
    ctx.fillStyle = PALETTE.turkeyHead;
    ctx.beginPath();
    ctx.arc(24, -52, 13, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#2b1c10';
    ctx.beginPath();
    ctx.arc(28, -55, 2.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(35, -54);
    ctx.lineTo(46, -50);
    ctx.lineTo(35, -47);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWattle;
    ctx.beginPath();
    ctx.ellipse(30, -42, 4, 8, 0.3, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(x, y, mood, phase, time) {
    ctx.save();
    ctx.translate(x, y);
    const angry = mood === 'chase' || mood === 'corner';
    const lean = angry ? 0.18 : 0.06;
    ctx.rotate(lean);
    const stepSwing = Math.sin(phase) * 9;
    // Legs and boots.
    ctx.strokeStyle = '#2b2118';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -34);
    ctx.lineTo(-8 + stepSwing, 0);
    ctx.moveTo(8, -34);
    ctx.lineTo(8 - stepSwing, 0);
    ctx.stroke();
    // Overalls and shirt.
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-16, -72, 32, 40);
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(-17, -86, 34, 18);
    // Arms: one pumping, one waving a pitchfork when he is angry.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(14, -80);
    ctx.lineTo(26, -58 - stepSwing * 0.4);
    ctx.stroke();
    if (angry) {
      ctx.strokeStyle = '#8a6d3b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-18, -82);
      ctx.lineTo(-34, -128);
      ctx.stroke();
      ctx.strokeStyle = '#dfe5ec';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-34, -128);
      ctx.lineTo(-42, -142);
      ctx.moveTo(-34, -128);
      ctx.lineTo(-30, -144);
      ctx.moveTo(-34, -128);
      ctx.lineTo(-36, -146);
      ctx.stroke();
    }
    // Head, moustache and straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(0, -98, 14, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(-8, -92, 16, 5);
    ctx.fillStyle = '#2b1c10';
    ctx.beginPath();
    ctx.arc(5, -100, 2, 0, TAU);
    ctx.arc(-5, -100, 2, 0, TAU);
    ctx.fill();
    if (angry) {
      ctx.strokeStyle = '#2b1c10';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, -106);
      ctx.lineTo(2, -102);
      ctx.moveTo(8, -106);
      ctx.lineTo(-2, -102);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(0, -110, 24, 6, 0, 0, TAU);
    ctx.fill();
    ctx.fillRect(-13, -126, 26, 16);
    ctx.restore();
  }

  function drawKnife(x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(30, -3);
    ctx.lineTo(34, 0);
    ctx.lineTo(30, 3);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-14, -5, 15, 10);
    ctx.restore();
  }

  function drawCorn(x, y, time) {
    const sway = Math.sin(time * 3 + x * 0.01) * 3;
    ctx.save();
    ctx.translate(x + sway, y);
    ctx.fillStyle = '#7fc96b';
    ctx.beginPath();
    ctx.ellipse(0, 10, 5, 12, -0.5, 0, TAU);
    ctx.ellipse(0, 10, 5, 12, 0.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 14, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#d9a94c';
    for (let i = -1; i <= 1; i += 1) ctx.fillRect(i * 5 - 1, -10, 2, 20);
    ctx.restore();
  }

  function drawFeather(x, y, time) {
    const float = Math.sin(time * 2.5 + x * 0.02) * 6;
    ctx.save();
    ctx.translate(x, y + float);
    ctx.rotate(Math.sin(time * 1.5) * 0.3);
    ctx.fillStyle = PALETTE.feather;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 16, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#d9b48a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(0, 16);
    ctx.stroke();
    ctx.restore();
  }

  function drawPie(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = PALETTE.pie;
    ctx.beginPath();
    ctx.moveTo(-14, 8);
    ctx.lineTo(14, 8);
    ctx.lineTo(10, -8);
    ctx.lineTo(-10, -8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.arc(0, -8, 9, Math.PI, 0);
    ctx.fill();
    ctx.restore();
  }

  function drawHay(x) {
    ctx.save();
    ctx.translate(x, FIELD.groundY);
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.ellipse(0, -26, 44, 26, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#b98a2e';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.ellipse(0, -26, 34 + i * 4, 18 + i * 3, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPumpkin(x, y, roll) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(roll * 0.4);
    ctx.fillStyle = PALETTE.pumpkin;
    ctx.beginPath();
    ctx.ellipse(0, -28, 30, 28, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#b35a1e';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(i * 10, -28, 8, 28, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.fillStyle = '#5e8c4a';
    ctx.fillRect(-3, -60, 6, 12);
    ctx.restore();
  }

  function drawOven(x, width) {
    ctx.save();
    ctx.translate(x, FIELD.groundY);
    ctx.fillStyle = '#3a3f4a';
    ctx.fillRect(0, -120, width, 120);
    ctx.fillStyle = '#22262e';
    ctx.fillRect(10, -110, width - 20, 70);
    // The hot mouth glows and flickers.
    const flicker = 0.75 + Math.sin(Date.now() / 90) * 0.25;
    const glow = ctx.createRadialGradient(width / 2, -75, 6, width / 2, -75, 60);
    glow.addColorStop(0, `rgba(255, 122, 47, ${flicker})`);
    glow.addColorStop(1, 'rgba(255, 122, 47, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(width / 2 - 60, -135, 120, 120);
    ctx.fillStyle = PALETTE.ovenGlow;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 22, -40);
    ctx.quadraticCurveTo(width / 2 - 26, -70, width / 2, -78);
    ctx.quadraticCurveTo(width / 2 + 26, -70, width / 2 + 22, -40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dfe5ec';
    ctx.fillRect(10, -30, width - 20, 6);
    ctx.restore();
  }

  function drawGate(x) {
    ctx.save();
    ctx.translate(x, FIELD.groundY);
    ctx.fillStyle = '#5e8c4a';
    ctx.fillRect(-8, -190, 16, 190);
    ctx.fillRect(8 - 130, -190, 16, 190);
    ctx.fillStyle = PALETTE.gate;
    ctx.font = 'bold 26px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('FOREST', -57, -200);
    ctx.fillStyle = 'rgba(127, 201, 107, 0.25)';
    ctx.fillRect(-130, -190, 140, 190);
    // A little flag on top, waving the turkey on.
    ctx.fillStyle = '#e5534b';
    ctx.beginPath();
    ctx.moveTo(-8, -190);
    ctx.lineTo(26, -180);
    ctx.lineTo(-8, -170);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function hud(state, best, muted) {
    const s = state;
    // Top bar: score, stage, lives, best.
    ctx.fillStyle = 'rgba(20, 12, 8, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, 56);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 56, FIELD.width, 3);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 26px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE ${Math.floor(s.score)}`, 18, 38);
    ctx.font = '20px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`${s.stage.name} — ${s.stage.sub}`, 260, 36);
    // Lives as feathers.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 24px ' + FONT;
    let livesText = '';
    for (let i = 0; i < s.lives; i += 1) livesText += '🪶';
    ctx.fillText(livesText || '—', FIELD.width - 170, 38);
    ctx.font = '18px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`BEST ${Math.floor(best)}`, FIELD.width - 170, 52);
    if (muted) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '18px ' + FONT;
      ctx.fillText('MUTED (M)', FIELD.width - 18, 36);
    }
    // Progress bar to the gate, with the stage number.
    const barX = 18;
    const barY = 72;
    const barW = 420;
    ctx.fillStyle = 'rgba(20, 12, 8, 0.6)';
    ctx.fillRect(barX, barY, barW, 14);
    ctx.fillStyle = PALETTE.gate;
    ctx.fillRect(barX, barY, barW * s.stageProgress, 14);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barY, barW, 14);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '16px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(`STAGE ${s.stageIndex + 1}/${STAGES.length} — ${Math.floor(s.stageProgress * 100)}% to the gate`, barX, barY + 32);
    // The danger meter: how close the farmer is, as a red bar under the score.
    const gap = Math.max(0, Math.min(1, (s.farmerGap ?? 500) / 560));
    ctx.fillStyle = 'rgba(20, 12, 8, 0.6)';
    ctx.fillRect(barX, barY + 42, barW, 10);
    ctx.fillStyle = gap < 0.25 ? PALETTE.danger : gap < 0.5 ? '#f2a93b' : PALETTE.good;
    ctx.fillRect(barX, barY + 42, barW * (1 - gap), 10);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '14px ' + FONT;
    ctx.fillText(gap < 0.25 ? 'THE FARMER IS RIGHT BEHIND YOU!' : 'Farmer distance', barX, barY + 70);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(24, 16, 10, 0.88)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
  }

  function titleScreen(state, best) {
    panel(240, 120, 800, 480);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.font = 'bold 64px ' + FONT;
    ctx.fillText('GOBBLE RUN', FIELD.width / 2, 210);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '28px ' + FONT;
    ctx.fillText('The Great Thanksgiving Escape', FIELD.width / 2, 258);
    ctx.font = '20px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('You are the turkey. The farmer is behind you. The oven is ahead.', FIELD.width / 2, 300);
    ctx.fillText('Run the farmyard, the barn and the kitchen — and reach the forest gate.', FIELD.width / 2, 330);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillText('← → steer   SPACE jump   ↓ slide   SHIFT dash   H hide in hay   P pause   M mute', FIELD.width / 2, 392);
    ctx.fillText('Click or press SPACE to start', FIELD.width / 2, 440);
    ctx.font = '20px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Best score: ${Math.floor(best)}`, FIELD.width / 2, 500);
    ctx.fillText('Corn +10   Golden feather +50   Pie +1 life', FIELD.width / 2, 540);
    ctx.fillText('Watch the farmer — he searches the hay.', FIELD.width / 2, 570);
  }

  function pausedScreen() {
    panel(390, 240, 500, 200);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 44px ' + FONT;
    ctx.fillText('PAUSED', FIELD.width / 2, 320);
    ctx.font = '20px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press P or click to keep running', FIELD.width / 2, 372);
  }

  function overScreen(state, best) {
    panel(290, 150, 700, 420);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 56px ' + FONT;
    ctx.fillText('CAUGHT!', FIELD.width / 2, 240);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '26px ' + FONT;
    ctx.fillText('The farmer got you — Thanksgiving dinner it is.', FIELD.width / 2, 292);
    ctx.font = '22px ' + FONT;
    ctx.fillText(`Score ${Math.floor(state.score)}   Best ${Math.floor(best)}`, FIELD.width / 2, 340);
    ctx.fillText(`You ran ${Math.floor(state.bestDistance)} m through ${state.stage.name}.`, FIELD.width / 2, 376);
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillText('Press SPACE or click to try again', FIELD.width / 2, 440);
  }

  function escapedScreen(state, best) {
    panel(240, 120, 800, 480);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gate;
    ctx.font = 'bold 56px ' + FONT;
    ctx.fillText('ESCAPED!', FIELD.width / 2, 210);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '26px ' + FONT;
    ctx.fillText('Past the oven, past the carving knife — the forest is yours.', FIELD.width / 2, 262);
    ctx.font = '22px ' + FONT;
    ctx.fillText(`Score ${Math.floor(state.score)}   Best ${Math.floor(best)}`, FIELD.width / 2, 312);
    ctx.fillText('The turkey lives to gobble another day.', FIELD.width / 2, 348);
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillText('Press SPACE or click to run again', FIELD.width / 2, 420);
  }

  function draw(worldObj, screen, best, muted) {
    fit();
    const state = worldObj.state;
    const t = worldObj.turkey.state;
    const f = worldObj.farmer.state;
    const stage = state.stage;
    const time = state.time;
    // The camera keeps the turkey a third of the way across the screen.
    const camX = Math.max(0, t.x - FIELD.width * 0.32);
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    sky(stage, time);
    distantFarm(camX);
    ground(stage, camX);

    ctx.save();
    ctx.translate(-camX, 0);
    // Gaps first (holes in the ground), then everything standing on it.
    for (const item of state.level.items) {
      if (item.kind === KIND_GAP) {
        ctx.fillStyle = '#1a120c';
        ctx.fillRect(item.x, FIELD.groundY, item.width, FIELD.height - FIELD.groundY);
      }
    }
    for (const item of state.level.items) {
      const sx = item.x;
      if (sx < camX - 200 || sx > camX + FIELD.width + 200) continue;
      if (item.kind === KIND_HAY) drawHay(sx);
      else if (item.kind === KIND_CORN && !item.taken) drawCorn(sx, item.y, time);
      else if (item.kind === KIND_FEATHER && !item.taken) drawFeather(sx, item.y, time);
      else if (item.kind === KIND_PIE && !item.taken) drawPie(sx, item.y);
      else if (item.kind === KIND_PUMPKIN) drawPumpkin(sx, FIELD.groundY, item.roll);
      else if (item.kind === KIND_OVEN) drawOven(sx, item.width);
      else if (item.kind === KIND_GATE) drawGate(sx);
      else if (item.kind === KIND_KNIFE_THROWN && item.active) drawKnife(sx, item.y, 0);
      else if (item.kind === KIND_KNIFE_SWING) {
        const swing = Math.sin(time * 2.4 + item.phase) * 70;
        ctx.strokeStyle = '#8a6d3b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx, item.y - 40);
        ctx.lineTo(sx + swing, item.y + 60);
        ctx.stroke();
        drawKnife(sx + swing, item.y + 60, Math.sin(time * 2.4 + item.phase) * 0.9);
      }
    }
    // The farmer, then the turkey (in front). A hidden turkey is drawn
    // crouched behind its hay bale instead of in the open. (The context is
    // already translated by -camX, so positions here are track coordinates.)
    drawFarmer(f.x, FIELD.groundY, f.mood, f.walkPhase, time);
    if (t.hidden) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      drawTurkey(t.x, FIELD.groundY, 'hide', t.runPhase, false, time);
      ctx.restore();
    } else {
      drawTurkey(t.x, FIELD.groundY - t.y, t.pose, t.runPhase, t.invulnerableLeft > 0, time);
    }
    ctx.restore();

    // "SPOTTED!" flashes when the farmer first sees the turkey.
    if (state.lastEvent === 'spotted' && time - (state.spottedAt ?? 0) < 1.2) {
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.danger;
      ctx.font = 'bold 40px ' + FONT;
      ctx.fillText('SPOTTED! RUN!', FIELD.width / 2, 150);
    }

    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      hud({ ...state, farmerGap: t.x - f.x }, best, muted);
    }
    if (screen === SCREEN_TITLE) titleScreen(state, best);
    else if (screen === SCREEN_PAUSED) pausedScreen();
    else if (screen === SCREEN_OVER) overScreen(state, best);
    else if (screen === SCREEN_ESCAPED) escapedScreen(state, best);
  }

  return { draw, fit };
}
