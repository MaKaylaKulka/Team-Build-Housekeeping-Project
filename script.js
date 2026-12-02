/**
 * SUITE RUSH! — Hotel Housekeeping Arcade
 * Interactive 3-mini-game suite cleaner + live MIS Shift Tablet telemetry.
 */

const INITIAL_ROOMS = [
  {
    id: 101,
    name: 'The Velvet King Suite',
    tier: 'King Deluxe',
    tip: 40,
    chores: { hoop: false, bed: false, towel: false },
    completed: false,
    startTime: null
  },
  {
    id: 102,
    name: 'Harbor View Twin',
    tier: 'Double Queen',
    tip: 45,
    chores: { hoop: false, bed: false, towel: false },
    completed: false,
    startTime: null
  },
  {
    id: 201,
    name: 'Emerald Honeymoon Loft',
    tier: 'VIP Corner Suite',
    tip: 60,
    chores: { hoop: false, bed: false, towel: false },
    completed: false,
    startTime: null
  },
  {
    id: 204,
    name: 'Grand Penthouse',
    tier: 'Presidential',
    tip: 75,
    chores: { hoop: false, bed: false, towel: false },
    completed: false,
    startTime: null
  }
];

let gameState = {
  timeLeft: 120,
  score: 0,
  bonusCount: 0,
  activeRoomIndex: 0,
  activeChore: 'hoop', // 'hoop' | 'bed' | 'towel'
  rooms: [],
  completedDurations: [],
  supplies: {
    linens: 6,
    maxLinens: 6,
    towels: 8,
    maxTowels: 8,
    mints: 6,
    maxMints: 6
  },
  pmsLogs: [],
  shiftOver: false
};

// Mini-game 1: Laundry Hoop Shoot state
let hoopState = {
  made: 0,
  target: 3,
  hamperX: 50, // percentage 15..85
  hamperDir: 1,
  aimX: 50,
  isShooting: false,
  ballX: 50,
  ballY: 82,
  feedback: 'Slide or tap to aim, then shoot dirty towels into the rolling hamper hoop!'
};

// Mini-game 2: Bed Sheet Snap & Pillow Bounce state
let bedState = {
  corners: [false, false, false, false], // TL, TR, BL, BR
  pillowStage: false,
  pillowsLanded: 0,
  meterPos: 15,
  meterDir: 1,
  feedback: 'Tap all 4 sheet corners to snap the fitted sheet tight!'
};

// Mini-game 3: Origami Towel Swan & Mint Drop state
let towelState = {
  step: 0, // 0: Fold Base, 1: Roll Wings, 2: Shape Neck, 3: Drop Chocolate Mint
  feedback: 'Tap each glowing origami step to fold a 5-Star Towel Swan!'
};

let mainLoopInterval = null;
let animFrameId = null;

// DOM Elements
const hudTimer = document.getElementById('hud-timer');
const hudScore = document.getElementById('hud-score');
const hudRooms = document.getElementById('hud-rooms');
const roomTabsEl = document.getElementById('room-tabs');
const chorePillsEl = document.getElementById('chore-pills');
const minigameStageEl = document.getElementById('minigame-stage');
const activeRoomBadge = document.getElementById('active-room-badge');
const activeRoomTier = document.getElementById('active-room-tier');
const activeRoomTitle = document.getElementById('active-room-title');
const roomStatusBanner = document.getElementById('room-status-banner');
const pmsFeedEl = document.getElementById('pms-feed');

/**
 * Initializes or resets a full housekeeping shift.
 */
function initShift() {
  gameState = {
    timeLeft: 120,
    score: 0,
    bonusCount: 0,
    activeRoomIndex: 0,
    activeChore: 'hoop',
    rooms: JSON.parse(JSON.stringify(INITIAL_ROOMS)),
    completedDurations: [],
    supplies: {
      linens: 6,
      maxLinens: 6,
      towels: 8,
      maxTowels: 8,
      mints: 6,
      maxMints: 6
    },
    pmsLogs: [
      { time: '09:00', text: 'Shift started. 4 suites marked Dirty in PMS.', color: 'text-amber-300' }
    ],
    shiftOver: false
  };

  gameState.rooms[0].startTime = Date.now();
  resetMiniGameStates();

  document.getElementById('shift-modal').classList.add('hidden');
  document.getElementById('shift-modal').classList.remove('flex');

  if (mainLoopInterval) clearInterval(mainLoopInterval);
  mainLoopInterval = setInterval(tickShiftClock, 1000);

  if (animFrameId) cancelAnimationFrame(animFrameId);
  runArcadeAnimations();

  renderAll();
}

