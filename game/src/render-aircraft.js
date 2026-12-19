// The courier plane from the chase camera: a twin-engine island hopper
// seen from BEHIND and slightly above, flying away from the viewer toward
// the horizon. The fuselage axis is foreshortened — the tail, stabiliser
// and rear cargo door are big and low in the frame, the nose is small and
// high, the wing spans horizontally with a thin chord, and both wing
// propellers face the camera as spinning discs. In cockpit view the same
// file draws the dashboard with both prop discs at the edges of the glass.

export function drawAircraft(ctx, width, height, state) {
  if (state.camMode === "cockpit") {
    drawCockpit(ctx, width, height, state);
    return;
  }
  const { plane, time } = state;
  const cx = width / 2;
  const cy = height * 0.675 + plane.pitch * -height * 0.1;
  const bank = plane.roll * 0.85;
  const size = Math.min(width, height) * 0.315;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(bank);

  // Far to near: the propellers sit at the FRONT of the nacelles, ahead
  // of the wing's leading edge, so they are the farthest part of the
  // plane and drawn first — the wing and nacelle bodies then occlude
  // the lower arc of each disc, exactly as a rear camera would see it.
  // Then the wing, the nacelles running back toward the viewer, the
  // spinner tips peeking over the cowling fronts. The landing gear
  // hangs under the wing, well ahead of the tail, so it comes next:
  // the horizontal stabiliser is at the very back of the plane,
  // BEHIND the gear struts and closest to this camera, so its blade
  // is drawn after the gear and occludes the struts where they cross.
  // The fuselage follows so the stabiliser roots tuck behind the tail
  // cone and the gear brace ends disappear into the belly, then the
  // fin over the rear fuselage and the crate slung below the tail.
  drawWingPropeller(ctx, size, -1, time, plane.throttle);
  drawWingPropeller(ctx, size, 1, time, plane.throttle);
  drawNacelleFront(ctx, size, -1);
  drawNacelleFront(ctx, size, 1);
  drawWing(ctx, size, time);
  drawNacelleRear(ctx, size, -1, state);
  drawNacelleRear(ctx, size, 1, state);
  drawSpinner(ctx, size, -1);
  drawSpinner(ctx, size, 1);
  drawLandingGear(ctx, size);
  drawStabiliser(ctx, size);
  drawFuselage(ctx, size, state);
  drawFin(ctx, size, time);
  if (plane.packageLoaded) drawSlungCrate(ctx, size, time);
  drawNavLights(ctx, size, time);
  ctx.restore();

  drawExhaustPuffs(ctx, cx, cy, size, state);
}

