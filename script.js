/**
 * SUITE RUSH! — Boutique Hotel Housekeeping Arcade & MIS Simulation
 * Handles synthesized audio, 4 interactive mini-games, and live PMS cart telemetry.
 */

// ==========================================
// 1. SYNTHESIZED ARCADE AUDIO ENGINE (Tone.js)
// ==========================================
const SoundFX = {
  enabled: true,
  initialized: false,
  synth: null,
  membrane: null,

  async init() {
    if (this.initialized) return;
    try {
      await Tone.start();
      this.synth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.01, decay: 0.15, sustain: 0.05, release: 0.2 }
      }).toDestination();
      this.synth.volume.value = -8;

      this.membrane = new Tone.MembraneSynth().toDestination();
      this.membrane.volume.value = -6;
      this.initialized = true;
    } catch (e) {
      console.warn('Audio init deferred:', e);
    }
  },

  play(type) {
    if (!this.enabled) return;
    this.init();
    if (!this.initialized) return;

    const now = Tone.now();
    switch (type) {
      case 'swish':
        this.synth.triggerAttackRelease(['C5', 'E5', 'G5', 'B5'], '16n', now);
        break;
      case 'miss':
        this.membrane.triggerAttackRelease('G2', '8n', now);
        break;
      case 'snap':
        this.synth.triggerAttackRelease(['G4', 'D5'], '32n', now);
        break;
      case 'bounce':
        this.membrane.triggerAttackRelease('C3', '16n', now);
        this.synth.triggerAttackRelease('E5', '16n', now + 0.05);
        break;
      case 'fold':
        this.synth.triggerAttackRelease('A4', '32n', now);
        break;
      case 'mint':
        this.synth.triggerAttackRelease(['E5', 'B5'], '16n', now);
        break;
      case 'dust':
        this.synth.triggerAttackRelease('C6', '32n', now);
        break;
      case 'roomComplete':
        this.synth.triggerAttackRelease('C5', '16n', now);
        this.synth.triggerAttackRelease('E5', '16n', now + 0.09);
        this.synth.triggerAttackRelease('G5', '16n', now + 0.18);
        this.synth.triggerAttackRelease('C6', '8n', now + 0.27);
        break;
    }
  }
};

// ==========================================
// 2. GAME STATE & INITIAL DATA
// ==========================================
function createInitialRooms() {
  return [
    {
      id: 301,
      name: 'Penthouse King Suite',
      vip: true,
      tip: 130,
      startTime: Date.now(),
      elapsedSec: 0,
      chores: { hoop: false, bed: false, towel: false, vacuum: false },
      completed: false
    },
    {
      id: 204,
      name: 'Oceanview Junior Suite',
      vip: false,
      tip: 95,
      startTime: null,
      elapsedSec: 0,
      chores: { hoop: false, bed: false, towel: false, vacuum: false },
      completed: false
    },
    {
      id: 208,
      name: 'Deluxe Double Queen',
      vip: false,
      tip: 90,
      startTime: null,
      elapsedSec: 0,
      chores: { hoop: false, bed: false, towel: false, vacuum: false },
      completed: false
    },
    {
      id: 105,
      name: 'Garden Patio King',
      vip: true,
      tip: 120,
      startTime: null,
      elapsedSec: 0,
      chores: { hoop: false, bed: false, towel: false, vacuum: false },
      completed: false
    }
  ];
}

const state = {
  rooms: createInitialRooms(),
  activeRoomId: 301,
  activeStation: 'hoop',
  shiftSecondsLeft: 180,
  tips: 0,
  streak: 0,
  shotsTaken: 0,
  shotsMade: 0,
  restockPenalty: 0,
  inventory: {
    linens: 6,
    maxLinens: 6,
    towels: 8,
    maxTowels: 8,
    mints: 6,
    maxMints: 6
  },
  activeAnimFrame: null,
  shiftInterval: null
};

const STATIONS = [
  { id: 'hoop', icon: '🏀', label: 'Laundry Hoop Shoot', desc: 'Tap/click where you want to aim & sink 3 dirty towel balls!' },
  { id: 'bed', icon: '🛏️', label: 'Hospital Corner Drag & Pillow Flick', desc: 'Drag all 4 corners to the mattress edges, then drag 2 pillows!' },
  { id: 'towel', icon: '🦢', label: 'Gesture Towel Swan & Turndown SOP', desc: 'Swipe along the fold guides to sculpt a swan & place the VIP mint!' },
  { id: 'vacuum', icon: '🤖', label: 'Roomba Vacuum Slalom', desc: 'Steer the Roomba (Arrows/WASD or Drag) to clear dust & avoid luggage!' }
];

// ==========================================
// 3. UI & TELEMETRY HELPERS
// ==========================================
function getActiveRoom() {
  return state.rooms.find(r => r.id === state.activeRoomId);
}

function addLog(message, highlight = false) {
  const log = document.getElementById('telemetry-log');
  const item = document.createElement('div');
  item.className = `p-2 rounded-lg border text-xs ${
    highlight
      ? 'bg-amber-500/15 border-amber-400/40 text-amber-200 font-medium'
      : 'bg-stone-900/70 border-stone-800 text-stone-300'
  }`;
  item.textContent = message;
  log.prepend(item);
  if (log.children.length > 18) {
    log.removeChild(log.lastChild);
  }
}