function resetMiniGameStates() {
  hoopState = {
    made: 0,
    target: 3,
    hamperX: 50,
    hamperDir: 1,
    aimX: 50,
    isShooting: false,
    ballX: 50,
    ballY: 82,
    feedback: 'Aim your towel shot and sink 3 baskets in the rolling laundry hamper!'
  };

  bedState = {
    corners: [false, false, false, false],
    pillowStage: false,
    pillowsLanded: 0,
    meterPos: 15,
    meterDir: 1,
    feedback: 'Tap all 4 sheet corners to tuck the mattress tight!'
  };

  towelState = {
    step: 0,
    feedback: 'Tap the glowing origami step to fold a 5-Star Towel Swan!'
  };
}

function logPMS(text, color = 'text-stone-300') {
  const mins = Math.floor(gameState.timeLeft / 60);
  const secs = String(gameState.timeLeft % 60).padStart(2, '0');
  gameState.pmsLogs.unshift({ time: `${mins}:${secs}`, text, color });
  if (gameState.pmsLogs.length > 12) gameState.pmsLogs.pop();
}

function tickShiftClock() {
  if (gameState.shiftOver) return;
  gameState.timeLeft -= 1;
  if (gameState.timeLeft <= 0) {
    gameState.timeLeft = 0;
    endShift(false);
  }
  updateHUD();
}

/**
 * Smooth 60fps animation loop for moving hamper hoop & pillow toss meter.
 */
function runArcadeAnimations() {
  if (!gameState.shiftOver) {
    const room = getActiveRoom();

    // 1. Rolling laundry hamper movement
    if (gameState.activeChore === 'hoop' && room && !room.chores.hoop) {
      const speed = 0.45 + gameState.activeRoomIndex * 0.14;
      hoopState.hamperX += hoopState.hamperDir * speed;
      if (hoopState.hamperX >= 82) {
        hoopState.hamperX = 82;
        hoopState.hamperDir = -1;
      } else if (hoopState.hamperX <= 18) {
        hoopState.hamperX = 18;
        hoopState.hamperDir = 1;
      }

      const hamperEl = document.getElementById('rolling-hamper');
      if (hamperEl) {
        hamperEl.style.left = `${hoopState.hamperX}%`;
      }
    }

    // 2. Pillow bounce timing meter
    if (gameState.activeChore === 'bed' && bedState.pillowStage && room && !room.chores.bed) {
      const meterSpeed = 1.6 + gameState.activeRoomIndex * 0.25;
      bedState.meterPos += bedState.meterDir * meterSpeed;
      if (bedState.meterPos >= 94) {
        bedState.meterPos = 94;
        bedState.meterDir = -1;
      } else if (bedState.meterPos <= 6) {
        bedState.meterPos = 6;
        bedState.meterDir = 1;
      }

      const cursorEl = document.getElementById('pillow-meter-cursor');
      if (cursorEl) {
        cursorEl.style.left = `${bedState.meterPos}%`;
      }
    }
  }

  animFrameId = requestAnimationFrame(runArcadeAnimations);
}

function getActiveRoom() {
  return gameState.rooms[gameState.activeRoomIndex];
}

function selectRoom(index) {
  if (gameState.shiftOver) return;
  gameState.activeRoomIndex = index;
  const room = getActiveRoom();
  if (!room.startTime && !room.completed) {
    room.startTime = Date.now();
  }

  // Auto-select first incomplete chore in that room
  if (!room.chores.hoop) gameState.activeChore = 'hoop';
  else if (!room.chores.bed) gameState.activeChore = 'bed';
  else if (!room.chores.towel) gameState.activeChore = 'towel';
  else gameState.activeChore = 'hoop';

  resetMiniGameStates();
  renderAll();
}

function selectChore(choreKey) {
  if (gameState.shiftOver) return;
  gameState.activeChore = choreKey;
  if (choreKey === 'hoop') {
    hoopState.made = 0;
    hoopState.isShooting = false;
    hoopState.ballY = 82;
    hoopState.feedback = 'Aim your towel shot and sink 3 baskets in the rolling laundry hamper!';
  } else if (choreKey === 'bed') {
    bedState.corners = [false, false, false, false];
    bedState.pillowStage = false;
    bedState.pillowsLanded = 0;
    bedState.feedback = 'Tap all 4 sheet corners to tuck the mattress tight!';
  } else if (choreKey === 'towel') {
    towelState.step = 0;
    towelState.feedback = 'Tap the glowing origami step to fold a 5-Star Towel Swan!';
  }

  renderAll();
}