// High wing seen from behind: a long horizontal span with a thin chord
// (leading edge far/high, trailing edge near/low), slight dihedral, a
// shaded underside band and orange tips. Sun low on the left.
function drawWing(ctx, size, time) {
  const flex = Math.sin(time * 9) * size * 0.006;
  for (const side of [-1, 1]) {
    const tipX = side * size * 1.02;
    const tipLeadY = -size * 0.2 + flex * side;
    const tipTrailY = -size * 0.155 + flex * side;
    // Thin underside sliver below the trailing edge — from behind the
    // wing is one flat blade, not a surface.
    ctx.beginPath();
    ctx.moveTo(side * size * 0.05, -size * 0.1);
    ctx.quadraticCurveTo(side * size * 0.55, -size * 0.13, tipX, tipTrailY);
    ctx.lineTo(tipX, tipTrailY + size * 0.018);
    ctx.quadraticCurveTo(side * size * 0.55, -size * 0.105, side * size * 0.05, -size * 0.078);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? "#8a6a4c" : "#6b5138";
    ctx.fill();

    const gradient = ctx.createLinearGradient(0, -size * 0.22, 0, -size * 0.08);
    if (side < 0) {
      gradient.addColorStop(0, "#fff3d9");
      gradient.addColorStop(0.6, "#f0dcba");
      gradient.addColorStop(1, "#c9a97e");
    } else {
      gradient.addColorStop(0, "#e6d3ae");
      gradient.addColorStop(0.6, "#cdb28a");
      gradient.addColorStop(1, "#9a7c5c");
    }
    // Flat blade: total chord ~0.05*size root to tip.
    ctx.beginPath();
    ctx.moveTo(side * size * 0.04, -size * 0.155);
    ctx.quadraticCurveTo(side * size * 0.55, -size * 0.185, tipX, tipLeadY);
    ctx.lineTo(tipX, tipTrailY);
    ctx.quadraticCurveTo(side * size * 0.55, -size * 0.13, side * size * 0.05, -size * 0.105);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.strokeStyle = "rgba(70, 44, 30, 0.5)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Orange tip cap.
    ctx.beginPath();
    ctx.moveTo(side * size * 0.85, -size * 0.192 + flex * side);
    ctx.lineTo(tipX, tipLeadY);
    ctx.lineTo(tipX, tipTrailY);
    ctx.lineTo(side * size * 0.85, -size * 0.148 + flex * side);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? "#f07a35" : "#c95a2c";
    ctx.fill();

    // Aileron hinge line just ahead of the trailing edge.
    ctx.strokeStyle = "rgba(90, 60, 40, 0.45)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(side * size * 0.3, -size * 0.122);
    ctx.quadraticCurveTo(side * size * 0.6, -size * 0.138, side * size * 0.83, -size * 0.15 + flex * side);
    ctx.stroke();
    // Wing strut from mid-wing down to the lower fuselage.
    ctx.beginPath();
    ctx.moveTo(side * size * 0.52, -size * 0.115);
    ctx.lineTo(side * size * 0.14, size * 0.17);
    ctx.strokeStyle = side < 0 ? "#a8845e" : "#7d6248";
    ctx.lineWidth = size * 0.02;
    ctx.lineCap = "round";
    ctx.stroke();
  }
}

