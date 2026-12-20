// Flight instruments and mission furniture: speed and altitude tapes, a
// heading strip, fuel and hull gauges, a minimap, the guidance diamond and
// the title / crash / home-safe screens.

import { headingDegrees } from "./flight-physics.js";
import { currentJob, jobTargetPoint } from "./missions.js";
import { ISLANDS } from "./world-archipelago.js";

const INK = "#fff3da";
const AMBER = "#ffb84d";
const TEAL = "#5fe3d0";
const PANEL = "rgba(18, 16, 34, 0.46)";

export function drawHud(ctx, width, height, state, camera) {
  const { plane, round, time } = state;
  drawHeadingStrip(ctx, width, plane);
  drawSpeedTape(ctx, height, plane);
  drawAltitudeTape(ctx, width, height, plane);
  drawFlightPathMarker(ctx, width, height, plane);
  drawMissionCard(ctx, round);
  drawScoreBoard(ctx, width, round, state);
  drawFuelAndHull(ctx, height, plane, time);
  drawThrottleArc(ctx, width, height, plane);
  drawMinimap(ctx, width, height, state);
  drawGuidanceDiamond(ctx, width, height, state, camera);
  drawWarnings(ctx, width, height, state, time);
  if (round.message && time < round.messageUntil) drawBanner(ctx, width, height, round.message);
  if (state.screen === "title") drawTitleScreen(ctx, width, height, time);
  if (state.screen === "crashed") drawCrashScreen(ctx, width, height, round);
  if (state.screen === "finished") drawFinishedScreen(ctx, width, height, round, state);
  if (state.paused) drawBanner(ctx, width, height, "PAUSED — P TO FLY ON");
}

function panel(ctx, x, y, w, h, radius = 12) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 214, 150, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawHeadingStrip(ctx, width, plane) {
  const heading = headingDegrees(plane);
  const stripW = Math.min(460, width * 0.42);
  const x = width / 2 - stripW / 2;
  panel(ctx, x, 14, stripW, 44, 10);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, 14, stripW, 44, 10);
  ctx.clip();
  ctx.font = "bold 17px Verdana, sans-serif";
  ctx.textAlign = "center";
  const names = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" };
  for (let deg = -90; deg <= 90; deg += 15) {
    const value = ((Math.round(heading / 15) * 15 + deg) % 360 + 360) % 360;
    const offset = ((value - heading + 540) % 360) - 180;
    const tickX = width / 2 + offset * (stripW / 130);
    ctx.fillStyle = names[value] ? AMBER : "rgba(255, 243, 218, 0.75)";
    ctx.fillText(names[value] || String(value).padStart(3, "0"), tickX, 34);
    ctx.fillRect(tickX - 1, 42, 2, 9);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(width / 2 - 9, 58);
  ctx.lineTo(width / 2 + 9, 58);
  ctx.lineTo(width / 2, 47);
  ctx.closePath();
  ctx.fillStyle = AMBER;
  ctx.fill();
  ctx.font = "bold 15px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.fillText(`HDG ${String(Math.round(heading)).padStart(3, "0")}°`, width / 2, 78);
}

function drawSpeedTape(ctx, height, plane) {
  const x = 22;
  const tapeH = Math.min(320, height * 0.5);
  const y = height / 2 - tapeH / 2;
  panel(ctx, x, y, 86, tapeH, 12);
  ctx.font = "bold 14px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = TEAL;
  ctx.fillText("SPEED", x + 43, y + 22);
  const knots = plane.speed * 1.94;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y + 30, 86, tapeH - 66, 8);
  ctx.clip();
  for (let value = Math.floor((knots - 60) / 20) * 20; value < knots + 70; value += 20) {
    if (value < 0) continue;
    const tickY = height / 2 + (knots - value) * 2.1;
    ctx.fillStyle = value < 46 ? "#ff7a5c" : "rgba(255, 243, 218, 0.85)";
    ctx.fillText(String(value), x + 43, tickY + 5);
    ctx.fillRect(x + 8, tickY, 14, 2);
    ctx.fillRect(x + 64, tickY, 14, 2);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(x + 4, height / 2 - 19, 78, 38, 8);
  ctx.fillStyle = "rgba(255, 184, 77, 0.92)";
  ctx.fill();
  ctx.fillStyle = "#2a1c10";
  ctx.font = "bold 24px Verdana, sans-serif";
  ctx.fillText(String(Math.round(knots)), x + 43, height / 2 + 8);
  ctx.font = "bold 12px Verdana, sans-serif";
  ctx.fillStyle = "rgba(255, 243, 218, 0.8)";
  ctx.fillText("KNOTS", x + 43, y + tapeH - 10);
}