/**
 * Marks a chore complete in the active room, consumes cart supplies, and checks room completion.
 */
function completeActiveChore(choreKey, bonusPoints = 0, message = '') {
  const room = getActiveRoom();
  if (room.chores[choreKey]) return;

  room.chores[choreKey] = true;
  gameState.score += 25 + bonusPoints;

  if (message) {
    logPMS(`Suite ${room.id}: ${message}`, 'text-emerald-300');
  }

  // Check if all 3 chores in this suite are done
  if (room.chores.hoop && room.chores.bed && room.chores.towel && !room.completed) {
    room.completed = true;
    gameState.score += room.tip;
    const elapsed = Math.max(5, Math.round((Date.now() - (room.startTime || Date.now())) / 1000));
    gameState.completedDurations.push(elapsed);

    logPMS(`Suite ${room.id} INSPECTED & READY! (+$${room.tip} tip, ${elapsed}s)`, 'text-amber-300 font-semibold');

    // Auto-advance to next dirty room after a brief celebration
    setTimeout(() => {
      const nextIdx = gameState.rooms.findIndex(r => !r.completed);
      if (nextIdx !== -1) {
        selectRoom(nextIdx);
      } else {
        endShift(true);
      }
    }, 1100);
  } else {
    // Auto-advance to next unfinished chore in the same room
    setTimeout(() => {
      if (!room.chores.hoop) selectChore('hoop');
      else if (!room.chores.bed) selectChore('bed');
      else if (!room.chores.towel) selectChore('towel');
    }, 850);
  }

  renderAll();
}

/**
 * MINI-GAME 1: Laundry Hoop Shoot
 */
function setHoopAim(percent) {
  if (hoopState.isShooting) return;
  hoopState.aimX = Math.max(12, Math.min(88, percent));
  hoopState.ballX = hoopState.aimX;
  const ballEl = document.getElementById('towel-ball');
  const guideEl = document.getElementById('aim-guide');
  if (ballEl) ballEl.style.left = `${hoopState.ballX}%`;
  if (guideEl) guideEl.style.left = `${hoopState.aimX}%`;
}

function shootTowelBall() {
  const room = getActiveRoom();
  if (room.chores.hoop || hoopState.isShooting) return;

  hoopState.isShooting = true;
  const shotX = hoopState.aimX;
  const ballEl = document.getElementById('towel-ball');
  if (ballEl) {
    ballEl.style.transition = 'all 0.42s cubic-bezier(0.2, 0.85, 0.35, 1)';
    ballEl.style.top = '26%';
    ballEl.style.left = `${shotX}%`;
    ballEl.style.transform = 'translate(-50%, -50%) scale(0.68) rotate(360deg)';
  }

  setTimeout(() => {
    // Check horizontal distance between ball and moving hamper rim at landing moment
    const diff = Math.abs(shotX - hoopState.hamperX);
    if (diff <= 13) {
      hoopState.made += 1;
      const isSwish = diff <= 5.5;
      if (isSwish) {
        gameState.bonusCount += 1;
        gameState.score += 10;
        hoopState.feedback = `🔥 SWISH!! Clean towel shot! (+$10 Tip) [${hoopState.made}/${hoopState.target}]`;
      } else {
        hoopState.feedback = `🏀 BUCKET! Dirty towels banked in! [${hoopState.made}/${hoopState.target}]`;
      }

      if (hoopState.made >= hoopState.target) {
        hoopState.feedback = '🎉 Hamper cleared! All dirty laundry collected!';
        completeActiveChore('hoop', 15, 'Laundry Hoop cleared!');
      }
    } else {
      hoopState.feedback = '💨 Rim out! Lead your shot ahead of the rolling hamper!';
    }

    // Reset ball position for next shot
    hoopState.isShooting = false;
    if (!room.chores.hoop) {
      renderMiniGameStage();
    }
  }, 450);
}

/**
 * MINI-GAME 2: Crisp Sheet Snap & Pillow Bounce
 */
function snapSheetCorner(cornerIdx) {
  const room = getActiveRoom();
  if (room.chores.bed || bedState.pillowStage) return;

  if (gameState.supplies.linens <= 0) {
    bedState.feedback = '⚠️ Out of Crisp Linen Sets! Tap "+ Restock Cart" on the MIS Tablet!';
    renderMiniGameStage();
    return;
  }

  if (!bedState.corners[cornerIdx]) {
    bedState.corners[cornerIdx] = true;
    gameState.score += 5;
    const count = bedState.corners.filter(Boolean).length;
    if (count < 4) {
      bedState.feedback = `✨ Crisp tuck! ${4 - count} corner${4 - count === 1 ? '' : 's'} left!`;
    } else {
      gameState.supplies.linens -= 1;
      bedState.pillowStage = true;
      bedState.feedback = '🛏️ Sheets hospital-cornered! Now hit TOSS PILLOW in the green zone!';
    }
    renderAll();
  }
}

