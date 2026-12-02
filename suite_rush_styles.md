@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap');

body {
  font-family: 'Inter', sans-serif;
  background: radial-gradient(circle at top, #3b2618 0%, #17120e 100%);
  color: #fafaf9;
}

.hotel-font {
  font-family: 'Fredoka', sans-serif;
}

.hotel-topbar {
  background: linear-gradient(180deg, #2b1b12 0%, #1f140d 100%);
  border-bottom: 2px solid rgba(251, 191, 36, 0.35);
}

.wood-panel {
  background: linear-gradient(180deg, #2d1e15 0%, #20150f 100%);
  border: 1px solid rgba(251, 191, 36, 0.28);
}

/* Illustrated Hotel Suite Staging */
.hotel-suite-frame {
  background: #241912;
}

.suite-wall {
  background: repeating-linear-gradient(
    90deg,
    #3f2b20 0px,
    #3f2b20 28px,
    #37251b 28px,
    #37251b 56px
  );
}

.suite-carpet {
  background: radial-gradient(circle at center, #2f231d 0%, #1d1511 100%);
}

/* Mini-Game 1: Laundry Hoop Basketball Court */
.hoop-court {
  background: linear-gradient(180deg, #352821 0%, #241a15 68%, #5c3a21 68%, #472c18 100%);
  border: 2px solid rgba(251, 191, 36, 0.25);
}

.backboard {
  background: rgba(255, 255, 255, 0.92);
  border: 3px solid #ef4444;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.45);
}

.hoop-rim {
  border: 4px solid #f97316;
  background: rgba(249, 115, 22, 0.15);
}

/* Mini-Game 2: Hotel Mattress & Pillow Toss */
.hotel-mattress {
  background: linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%);
  border: 4px solid #cbd5e1;
  box-shadow: 0 12px 25px rgba(0, 0, 0, 0.5);
}

/* Mini-Game 3: Towel Origami Fold Button Pop */
.pop-btn {
  transition: transform 0.1s ease, box-shadow 0.15s ease;
}

.pop-btn:hover {
  transform: translateY(-2px);
}

.pop-btn:active {
  transform: scale(0.94);
}

@keyframes floatBadge {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-5px); }
}

.float-anim {
  animation: floatBadge 2s ease-in-out infinite;
}