function drawAltitudeTape(ctx, width, height, plane) {
  const tapeH = Math.min(320, height * 0.5);
  const x = width - 108;
  const y = height / 2 - tapeH / 2;
  panel(ctx, x, y, 86, tapeH, 12);
  ctx.font = "bold 14px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = TEAL;
  ctx.fillText("ALT", x + 43, y + 22);
  const feet = plane.y * 3.28;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y + 30, 86, tapeH - 66, 8);
  ctx.clip();
  for (let value = Math.floor((feet - 500) / 200) * 200; value < feet + 560; value += 200) {
    if (value < 0) continue;
    const tickY = height / 2 + (feet - value) * 0.24;
    ctx.fillStyle = "rgba(255, 243, 218, 0.85)";
    ctx.fillText(String(value), x + 43, tickY + 5);
    ctx.fillRect(x + 8, tickY, 14, 2);
    ctx.fillRect(x + 64, tickY, 14, 2);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(x + 4, height / 2 - 19, 78, 38, 8);
  ctx.fillStyle = "rgba(95, 227, 208, 0.92)";
  ctx.fill();
  ctx.fillStyle = "#0d2a28";
  ctx.font = "bold 23px Verdana, sans-serif";
  ctx.fillText(String(Math.round(feet)), x + 43, height / 2 + 8);
  ctx.font = "bold 12px Verdana, sans-serif";
  ctx.fillStyle = plane.verticalSpeed > 1 ? "#8df0a8" : plane.verticalSpeed < -6 ? "#ff7a5c" : "rgba(255, 243, 218,0.8)";
  const arrow = plane.verticalSpeed > 1 ? "▲" : plane.verticalSpeed < -1 ? "▼" : "•";
  ctx.fillText(`${arrow} ${Math.abs(Math.round(plane.verticalSpeed * 196))} FT/M`, x + 43, y + tapeH - 10);
}

function drawFlightPathMarker(ctx, width, height, plane) {
  const cx = width / 2 + Math.sin(plane.roll) * 26;
  const cy = height * 0.44 - plane.pitch * height * 0.16;
  ctx.strokeStyle = "rgba(95, 227, 208, 0.95)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 15, cy);
  ctx.moveTo(cx + 15, cy); ctx.lineTo(cx + 34, cy);
  ctx.moveTo(cx, cy - 24); ctx.lineTo(cx, cy - 15);
  ctx.stroke();
  // Artificial horizon wings, tilted with the bank.
  ctx.save();
  ctx.translate(width / 2, height * 0.44);
  ctx.rotate(-plane.roll * 0.7);
  ctx.strokeStyle = "rgba(255, 214, 110, 0.8)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-120, 0); ctx.lineTo(-52, 0); ctx.lineTo(-38, 12);
  ctx.moveTo(120, 0); ctx.lineTo(52, 0); ctx.lineTo(38, 12);
  ctx.stroke();
  ctx.restore();
}

