/**
 * The Grand Horizon Hotel — Interactive Housekeeping & PMS Operations Game
 * Players can step inside any hotel room to physically clean, make beds,
 * restock amenities, and perform Supervisor QA checks—or dispatch staff to assist.
 */

const SHIFT_START_MINS = 8 * 60; // 08:00 AM
const SHIFT_END_MINS = 16 * 60;  // 04:00 PM

let currentMins = SHIFT_START_MINS;
let isPaused = false;
let gameSpeed = 1;
let activeRoomId = null; // Currently opened room interior modal
let timerInterval = null;

// Central simulation state
let state = {
  profit: 1200,
  penalties: 0,
  csat: 100,
  linen: 6,
  maxLinen: 10,
  amenity: 6,
  maxAmenity: 10,
  staff: [],
  rooms: [],
  triggeredEvents: new Set()
};

/**
 * Initial housekeeping attendants.
 */
function initialStaff() {
  return [
    { id: 's1', name: 'Elena R.', role: 'Senior Attendant', speed: 1.4, status: 'IDLE', assignedRoom: null },
    { id: 's2', name: 'Marcus T.', role: 'Room Attendant', speed: 1.0, status: 'IDLE', assignedRoom: null },
    { id: 's3', name: 'Priya K.', role: 'Room Attendant', speed: 1.15, status: 'IDLE', assignedRoom: null }
  ];
}

/**
 * Builds interactive hands-on cleaning tasks for a dirty or stayover room.
 */
function createTasksForRoom(status, priority) {
  if (status === 'READY') {
    return [
      { id: 'bed', label: 'Crisp King Linens', icon: '🛏️', clicks: 0, maxClicks: 0, done: true, resource: null },
      { id: 'bath', label: 'Sanitized Bath', icon: '✨', clicks: 0, maxClicks: 0, done: true, resource: null },
      { id: 'kit', label: 'Amenities Placed', icon: '🧴', clicks: 0, maxClicks: 0, done: true, resource: null }
    ];
  }

  return [
    {
      id: 'bed',
      label: status === 'DIRTY' ? 'Strip & Make Bed' : 'Refresh Linens',
      icon: '🛏️',
      clicks: 0,
      maxClicks: status === 'DIRTY' ? 3 : 2,
      done: false,
      resource: status === 'DIRTY' ? 'linen' : null
    },
    {
      id: 'bath',
      label: 'Scrub & Vacuum',
      icon: '🧹',
      clicks: 0,
      maxClicks: 3,
      done: false,
      resource: null
    },
    {
      id: 'kit',
      label: priority === 'VIP' ? 'VIP Robes & Kits' : 'Restock Toiletries',
      icon: '🧴',
      clicks: 0,
      maxClicks: 2,
      done: false,
      resource: 'amenity'
    }
  ];
}

/**
 * Initial 3-story hotel layout (Floors 3, 2, 1 — 3 rooms per floor = 9 suites).
 */
function initialRooms() {
  const layout = [
    // Floor 3 — Penthouse & Executive Level
    { id: 301, floor: 3, type: 'Penthouse Suite', status: 'DIRTY', priority: 'VIP', slaTime: 13 * 60 + 30, revenue: 650 },
    { id: 302, floor: 3, type: 'Executive King', status: 'DIRTY', priority: 'NORMAL', slaTime: 15 * 60, revenue: 340 },
    { id: 303, floor: 3, type: 'Deluxe Terrace', status: 'STAYOVER', priority: 'NORMAL', slaTime: 15 * 60, revenue: 290 },
    // Floor 2 — Premier Level
    { id: 201, floor: 2, type: 'Junior Suite', status: 'DIRTY', priority: 'EARLY_CHECKIN', slaTime: 11 * 60 + 30, revenue: 310 },
    { id: 202, floor: 2, type: 'Deluxe Queen', status: 'READY', priority: 'NORMAL', slaTime: null, revenue: 220 },
    { id: 203, floor: 2, type: 'Premier King', status: 'DIRTY', priority: 'NORMAL', slaTime: 15 * 60, revenue: 240 },
    // Floor 1 — Garden & Courtyard Level
    { id: 101, floor: 1, type: 'Courtyard King', status: 'READY', priority: 'NORMAL', slaTime: null, revenue: 190 },
    { id: 102, floor: 1, type: '
