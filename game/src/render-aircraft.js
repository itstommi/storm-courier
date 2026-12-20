// The courier jet from the chase camera: a modern twin-engine business
// jet seen from BEHIND and slightly above, flying away from the viewer
// toward the horizon. KLM-style bright-blue fuselage with white belly and accents foreshortened — tail and
// swept stabiliser big and low, nose small and high, low swept wing
// with upturned winglets, two jet nacelles slung under the wing with
// glowing exhaust nozzles facing the camera. In cockpit view the same
// file draws a modern glass dashboard and the long nose ahead.

export function drawAircraft(ctx, width, height, state) {
  if (state.camMode === "cockpit") {
    drawCockpit(ctx, width, height, state);
    return;
  }
  const { plane, time } = state;
  const cx = width / 2;
  const cy = height * 0.675 + plane.pitch * -height * 0.1;
  const bank = plane.roll * 0.85;
  const size = Math.min(width, height) * 0.365;

  drawJetExhaust(ctx, cx, cy, size, state);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(bank);
  // Far to near: jet nacelles first — they sit tucked under the
  // wing, so the wing drawn next naturally covers the top of each
  // nacelle and only the nozzle below stays visible. Then gear
  // (only at approach speed), swept stabiliser at the tail,
  // fuselage over the roots, fin over the rear fuselage, cargo pod.
  drawJetEngine(ctx, size, -1, plane.throttle, time);
  drawJetEngine(ctx, size, 1, plane.throttle, time);
  drawSweptWing(ctx, size, time);
  // Main gear hangs BEHIND the wing (lower in frame, nearer the
  // camera); the stabiliser at the tail then crosses in front of
  // its struts. The small nose gear sits ahead of the wing and is
  // drawn last so it stays visible in front of the wing root.
  if (plane.speed < 42) drawMainGear(ctx, size);
  drawStabiliser(ctx, size);
  drawFuselage(ctx, size, state);
  drawFin(ctx, size, time);
  if (plane.speed < 42) drawNoseGear(ctx, size);
  if (plane.packageLoaded) drawCargoPod(ctx, size, time);
  drawNavLights(ctx, size, time);
  ctx.restore();
}

// Low swept wing from behind: root chord long, tips swept back toward
// the camera (lower in frame) and ending in tall upturned winglets —
// the silhouette cue that reads "modern jet" even at thumbnail size.
function drawSweptWing(ctx, size, time) {
  const flex = Math.sin(time * 7) * size * 0.005;
  for (const side of [-1, 1]) {
    const tipX = side * size * 1.14;
    const tipY = size * 0.1 + flex * side;
    const gradient = ctx.createLinearGradient(0, -size * 0.12, 0, size * 0.24);
    if (side < 0) {
      gradient.addColorStop(0, "#35b6e8");
      gradient.addColorStop(0.55, "#1298d6");
      gradient.addColorStop(1, "#075d8f");
    } else {
      gradient.addColorStop(0, "#1fa5dd");
      gradient.addColorStop(0.55, "#0d84bd");
      gradient.addColorStop(1, "#064e7a");
    }
    // Wing blade: leading edge sweeps from the root high/far down-back
    // to the tip; trailing edge returns with a kink at the engine.
    ctx.beginPath();
    ctx.moveTo(side * size * 0.06, -size * 0.1);
    ctx.quadraticCurveTo(side * size * 0.62, -size * 0.04, tipX, tipY - size * 0.035);
    ctx.lineTo(tipX, tipY + size * 0.02);
    ctx.quadraticCurveTo(side * size * 0.66, size * 0.13, side * size * 0.34, size * 0.17);
    ctx.quadraticCurveTo(side * size * 0.16, size * 0.2, side * size * 0.07, size * 0.19);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.strokeStyle = "rgba(28, 42, 56, 0.55)";
    ctx.lineWidth = 2;
    ctx.stroke();
    // Dark graphite underside band along the trailing edge.
    ctx.beginPath();
    ctx.moveTo(side * size * 0.1, size * 0.155);
    ctx.quadraticCurveTo(side * size * 0.62, size * 0.1, tipX, tipY + size * 0.012);
    ctx.lineTo(tipX, tipY + size * 0.02);
    ctx.quadraticCurveTo(side * size * 0.66, size * 0.13, side * size * 0.34, size * 0.17);
    ctx.quadraticCurveTo(side * size * 0.18, size * 0.195, side * size * 0.1, size * 0.185);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? "rgba(240, 248, 252, 0.6)" : "rgba(38, 52, 66, 0.6)";
    ctx.fill();
    // White accent stripe sweeping to the tip.
    ctx.beginPath();
    ctx.moveTo(side * size * 0.3, size * 0.005);
    ctx.quadraticCurveTo(side * size * 0.72, size * 0.035, side * size * 1.06, tipY - size * 0.018);
    ctx.lineTo(side * size * 1.06, tipY + size * 0.008);
    ctx.quadraticCurveTo(side * size * 0.7, size * 0.062, side * size * 0.3, size * 0.035);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? "#ffffff" : "#e3f2fa";
    ctx.fill();
    // Panel lines: flap and aileron hinges.
    ctx.strokeStyle = "rgba(40, 58, 74, 0.4)";
    ctx.lineWidth = 1.5;
    for (const [x0, y0, x1, y1] of [[0.24, 0.12, 0.58, 0.1], [0.66, 0.095, 1.0, 0.085]]) {
      ctx.beginPath();
      ctx.moveTo(side * size * x0, size * y0);
      ctx.lineTo(side * size * x1, size * (y1 + flex * side / size));
      ctx.stroke();
    }
    // Winglet: tall blade curving up from the tip, blue-white.
    ctx.beginPath();
    ctx.moveTo(tipX - side * size * 0.055, tipY + size * 0.015);
    ctx.quadraticCurveTo(tipX + side * size * 0.01, tipY - size * 0.1, tipX + side * size * 0.035, tipY - size * 0.21);
    ctx.quadraticCurveTo(tipX + side * size * 0.055, tipY - size * 0.1, tipX + side * size * 0.02, tipY + size * 0.02);
    ctx.closePath();
    const winglet = ctx.createLinearGradient(tipX, tipY - size * 0.21, tipX, tipY);
    winglet.addColorStop(0, "#ffffff");
    winglet.addColorStop(1, side < 0 ? "#0d84bd" : "#075d8f");
    ctx.fillStyle = winglet;
    ctx.fill();
    ctx.strokeStyle = "rgba(90, 44, 24, 0.55)";
    ctx.stroke();
  }
}