function drawMissionCard(ctx, round) {
  const job = currentJob(round);
  panel(ctx, 22, 16, 330, 100, 14);
  ctx.textAlign = "left";
  ctx.font = "bold 15px Verdana, sans-serif";
  ctx.fillStyle = AMBER;
  ctx.fillText(job ? job.title : "ROUND COMPLETE", 40, 44);
  ctx.font = "15px Verdana, sans-serif";
  ctx.fillStyle = INK;
  wrapText(ctx, job ? job.brief : "Every island got its delivery.", 40, 68, 298, 19);
  // Job pips: five stops on the round.
  for (let i = 0; i < round.jobs.length; i++) {
    ctx.beginPath();
    ctx.arc(48 + i * 30, 102, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < round.index ? "#8df0a8" : i === round.index ? AMBER : "rgba(255, 243, 218,0.3)";
    ctx.fill();
  }
}

function drawScoreBoard(ctx, width, round, state) {
  panel(ctx, width - 212, 16, 190, 74, 14);
  ctx.textAlign = "right";
  ctx.font = "bold 15px Verdana, sans-serif";
  ctx.fillStyle = TEAL;
  ctx.fillText("SCORE", width - 40, 42);
  ctx.font = "bold 30px Verdana, sans-serif";
  ctx.fillStyle = INK;
  ctx.fillText(String(round.score), width - 40, 74);
  const minutes = Math.floor(round.elapsed / 60);
  const seconds = Math.floor(round.elapsed % 60);
  ctx.font = "bold 14px Verdana, sans-serif";
  ctx.fillStyle = "rgba(255, 243, 218, 0.8)";
  ctx.fillText(`${minutes}:${String(seconds).padStart(2, "0")}  ·  WIND ${Math.round(state.wind.strength * 1.94)} KT`, width - 40, 106);
}

function drawFuelAndHull(ctx, height, plane, time) {
  const x = 22;
  const y = height - 118;
  panel(ctx, x, y, 216, 96, 14);
  gaugeBar(ctx, x + 18, y + 16, 180, "FUEL", plane.fuel, plane.fuel < 22 ? "#ff5a3c" : "#ffb84d", time);
  gaugeBar(ctx, x + 18, y + 54, 180, "HULL", plane.hull, plane.hull < 35 ? "#ff4a6e" : "#8df0a8", time);
}

function gaugeBar(ctx, x, y, w, label, value, color, time) {
  ctx.textAlign = "left";
  ctx.font = "bold 13px Verdana, sans-serif";
  ctx.fillStyle = INK;
  ctx.fillText(label, x, y + 12);
  ctx.textAlign = "right";
  ctx.fillText(`${Math.round(value)}%`, x + w, y + 12);
  ctx.beginPath();
  ctx.roundRect(x, y + 18, w, 13, 6);
  ctx.fillStyle = "rgba(255, 243, 218, 0.18)";
  ctx.fill();
  const flash = value < 22 && Math.sin(time * 8) > 0;
  ctx.beginPath();
  ctx.roundRect(x, y + 18, Math.max(8, w * value / 100), 13, 6);
  ctx.fillStyle = flash ? "#ffffff" : color;
  ctx.fill();
}

function drawThrottleArc(ctx, width, height, plane) {
  const cx = width - 252;
  const cy = height - 66;
  panel(ctx, cx - 58, cy - 52, 116, 104, 14);
  ctx.beginPath();
  ctx.arc(cx, cy + 8, 40, Math.PI * 0.85, Math.PI * 2.15);
  ctx.strokeStyle = "rgba(255, 243, 218, 0.25)";
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy + 8, 40, Math.PI * 0.85, Math.PI * (0.85 + 1.3 * plane.throttle));
  ctx.strokeStyle = AMBER;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.font = "bold 21px Verdana, sans-serif";
  ctx.fillStyle = INK;
  ctx.fillText(`${Math.round(plane.throttle * 100)}%`, cx, cy + 16);
  ctx.font = "bold 12px Verdana, sans-serif";
  ctx.fillStyle = TEAL;
  ctx.fillText("THROTTLE", cx, cy + 42);
}