// Engine nacelle on each wing, seen from BEHIND: the camera only sees
// the rear cross-section — a rounded oval hanging just below the wing's
// trailing edge, exhaust stacks at its lower rear. The cowling running
// forward to the propeller is almost invisible from here: only a short
// narrow stub peeks ahead of the leading edge, drawn before the wing so
// the wing blade occludes where it passes through. No vertical tube.
function drawNacelleFront(ctx, size, side) {
  const x = side * size * 0.48;
  const gradient = ctx.createLinearGradient(x - size * 0.04, 0, x + size * 0.04, 0);
  if (side < 0) {
    gradient.addColorStop(0, "#c9a97e");
    gradient.addColorStop(0.45, "#f7efdb");
    gradient.addColorStop(1, "#b08d64");
  } else {
    gradient.addColorStop(0, "#a8845e");
    gradient.addColorStop(0.45, "#e2cda6");
    gradient.addColorStop(1, "#84684c");
  }
  // Short stub from the hub back to the wing; the wing blade drawn
  // next covers its lower half.
  ctx.beginPath();
  ctx.moveTo(x - size * 0.03, -size * 0.235);
  ctx.quadraticCurveTo(x - size * 0.045, -size * 0.19, x - size * 0.052, -size * 0.13);
  ctx.lineTo(x + size * 0.052, -size * 0.13);
  ctx.quadraticCurveTo(x + size * 0.045, -size * 0.19, x + size * 0.03, -size * 0.235);
  ctx.quadraticCurveTo(x, -size * 0.252, x - size * 0.03, -size * 0.235);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.strokeStyle = "rgba(70, 44, 30, 0.5)";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Dark intake mouth under the spinner at the far front end.
  ctx.beginPath();
  ctx.ellipse(x, -size * 0.212, size * 0.024, size * 0.013, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(46, 34, 32, 0.85)";
  ctx.fill();
}

function drawNacelleRear(ctx, size, side, state) {
  const x = side * size * 0.48;
  const cy = -size * 0.025;
  const rx = size * 0.088;
  const ry = size * 0.098;
  // Rear cross-section: one rounded oval facing the camera, top tucked
  // under the wing blade, sun shading left to right.
  const gradient = ctx.createRadialGradient(
    x - rx * 0.4, cy - ry * 0.45, rx * 0.15, x, cy, rx * 1.25,
  );
  if (side < 0) {
    gradient.addColorStop(0, "#fbf3df");
    gradient.addColorStop(0.55, "#ecd9b4");
    gradient.addColorStop(1, "#b08d64");
  } else {
    gradient.addColorStop(0, "#efdcba");
    gradient.addColorStop(0.55, "#d8bf96");
    gradient.addColorStop(1, "#84684c");
  }
  ctx.beginPath();
  ctx.ellipse(x, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.strokeStyle = "rgba(70, 44, 30, 0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Teal cheatline band wrapping across the rear face.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = side < 0 ? "#1d93a1" : "#14616d";
  ctx.fillRect(x - rx, cy - size * 0.012, rx * 2, size * 0.034);
  // Soft shadow where the oval tucks under the wing.
  ctx.fillStyle = "rgba(90, 60, 40, 0.28)";
  ctx.fillRect(x - rx, cy - ry, rx * 2, size * 0.03);
  ctx.restore();
  // Panel ring on the rear face.
  ctx.beginPath();
  ctx.ellipse(x, cy + size * 0.008, rx * 0.68, ry * 0.66, 0, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(90, 60, 40, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Exhaust stacks at the lower rear, pointing back/down at the camera.
  ctx.strokeStyle = "rgba(74, 56, 40, 0.95)";
  ctx.lineWidth = size * 0.017;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const ex = x + side * size * (0.028 + i * 0.024);
    ctx.beginPath();
    ctx.moveTo(ex, cy + size * 0.062);
    ctx.lineTo(ex + side * size * 0.014, cy + size * 0.125);
    ctx.stroke();
  }
  if (state.plane.hull < 55) drawDamageScars(ctx, x, size);
}

// One propeller per wing, counter-rotating, at the FRONT tip of each
// nacelle: the hub sits ahead of the leading edge and higher in the
// frame than the wing, and the disc is a touch smaller than before
// because it is farther from the camera. Drawn before the wing and
// nacelles, so the lower arc of the disc and any blade swinging down
// disappear behind the wing — the occlusion that puts the prop in
// front. Blurred circle with a lit rim, three tapered blades with
// yellow tips frozen at the spin angle.
function drawWingPropeller(ctx, size, side, time, throttle) {
  const hubX = side * size * 0.48;
  const hubY = -size * 0.255;
  const radius = size * 0.23;
  ctx.beginPath();
  ctx.ellipse(hubX, hubY, radius, radius * 0.97, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(235, 228, 215, ${0.07 + throttle * 0.1})`;
  ctx.fill();
  ctx.strokeStyle = `rgba(255, 214, 160, ${0.35 + throttle * 0.35})`;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(hubX, hubY, radius * 0.72, radius * 0.7, 0, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(240, 235, 225, ${0.14 + throttle * 0.16})`;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const spin = time * (16 + throttle * 52) * side;
  for (let blade = 0; blade < 3; blade++) {
    const angle = spin + (blade / 3) * Math.PI * 2;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle) * 0.97;
    const tipX = hubX + dx * radius * 0.97;
    const tipY = hubY + dy * radius * 0.97;
    const widthAt = (t) => size * (0.028 - t * 0.014);
    const px = -dy;
    const py = dx;
    ctx.beginPath();
    ctx.moveTo(hubX + px * widthAt(0), hubY + py * widthAt(0));
    ctx.quadraticCurveTo(
      hubX + dx * radius * 0.55 + px * widthAt(0.55), hubY + dy * radius * 0.55 + py * widthAt(0.55),
      tipX, tipY,
    );
    ctx.quadraticCurveTo(
      hubX + dx * radius * 0.55 - px * widthAt(0.55), hubY + dy * radius * 0.55 - py * widthAt(0.55),
      hubX - px * widthAt(0), hubY - py * widthAt(0),
    );
    ctx.closePath();
    ctx.fillStyle = "rgba(43, 34, 36, 0.92)";
    ctx.fill();
    // Yellow tip band.
    ctx.beginPath();
    ctx.moveTo(hubX + dx * radius * 0.8 + px * widthAt(0.8), hubY + dy * radius * 0.8 + py * widthAt(0.8));
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(hubX + dx * radius * 0.8 - px * widthAt(0.8), hubY + dy * radius * 0.8 - py * widthAt(0.8));
    ctx.closePath();
    ctx.fillStyle = "#f5c542";
    ctx.fill();
  }
}

// Spinner cone at the very front of the nacelle, drawn after the
// nacelle body so its orange tip peeks over the cowling front — the
// farthest point of each engine, ahead of the wing.
function drawSpinner(ctx, size, side) {
  const hubX = side * size * 0.48;
  const hubY = -size * 0.255;
  const spinner = ctx.createRadialGradient(hubX - size * 0.012, hubY - size * 0.016, 2, hubX, hubY, size * 0.042);
  spinner.addColorStop(0, "#ffb37a");
  spinner.addColorStop(1, "#c94f2a");
  ctx.beginPath();
  ctx.arc(hubX, hubY, size * 0.037, 0, Math.PI * 2);
  ctx.fillStyle = spinner;
  ctx.fill();
  ctx.strokeStyle = "rgba(70, 40, 26, 0.6)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

// Horizontal stabiliser at the tail, nearest the camera: like the main
// wing it is one flat thin blade from behind — wide span, chord only
// ~0.04*size, slight dihedral, orange tips, thin underside sliver.
// Drawn after the landing gear — the tail sits behind the gear
// struts, so the blade occludes them — and before the fuselage so
// its roots tuck behind the tail cone.
function drawStabiliser(ctx, size) {
  for (const side of [-1, 1]) {
    const tipX = side * size * 0.56;
    const tipLeadY = size * 0.165;
    const tipTrailY = size * 0.205;
    // Thin underside sliver below the trailing edge.
    ctx.beginPath();
    ctx.moveTo(side * size * 0.05, size * 0.275);
    ctx.quadraticCurveTo(side * size * 0.32, size * 0.24, tipX, tipTrailY);
    ctx.lineTo(tipX, tipTrailY + size * 0.016);
    ctx.quadraticCurveTo(side * size * 0.32, size * 0.258, side * size * 0.05, size * 0.293);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? "#8a6a4c" : "#6b5138";
    ctx.fill();

    const gradient = ctx.createLinearGradient(0, size * 0.15, 0, size * 0.3);
    gradient.addColorStop(0, side < 0 ? "#f4ead2" : "#d9c49c");
    gradient.addColorStop(1, side < 0 ? "#c9a97e" : "#9a7c5c");
    // Flat blade: leading edge far/high, trailing edge near/low.
    ctx.beginPath();
    ctx.moveTo(side * size * 0.04, size * 0.235);
    ctx.quadraticCurveTo(side * size * 0.32, size * 0.2, tipX, tipLeadY);
    ctx.lineTo(tipX, tipTrailY);
    ctx.quadraticCurveTo(side * size * 0.32, size * 0.24, side * size * 0.05, size * 0.275);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.strokeStyle = "rgba(70, 44, 30, 0.5)";
    ctx.lineWidth = 2;
    ctx.stroke();
    // Orange tip cap.
    ctx.beginPath();
    ctx.moveTo(side * size * 0.46, size * 0.176);
    ctx.lineTo(tipX, tipLeadY);
    ctx.lineTo(tipX, tipTrailY);
    ctx.lineTo(side * size * 0.46, size * 0.216);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? "#f07a35" : "#c95a2c";
    ctx.fill();
    // Elevator hinge line just ahead of the trailing edge.
    ctx.strokeStyle = "rgba(90, 60, 40, 0.45)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(side * size * 0.12, size * 0.262);
    ctx.quadraticCurveTo(side * size * 0.3, size * 0.232, side * size * 0.45, size * 0.21);
    ctx.stroke();
  }
}

// Fuselage foreshortened, running away from the camera: small nose high
// in the frame, cabin widening toward the viewer, big rear face with the
// cargo door low in the frame. Sun from the left.
function drawFuselage(ctx, size, state) {
  const body = ctx.createLinearGradient(-size * 0.17, 0, size * 0.17, 0);
  body.addColorStop(0, "#e8cf9f");
  body.addColorStop(0.32, "#f9f1de");
  body.addColorStop(0.62, "#e3cda4");
  body.addColorStop(1, "#a98a64");
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.33);
  ctx.quadraticCurveTo(-size * 0.075, -size * 0.3, -size * 0.11, -size * 0.18);
  ctx.quadraticCurveTo(-size * 0.16, -size * 0.02, -size * 0.168, size * 0.12);
  ctx.quadraticCurveTo(-size * 0.16, size * 0.28, -size * 0.1, size * 0.38);
  ctx.quadraticCurveTo(0, size * 0.43, size * 0.1, size * 0.38);
  ctx.quadraticCurveTo(size * 0.16, size * 0.28, size * 0.168, size * 0.12);
  ctx.quadraticCurveTo(size * 0.16, -size * 0.02, size * 0.11, -size * 0.18);
  ctx.quadraticCurveTo(size * 0.075, -size * 0.3, 0, -size * 0.33);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = "rgba(70, 44, 30, 0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Roof spine highlight running away from the camera to the nose.
  ctx.beginPath();
  ctx.moveTo(-size * 0.02, -size * 0.3);
  ctx.quadraticCurveTo(-size * 0.035, -size * 0.02, -size * 0.02, size * 0.2);
  ctx.strokeStyle = "rgba(255, 240, 210, 0.7)";
  ctx.lineWidth = size * 0.028;
  ctx.lineCap = "round";
  ctx.stroke();

  // Cockpit glass seen from behind-above: a dark band over the nose,
  // small because it is the far end of the plane.
  const glass = ctx.createLinearGradient(-size * 0.1, -size * 0.3, size * 0.1, -size * 0.14);
  glass.addColorStop(0, "#7fd4d9");
  glass.addColorStop(0.35, "#2a7d8c");
  glass.addColorStop(0.72, "#173f52");
  glass.addColorStop(1, "#f5a84e");
  ctx.beginPath();
  ctx.moveTo(-size * 0.095, -size * 0.16);
  ctx.quadraticCurveTo(-size * 0.1, -size * 0.28, 0, -size * 0.305);
  ctx.quadraticCurveTo(size * 0.1, -size * 0.28, size * 0.095, -size * 0.16);
  ctx.quadraticCurveTo(0, -size * 0.12, -size * 0.095, -size * 0.16);
  ctx.closePath();
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = "#4a3428";
  ctx.lineWidth = size * 0.014;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.3);
  ctx.lineTo(0, -size * 0.145);
  ctx.strokeStyle = "rgba(58, 40, 30, 0.85)";
  ctx.lineWidth = size * 0.01;
  ctx.stroke();
  // Sunset glint across the glass.
  ctx.beginPath();
  ctx.moveTo(-size * 0.075, -size * 0.26);
  ctx.lineTo(-size * 0.02, -size * 0.17);
  ctx.strokeStyle = "rgba(255, 226, 170, 0.8)";
  ctx.lineWidth = size * 0.016;
  ctx.stroke();

  // Teal cheatlines converging toward the nose, cabin windows above them
  // shrinking with distance.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * size * 0.125, -size * 0.1);
    ctx.quadraticCurveTo(side * size * 0.162, size * 0.1, side * size * 0.135, size * 0.3);
    ctx.lineTo(side * size * 0.108, size * 0.305);
    ctx.quadraticCurveTo(side * size * 0.138, size * 0.1, side * size * 0.102, -size * 0.1);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? "#1d93a1" : "#14616d";
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const y = -size * 0.04 + i * size * 0.11;
      const x = side * size * (0.14 + i * 0.008);
      ctx.beginPath();
      ctx.ellipse(x, y, size * (0.014 + i * 0.003), size * (0.024 + i * 0.005), side * 0.1, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 190, 100, 0.9)";
      ctx.fill();
      ctx.strokeStyle = "rgba(70, 44, 30, 0.55)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  // Rear cargo door on the face nearest the camera — the clearest cue
  // that we are looking at the back of the plane.
  ctx.strokeStyle = "rgba(90, 60, 40, 0.55)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-size * 0.088, size * 0.2);
  ctx.quadraticCurveTo(0, size * 0.17, size * 0.088, size * 0.2);
  ctx.quadraticCurveTo(size * 0.1, size * 0.3, size * 0.07, size * 0.385);
  ctx.quadraticCurveTo(0, size * 0.41, -size * 0.07, size * 0.385);
  ctx.quadraticCurveTo(-size * 0.1, size * 0.3, -size * 0.088, size * 0.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.095, size * 0.3);
  ctx.quadraticCurveTo(0, size * 0.325, size * 0.095, size * 0.3);
  ctx.stroke();
  if (state.plane.hull < 55) drawDamageScars(ctx, 0, size);
}

// Tall orange fin rising from the tail toward the camera, with the gull
// mark, registration, rudder hinge and a blinking beacon on top.
function drawFin(ctx, size, time) {
  const fin = ctx.createLinearGradient(-size * 0.06, 0, size * 0.06, 0);
  fin.addColorStop(0, "#ff9a4d");
  fin.addColorStop(0.55, "#f07a35");
  fin.addColorStop(1, "#b84a24");
  ctx.beginPath();
  ctx.moveTo(-size * 0.072, size * 0.24);
  ctx.quadraticCurveTo(-size * 0.08, -size * 0.04, -size * 0.045, -size * 0.24);
  ctx.quadraticCurveTo(0, -size * 0.29, size * 0.045, -size * 0.24);
  ctx.quadraticCurveTo(size * 0.08, -size * 0.04, size * 0.072, size * 0.24);
  ctx.quadraticCurveTo(0, size * 0.28, -size * 0.052, size * 0.24);
  ctx.closePath();
  ctx.fillStyle = fin;
  ctx.fill();
  ctx.strokeStyle = "rgba(90, 44, 24, 0.6)";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Dorsal fillet running forward along the roof toward the wing.
  ctx.beginPath();
  ctx.moveTo(-size * 0.03, -size * 0.18);
  ctx.quadraticCurveTo(0, -size * 0.13, size * 0.03, -size * 0.18);
  ctx.quadraticCurveTo(size * 0.02, -size * 0.05, 0, -size * 0.04);
  ctx.quadraticCurveTo(-size * 0.02, -size * 0.05, -size * 0.03, -size * 0.18);
  ctx.closePath();
  ctx.fillStyle = "rgba(201, 90, 44, 0.65)";
  ctx.fill();
  // White gull mark and registration.
  ctx.strokeStyle = "rgba(255, 244, 220, 0.95)";
  ctx.lineWidth = size * 0.018;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-size * 0.03, -size * 0.08);
  ctx.quadraticCurveTo(0, -size * 0.14, size * 0.03, -size * 0.08);
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 244, 220, 0.92)";
  ctx.font = `bold ${Math.round(size * 0.05)}px Verdana, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("SC", 0, size * 0.03);
  // Rudder hinge line and trim tab.
  ctx.strokeStyle = "rgba(90, 44, 24, 0.65)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(size * 0.026, -size * 0.16);
  ctx.quadraticCurveTo(size * 0.036, size * 0.04, size * 0.03, size * 0.23);
  ctx.stroke();
  ctx.strokeRect(size * 0.006, size * 0.1, size * 0.022, size * 0.09);
  // Beacon on top of the fin.
  if (Math.sin(time * 5.2) > 0.55) {
    ctx.beginPath();
    ctx.arc(0, -size * 0.285, size * 0.02, 0, Math.PI * 2);
    ctx.fillStyle = "#ff3b30";
    ctx.shadowColor = "#ff3b30";
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

// Main gear hanging below the nacelles, wheels seen from behind as
// vertical tyre ovals with spat fairings. The gear is ahead of the
// tail, so it is drawn before the stabiliser: where a strut crosses
// the tail blade, the blade passes in front of it.
function drawLandingGear(ctx, size) {
  for (const side of [-1, 1]) {
    ctx.strokeStyle = "#5e4a36";
    ctx.lineWidth = size * 0.026;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(side * size * 0.48, size * 0.06);
    ctx.lineTo(side * size * 0.5, size * 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(side * size * 0.16, size * 0.22);
    ctx.lineTo(side * size * 0.42, size * 0.32);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(side * size * 0.505, size * 0.37, size * 0.045, size * 0.082, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#2e2a33";
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(side * size * 0.505, size * 0.335, size * 0.048, size * 0.055, 0, Math.PI, 0);
    ctx.fillStyle = side < 0 ? "#e8d9b8" : "#c4a87e";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(side * size * 0.505, size * 0.38, size * 0.018, 0, Math.PI * 2);
    ctx.fillStyle = "#8a6a4a";
    ctx.fill();
  }
}

function drawDamageScars(ctx, centerX, size) {
  ctx.strokeStyle = "rgba(40, 32, 34, 0.75)";
  ctx.lineWidth = size * 0.012;
  for (let i = 0; i < 3; i++) {
    const x = centerX + Math.sin(i * 7.3) * size * 0.06;
    const y = -size * 0.05 + i * size * 0.09;
    ctx.beginPath();
    ctx.moveTo(x - size * 0.04, y);
    ctx.lineTo(x + size * 0.015, y + size * 0.035);
    ctx.lineTo(x + size * 0.05, y - size * 0.01);
    ctx.stroke();
  }
}

// Medical crate slung under the belly, hanging below the tail cone.
function drawSlungCrate(ctx, size, time) {
  const sway = Math.sin(time * 2.2) * size * 0.02;
  ctx.strokeStyle = "rgba(60, 44, 32, 0.9)";
  ctx.lineWidth = size * 0.012;
  ctx.beginPath();
  ctx.moveTo(-size * 0.08, size * 0.36);
  ctx.lineTo(sway - size * 0.07, size * 0.47);
  ctx.moveTo(size * 0.08, size * 0.36);
  ctx.lineTo(sway + size * 0.07, size * 0.47);
  ctx.stroke();
  const crate = ctx.createLinearGradient(sway - size * 0.095, 0, sway + size * 0.095, 0);
  crate.addColorStop(0, "#c98d4a");
  crate.addColorStop(1, "#8a5c2a");
  ctx.fillStyle = crate;
  ctx.fillRect(sway - size * 0.095, size * 0.47, size * 0.19, size * 0.13);
  ctx.strokeStyle = "#7a4f22";
  ctx.lineWidth = 2;
  ctx.strokeRect(sway - size * 0.095, size * 0.47, size * 0.19, size * 0.13);
  ctx.beginPath();
  ctx.moveTo(sway - size * 0.095, size * 0.535);
  ctx.lineTo(sway + size * 0.095, size * 0.535);
  ctx.stroke();
  ctx.fillStyle = "#f4ead2";
  ctx.font = `bold ${Math.round(size * 0.055)}px Verdana, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("✚", sway, size * 0.565);
}