// Jet nacelle tucked under the wing, seen from behind: nothing
// pokes out ahead of the leading edge — the wing, drawn after
// this, covers the nacelle top, and the dark exhaust nozzle faces
// the camera below the trailing edge with a hot glow core.
function drawJetEngine(ctx, size, side, throttle, time) {
  const x = side * size * 0.54;
  const cy = size * 0.225;
  const rx = size * 0.09;
  const ry = size * 0.1;
  // Short pylon from the wing underside to the nacelle top; its upper
  // part is covered when the wing is drawn over it.
  ctx.beginPath();
  ctx.moveTo(x - size * 0.026, size * 0.06);
  ctx.lineTo(x + size * 0.03, size * 0.06);
  ctx.lineTo(x + size * 0.042, cy - ry * 0.72);
  ctx.lineTo(x - size * 0.04, cy - ry * 0.72);
  ctx.closePath();
  const pylon = ctx.createLinearGradient(x - size * 0.04, 0, x + size * 0.04, 0);
  pylon.addColorStop(0, side < 0 ? "#5d7186" : "#42566a");
  pylon.addColorStop(1, side < 0 ? "#33465c" : "#24364a");
  ctx.fillStyle = pylon;
  ctx.fill();
  ctx.strokeStyle = "rgba(20, 32, 46, 0.65)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // White pylon leading-edge stripe.
  ctx.beginPath();
  ctx.moveTo(x - size * 0.026, size * 0.06);
  ctx.lineTo(x - size * 0.012, size * 0.06);
  ctx.lineTo(x - size * 0.024, cy - ry * 0.72);
  ctx.lineTo(x - size * 0.04, cy - ry * 0.72);
  ctx.closePath();
  ctx.fillStyle = side < 0 ? "#ffffff" : "#e3f2fa";
  ctx.fill();
  // Soft shadow the pod casts on itself-side air/terrain below wing.
  ctx.beginPath();
  ctx.ellipse(x + size * 0.012, cy + ry * 1.04, rx * 0.92, ry * 0.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(24, 36, 50, 0.28)";
  ctx.fill();
  // Nacelle body, pearl metallic with sun from the left.
  const body = ctx.createRadialGradient(x - rx * 0.45, cy - ry * 0.5, rx * 0.12, x, cy, rx * 1.3);
  if (side < 0) {
    body.addColorStop(0, "#35b6e8");
    body.addColorStop(0.55, "#1298d6");
    body.addColorStop(1, "#075d8f");
  } else {
    body.addColorStop(0, "#1fa5dd");
    body.addColorStop(0.55, "#0d84bd");
    body.addColorStop(1, "#064e7a");
  }
  ctx.beginPath();
  ctx.ellipse(x, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = "rgba(28, 42, 56, 0.6)";
  ctx.lineWidth = 2;
  ctx.stroke();
  // White cheatline wrapping the pod.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = side < 0 ? "#ffffff" : "#d9edf7";
  ctx.fillRect(x - rx, cy - ry * 0.52, rx * 2, size * 0.026);
  ctx.restore();
  // Exhaust nozzle: dark ring, turbine disc, hot core.
  ctx.beginPath();
  ctx.ellipse(x, cy + size * 0.012, rx * 0.66, ry * 0.66, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#141a21";
  ctx.fill();
  ctx.strokeStyle = "#3c4c5c";
  ctx.lineWidth = size * 0.012;
  ctx.stroke();
  const flicker = 0.9 + Math.sin(time * 31 + side * 2) * 0.1;
  const glow = ctx.createRadialGradient(x, cy + size * 0.012, 1, x, cy + size * 0.012, rx * 0.55);
  glow.addColorStop(0, `rgba(255, 236, 190, ${0.95 * flicker})`);
  glow.addColorStop(0.35, `rgba(255, 150, 60, ${(0.35 + throttle * 0.55) * flicker})`);
  glow.addColorStop(1, "rgba(200, 60, 30, 0)");
  ctx.beginPath();
  ctx.ellipse(x, cy + size * 0.012, rx * 0.55, ry * 0.55, 0, 0, Math.PI * 2);
  ctx.fillStyle = glow;
  ctx.fill();
  // Turbine blades hint.
  ctx.strokeStyle = "rgba(20, 26, 33, 0.65)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + time * (2 + throttle * 9) * side;
    ctx.beginPath();
    ctx.moveTo(x, cy + size * 0.012);
    ctx.lineTo(x + Math.cos(a) * rx * 0.5, cy + size * 0.012 + Math.sin(a) * ry * 0.5);
    ctx.stroke();
  }
}

// Swept horizontal stabiliser at the tail, nearest the camera, with
// white tips echoing the winglets.
function drawStabiliser(ctx, size) {
  for (const side of [-1, 1]) {
    const tipX = side * size * 0.44;
    const tipY = size * 0.3;
    const gradient = ctx.createLinearGradient(0, size * 0.22, 0, size * 0.42);
    gradient.addColorStop(0, side < 0 ? "#35b6e8" : "#1fa5dd");
    gradient.addColorStop(1, side < 0 ? "#0a6ea8" : "#064e7a");
    ctx.beginPath();
    ctx.moveTo(side * size * 0.04, size * 0.3);
    ctx.quadraticCurveTo(side * size * 0.34, size * 0.27, tipX, tipY - size * 0.02);
    ctx.lineTo(tipX, tipY + size * 0.025);
    ctx.quadraticCurveTo(side * size * 0.34, size * 0.35, side * size * 0.05, size * 0.385);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.strokeStyle = "rgba(28, 42, 56, 0.5)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(side * size * 0.35, tipY - size * 0.012);
    ctx.lineTo(tipX, tipY - size * 0.02);
    ctx.lineTo(tipX, tipY + size * 0.025);
    ctx.lineTo(side * size * 0.35, tipY + size * 0.032);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? "#ffffff" : "#e3f2fa";
    ctx.fill();
  }
}

// Sleek fuselage foreshortened: pointed nose high and small, dark glass
// cockpit band, bright blue skin, white cheatline converging
// to the nose, oval cabin windows, tapered tail cone with APU exhaust.
function drawFuselage(ctx, size, state) {
  const body = ctx.createLinearGradient(-size * 0.15, 0, size * 0.15, 0);
  body.addColorStop(0, "#0d84bd");
  body.addColorStop(0.3, "#35b6e8");
  body.addColorStop(0.58, "#1298d6");
  body.addColorStop(1, "#075d8f");
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.38);
  ctx.quadraticCurveTo(-size * 0.055, -size * 0.34, -size * 0.09, -size * 0.2);
  ctx.quadraticCurveTo(-size * 0.135, -size * 0.02, -size * 0.142, size * 0.14);
  ctx.quadraticCurveTo(-size * 0.135, size * 0.3, -size * 0.085, size * 0.4);
  ctx.quadraticCurveTo(0, size * 0.45, size * 0.085, size * 0.4);
  ctx.quadraticCurveTo(size * 0.135, size * 0.3, size * 0.142, size * 0.14);
  ctx.quadraticCurveTo(size * 0.135, -size * 0.02, size * 0.09, -size * 0.2);
  ctx.quadraticCurveTo(size * 0.055, -size * 0.34, 0, -size * 0.38);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = "rgba(28, 42, 56, 0.5)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // White belly shading low on the rear face.
  ctx.save();
  ctx.clip();
  const belly = ctx.createLinearGradient(0, size * 0.18, 0, size * 0.46);
  belly.addColorStop(0, "rgba(255, 255, 255, 0)");
  belly.addColorStop(1, "rgba(255, 255, 255, 0.92)");
  ctx.fillStyle = belly;
  ctx.fillRect(-size * 0.16, size * 0.16, size * 0.32, size * 0.32);
  ctx.restore();

  // Roof spine highlight to the nose.
  ctx.beginPath();
  ctx.moveTo(-size * 0.018, -size * 0.34);
  ctx.quadraticCurveTo(-size * 0.03, -size * 0.02, -size * 0.018, size * 0.22);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.lineWidth = size * 0.024;
  ctx.lineCap = "round";
  ctx.stroke();

  // Dark glossy cockpit glass over the nose.
  const glass = ctx.createLinearGradient(-size * 0.09, -size * 0.34, size * 0.09, -size * 0.16);
  glass.addColorStop(0, "#b8f4ff");
  glass.addColorStop(0.3, "#0d4a73");
  glass.addColorStop(0.7, "#082f4d");
  glass.addColorStop(1, "#ffffff");
  ctx.beginPath();
  ctx.moveTo(-size * 0.082, -size * 0.18);
  ctx.quadraticCurveTo(-size * 0.088, -size * 0.31, 0, -size * 0.35);
  ctx.quadraticCurveTo(size * 0.088, -size * 0.31, size * 0.082, -size * 0.18);
  ctx.quadraticCurveTo(0, -size * 0.14, -size * 0.082, -size * 0.18);
  ctx.closePath();
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = "#16232f";
  ctx.lineWidth = size * 0.012;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.06, -size * 0.3);
  ctx.lineTo(-size * 0.015, -size * 0.19);
  ctx.strokeStyle = "rgba(200, 240, 255, 0.9)";
  ctx.lineWidth = size * 0.014;
  ctx.stroke();

  // Cheatlines and oval windows converging toward the nose.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * size * 0.105, -size * 0.12);
    ctx.quadraticCurveTo(side * size * 0.14, size * 0.1, side * size * 0.118, size * 0.32);
    ctx.lineTo(side * size * 0.092, size * 0.325);
    ctx.quadraticCurveTo(side * size * 0.116, size * 0.1, side * size * 0.084, -size * 0.12);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? "#ffffff" : "#d9edf7";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(side * size * 0.118, size * 0.3);
    ctx.quadraticCurveTo(side * size * 0.128, size * 0.16, side * size * 0.122, size * 0.02);
    ctx.lineTo(side * size * 0.132, size * 0.02);
    ctx.quadraticCurveTo(side * size * 0.138, size * 0.16, side * size * 0.13, size * 0.3);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? "#ffffff" : "#e3f2fa";
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const y = -size * 0.06 + i * size * 0.095;
      const x = side * size * (0.118 + i * 0.006);
      ctx.beginPath();
      ctx.ellipse(x, y, size * (0.012 + i * 0.0025), size * (0.02 + i * 0.004), side * 0.08, 0, Math.PI * 2);
      ctx.fillStyle = "#0b3556";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  // Tail cone APU exhaust on the rear face.
  ctx.beginPath();
  ctx.ellipse(size * 0.045, size * 0.36, size * 0.02, size * 0.026, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#141a21";
  ctx.fill();
  if (state.plane.hull < 55) drawDamageScars(ctx, 0, size);
}

// Swept fin: KLM-blue blade raking back toward the camera, white
// leading-edge cap, white gull mark, registration, blinking beacon.
function drawFin(ctx, size, time) {
  const fin = ctx.createLinearGradient(-size * 0.07, 0, size * 0.07, 0);
  fin.addColorStop(0, "#ffffff");
  fin.addColorStop(0.55, "#d9edf7");
  fin.addColorStop(1, "#064e7a");
  ctx.beginPath();
  ctx.moveTo(-size * 0.068, size * 0.26);
  ctx.quadraticCurveTo(-size * 0.075, -size * 0.02, -size * 0.038, -size * 0.26);
  ctx.quadraticCurveTo(0, -size * 0.315, size * 0.042, -size * 0.26);
  ctx.quadraticCurveTo(size * 0.078, -size * 0.02, size * 0.068, size * 0.26);
  ctx.quadraticCurveTo(0, size * 0.3, -size * 0.05, size * 0.26);
  ctx.closePath();
  ctx.fillStyle = fin;
  ctx.fill();
  ctx.strokeStyle = "rgba(10, 40, 52, 0.65)";
  ctx.lineWidth = 2;
  ctx.stroke();
  // White cap along the top.
  ctx.beginPath();
  ctx.moveTo(-size * 0.038, -size * 0.26);
  ctx.quadraticCurveTo(0, -size * 0.315, size * 0.042, -size * 0.26);
  ctx.quadraticCurveTo(size * 0.046, -size * 0.2, size * 0.04, -size * 0.17);
  ctx.quadraticCurveTo(0, -size * 0.21, -size * 0.036, -size * 0.17);
  ctx.quadraticCurveTo(-size * 0.042, -size * 0.2, -size * 0.038, -size * 0.26);
  ctx.closePath();
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 244, 220, 0.95)";
  ctx.lineWidth = size * 0.018;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-size * 0.03, -size * 0.06);
  ctx.quadraticCurveTo(0, -size * 0.12, size * 0.03, -size * 0.06);
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 244, 220, 0.95)";
  ctx.font = `bold ${Math.round(size * 0.05)}px Verdana, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("SC", 0, size * 0.05);
  ctx.strokeStyle = "rgba(6, 32, 42, 0.7)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(size * 0.028, -size * 0.14);
  ctx.quadraticCurveTo(size * 0.038, size * 0.05, size * 0.032, size * 0.25);
  ctx.stroke();
  if (Math.sin(time * 5.2) > 0.55) {
    ctx.beginPath();
    ctx.arc(0, -size * 0.31, size * 0.02, 0, Math.PI * 2);
    ctx.fillStyle = "#ff3b30";
    ctx.shadowColor = "#ff3b30";
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

// Gear only at approach speed, tricycle layout as on a real jet:
// big main wheels behind the wing, one small nose wheel ahead of it.
// Forward is up-frame in this chase view, so the nose wheel sits
// high and small (perspective), the mains low and large.

// Main gear: struts drop from the wing underside behind the trailing
// edge, ending in the big wheels below/behind the wing.
function drawMainGear(ctx, size) {
  for (const side of [-1, 1]) {
    // Gear door along the strut.
    ctx.beginPath();
    ctx.moveTo(side * size * 0.325, size * 0.2);
    ctx.lineTo(side * size * 0.365, size * 0.2);
    ctx.lineTo(side * size * 0.4, size * 0.44);
    ctx.lineTo(side * size * 0.355, size * 0.44);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? "#1298d6" : "#0d84bd";
    ctx.fill();
    ctx.strokeStyle = "rgba(20, 24, 54, 0.6)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Oleo strut.
    ctx.strokeStyle = "#c7d3e0";
    ctx.lineWidth = size * 0.026;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(side * size * 0.345, size * 0.18);
    ctx.lineTo(side * size * 0.39, size * 0.45);
    ctx.stroke();
    ctx.strokeStyle = "#42566a";
    ctx.lineWidth = size * 0.012;
    ctx.beginPath();
    ctx.moveTo(side * size * 0.345, size * 0.18);
    ctx.lineTo(side * size * 0.372, size * 0.33);
    ctx.stroke();
    // Big main wheel, clearly larger than the nose wheel.
    ctx.beginPath();
    ctx.ellipse(side * size * 0.395, size * 0.525, size * 0.052, size * 0.095, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#14181f";
    ctx.fill();
    ctx.strokeStyle = "rgba(220, 232, 244, 0.55)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(side * size * 0.395, size * 0.53, size * 0.024, size * 0.045, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#9fb2c3";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(side * size * 0.395, size * 0.53, size * 0.011, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
  }
}

// Nose gear: short strut under the forward fuselage, twin small
// wheels ahead of the wing leading edge (above it in frame).
function drawNoseGear(ctx, size) {
  // One small wheel on the centreline under the forward fuselage.
  // In this chase view it projects between the main wheels but
  // higher in frame (farther ahead) and clearly smaller: the
  // classic tricycle triangle, nose wheel ahead of the wing,
  // big mains behind it.
  ctx.strokeStyle = "#c7d3e0";
  ctx.lineWidth = size * 0.02;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, size * 0.24);
  ctx.lineTo(0, size * 0.325);
  ctx.stroke();
  ctx.strokeStyle = "#8fa4b8";
  ctx.lineWidth = size * 0.011;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, size * 0.3);
    ctx.lineTo(side * size * 0.032, size * 0.355);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(0, size * 0.365, size * 0.028, size * 0.05, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#14181f";
  ctx.fill();
  ctx.strokeStyle = "rgba(220, 232, 244, 0.85)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, size * 0.365, size * 0.011, size * 0.021, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#9fb2c3";
  ctx.fill();
}

function drawDamageScars(ctx, centerX, size) {
  ctx.strokeStyle = "rgba(30, 38, 46, 0.75)";
  ctx.lineWidth = size * 0.012;
  for (let i = 0; i < 3; i++) {
    const x = centerX + Math.sin(i * 7.3) * size * 0.055;
    const y = -size * 0.02 + i * size * 0.09;
    ctx.beginPath();
    ctx.moveTo(x - size * 0.038, y);
    ctx.lineTo(x + size * 0.014, y + size * 0.033);
    ctx.lineTo(x + size * 0.048, y - size * 0.01);
    ctx.stroke();
  }
}

// Sleek cargo pod under the belly instead of a slung crate.
function drawCargoPod(ctx, size, time) {
  const sway = Math.sin(time * 2.2) * size * 0.008;
  const pod = ctx.createLinearGradient(sway - size * 0.09, 0, sway + size * 0.09, 0);
  pod.addColorStop(0, "#1fa5dd");
  pod.addColorStop(0.5, "#35b6e8");
  pod.addColorStop(1, "#075d8f");
  ctx.beginPath();
  ctx.moveTo(sway, size * 0.42);
  ctx.quadraticCurveTo(sway - size * 0.095, size * 0.46, sway - size * 0.09, size * 0.53);
  ctx.quadraticCurveTo(sway, size * 0.58, sway + size * 0.09, size * 0.53);
  ctx.quadraticCurveTo(sway + size * 0.095, size * 0.46, sway, size * 0.42);
  ctx.closePath();
  ctx.fillStyle = pod;
  ctx.fill();
  ctx.strokeStyle = "rgba(28, 42, 56, 0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(sway - size * 0.088, size * 0.5, size * 0.176, size * 0.018);
  ctx.fillStyle = "#d9edf7";
  ctx.font = `bold ${Math.round(size * 0.05)}px Verdana, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("✚", sway, size * 0.495);
}