function tossPillow() {
  const room = getActiveRoom();
  if (room.chores.bed || !bedState.pillowStage) return;

  // Green bullseye zone is 38% to 62%
  const pos = bedState.meterPos;
  if (pos >= 38 && pos <= 62) {
    bedState.pillowsLanded += 1;
    const isBullseye = pos >= 46 && pos <= 54;
    if (isBullseye) {
      gameState.bonusCount += 1;
      gameState.score += 10;
      bedState.feedback = `🎯 FLUFFY BULLSEYE! (+$10 Tip) [${bedState.pillowsLanded}/2 Pillows]`;
    } else {
      bedState.feedback = `☁️ Nice pillow bounce! [${bedState.pillowsLanded}/2 Pillows]`;
    }

    if (bedState.pillowsLanded >= 2) {
      bedState.feedback = '🌟 5-Star Bed Turndown Complete!';
      completeActiveChore('bed', 15, 'Crisp linens & pillows set (-1 Linen Set)');
      return;
    }
  } else {
    bedState.feedback = '😅 Pillow bounced off the headboard! Aim for the emerald center!';
  }

  renderMiniGameStage();
}

/**
 * MINI-GAME 3: Origami Towel Swan & Mint Drop
 */
function advanceTowelOrigami() {
  const room = getActiveRoom();
  if (room.chores.towel) return;

  if (towelState.step === 0) {
    if (gameState.supplies.towels <= 0) {
      towelState.feedback = '⚠️ Out of Bath Towels! Tap "+ Restock Cart" on the MIS Tablet!';
      renderMiniGameStage();
      return;
    }
    gameState.supplies.towels -= 1;
    towelState.step = 1;
    towelState.feedback = '📐 Triangle base folded! Now roll the swan wings!';
  } else if (towelState.step === 1) {
    towelState.step = 2;
    towelState.feedback = '🌀 Wings rolled! Curve the graceful swan neck!';
  } else if (towelState.step === 2) {
    towelState.step = 3;
    towelState.feedback = '🦢 Towel Swan sculpted! Finish with a signature Pillow Mint!';
  } else if (towelState.step === 3) {
    if (gameState.supplies.mints <= 0) {
      towelState.feedback = '⚠️ Out of Pillow Mints! Tap "+ Restock Cart" on the MIS Tablet!';
      renderMiniGameStage();
      return;
    }
    gameState.supplies.mints -= 1;
    gameState.bonusCount += 1;
    towelState.step = 4;
    towelState.feedback = '🍫✨ Signature Mint placed! Suite hospitality perfected!';
    completeActiveChore('towel', 20, 'Towel Swan & Mint placed (-1 Towel, -1 Mint)');
    return;
  }

  renderAll();
}

/**
 * Restocks housekeeping cart supplies via the MIS Shift Tablet.
 */
function restockCart() {
  if (gameState.shiftOver) return;
  gameState.score = Math.max(0, gameState.score - 15);
  gameState.supplies.linens = gameState.supplies.maxLinens;
  gameState.supplies.towels = gameState.supplies.maxTowels;
  gameState.supplies.mints = gameState.supplies.maxMints;
  logPMS('Cart restocked at linen closet (-$15)', 'text-sky-300');
  renderAll();
}