function drawNavLights(ctx, size, time) {
  const blink = Math.sin(time * 5.2) > 0.55;
  const lights = [
    { x: -size * 1.02, y: -size * 0.178, color: "#ff4a3c" },
    { x: size * 1.02, y: -size * 0.178, color: "#3ce87a" },
    { x: 0, y: size * 0.42, color: "#ffffff" },
  ];
  for (const light of lights) {
    ctx.beginPath();
    ctx.arc(light.x, light.y, size * 0.02, 0, Math.PI * 2);
    ctx.fillStyle = light.color;
    ctx.shadowColor = light.color;
    ctx.shadowBlur = blink ? 16 : 5;
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

// Exhaust puffs stream back toward the camera: down and growing.
function drawExhaustPuffs(ctx, cx, cy, size, state) {
  const { plane, time } = state;
  if (plane.throttle < 0.15) return;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const phase = (time * 2.4 + i * 0.25 + (side > 0 ? 0.12 : 0)) % 1;
      const x = cx + side * size * (0.56 + phase * 0.16) + Math.sin(plane.roll) * size * 0.2;
      const y = cy + size * (0.14 + phase * 0.4);
      ctx.beginPath();
      ctx.arc(x, y, size * (0.018 + phase * 0.05), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(235, 228, 220, ${(1 - phase) * 0.26 * plane.throttle})`;
      ctx.fill();
    }
  }
}

// Cockpit view: dashboard along the bottom, nose in the middle and both
// wing propellers spinning at the edges of the glass.
function drawCockpit(ctx, width, height, state) {
  const { plane, time } = state;
  for (const side of [-1, 1]) {
    const hubX = width / 2 + side * width * 0.34;
    const hubY = height * 0.62;
    const radius = height * 0.3;
    ctx.beginPath();
    ctx.ellipse(hubX, hubY, radius * 0.42, radius, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(235, 228, 215, ${0.06 + plane.throttle * 0.09})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 214, 160, ${0.3 + plane.throttle * 0.3})`;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    const spin = time * (16 + plane.throttle * 52) * side;
    ctx.strokeStyle = "rgba(43, 34, 36, 0.85)";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    for (let blade = 0; blade < 3; blade++) {
      const angle = spin + (blade / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(hubX, hubY);
      ctx.lineTo(hubX + Math.cos(angle) * radius * 0.42, hubY + Math.sin(angle) * radius);
      ctx.stroke();
    }
  }
  ctx.save();
  ctx.translate(width / 2, height * 0.98);
  ctx.rotate(plane.roll * 0.9);
  const dash = ctx.createLinearGradient(0, -height * 0.34, 0, 0);
  dash.addColorStop(0, "#3a3040");
  dash.addColorStop(1, "#1d1826");
  ctx.beginPath();
  ctx.moveTo(-width * 0.62, height * 0.06);
  ctx.quadraticCurveTo(0, -height * 0.4, width * 0.62, height * 0.06);
  ctx.lineTo(width * 0.62, height * 0.1);
  ctx.lineTo(-width * 0.62, height * 0.1);
  ctx.closePath();
  ctx.fillStyle = dash;
  ctx.fill();
  // Smooth nose cowling between the two props.
  ctx.beginPath();
  ctx.ellipse(0, -height * 0.3, width * 0.085, height * 0.075, 0, 0, Math.PI * 2);
  const nose = ctx.createLinearGradient(-width * 0.08, 0, width * 0.08, 0);
  nose.addColorStop(0, "#c98d5a");
  nose.addColorStop(1, "#8a5a36");
  ctx.fillStyle = nose;
  ctx.fill();
  // Window pillars.
  ctx.fillStyle = "#241e30";
  ctx.fillRect(-width * 0.52, -height * 1.02, width * 0.035, height * 0.75);
  ctx.fillRect(width * 0.485, -height * 1.02, width * 0.035, height * 0.75);
  ctx.restore();
}