function drawNavLights(ctx, size, time) {
  const blink = Math.sin(time * 5.2) > 0.55;
  const lights = [
    { x: -size * 1.155, y: size * 0.055, color: "#ff4a3c" },
    { x: size * 1.155, y: size * 0.055, color: "#3ce87a" },
    { x: 0, y: size * 0.445, color: "#35b6e8" },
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

// Jet exhaust: heat shimmer cone and faint contrail puffs streaming
// back toward the camera from each nozzle.
function drawJetExhaust(ctx, cx, cy, size, state) {
  const { plane, time } = state;
  if (plane.throttle < 0.12) return;
  for (const side of [-1, 1]) {
    const nx = cx + side * size * 0.54 + Math.sin(plane.roll) * size * 0.1;
    const ny = cy + size * 0.235;
    const cone = ctx.createRadialGradient(nx, ny, 2, nx, ny + size * 0.3, size * 0.34);
    cone.addColorStop(0, `rgba(255, 170, 80, ${0.34 * plane.throttle})`);
    cone.addColorStop(1, "rgba(255, 150, 60, 0)");
    ctx.beginPath();
    ctx.ellipse(nx, ny + size * 0.16, size * 0.075, size * 0.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = cone;
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const phase = (time * 2.8 + i * 0.25 + (side > 0 ? 0.12 : 0)) % 1;
      const x = nx + side * size * phase * 0.1;
      const y = ny + size * (0.12 + phase * 0.42);
      ctx.beginPath();
      ctx.arc(x, y, size * (0.016 + phase * 0.045), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(240, 244, 248, ${(1 - phase) * 0.22 * plane.throttle})`;
      ctx.fill();
    }
  }
}

// Cockpit view: modern glass dashboard, long sleek nose, wing roots
// and engine pods at the edges of the glass. No propellers.
function drawCockpit(ctx, width, height, state) {
  const { plane } = state;
  for (const side of [-1, 1]) {
    // Swept wing root sweeping out of frame.
    ctx.beginPath();
    ctx.moveTo(width / 2 + side * width * 0.05, height * 0.78);
    ctx.quadraticCurveTo(width / 2 + side * width * 0.34, height * 0.72, width / 2 + side * width * 0.56, height * 0.6);
    ctx.lineTo(width / 2 + side * width * 0.56, height * 0.66);
    ctx.quadraticCurveTo(width / 2 + side * width * 0.32, height * 0.8, width / 2 + side * width * 0.05, height * 0.86);
    ctx.closePath();
    const wing = ctx.createLinearGradient(0, height * 0.6, 0, height * 0.86);
    wing.addColorStop(0, "#1fa5dd");
    wing.addColorStop(1, "#075d8f");
    ctx.fillStyle = wing;
    ctx.fill();
    // Engine pod tucked under the wing surface, nothing ahead of it.
    const ex = width / 2 + side * width * 0.3;
    const ey = height * 0.825;
    ctx.beginPath();
    ctx.moveTo(ex - width * 0.014, height * 0.735);
    ctx.lineTo(ex + width * 0.014, height * 0.735);
    ctx.lineTo(ex + width * 0.02, ey - height * 0.04);
    ctx.lineTo(ex - width * 0.02, ey - height * 0.04);
    ctx.closePath();
    ctx.fillStyle = "#42566a";
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(ex, ey, width * 0.045, height * 0.055, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#0d84bd";
    ctx.fill();
    ctx.strokeStyle = "rgba(28, 42, 56, 0.6)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(ex, ey - height * 0.018, width * 0.032, height * 0.034, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#141a21";
    ctx.fill();
  }
  ctx.save();
  ctx.translate(width / 2, height * 0.98);
  ctx.rotate(plane.roll * 0.9);
  const dash = ctx.createLinearGradient(0, -height * 0.34, 0, 0);
  dash.addColorStop(0, "#2c3846");
  dash.addColorStop(1, "#121a23");
  ctx.beginPath();
  ctx.moveTo(-width * 0.62, height * 0.06);
  ctx.quadraticCurveTo(0, -height * 0.4, width * 0.62, height * 0.06);
  ctx.lineTo(width * 0.62, height * 0.1);
  ctx.lineTo(-width * 0.62, height * 0.1);
  ctx.closePath();
  ctx.fillStyle = dash;
  ctx.fill();
  // Glass displays.
  for (const side of [-1, 1]) {
    ctx.fillStyle = "#0d2b3a";
    ctx.fillRect(side * width * 0.3 - width * 0.09, -height * 0.24, width * 0.18, height * 0.13);
    ctx.strokeStyle = "#2ec4d6";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(side * width * 0.3 - width * 0.09, -height * 0.24, width * 0.18, height * 0.13);
    ctx.beginPath();
    ctx.arc(side * width * 0.3, -height * 0.175, height * 0.038, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
  }
  // Long sleek nose ahead.
  ctx.beginPath();
  ctx.ellipse(0, -height * 0.32, width * 0.07, height * 0.09, 0, 0, Math.PI * 2);
  const nose = ctx.createLinearGradient(-width * 0.07, 0, width * 0.07, 0);
  nose.addColorStop(0, "#35b6e8");
  nose.addColorStop(1, "#075d8f");
  ctx.fillStyle = nose;
  ctx.fill();
  ctx.fillStyle = "#16232f";
  ctx.fillRect(-width * 0.52, -height * 1.02, width * 0.03, height * 0.75);
  ctx.fillRect(width * 0.49, -height * 1.02, width * 0.03, height * 0.75);
  ctx.restore();
}
