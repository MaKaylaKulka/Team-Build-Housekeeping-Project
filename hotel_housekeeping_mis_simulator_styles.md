/* Boutique Hotel Typography: Playfair Display for hotel signage + Inter for clean UI */
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap');

:root {
  --hotel-bg: #1c1917;
  --hotel-wood: #292524;
  --hotel-brass: #d97706;
  --hotel-cream: #fef3c7;
}

body {
  font-family: 'Inter', sans-serif;
  background: radial-gradient(circle at top, #292524 0%, #141210 100%);
  color: #fafaf9;
}

.hotel-title {
  font-family: 'Playfair Display', serif;
}

/* Header & Hotel Brass Crest */
.hotel-header {
  background: linear-gradient(180deg, #292524 0%, #1c1917 100%);
  border-bottom: 2px solid rgba(217, 119, 6, 0.35);
}

.hotel-crest {
  background: linear-gradient(135deg, #f59e0b 0%, #b45309 100%);
  border: 1px solid #fde68a;
}

/* Architectural Hotel Roof, Floors & Lobby */
.hotel-roof {
  background: linear-gradient(180deg, #451a03 0%, #292524 100%);
  border-top: 3px solid #f59e0b;
  border-left: 2px solid rgba(217, 119, 6, 0.35);
  border-right: 2px solid rgba(217, 119, 6, 0.35);
}

.hotel-facade {
  background-color: #231f1d;
  border-left: 2px solid rgba(217, 119, 6, 0.35);
  border-right: 2px solid rgba(217, 119, 6, 0.35);
}

.hotel-floor-corridor {
  background: linear-gradient(90deg, rgba(41, 37, 36, 0.95) 0%, rgba(54, 47, 43, 0.95) 50%, rgba(41, 37, 36, 0.95) 100%);
  position: relative;
}

.hotel-lobby {
  background: linear-gradient(180deg, #3b2314 0%, #1c1917 100%);
  border: 2px solid rgba(217, 119, 6, 0.45);
}

/* Interactive Hotel Room Door / Window Card */
.hotel-room-door {
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
  position: relative;
}

.hotel-room-door:hover {
  transform: translateY(-3px);
  box-