function spawnFloatingScore(text, colorClass = 'text-amber-300') {
  const stage = document.getElementById('game-stage');
  if (!stage) return;
  const el = document.createElement('div');
  el.className = `floating-score hotel-font font-bold text-xl drop-shadow-md ${colorClass}`;
  el.style.left = `${35 + Math.random() * 30}%`;
  el.style.top = `${35 + Math.random() * 20}%`;
  el.textContent = text;
  stage.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

function awardTip(baseAmount, reason) {
  const multiplier = state.streak >= 3 ? 2 : 1;
  const earned = baseAmount * multiplier;
  state.tips += earned;
  spawnFloatingScore(`+$${earned}${multiplier > 1 ? ' 🔥' : ''}`, 'text-emerald-300');
  addLog(`💵 +$${earned} (${reason})`, multiplier > 1);
  updateHUD();
}

function incrementStreak() {
  state.streak++;
  updateHUD();
}

function resetStreak() {
  if (state.streak > 0) {
    state.streak = 0;
    updateHUD();
  }
}

function updateHUD() {
  document.getElementById('hud-tips').textContent = `$${state.tips}`;
  document.getElementById('hud-streak').textContent = `${state.streak}x`;

  const feverBadge = document.getElementById('fever-badge');
  const arena = document.getElementById('arena-container');
  if (state.streak >= 3) {
    feverBadge.classList.remove('hidden');
    arena.classList.add('fever-glow');
  } else {
    feverBadge.classList.add('hidden');
    arena.classList.remove('fever-glow');
  }

  const completedRooms = state.rooms.filter(r => r.completed);
  document.getElementById('rooms-done-badge').textContent = `${completedRooms.length} / ${state.rooms.length} Ready`;

  if (completedRooms.length > 0) {
    const avg = Math.round(completedRooms.reduce((acc, r) => acc + r.elapsedSec, 0) / completedRooms.length);
    document.getElementById('mis-avg-time').textContent = `${avg}s`;
  } else {
    document.getElementById('mis-avg-time').textContent = '--s';
  }

  const acc = state.shotsTaken > 0 ? Math.round((state.shotsMade / state.shotsTaken) * 100) : 100;
  document.getElementById('mis-accuracy').textContent = `${acc}%`;

  const eff = Math.min(100, Math.max(65, Math.round(75 + state.streak * 4 + (acc - 70) * 0.3)));
  document.getElementById('mis-efficiency').textContent = `${eff}%`;

  const cpor = (14.2 + state.restockPenalty * 1.25 - completedRooms.length * 0.45).toFixed(2);
  document.getElementById('mis-cpor').textContent = `$${Math.max(9.5, cpor)}`;

  const { linens, maxLinens, towels, maxTowels, mints, maxMints } = state.inventory;
  document.getElementById('inv-linens-text').textContent = `${linens} / ${maxLinens}`;
  document.getElementById('inv-linens-bar').style.width = `${(linens / maxLinens) * 100}%`;

  document.getElementById('inv-towels-text').textContent = `${towels} / ${maxTowels}`;
  document.getElementById('inv-towels-bar').style.width = `${(towels / maxTowels) * 100}%`;

  document.getElementById('inv-mints-text').textContent = `${mints} / ${maxMints}`;
  document.getElementById('inv-mints-bar').style.width = `${(mints / maxMints) * 100}%`;
}

function renderSidebar() {
  const roomList = document.getElementById('room-list');
  roomList.innerHTML = '';

  state.rooms.forEach(room => {
    const isActive = room.id === state.activeRoomId;
    const doneCount = Object.values(room.chores).filter(Boolean).length;

    const btn = document.createElement('button');
    btn.className = `pop-btn w-full text-left p-3 rounded-xl border transition flex items-center justify-between ${
      room.completed
        ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
        : isActive
          ? 'bg-amber-500/20 border-amber-400 text-white shadow-md'
          : 'bg-stone-900/75 border-stone-700/80 text-stone-300 hover:border-stone-500'
    }`;

    btn.innerHTML = `
      <div>
        <div class="flex items-center gap-1.5">
          <span class="font-bold text-xs px-1.5 py-0.5 rounded bg-stone-950/70 text-amber-300">#${room.id}</span>
          <span class="font-semibold text-sm truncate max-w-[135px]">${room.name}</span>
        </div>
        <div class="text-[11px] mt-1 flex items-center gap-2 text-stone-400">
          <span>${room.vip ? '👑 VIP' : 'Standard'}</span>
          <span>•</span>
          <span>${room.completed ? '✅ Ready' : `${doneCount}/4 Tasks`}</span>
        </div>
      </div>
      <div class="text-lg">
        ${room.completed ? '🌟' : isActive ? '👉' : '🚪'}
      </div>
    `;

    btn.onclick = () => selectRoom(room.id);
    roomList.appendChild(btn);
  });

  const activeRoom = getActiveRoom();
  const choreContainer = document.getElementById('chore-buttons');
  choreContainer.innerHTML = '';

  STATIONS.forEach(st => {
    const done = activeRoom.chores[st.id];
    const isCurrent = state.activeStation === st.id;

    const btn = document.createElement('button');
    btn.className = `pop-btn w-full p-2.5 rounded-xl border text-left flex items-center justify-between ${
      done
        ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
        : isCurrent
          ? 'bg-amber-500/25 border-amber-400 text-white'
          : 'bg-stone-900/80 border-stone-700 text-stone-300 hover:border-stone-500'
    }`;

    btn.innerHTML = `
      <div class="flex items-center gap-2.5">
        <span class="text-xl">${st.icon}</span>
        <div>
          <div class="text-xs font-bold">${st.label}</div>
          <div class="text-[10px] text-stone-400">${done ? 'Completed!' : 'Click to play'}</div>
        </div>
      </div>
      <span class="text-sm font-bold">${done ? '✅' : isCurrent ? '🎮' : '▶'}</span>
    `;

    btn.onclick = () => {
      state.activeStation = st.id;
      renderAll();
    };
    choreContainer.appendChild(btn);
  });

  const allDone = Object.values(activeRoom.chores).every(Boolean);
  const inspectBtn = document.getElementById('inspect-room-btn');
  if (activeRoom.completed) {
    inspectBtn.disabled = true;
    inspectBtn.className = 'w-full py-3 px-4 rounded-xl font-bold hotel-font text-base bg-emerald-900/60 text-emerald-300 border border-emerald-500/40 cursor-default';
    inspectBtn.textContent = '✨ Suite Ready for Check-In!';
  } else if (allDone) {
    inspectBtn.disabled = false;
    inspectBtn.className = 'pop-btn w-full py-3 px-4 rounded-xl font-bold hotel-font text-base bg-gradient-to-r from-emerald-400 to-teal-500 text-stone-950 shadow-lg cursor-pointer animate-pulse';
    inspectBtn.textContent = `🛎️ Ring Bell: Complete Suite #${activeRoom.id}!`;
  } else {
    const rem = 4 - Object.values(activeRoom.chores).filter(Boolean).length;
    inspectBtn.disabled = true;
    inspectBtn.className = 'w-full py-3 px-4 rounded-xl font-bold hotel-font text-sm bg-stone-800 text-stone-400 border border-stone-700 cursor-not-allowed';
    inspectBtn.textContent = `🔒 ${rem} Station${rem > 1 ? 's' : ''} Remaining`;
  }

  document.getElementById('active-room-number').textContent = `SUITE ${activeRoom.id}`;
  document.getElementById('active-room-name').textContent = activeRoom.name;
  const vipTag = document.getElementById('active-room-vip');
  if (activeRoom.vip) {
    vipTag.classList.remove('hidden');
  } else {
    vipTag.classList.add('hidden');
  }

  const stObj = STATIONS.find(s => s.id === state.activeStation);
  document.getElementById('active-station-subtitle').textContent = stObj ? stObj.desc : '';
}

function selectRoom(roomId) {
  state.activeRoomId = roomId;
  const room = getActiveRoom();
  if (!room.startTime && !room.completed) {
    room.startTime = Date.now();
  }
  const nextStation = STATIONS.find(s => !room.chores[s.id]);
  state.activeStation = nextStation ? nextStation.id : 'hoop';
  renderAll();
}

function completeStation(stationId) {
  const room = getActiveRoom();
  if (room.chores[stationId]) return;

  room.chores[stationId] = true;
  incrementStreak();
  awardTip(25, `${stationId.toUpperCase()} cleared`);

  const next = STATIONS.find(s => !room.chores[s.id]);
  if (next) {
    setTimeout(() => {
      state.activeStation = next.id;
      renderAll();
    }, 650);
  } else {
    renderAll();
  }
}

// ==========================================
// 4. MINI-GAME 1: LAUNDRY HOOP SHOOT
// ==========================================
function mountHoopGame(stage, room) {
  let made = room.chores.hoop ? 3 : 0;
  const goal = 3;

  stage.innerHTML = `
    <div class="flex items-center justify-between mb-2">
      <div class="flex items-center gap-2">
        <span class="text-xl">🏀</span>
        <h3 class="hotel-font text-lg font-bold text-amber-200">Laundry Hoop Shoot</h3>
      </div>
      <div class="px-3 py-1 rounded-full bg-stone-900 border border-amber-400/40 text-xs font-bold text-amber-300">
        Baskets: <span id="hoop-score">${made}</span> / ${goal}
      </div>
    </div>
    <div class="relative flex-1 rounded-2xl overflow-hidden hoop-court flex flex-col">
      <canvas id="hoop-canvas" class="w-full h-full flex-1 block cursor-crosshair"></canvas>
      <div class="p-2.5 bg-stone-950/85 border-t border-amber-500/20 flex items-center justify-between gap-3">
        <span class="text-xs text-stone-300">💡 <strong>MIS Tip:</strong> Separating soiled linens at pickup cuts laundry sorting labor by 22%. Tap/click ahead of the moving hoop to lead your shot!</span>
      </div>
    </div>
  `;

  const canvas = document.getElementById('hoop-canvas');
  const ctx = canvas.getContext('2d');

  function syncCanvasSize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.round(rect.width) || 500;
    const h = Math.round(rect.height) || 320;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }
  syncCanvasSize();

  let hoopX = canvas.width * 0.5;
  let hoopDir = 1;
  const hoopSpeed = room.vip ? 1.8 : 1.25;
  let ball = null;
  let aimX = canvas.width * 0.5;

  function updateAim(clientX) {
    const rect = canvas.getBoundingClientRect();
    aimX = Math.max(50, Math.min(canvas.width - 50, clientX - rect.left));
  }

  canvas.addEventListener('mousemove', e => updateAim(e.clientX));
  canvas.addEventListener('touchmove', e => {
    if (e.touches[0]) updateAim(e.touches[0].clientX);
  }, { passive: true });

  function launchBall(e) {
    if (ball || made >= goal) return;
    syncCanvasSize();
    if (e && e.clientX !== undefined) updateAim(e.clientX);
    if (e && e.touches && e.touches[0]) updateAim(e.touches[0].clientX);

    state.shotsTaken++;
    const startX = canvas.width * 0.5;
    const startY = canvas.height - 28;
    const hoopY = Math.round(canvas.height * 0.28);
    const rimY = hoopY + 6;

    // Parametric arc flight: guarantees the ball arcs high above the backboard
    // and arrives cleanly at (targetX, rimY) on frame 36 regardless of screen size.
    ball = {
      t: 0,
      duration: 36,
      startX,
      startY,
      targetX: aimX,
      targetY: rimY,
      arcHeight: Math.max(110, (startY - rimY) * 0.72),
      x: startX,
      y: startY,
      spin: 0,
      scored: false,
      dropping: false
    };
  }

  canvas.addEventListener('click', launchBall);
  canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    launchBall(e);
  }, { passive: false });

  function loop() {
    if (state.activeStation !== 'hoop' || state.activeRoomId !== room.id) return;
    syncCanvasSize();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    hoopX += hoopDir * hoopSpeed;
    if (hoopX > canvas.width - 75) hoopDir = -1;
    if (hoopX < 75) hoopDir = 1;

    const hoopY = Math.round(canvas.height * 0.28);
    const rimY = hoopY + 6;

    if (!ball && made < goal) {
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(canvas.width * 0.5, canvas.height - 28);
      ctx.quadraticCurveTo((canvas.width * 0.5 + aimX) * 0.5, Math.max(12, rimY - 85), aimX, rimY);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(aimX, rimY, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Backboard
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(hoopX - 44, hoopY - 46, 88, 52, 8);
    ctx.fill();
    ctx.stroke();
    ctx.strokeRect(hoopX - 16, hoopY - 26, 32, 24);

    // Rolling Laundry Hamper
    ctx.fillStyle = '#44403c';
    ctx.beginPath();
    ctx.roundRect(hoopX - 36, hoopY + 22, 72, 56, 10);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 10px Inter';
    ctx.textAlign = 'center';
    ctx.fillText('LAUNDRY', hoopX, hoopY + 52);

    // Back Rim
    ctx.strokeStyle = '#c2410c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hoopX - 34, rimY);
    ctx.lineTo(hoopX + 34, rimY);
    ctx.stroke();

    if (ball) {
      ball.spin += 0.18;

      if (!ball.dropping) {
        ball.t++;
        const p = Math.min(1, ball.t / ball.duration);
        ball.x = ball.startX + (ball.targetX - ball.startX) * p;
        const linearY = ball.startY + (ball.targetY - ball.startY) * p;
        // Parabolic lift peaking at p = 0.5 so the ball always arcs above the hoop
        const lift = 4 * ball.arcHeight * p * (1 - p);
        ball.y = linearY - lift;

        if (p >= 1) {
          ball.dropping = true;
          if (Math.abs(ball.x - hoopX) <= 46) {
            ball.scored = true;
            ball.x = hoopX;
            made++;
            state.shotsMade++;
            SoundFX.play('swish');
            document.getElementById('hoop-score').textContent = made;
            spawnFloatingScore('SWISH! +$15', 'text-amber-300');
            state.tips += 15;
            updateHUD();
          } else {
            SoundFX.play('miss');
            resetStreak();
            spawnFloatingScore('Missed Hamper!', 'text-rose-400');
          }
        }
      } else {
        // Drop straight down into the hamper if scored, or fall past if missed
        ball.y += 6.5;
        if (ball.scored) {
          ball.x = hoopX;
        }
        if (ball.y > hoopY + 56) {
          const finishedGoal = ball.scored && made >= goal;
          ball = null;
          if (finishedGoal) {
            completeStation('hoop');
          }
        }
      }
    }

    const drawX = ball ? ball.x : canvas.width * 0.5;
    const drawY = ball ? ball.y : canvas.height - 28;

    ctx.save();
    ctx.translate(drawX, drawY);
    if (ball) ctx.rotate(ball.spin);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(-9, -4);
    ctx.lineTo(9, -4);
    ctx.moveTo(-9, 4);
    ctx.lineTo(9, 4);
    ctx.stroke();
    ctx.restore();

    // Front Rim
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(hoopX - 34, rimY);
    ctx.lineTo(hoopX + 34, rimY);
    ctx.stroke();

    state.activeAnimFrame = requestAnimationFrame(loop);
  }
  loop();
}

// ==========================================
// 5. MINI-GAME 2: DRAG HOSPITAL CORNERS & PILLOWS
// ==========================================
function mountBedGame(stage, room) {
  let corners = room.chores.bed ? [true, true, true, true] : [false, false, false, false];
  let pillowsPlaced = room.chores.bed ? 2 : 0;

  stage.innerHTML = `
    <div class="flex items-center justify-between mb-2">
      <div class="flex items-center gap-2">
        <span class="text-xl">🛏️</span>
        <h3 class="hotel-font text-lg font-bold text-amber-200">Hospital Corners & Pillow Drag</h3>
      </div>
      <span id="bed-status-badge" class="px-3 py-1 rounded-full bg-stone-900 border border-sky-400/40 text-xs font-bold text-sky-300">
        ${room.chores.bed ? '5-Star Bed Ready!' : 'Drag Gold Handles to Corners'}
      </span>
    </div>

    <div class="relative flex-1 rounded-2xl overflow-hidden bg-stone-900/70 border border-stone-700/70 flex flex-col">
      <canvas id="bed-canvas" class="w-full h-full flex-1 block touch-none cursor-grab"></canvas>
      <div class="p-2.5 bg-stone-950/85 border-t border-sky-500/20 text-xs text-stone-300">
        📚 <strong>Hospitality SOP:</strong> 45° tucked <em>Hospital Corners</em> prevent sheets from coming untucked and reduce re-make inspection failures by 40%.
      </div>
    </div>
  `;

  const canvas = document.getElementById('bed-canvas');
  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width || 500;
  canvas.height = rect.height || 310;

  const bedW = Math.min(300, canvas.width * 0.68);
  const bedH = Math.min(195, canvas.height * 0.64);
  const bedX = (canvas.width - bedW) * 0.5;
  const bedY = (canvas.height - bedH) * 0.5 + 10;

  const targets = [
    { x: bedX + 12, y: bedY + 18 },
    { x: bedX + bedW - 12, y: bedY + 18 },
    { x: bedX + 12, y: bedY + bedH - 12 },
    { x: bedX + bedW - 12, y: bedY + bedH - 12 }
  ];

  const handles = [
    { x: bedX + bedW * 0.34, y: bedY + bedH * 0.36 },
    { x: bedX + bedW * 0.66, y: bedY + bedH * 0.36 },
    { x: bedX + bedW * 0.34, y: bedY + bedH * 0.66 },
    { x: bedX + bedW * 0.66, y: bedY + bedH * 0.66 }
  ];

  const pillows = [
    { x: canvas.width * 0.32, y: canvas.height - 28, tx: bedX + bedW * 0.32, ty: bedY + 26, placed: pillowsPlaced >= 1 },
    { x: canvas.width * 0.68, y: canvas.height - 28, tx: bedX + bedW * 0.68, ty: bedY + 26, placed: pillowsPlaced >= 2 }
  ];

  let draggingCorner = -1;
  let draggingPillow = -1;

  function getPointer(e) {
    const r = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - r.left, y: clientY - r.top };
  }

  function onDown(e) {
    if (room.chores.bed) return;
    const p = getPointer(e);

    if (!corners.every(Boolean)) {
      handles.forEach((h, idx) => {
        if (!corners[idx] && Math.hypot(p.x - h.x, p.y - h.y) < 26) {
          draggingCorner = idx;
        }
      });
    } else {
      pillows.forEach((pil, idx) => {
        if (!pil.placed && Math.hypot(p.x - pil.x, p.y - pil.y) < 34) {
          draggingPillow = idx;
        }
      });
    }
  }

  function onMove(e) {
    if (draggingCorner === -1 && draggingPillow === -1) return;
    e.preventDefault();
    const p = getPointer(e);

    if (draggingCorner !== -1) {
      handles[draggingCorner].x = p.x;
      handles[draggingCorner].y = p.y;
      const t = targets[draggingCorner];
      if (Math.hypot(p.x - t.x, p.y - t.y) < 26) {
        corners[draggingCorner] = true;
        handles[draggingCorner].x = t.x;
        handles[draggingCorner].y = t.y;
        draggingCorner = -1;
        SoundFX.play('snap');
        spawnFloatingScore('45° Corner Tucked!', 'text-sky-300');

        if (corners.every(Boolean)) {
          if (state.inventory.linens > 0) state.inventory.linens--;
          updateHUD();
          document.getElementById('bed-status-badge').textContent = 'Step 2: Drag Pillows to Headboard!';
        }
      }
    } else if (draggingPillow !== -1) {
      const pil = pillows[draggingPillow];
      pil.x = p.x;
      pil.y = p.y;
      if (Math.hypot(p.x - pil.tx, p.y - pil.ty) < 36) {
        pil.placed = true;
        pil.x = pil.tx;
        pil.y = pil.ty;
        draggingPillow = -1;
        pillowsPlaced++;
        SoundFX.play('bounce');
        spawnFloatingScore('Fluffy Pillow Set!', 'text-emerald-300');
        if (pillowsPlaced >= 2) {
          completeStation('bed');
        }
      }
    }
  }

  function onUp() {
    draggingCorner = -1;
    draggingPillow = -1;
  }

  canvas.addEventListener('mousedown', onDown);
  canvas.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  canvas.addEventListener('touchstart', onDown, { passive: false });
  canvas.addEventListener('touchmove', onMove, { passive: false });
  window.addEventListener('touchend', onUp);

  function loop() {
    if (state.activeStation !== 'bed' || state.activeRoomId !== room.id) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Headboard
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(bedX - 8, bedY - 22, bedW + 16, 26, [12, 12, 0, 0]);
    ctx.fill();
    ctx.stroke();

    // Mattress Base
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.roundRect(bedX, bedY, bedW, bedH, 12);
    ctx.fill();

    // Stretched Sheet
    const pts = corners.map((done, i) => (done ? targets[i] : handles[i]));
    ctx.fillStyle = corners.every(Boolean) ? '#f8fafc' : '#e2e8f0';
    ctx.strokeStyle = corners.every(Boolean) ? '#38bdf8' : '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    targets.forEach((t, i) => {
      if (!corners[i]) {
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(handles[i].x, handles[i].y);
        ctx.lineTo(t.x, t.y);
        ctx.stroke();
        ctx.restore();

        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(t.x, t.y, 13, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(handles[i].x, handles[i].y, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1c1917';
        ctx.font = 'bold 10px Inter';
        ctx.textAlign = 'center';
        ctx.fillText('PULL', handles[i].x, handles[i].y + 3);
      } else {
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(t.x, t.y, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    if (corners.every(Boolean)) {
      pillows.forEach(pil => {
        ctx.strokeStyle = pil.placed ? '#38bdf8' : 'rgba(56, 189, 248, 0.55)';
        ctx.setLineDash(pil.placed ? [] : [5, 5]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(pil.tx - 34, pil.ty - 16, 68, 32, 8);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(pil.x - 32, pil.y - 15, 64, 30, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#0369a1';
        ctx.font = 'bold 10px Inter';
        ctx.textAlign = 'center';
        ctx.fillText(pil.placed ? '✨ SET' : 'DRAG ME', pil.x, pil.y + 4);
      });
    }

    state.activeAnimFrame = requestAnimationFrame(loop);
  }
  loop();
}

// ==========================================
// 6. MINI-GAME 3: GESTURE TOWEL SWAN & VIP TURNDOWN
// ==========================================
function mountTowelGame(stage, room) {
  let step = room.chores.towel ? 4 : 0;
  const steps = [
    { guide: 'Swipe RIGHT → to roll the left wing', dir: 'right' },
    { guide: 'Swipe LEFT ← to roll the right wing', dir: 'left' },
    { guide: 'Swipe UP ↑ to curve the swan neck', dir: 'up' },
    { guide: 'Tap the Swan to place the VIP Mint!', dir: 'tap' }
  ];

  stage.innerHTML = `
    <div class="flex items-center justify-between mb-2">
      <div class="flex items-center gap-2">
        <span class="text-xl">🦢</span>
        <h3 class="hotel-font text-lg font-bold text-amber-200">Origami Towel Swan & VIP Turndown</h3>
      </div>
      <span id="towel-step-badge" class="px-3 py-1 rounded-full bg-stone-900 border border-amber-400/40 text-xs font-bold text-amber-300">
        Step ${Math.min(step + 1, 4)} / 4
      </span>
    </div>

    <div class="relative flex-1 rounded-2xl overflow-hidden bg-stone-900/70 border border-stone-700/70 flex flex-col">
      <canvas id="towel-canvas" class="w-full h-full flex-1 block touch-none cursor-pointer"></canvas>
      <div class="p-2.5 bg-stone-950/85 border-t border-amber-500/20 text-xs text-stone-300">
        📊 <strong>PMS & Guest Experience Tip:</strong> Signature turndown amenities boost Net Promoter Score (NPS) by +18 pts while tracking amenity par-levels automatically.
      </div>
    </div>
  `;

  const canvas = document.getElementById('towel-canvas');
  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width || 500;
  canvas.height = rect.height || 310;

  let startPt = null;
  let curPt = null;

  function getPt(e) {
    const r = canvas.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: cx - r.left, y: cy - r.top };
  }

  function advanceStep() {
    step++;
    document.getElementById('towel-step-badge').textContent = `Step ${Math.min(step + 1, 4)} / 4`;
    if (step < 4) {
      SoundFX.play('fold');
      spawnFloatingScore('Crisp Origami Fold!', 'text-amber-300');
    } else {
      SoundFX.play('mint');
      if (state.inventory.towels > 0) state.inventory.towels--;
      if (state.inventory.mints > 0) state.inventory.mints--;
      updateHUD();
      completeStation('towel');
    }
  }

  canvas.addEventListener('mousedown', e => {
    if (step >= 4) return;
    startPt = getPt(e);
    curPt = startPt;
    if (steps[step].dir === 'tap') {
      advanceStep();
      startPt = null;
    }
  });

  canvas.addEventListener('mousemove', e => {
    if (startPt) curPt = getPt(e);
  });

  window.addEventListener('mouseup', () => {
    if (!startPt || !curPt || step >= 4) return;
    const dx = curPt.x - startPt.x;
    const dy = curPt.y - startPt.y;
    const req = steps[step].dir;
    if ((req === 'right' && dx > 45) || (req === 'left' && dx < -45) || (req === 'up' && dy < -40)) {
      advanceStep();
    }
    startPt = null;
    curPt = null;
  });

  canvas.addEventListener('touchstart', e => {
    if (step >= 4) return;
    e.preventDefault();
    startPt = getPt(e);
    curPt = startPt;
    if (steps[step].dir === 'tap') {
      advanceStep();
      startPt = null;
    }
  }, { passive: false });

  canvas.addEventListener('touchmove', e => {
    if (startPt) curPt = getPt(e);
  }, { passive: true });

  canvas.addEventListener('touchend', () => {
    if (!startPt || !curPt || step >= 4) return;
    const dx = curPt.x - startPt.x;
    const dy = curPt.y - startPt.y;
    const req = steps[step].dir;
    if ((req === 'right' && dx > 35) || (req === 'left' && dx < -35) || (req === 'up' && dy < -35)) {
      advanceStep();
    }
    startPt = null;
    curPt = null;
  });

  function loop() {
    if (state.activeStation !== 'towel' || state.activeRoomId !== room.id) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const cx = canvas.width * 0.5;
    const cy = canvas.height * 0.48;

    ctx.save();
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;

    if (step === 0) {
      ctx.beginPath();
      ctx.roundRect(cx - 85, cy - 65, 170, 130, 12);
      ctx.fill();
      ctx.stroke();
    } else if (step === 1) {
      ctx.beginPath();
      ctx.roundRect(cx - 55, cy - 65, 140, 130, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.ellipse(cx - 55, cy, 18, 65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (step === 2) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 75);
      ctx.lineTo(cx + 65, cy + 60);
      ctx.lineTo(cx - 65, cy + 60);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.font = '92px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(step >= 4 ? '🦢🍫' : '🦢', cx, cy);
    }
    ctx.restore();

    if (step < 4) {
      const req = steps[step].dir;
      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.fillStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.font = 'bold 14px Inter';
      ctx.textAlign = 'center';
      ctx.fillText(steps[step].guide, cx, canvas.height - 24);

      if (req === 'right') {
        ctx.beginPath();
        ctx.moveTo(cx - 60, cy);
        ctx.lineTo(cx + 60, cy);
        ctx.lineTo(cx + 46, cy - 12);
        ctx.moveTo(cx + 60, cy);
        ctx.lineTo(cx + 46, cy + 12);
        ctx.stroke();
      } else if (req === 'left') {
        ctx.beginPath();
        ctx.moveTo(cx + 60, cy);
        ctx.lineTo(cx - 60, cy);
        ctx.lineTo(cx - 46, cy - 12);
        ctx.moveTo(cx - 60, cy);
        ctx.lineTo(cx - 46, cy + 12);
        ctx.stroke();
      } else if (req === 'up') {
        ctx.beginPath();
        ctx.moveTo(cx, cy + 55);
        ctx.lineTo(cx, cy - 55);
        ctx.lineTo(cx - 12, cy - 41);
        ctx.moveTo(cx, cy - 55);
        ctx.lineTo(cx + 12, cy - 41);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 16px Fredoka';
      ctx.textAlign = 'center';
      ctx.fillText('✨ 5-Star Swan & Chocolate Mint Complete!', cx, canvas.height - 24);
    }

    if (startPt && curPt) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(startPt.x, startPt.y);
      ctx.lineTo(curPt.x, curPt.y);
      ctx.stroke();
    }

    state.activeAnimFrame = requestAnimationFrame(loop);
  }
  loop();
}

// ==========================================
// 7. MINI-GAME 4: STEERABLE ROOMBA VACUUM SLALOM
// ==========================================
function mountVacuumGame(stage, room) {
  const totalItems = 7;
  let cleared = room.chores.vacuum ? totalItems : 0;

  stage.innerHTML = `
    <div class="flex items-center justify-between mb-2">
      <div class="flex items-center gap-2">
        <span class="text-xl">🤖</span>
        <h3 class="hotel-font text-lg font-bold text-amber-200">Roomba Turbo-Vacuum Slalom</h3>
      </div>
      <span class="px-3 py-1 rounded-full bg-stone-900 border border-emerald-400/40 text-xs font-bold text-emerald-300">
        Debris Cleared: <span id="vac-count">${cleared}</span> / ${totalItems}
      </span>
    </div>

    <div class="relative flex-1 rounded-2xl overflow-hidden bg-gradient-to-br from-[#2d211b] to-[#1b130f] border-2 border-amber-500/25 flex flex-col">
      <canvas id="vac-canvas" class="w-full h-full flex-1 block touch-none cursor-pointer"></canvas>
      <div class="p-2.5 bg-stone-950/85 border-t border-emerald-500/20 text-xs text-stone-300">
        🤖 <strong>IoT Smart Robotics Tip:</strong> Hold/Drag on the rug (or use Arrow Keys) to steer the Roomba around VIP luggage and collect dust & lost coins!
      </div>
    </div>
  `;

  const canvas = document.getElementById('vac-canvas');
  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width || 500;
  canvas.height = rect.height || 310;

  const bot = {
    x: 48,
    y: canvas.height * 0.5,
    r: 20,
    targetX: 48,
    targetY: canvas.height * 0.5,
    speed: 4.2,
    bumpCooldown: 0
  };

  const obstacles = [
    { x: canvas.width * 0.36, y: canvas.height * 0.25, w: 68, h: 42, label: '🧳 Luggage' },
    { x: canvas.width * 0.62, y: canvas.height * 0.62, w: 78, h: 44, label: '🛋️ Ottoman' }
  ];

  const debris = room.chores.vacuum
    ? []
    : [
        { x: canvas.width * 0.22, y: canvas.height * 0.24, type: 'dust', collected: false },
        { x: canvas.width * 0.24, y: canvas.height * 0.76, type: 'coin', collected: false },
        { x: canvas.width * 0.50, y: canvas.height * 0.50, type: 'dust', collected: false },
        { x: canvas.width * 0.55, y: canvas.height * 0.20, type: 'coin', collected: false },
        { x: canvas.width * 0.78, y: canvas.height * 0.26, type: 'dust', collected: false },
        { x: canvas.width * 0.84, y: canvas.height * 0.54, type: 'dust', collected: false },
        { x: canvas.width * 0.44, y: canvas.height * 0.80, type: 'dust', collected: false }
      ];

  const keys = {};
  window.addEventListener('keydown', e => (keys[e.key] = true));
  window.addEventListener('keyup', e => (keys[e.key] = false));

  let pointerActive = false;
  function setTargetFromPointer(e) {
    const r = canvas.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    bot.targetX = cx - r.left;
    bot.targetY = cy - r.top;
  }

  canvas.addEventListener('mousedown', e => {
    pointerActive = true;
    setTargetFromPointer(e);
  });
  canvas.addEventListener('mousemove', e => {
    if (pointerActive) setTargetFromPointer(e);
  });
  window.addEventListener('mouseup', () => (pointerActive = false));

  canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    pointerActive = true;
    setTargetFromPointer(e);
  }, { passive: false });
  canvas.addEventListener('touchmove', e => {
    if (pointerActive) setTargetFromPointer(e);
  }, { passive: true });
  canvas.addEventListener('touchend', () => (pointerActive = false));

  function loop() {
    if (state.activeStation !== 'vacuum' || state.activeRoomId !== room.id) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let vx = 0;
    let vy = 0;
    if (keys['ArrowUp'] || keys['w'] || keys['W']) vy -= 1;
    if (keys['ArrowDown'] || keys['s'] || keys['S']) vy += 1;
    if (keys['ArrowLeft'] || keys['a'] || keys['A']) vx -= 1;
    if (keys['ArrowRight'] || keys['d'] || keys['D']) vx += 1;

    if (vx !== 0 || vy !== 0) {
      const len = Math.hypot(vx, vy);
      bot.x += (vx / len) * bot.speed;
      bot.y += (vy / len) * bot.speed;
      bot.targetX = bot.x;
      bot.targetY = bot.y;
    } else {
      const dx = bot.targetX - bot.x;
      const dy = bot.targetY - bot.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 3) {
        bot.x += (dx / dist) * Math.min(bot.speed, dist);
        bot.y += (dy / dist) * Math.min(bot.speed, dist);
      }
    }

    bot.x = Math.max(bot.r, Math.min(canvas.width - bot.r, bot.x));
    bot.y = Math.max(bot.r, Math.min(canvas.height - bot.r, bot.y));
    if (bot.bumpCooldown > 0) bot.bumpCooldown--;

    // Persian Rug Border
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.22)';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);

    // Obstacles
    obstacles.forEach(obs => {
      ctx.fillStyle = '#451a03';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 11px Inter';
      ctx.textAlign = 'center';
      ctx.fillText(obs.label, obs.x + obs.w * 0.5, obs.y + obs.h * 0.5 + 4);

      const closestX = Math.max(obs.x, Math.min(bot.x, obs.x + obs.w));
      const closestY = Math.max(obs.y, Math.min(bot.y, obs.y + obs.h));
      const dist = Math.hypot(bot.x - closestX, bot.y - closestY);
      if (dist < bot.r) {
        const pushAngle = Math.atan2(bot.y - closestY, bot.x - closestX);
        bot.x = closestX + Math.cos(pushAngle) * (bot.r + 3);
        bot.y = closestY + Math.sin(pushAngle) * (bot.r + 3);
        bot.targetX = bot.x;
        bot.targetY = bot.y;
        if (bot.bumpCooldown === 0) {
          bot.bumpCooldown = 35;
          SoundFX.play('miss');
          spawnFloatingScore('Watch Luggage!', 'text-rose-400');
        }
      }
    });

    // Debris & Coins
    debris.forEach(item => {
      if (item.collected) return;
      ctx.font = '22px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.type === 'coin' ? '🪙' : '💨', item.x, item.y);

      if (Math.hypot(bot.x - item.x, bot.y - item.y) < bot.r + 14) {
        item.collected = true;
        cleared++;
        SoundFX.play('dust');
        document.getElementById('vac-count').textContent = cleared;
        if (item.type === 'coin') {
          state.tips += 10;
          spawnFloatingScore('Lost Coin! +$10', 'text-amber-300');
          updateHUD();
        } else {
          spawnFloatingScore('Zzzip!', 'text-sky-300');
        }
        if (cleared >= totalItems) {
          completeStation('vacuum');
        }
      }
    });

    // Smart Roomba
    ctx.save();
    ctx.translate(bot.x, bot.y);
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, bot.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(0, -6, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (room.chores.vacuum) {
      ctx.fillStyle = 'rgba(12, 10, 9, 0.65)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 18px Fredoka';
      ctx.textAlign = 'center';
      ctx.fillText('✨ Spotless Persian Rug! Station Complete', canvas.width * 0.5, canvas.height * 0.5);
    }

    state.activeAnimFrame = requestAnimationFrame(loop);
  }
  loop();
}

// ==========================================
// 8. STAGE ROUTER & SHIFT COMPLETION
// ==========================================
function renderStage() {
  if (state.activeAnimFrame) {
    cancelAnimationFrame(state.activeAnimFrame);
    state.activeAnimFrame = null;
  }

  const stage = document.getElementById('game-stage');
  const room = getActiveRoom();

  switch (state.activeStation) {
    case 'hoop':
      mountHoopGame(stage, room);
      break;
    case 'bed':
      mountBedGame(stage, room);
      break;
    case 'towel':
      mountTowelGame(stage, room);
      break;
    case 'vacuum':
      mountVacuumGame(stage, room);
      break;
  }
}

function renderAll() {
  updateHUD();
  renderSidebar();
  renderStage();
}

document.getElementById('inspect-room-btn').addEventListener('click', () => {
  const room = getActiveRoom();
  if (room.completed) return;

  room.completed = true;
  SoundFX.play('roomComplete');

  const speedBonus = room.elapsedSec <= 35 ? 35 : 15;
  const vipBonus = room.vip ? 40 : 0;
  const totalRoomPayout = room.tip + speedBonus + vipBonus;

  state.tips += totalRoomPayout;
  addLog(`🌟 Suite #${room.id} Ready! +$${totalRoomPayout} (incl. speed & VIP bonus)`, true);
  spawnFloatingScore(`SUITE READY! +$${totalRoomPayout}`, 'text-amber-300');

  const nextRoom = state.rooms.find(r => !r.completed);
  if (nextRoom) {
    selectRoom(nextRoom.id);
  } else {
    renderAll();
    setTimeout(() => showEndShiftModal('All 4 VIP Suites Ready!'), 750);
  }
});

document.getElementById('restock-cart-btn').addEventListener('click', () => {
  state.inventory.linens = state.inventory.maxLinens;
  state.inventory.towels = state.inventory.maxTowels;
  state.inventory.mints = state.inventory.maxMints;
  state.tips = Math.max(0, state.tips - 10);
  state.restockPenalty++;
  SoundFX.play('snap');
  addLog('🛒 Cart restocked (-$10 supply fee)');
  updateHUD();
});

document.getElementById('sound-toggle').addEventListener('click', () => {
  SoundFX.enabled = !SoundFX.enabled;
  document.getElementById('sound-icon').textContent = SoundFX.enabled ? '🔊' : '🔇';
  document.getElementById('sound-label').textContent = SoundFX.enabled ? 'SFX On' : 'Muted';
  if (SoundFX.enabled) SoundFX.play('fold');
});

function showEndShiftModal(headline) {
  clearInterval(state.shiftInterval);
  const modal = document.getElementById('shift-modal');
  const completed = state.rooms.filter(r => r.completed);
  const avgSpeed = completed.length
    ? Math.round(completed.reduce((a, r) => a + r.elapsedSec, 0) / completed.length)
    : 0;

  document.getElementById('modal-title').textContent = headline;
  document.getElementById('summary-rooms').textContent = `${completed.length} / ${state.rooms.length}`;
  document.getElementById('summary-tips').textContent = `$${state.tips}`;
  document.getElementById('summary-speed').textContent = `${avgSpeed}s`;
  document.getElementById('summary-grade').textContent =
    completed.length === 4 && state.tips >= 550 ? 'S-Rank Hospitality Pro' : completed.length >= 3 ? 'A-Rank Supervisor' : 'B-Rank Trainee';

  modal.classList.remove('hidden');
}

document.getElementById('copy-report-btn').addEventListener('click', () => {
  const completed = state.rooms.filter(r => r.completed).length;
  const reportText = [
    'SUITE RUSH! — Grand Royale PMS Shift Telemetry Report',
    `Suites Turned Over: ${completed}/4`,
    `Total Tips Earned: $${state.tips}`,
    `Hoop Shoot Accuracy: ${document.getElementById('mis-accuracy').textContent}`,
    `Average Room Turnover: ${document.getElementById('mis-avg-time').textContent}`,
    `CPOR Efficiency: ${document.getElementById('mis-cpor').textContent}`
  ].join('\n');

  const temp = document.createElement('textarea');
  temp.value = reportText;
  document.body.appendChild(temp);
  temp.select();
  document.execCommand('copy');
  document.body.removeChild(temp);

  document.getElementById('copy-confirm').classList.remove('hidden');
});

document.getElementById('play-again-btn').addEventListener('click', () => {
  document.getElementById('shift-modal').classList.add('hidden');
  document.getElementById('copy-confirm').classList.add('hidden');
  state.rooms = createInitialRooms();
  state.activeRoomId = 301;
  state.activeStation = 'hoop';
  state.shiftSecondsLeft = 180;
  state.tips = 0;
  state.streak = 0;
  state.shotsTaken = 0;
  state.shotsMade = 0;
  state.restockPenalty = 0;
  state.inventory.linens = 6;
  state.inventory.towels = 8;
  state.inventory.mints = 6;
  startShiftTimer();
  renderAll();
});

// ==========================================
// 9. SHIFT & ROOM TIMERS
// ==========================================
function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function startShiftTimer() {
  if (state.shiftInterval) clearInterval(state.shiftInterval);
  state.shiftInterval = setInterval(() => {
    if (state.shiftSecondsLeft > 0) {
      state.shiftSecondsLeft--;
      document.getElementById('shift-timer').textContent = formatTime(state.shiftSecondsLeft);
    } else {
      showEndShiftModal('Shift Timer Expired!');
    }

    const room = getActiveRoom();
    if (room && !room.completed) {
      room.elapsedSec++;
      document.getElementById('room-elapsed').textContent = formatTime(room.elapsedSec);
    }
  }, 1000);
}

window.onload = () => {
  startShiftTimer();
  renderAll();
};