function endShift(allCleared) {
  gameState.shiftOver = true;
  clearInterval(mainLoopInterval);

  const completedCount = gameState.rooms.filter(r => r.completed).length;
  const avgSec = gameState.completedDurations.length
    ? Math.round(gameState.completedDurations.reduce((a, b) => a + b, 0) / gameState.completedDurations.length)
    : 0;

  document.getElementById('modal-emoji').textContent = allCleared ? '🏆' : '⏰';
  document.getElementById('modal-title').textContent = allCleared ? 'All Suites Ready!' : 'Shift Clock Buzzer!';
  document.getElementById('modal-subtitle').textContent = allCleared
    ? 'Every VIP suite passed inspection with flying colors!'
    : `You prepped ${completedCount} of ${gameState.rooms.length} suites before checkout rush.`;

  document.getElementById('modal-score').textContent = `$${gameState.score}`;
  document.getElementById('modal-rooms').textContent = `${completedCount}/${gameState.rooms.length}`;
  document.getElementById('modal-speed').textContent = avgSec ? `${avgSec}s` : '--';

  const modal = document.getElementById('shift-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

/**
 * RENDERING FUNCTIONS
 */
function updateHUD() {
  const mins = String(Math.floor(gameState.timeLeft / 60)).padStart(2, '0');
  const secs = String(gameState.timeLeft % 60).padStart(2, '0');
  hudTimer.textContent = `${mins}:${secs}`;
  hudTimer.className = `hotel-font text-lg sm:text-xl font-bold ${
    gameState.timeLeft <= 20 ? 'text-rose-400 animate-pulse' : 'text-white'
  }`;

  hudScore.textContent = `$${gameState.score}`;
  const doneCount = gameState.rooms.filter(r => r.completed).length;
  hudRooms.textContent = `${doneCount} / ${gameState.rooms.length}`;
}

function renderRoomTabs() {
  roomTabsEl.innerHTML = gameState.rooms
    .map((room, idx) => {
      const isActive = idx === gameState.activeRoomIndex;
      const choresDone = [room.chores.hoop, room.chores.bed, room.chores.towel].filter(Boolean).length;
      return `
        <button
          onclick="selectRoom(${idx})"
          class="pop-btn text-left p-2.5 rounded-2xl border transition-all ${
            isActive
              ? 'bg-amber-400/20 border-amber-400 shadow-lg'
              : 'bg-stone-950/60 border-stone-800 hover:border-amber-500/40'
          }"
        >
          <div class="flex items-center justify-between">
            <span class="font-bold text-xs ${isActive ? 'text-amber-300' : 'text-stone-300'}">Room ${room.id}</span>
            <span class="text-xs">${room.completed ? '✅' : `${choresDone}/3`}</span>
          </div>
          <div class="text-[11px] text-stone-400 truncate mt-0.5">${room.tier}</div>
          <div class="mt-1.5 flex gap-1">
            <span class="h-1.5 flex-1 rounded-full ${room.chores.hoop ? 'bg-emerald-400' : 'bg-stone-700'}"></span>
            <span class="h-1.5 flex-1 rounded-full ${room.chores.bed ? 'bg-emerald-400' : 'bg-stone-700'}"></span>
            <span class="h-1.5 flex-1 rounded-full ${room.chores.towel ? 'bg-emerald-400' : 'bg-stone-700'}"></span>
          </div>
        </button>
      `;
    })
    .join('');
}

function renderChorePills() {
  const room = getActiveRoom();
  activeRoomBadge.textContent = `SUITE ${room.id}`;
  activeRoomTier.textContent = `${room.tier} • +$${room.tip} Completion Tip`;
  activeRoomTitle.textContent = room.name;

  const chores = [
    { key: 'hoop', label: '🏀 Laundry Hoop', done: room.chores.hoop },
    { key: 'bed', label: '🛏️ Crisp Bed & Pillows', done: room.chores.bed },
    { key: 'towel', label: '🦢 Towel Swan & Mint', done: room.chores.towel }
  ];

  chorePillsEl.innerHTML = chores
    .map(c => {
      const isCurrent = gameState.activeChore === c.key;
      return `
        <button
          onclick="selectChore('${c.key}')"
          class="pop-btn px-3 py-1.5 rounded-2xl text-xs font-bold border flex items-center gap-1.5 ${
            c.done
              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
              : isCurrent
              ? 'bg-amber-400 text-stone-950 border-amber-300 shadow-md'
              : 'bg-stone-900/90 text-stone-300 border-stone-700 hover:border-amber-400/50'
          }"
        >
          <span>${c.label}</span>
          <span>${c.done ? '✓' : ''}</span>
        </button>
      `;
    })
    .join('');

  roomStatusBanner.textContent = room.completed
    ? '✨ Suite Ready for Guest Check-In!'
    : 'Complete all 3 suite stations to earn the room tip!';
}

function renderMiniGameStage() {
  const room = getActiveRoom();
  const chore = gameState.activeChore;

  // Completed Chore Celebration Banner
  if (room.chores[chore]) {
    minigameStageEl.innerHTML = `
      <div class="my-auto text-center py-10">
        <div class="text-6xl mb-3 float-anim">✨🛎️✨</div>
        <h3 class="hotel-font text-2xl sm:text-3xl font-bold text-emerald-300">Station Spotless!</h3>
        <p class="text-sm text-stone-300 mt-1">
          ${room.completed ? `Suite ${room.id} is 100% ready! Moving to next suite...` : 'Pick the next chore station above!'}
        </p>
      </div>
    `;
    return;
  }

  // 1. LAUNDRY HOOP SHOOT
  if (chore === 'hoop') {
    minigameStageEl.innerHTML = `
      <div class="flex items-center justify-between gap-2 mb-2">
        <div>
          <span class="text-xs font-bold uppercase tracking-wider text-orange-300">Mini-Game 1 • Laundry Hoop Shoot</span>
          <p class="text-xs text-stone-300 mt-0.5">${hoopState.feedback}</p>
        </div>
        <div class="bg-stone-900 border border-orange-400/40 px-3 py-1 rounded-xl text-xs font-bold text-orange-300 shrink-0">
          Baskets: ${hoopState.made} / ${hoopState.target}
        </div>
      </div>

      <!-- Interactive Basketball Hamper Court -->
      <div
        id="hoop-court-area"
        onmousemove="if(event.buttons===1) setHoopAim((event.offsetX / this.clientWidth) * 100)"
        onclick="setHoopAim((event.offsetX / this.clientWidth) * 100)"
        class="hoop-court relative w-full h-60 rounded-2xl overflow-hidden select-none cursor-crosshair my-2"
      >
        <!-- Rolling Laundry Hamper + Mini Backboard -->
        <div
          id="rolling-hamper"
          style="left: ${hoopState.hamperX}%; transform: translateX(-50%);"
          class="absolute top-5 flex flex-col items-center pointer-events-none"
        >
          <div class="backboard w-24 h-14 rounded-lg flex flex-col items-center justify-end pb-1.5 relative">
            <div class="w-8 h-5 border-2 border-red-500 rounded-sm"></div>
          </div>
          <div class="hoop-rim w-16 h-4 rounded-full -mt-2 z-10"></div>
          <div class="w-20 h-14 bg-amber-600/90 border-2 border-amber-300 rounded-b-2xl -mt-1 flex items-center justify-center text-[10px] font-extrabold text-stone-950 shadow-lg">
            LAUNDRY
          </div>
          <div class="flex justify-between w-14 -mt-1">
            <span class="w-3 h-3 rounded-full bg-stone-900 border border-stone-400"></span>
            <span class="w-3 h-3 rounded-full bg-stone-900 border border-stone-400"></span>
          </div>
        </div>

        <!-- Aim Guide Line -->
        <div
          id="aim-guide"
          style="left: ${hoopState.aimX}%; transform: translateX(-50%);"
          class="absolute bottom-14 top-24 w-0.5 border-l-2 border-dashed border-amber-300/40 pointer-events-none"
        ></div>

        <!-- Balled-up Dirty Towel Projectile -->
        <div
          id="towel-ball"
          style="left: ${hoopState.ballX}%; top: ${hoopState.ballY}%; transform: translate(-50%, -50%);"
          class="absolute w-11 h-11 rounded-full bg-stone-100 border-2 border-amber-400 shadow-xl flex items-center justify-center text-xl pointer-events-none"
        >
          🧺
        </div>
      </div>

      <!-- Aim Slider + Launch Button -->
      <div class="flex flex-col sm:flex-row items-center gap-3 mt-2">
        <div class="flex-1 w-full flex items-center gap-2 bg-stone-900/90 px-3 py-2 rounded-2xl border border-stone-700">
          <span class="text-xs font-bold text-stone-400">AIM</span>
          <input
            type="range"
            min="12"
            max="88"
            value="${hoopState.aimX}"
            oninput="setHoopAim(Number(this.value))"
            class="w-full accent-amber-400 cursor-pointer"
          />
        </div>
        <button
          onclick="shootTowelBall()"
          class="pop-btn w-full sm:w-auto bg-orange-500 hover:bg-orange-400 text-stone-950 font-extrabold px-6 py-2.5 rounded-2xl shadow-lg text-sm"
        >
          🏀 LAUNCH TOWEL!
        </button>
      </div>
    `;
    return;
  }

  // 2. BED SHEET SNAP & PILLOW BOUNCE
  if (chore === 'bed') {
    const cornerLabels = ['Top-Left', 'Top-Right', 'Bottom-Left', 'Bottom-Right'];
    minigameStageEl.innerHTML = `
      <div class="flex items-center justify-between gap-2 mb-2">
        <div>
          <span class="text-xs font-bold uppercase tracking-wider text-sky-300">Mini-Game 2 • Crisp Sheet Snap & Pillow Bounce</span>
          <p class="text-xs text-stone-300 mt-0.5">${bedState.feedback}</p>
        </div>
        <span class="bg-stone-900 border border-sky-400/40 px-3 py-1 rounded-xl text-xs font-bold text-sky-300 shrink-0">
          ${bedState.pillowStage ? `Pillows: ${bedState.pillowsLanded}/2` : `Corners: ${bedState.corners.filter(Boolean).length}/4`}
        </span>
      </div>

      <!-- Illustrated King Mattress -->
      <div class="hotel-mattress relative w-full max-w-md mx-auto h-52 rounded-2xl my-2 p-4 flex flex-col justify-between text-stone-800">
        <!-- Headboard -->
        <div class="absolute -top-3 inset-x-4 h-5 bg-amber-800 rounded-t-xl border-2 border-amber-500/60"></div>

        <!-- Top Corners & Pillows -->
        <div class="flex justify-between items-start z-10">
          <button
            onclick="snapSheetCorner(0)"
            class="pop-btn px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 ${
              bedState.corners[0]
                ? 'bg-emerald-500 text-white border-emerald-600'
                : 'bg-amber-300 text-stone-950 border-amber-500 animate-pulse'
            }"
          >
            ${bedState.corners[0] ? '✓ Snapped' : `📌 ${cornerLabels[0]}`}
          </button>

          <div class="flex gap-2">
            <span class="text-2xl transition-all ${bedState.pillowsLanded >= 1 ? 'scale-110 opacity-100' : 'opacity-25'}">🛏️</span>
            <span class="text-2xl transition-all ${bedState.pillowsLanded >= 2 ? 'scale-110 opacity-100' : 'opacity-25'}">🛏️</span>
          </div>

          <button
            onclick="snapSheetCorner(1)"
            class="pop-btn px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 ${
              bedState.corners[1]
                ? 'bg-emerald-500 text-white border-emerald-600'
                : 'bg-amber-300 text-stone-950 border-amber-500 animate-pulse'
            }"
          >
            ${bedState.corners[1] ? '✓ Snapped' : `📌 ${cornerLabels[1]}`}
          </button>
        </div>

        <!-- Center Duvet Emblem -->
        <div class="text-center my-auto">
          <span class="hotel-font text-sm font-bold text-slate-500 uppercase tracking-widest">
            ${bedState.pillowStage ? '🎯 Bounce Fluffy Pillows to Headboard!' : 'Snap All 4 Fitted Corners!'}
          </span>
        </div>

        <!-- Bottom Corners -->
        <div class="flex justify-between items-end z-10">
          <button
            onclick="snapSheetCorner(2)"
            class="pop-btn px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 ${
              bedState.corners[2]
                ? 'bg-emerald-500 text-white border-emerald-600'
                : 'bg-amber-300 text-stone-950 border-amber-500 animate-pulse'
            }"
          >
            ${bedState.corners[2] ? '✓ Snapped' : `📌 ${cornerLabels[2]}`}
          </button>

          <button
            onclick="snapSheetCorner(3)"
            class="pop-btn px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 ${
              bedState.corners[3]
                ? 'bg-emerald-500 text-white border-emerald-600'
                : 'bg-amber-300 text-stone-950 border-amber-500 animate-pulse'
            }"
          >
            ${bedState.corners[3] ? '✓ Snapped' : `📌 ${cornerLabels[3]}`}
          </button>
        </div>
      </div>

      <!-- Stage 2: Pillow Bounce Meter -->
      ${
        bedState.pillowStage
          ? `
          <div class="flex flex-col sm:flex-row items-center gap-3 mt-2">
            <div class="relative flex-1 w-full h-8 bg-stone-900 rounded-2xl border border-stone-700 overflow-hidden">
              <!-- Emerald Bullseye Target Zone (38% to 62%) -->
              <div class="absolute inset-y-0 left-[38%] right-[38%] bg-emerald-500/40 border-x-2 border-emerald-400"></div>
              <!-- Moving Bounce Cursor -->
              <div
                id="pillow-meter-cursor"
                style="left: ${bedState.meterPos}%; transform: translateX(-50%);"
                class="absolute top-0 bottom-0 w-3 bg-amber-300 rounded-full shadow-md"
              ></div>
            </div>
            <button
              onclick="tossPillow()"
              class="pop-btn w-full sm:w-auto bg-sky-400 hover:bg-sky-300 text-stone-950 font-extrabold px-6 py-2 rounded-2xl shadow-lg text-sm"
            >
              ☁️ BOUNCE PILLOW!
            </button>
          </div>
        `
          : `<div class="text-center text-xs text-stone-400 mt-1">Uses 1 Crisp Linen Set from your Housekeeping Cart</div>`
      }
    `;
    return;
  }

  // 3. ORIGAMI TOWEL SWAN & MINT DROP
  if (chore === 'towel') {
    const steps = [
      { icon: '⬜', title: '1. Fold Triangle Base', desc: 'Lay bath towel flat & fold inward' },
      { icon: '🌀', title: '2. Roll Twin Wings', desc: 'Tightly roll both sides toward center' },
      { icon: '🦢', title: '3. Sculpt Swan Neck', desc: 'Curve the graceful S-neck & beak' },
      { icon: '🍫', title: '4. Drop Pillow Mint', desc: 'Place signature gold-foil chocolate' }
    ];

    const currentStepObj = steps[Math.min(towelState.step, 3)];

    minigameStageEl.innerHTML = `
      <div class="flex items-center justify-between gap-2 mb-2">
        <div>
          <span class="text-xs font-bold uppercase tracking-wider text-emerald-300">Mini-Game 3 • Origami Towel Swan & Mint Drop</span>
          <p class="text-xs text-stone-300 mt-0.5">${towelState.feedback}</p>
        </div>
        <span class="bg-stone-900 border border-emerald-400/40 px-3 py-1 rounded-xl text-xs font-bold text-emerald-300 shrink-0">
          Step ${Math.min(towelState.step + 1, 4)} / 4
        </span>
      </div>

      <!-- Centerpiece Towel Origami Preview -->
      <div class="my-auto flex flex-col items-center justify-center py-4">
        <div class="w-28 h-28 rounded-3xl bg-amber-400/15 border-2 border-amber-300/40 flex items-center justify-center text-6xl shadow-inner float-anim">
          ${currentStepObj.icon}
        </div>
        <h4 class="hotel-font text-xl font-bold text-white mt-3">${currentStepObj.title}</h4>
        <p class="text-xs text-stone-400">${currentStepObj.desc}</p>

        <button
          onclick="advanceTowelOrigami()"
          class="pop-btn mt-4 bg-emerald-400 hover:bg-emerald-300 text-stone-950 font-extrabold px-8 py-3 rounded-2xl shadow-xl text-sm sm:text-base"
        >
          ${towelState.step === 3 ? '🍫 DROP SIGNATURE MINT!' : '✨ FOLD STEP NOW!'}
        </button>
      </div>

      <!-- 4-Step Progress Bar -->
      <div class="grid grid-cols-4 gap-2 mt-2">
        ${steps
          .map(
            (s, i) => `
          <div class="p-2 rounded-xl text-center border text-[11px] font-semibold ${
            i < towelState.step
              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
              : i === towelState.step
              ? 'bg-amber-400/20 border-amber-400 text-amber-200'
              : 'bg-stone-900/60 border-stone-800 text-stone-500'
          }">
            <div>${s.icon}</div>
            <div class="truncate mt-0.5">Step ${i + 1}</div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  }
}

function renderMISTablet() {
  // Average room turnover speed
  const avgSec = gameState.completedDurations.length
    ? Math.round(gameState.completedDurations.reduce((a, b) => a + b, 0) / gameState.completedDurations.length)
    : null;
  document.getElementById('mis-avg-time').textContent = avgSec ? `${avgSec} sec` : '-- sec';
  document.getElementById('mis-swishes').textContent = gameState.bonusCount;

  // Supply bars
  const { linens, maxLinens, towels, maxTowels, mints, maxMints } = gameState.supplies;
  document.getElementById('inv-linens-text').textContent = `${linens} / ${maxLinens}`;
  document.getElementById('inv-linens-bar').style.width = `${(linens / maxLinens) * 100}%`;

  document.getElementById('inv-towels-text').textContent = `${towels} / ${maxTowels}`;
  document.getElementById('inv-towels-bar').style.width = `${(towels / maxTowels) * 100}%`;

  document.getElementById('inv-mints-text').textContent = `${mints} / ${maxMints}`;
  document.getElementById('inv-mints-bar').style.width = `${(mints / maxMints) * 100}%`;

  // PMS Feed
  pmsFeedEl.innerHTML = gameState.pmsLogs
    .map(
      item => `
      <li class="flex items-start gap-2 bg-stone-900/70 px-2.5 py-1.5 rounded-xl border border-stone-800/80">
        <span class="text-[10px] font-mono text-stone-500 shrink-0 mt-0.5">[${item.time}]</span>
        <span class="${item.color}">${item.text}</span>
      </li>
    `
    )
    .join('');
}

function renderAll() {
  updateHUD();
  renderRoomTabs();
  renderChorePills();
  renderMiniGameStage();
  renderMISTablet();
}

// Event Listeners
document.getElementById('btn-reset-shift').addEventListener('click', initShift);
document.getElementById('btn-play-again').addEventListener('click', initShift);
document.getElementById('btn-restock').addEventListener('click', restockCart);

window.onload = initShift;