function drawMinimap(ctx, width, height, state) {
  const { plane, round } = state;
  const size = 158;
  const x = width - size - 22;
  const y = height - size - 22;
  panel(ctx, x, y, size, size, 16);
  const toMap = (wx, wz) => [
    x + size / 2 + (wx - plane.x) * 0.013,
    y + size / 2 + (wz - plane.z) * 0.013,
  ];
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 16);
  ctx.clip();
  ctx.fillStyle = "rgba(20, 70, 92, 0.55)";
  ctx.fillRect(x, y, size, size);
  for (const island of ISLANDS) {
    const [ix, iy] = toMap(island.x, island.z);
    ctx.beginPath();
    ctx.arc(ix, iy, island.radius * 0.013, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(110, 170, 110, 0.9)";
    ctx.fill();
  }
  const target = jobTargetPoint(round);
  if (target) {
    const [tx, ty] = toMap(target.x, target.z);
    ctx.beginPath();
    ctx.arc(tx, ty, 6, 0, Math.PI * 2);
    ctx.fillStyle = AMBER;
    ctx.fill();
    ctx.strokeStyle = "#fff3da";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
  // The plane arrow, always centred, pointing along its heading.
  ctx.save();
  ctx.translate(x + size / 2, y + size / 2);
  ctx.rotate(plane.heading);
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(9, 10);
  ctx.lineTo(0, 5);
  ctx.lineTo(-9, 10);
  ctx.closePath();
  ctx.fillStyle = "#fff3da";
  ctx.fill();
  ctx.strokeStyle = "#ffb84d";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  ctx.font = "bold 11px Verdana, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = TEAL;
  ctx.fillText("CHART", x + 12, y + 18);
  ctx.fillStyle = INK;
  ctx.fillText("N ▲", x + size - 34, y + 18);
}

function drawGuidanceDiamond(ctx, width, height, state, camera) {
  const target = jobTargetPoint(state.round);
  if (!target || state.screen !== "flying") return;
  const projected = camera.project(target.x, target.y, target.z);
  const distance = Math.hypot(state.plane.x - target.x, state.plane.z - target.z);
  let x;
  let y;
  if (projected && projected.x > 60 && projected.x < width - 60 && projected.y > 90 && projected.y < height - 90) {
    x = projected.x;
    y = projected.y - 54;
  } else {
    // Off-screen: pin the diamond to the edge, pointing the way.
    const bearing = Math.atan2(target.x - state.plane.x, -(target.z - state.plane.z));
    let relative = bearing - state.plane.heading;
    while (relative > Math.PI) relative -= Math.PI * 2;
    while (relative < -Math.PI) relative += Math.PI * 2;
    x = width / 2 + Math.sin(relative) * width * 0.36;
    y = height * 0.3 - Math.cos(relative) * height * 0.12;
  }
  const bob = Math.sin(state.time * 3.4) * 5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = AMBER;
  ctx.shadowColor = AMBER;
  ctx.shadowBlur = 14;
  ctx.fillRect(-11, -11, 22, 22);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#fff3da";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-11, -11, 22, 22);
  ctx.restore();
  ctx.font = "bold 15px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.shadowColor = "rgba(0,0,0,0.8)";
  ctx.shadowBlur = 5;
  ctx.fillText(`${target.label} · ${Math.round(distance)} m`, x, y + bob - 24);
  ctx.shadowBlur = 0;
}

function drawWarnings(ctx, width, height, state, time) {
  const { plane } = state;
  const warnings = [];
  if (state.stalled) warnings.push("STALL — NOSE DOWN, ADD POWER");
  if (plane.fuel < 18 && plane.fuel > 0) warnings.push("LOW FUEL — LAND AND REFUEL");
  if (plane.fuel <= 0) warnings.push("ENGINE OUT — GLIDE TO A STRIP");
  if (plane.hull < 35) warnings.push("HULL CRITICAL — LAND GENTLY");
  if (state.wind.storm > 0.55) warnings.push("STORM CROSSWIND — CRAB INTO IT");
  ctx.font = "bold 19px Verdana, sans-serif";
  ctx.textAlign = "center";
  warnings.forEach((text, i) => {
    if (Math.sin(time * 7 + i) < -0.55) return;
    const y = height * 0.24 + i * 30;
    const w = ctx.measureText(text).width + 40;
    panel(ctx, width / 2 - w / 2, y - 24, w, 36, 9);
    ctx.fillStyle = "#ffb03c";
    ctx.fillText(text, width / 2, y);
  });
}

function drawBanner(ctx, width, height, text) {
  ctx.font = "bold 30px Verdana, sans-serif";
  ctx.textAlign = "center";
  const w = Math.min(width * 0.86, ctx.measureText(text).width + 64);
  panel(ctx, width / 2 - w / 2, height * 0.15, w, 58, 14);
  ctx.fillStyle = "#ffe9a8";
  ctx.fillText(text, width / 2, height * 0.15 + 39);
}

function drawTitleScreen(ctx, width, height, time) {
  ctx.fillStyle = "rgba(20, 12, 26, 0.42)";
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = "center";
  ctx.font = "bold 84px Verdana, sans-serif";
  ctx.fillStyle = "#fff3da";
  ctx.shadowColor = "rgba(255, 170, 70, 0.9)";
  ctx.shadowBlur = 26;
  ctx.fillText("STORM COURIER", width / 2, height * 0.3);
  ctx.shadowBlur = 0;
  ctx.font = "24px Verdana, sans-serif";
  ctx.fillStyle = "#ffb45e";
  ctx.fillText("Five deliveries before the storm takes the islands", width / 2, height * 0.3 + 44);
  const lines = [
    "Thread the rings · drop the medicine · land on short strips",
    "sweep low for the raft · bring her home through the crosswind",
    "",
    "W/S pitch    A/D bank    Shift/Ctrl throttle    Mouse steers too",
    "Space drop crate    B brake    C camera    P pause    R restart",
  ];
  ctx.font = "19px Verdana, sans-serif";
  ctx.fillStyle = "rgba(255, 243, 218, 0.92)";
  lines.forEach((line, i) => ctx.fillText(line, width / 2, height * 0.52 + i * 30));
  if (Math.sin(time * 3.2) > -0.35) {
    ctx.font = "bold 28px Verdana, sans-serif";
    ctx.fillStyle = AMBER;
    ctx.fillText("PRESS ENTER TO FLY", width / 2, height * 0.86);
  }
}

function drawCrashScreen(ctx, width, height, round) {
  ctx.fillStyle = "rgba(26, 14, 20, 0.55)";
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = "center";
  ctx.font = "bold 64px Verdana, sans-serif";
  ctx.fillStyle = "#ffb03c";
  ctx.fillText("DOWN IN THE DRINK", width / 2, height * 0.4);
  ctx.font = "23px Verdana, sans-serif";
  ctx.fillStyle = INK;
  ctx.fillText(`Score ${round.score} · the island crew fishes you out, as always.`, width / 2, height * 0.4 + 52);
  ctx.font = "bold 26px Verdana, sans-serif";
  ctx.fillStyle = AMBER;
  ctx.fillText("PRESS R TO FLY THE ROUND AGAIN", width / 2, height * 0.62);
}

function drawFinishedScreen(ctx, width, height, round, state) {
  ctx.fillStyle = "rgba(18, 16, 34, 0.5)";
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = "center";
  ctx.font = "bold 66px Verdana, sans-serif";
  ctx.fillStyle = "#8df0a8";
  ctx.fillText("HOME SAFE", width / 2, height * 0.38);
  ctx.font = "24px Verdana, sans-serif";
  ctx.fillStyle = INK;
  const minutes = Math.floor(round.elapsed / 60);
  const seconds = Math.floor(round.elapsed % 60);
  ctx.fillText(`All five deliveries made · score ${round.score} · ${minutes}:${String(seconds).padStart(2, "0")} · hull ${Math.round(state.plane.hull)}%`, width / 2, height * 0.38 + 54);
  ctx.font = "bold 26px Verdana, sans-serif";
  ctx.fillStyle = AMBER;
  ctx.fillText("PRESS R TO FLY ANOTHER ROUND", width / 2, height * 0.6);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let cursorY = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, cursorY);
      line = word;
      cursorY += lineHeight;
    } else {
      line = trial;
    }
  }
  if (line) ctx.fillText(line, x, cursorY);
}
