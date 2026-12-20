// THE PEPSI POINTS JET (1996): 45 s Tall Tale 3D short for Somehow True. No brand logos are drawn.
// A shot: { id, at, note, draw(lt, d, t, blit) }: pose the cut-out people, move the camera, E.render(...), blit(),
// then any 2D overlay. Every shot moves the camera. Times come from the voice: cut(i) = just before line i,
// Wd('word', i) = when that word is said.
import * as THREE from 'three';
import { ctx, clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { L, Wd, T } from './core/timing.js';
import { camera } from './core/engine.js';
import * as WD from './core/world.js';
import * as PR from './core/props.js';
import { Toon, PROPS } from './core/toon.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, k) => a.clone().lerp(b, k);
const talk = (t, on = 1) => (on ? 0.25 + 0.75 * Math.abs(Math.sin(t * 13)) * (0.6 + 0.4 * Math.sin(t * 5.3)) : 0);
const blink = (t, off = 0) => (((t + off) % 3.3) < 0.12 ? 1 : 0);

// the cast (original characters, Tall Tale recipe)
const LOOK = {
  john: { body: '#3C6FB6', hat: 'cap', hatCol: '#E8604C', neck: 'collar', extra: ['freckles'] },
  laughA: { body: '#E58A6A', hat: 'bun', hatCol: '#7A4A2E', pattern: 'apron' },
  laughB: { body: '#6FA35A', hat: 'boater', hatCol: '#E8C77A', band: '#B5372E', extra: ['mustache'] },
  invA: { body: '#4A4560', hat: 'tophat', hatCol: '#2A2638', neck: 'bowtie', neckCol: '#D8343F', pattern: 'vest', patCol: '#2A2638', extra: ['monocle'] },
  invB: { body: '#2E4E8A', hat: 'bowler', hatCol: '#2A2638', neck: 'tie', neckCol: '#E2B33C', extra: ['mustache', 'glasses'] },
  judge: { body: '#24212E', hat: 'none', neck: 'collar', extra: ['glasses', 'mustache'] },
};
const person = (k, opts) => new Toon({ ...LOOK[k], extra: [...(LOOK[k].extra || [])] }, opts);
const INK = '#1F1C33';

// ── hand props (2D, drawn into the cut-out) ──
const sodaCan = (g, x, y) => { g.save(); g.translate(x, y - 64); g.strokeStyle = INK; g.lineWidth = 6;
  g.fillStyle = '#2F63C8'; g.beginPath(); g.roundRect(-26, -46, 52, 92, 10); g.fill(); g.stroke();
  g.fillStyle = '#C9CED6'; g.beginPath(); g.roundRect(-24, -52, 48, 12, 5); g.fill(); g.stroke();
  g.strokeStyle = '#FFFFFF'; g.lineWidth = 8; g.beginPath(); g.moveTo(-26, 4); g.bezierCurveTo(-8, -14, 8, 22, 26, 2); g.stroke(); g.restore(); };
const calculator = (g, x, y) => { g.save(); g.translate(x + 4, y - 86); g.rotate(-0.08); g.strokeStyle = INK; g.lineWidth = 6;
  g.fillStyle = '#5A6070'; g.beginPath(); g.roundRect(-56, -80, 112, 160, 14); g.fill(); g.stroke();
  g.fillStyle = '#B9E3A0'; g.fillRect(-42, -66, 84, 34); g.strokeRect(-42, -66, 84, 34);
  g.fillStyle = INK; g.font = '900 24px Inter'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText('700000', 36, -49);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { g.fillStyle = r === 2 && c === 2 ? '#F2C230' : '#E8E3D8'; g.beginPath(); g.roundRect(-40 + c * 28, -18 + r * 30, 22, 22, 5); g.fill(); g.lineWidth = 3; g.stroke(); }
  g.restore(); };
const gavel = (g, x, y) => { g.save(); g.translate(x, y - 20); g.rotate(-0.5); g.strokeStyle = INK; g.lineWidth = 6;
  g.fillStyle = '#9A6337'; g.beginPath(); g.roundRect(-8, -110, 16, 120, 6); g.fill(); g.stroke();
  g.fillStyle = '#7A4A2E'; g.beginPath(); g.roundRect(-46, -150, 92, 46, 10); g.fill(); g.stroke(); g.restore(); };
const finePrint = PROPS.book('FINE PRINT', 1);
const noLetter = PROPS.paper('NO.');
const lawsuit = PROPS.paper('LAWSUIT');

// ── the TV screen (redrawn every frame) ──
function cartoonJet(g, x, y, s, t) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
  g.fillStyle = '#9AA3B0'; g.beginPath(); g.moveTo(-110, 10); g.lineTo(60, -26); g.quadraticCurveTo(140, -14, 150, 6); g.quadraticCurveTo(110, 26, 40, 26); g.lineTo(-110, 22); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#7E8794'; g.beginPath(); g.moveTo(-10, 12); g.lineTo(-70, 70); g.lineTo(-30, 70); g.lineTo(40, 16); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-90, 6); g.lineTo(-120, -50); g.lineTo(-96, -50); g.lineTo(-60, 0); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#7FD0F0'; g.beginPath(); g.ellipse(80, -14, 30, 12, -0.1, 0, Math.PI * 2); g.fill(); g.stroke();
  const fl = 0.8 + 0.2 * Math.sin(t * 40); g.fillStyle = '#FFB13B'; g.beginPath(); g.moveTo(-112, 10); g.lineTo(-112 - 60 * fl, 16); g.lineTo(-112, 22); g.closePath(); g.fill();
  g.restore(); }
function tshirt(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = INK; g.lineWidth = 5; g.fillStyle = '#E8604C';
  g.beginPath(); g.moveTo(-30, -50); g.lineTo(-70, -30); g.lineTo(-56, 0); g.lineTo(-40, -8); g.lineTo(-40, 55); g.lineTo(40, 55); g.lineTo(40, -8); g.lineTo(56, 0); g.lineTo(70, -30); g.lineTo(30, -50); g.quadraticCurveTo(0, -30, -30, -50); g.closePath(); g.fill(); g.stroke(); g.restore(); }
function shades(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = INK; g.lineWidth = 6; g.fillStyle = '#1F1C33';
  [-38, 38].forEach((dx) => { g.beginPath(); g.ellipse(dx, 0, 32, 22, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }); g.beginPath(); g.moveTo(-8, -4); g.quadraticCurveTo(0, -12, 8, -4); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.5)'; [-48, 28].forEach((dx) => { g.beginPath(); g.ellipse(dx, -8, 8, 4, -0.4, 0, Math.PI * 2); g.fill(); }); g.restore(); }
function tag(g, text, x, y, size, col) { g.save(); g.font = `900 ${size}px Inter`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * 0.22; g.strokeStyle = INK; g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y); g.restore(); }
function drawTV(g, mode, lt, t) {
  const W = 512, H = 384; const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#2B7BD6'); grd.addColorStop(1, '#7FC8F2'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = 0.15; g.fillStyle = '#FFFFFF'; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(256, 230); g.arc(256, 230, 600, i * 0.63 + t * 0.2, i * 0.63 + 0.3 + t * 0.2); g.closePath(); g.fill(); } g.restore();
  if (mode === 'prizes') {
    tag(g, 'COLLECT POINTS!', 256, 60, 44, '#FFD43B');
    const a = eob(seg(lt, 0.1, 0.5)), b = eob(seg(lt, 0.9, 1.3));
    if (a > 0) { tshirt(g, 150, 210, a * 1.1); tag(g, 'T-SHIRT', 150, 320, 30, '#FFFFFF'); }
    if (b > 0) { shades(g, 360, 200, b * 1.2); tag(g, 'SHADES', 360, 320, 30, '#FFFFFF'); }
  } else {
    const k = eo(seg(lt, 0, 0.9)); cartoonJet(g, lerp(700, 256, k), 170 + Math.sin(t * 3) * 6, 1.05, t);
    const n = mode === 'jet700' ? '700,000,000' : '7,000,000';
    if (lt > 0.6) { const p = eob(seg(lt, 0.6, 0.85)); g.save(); g.translate(256, 300); g.scale(p, p); tag(g, n, 0, 0, mode === 'jet700' ? 50 : 60, '#FFD43B'); tag(g, 'POINTS', 0, 48, 30, '#FFFFFF'); g.restore(); }
    tag(g, 'FIGHTER JET', 256, 50, 38, '#FFFFFF');
    if (mode === 'jet700' && lt > 1.4) tag(g, '(just kidding)', 256, 92, 22, '#FFFFFF');
  }
  g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2; for (let y = 0; y < H; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
}
// big outlined screen text
function bigText(text, x, y, size, col, k = 1, rot = 0) { if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k); ctx.font = `900 ${size}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.2; ctx.strokeStyle = INK; ctx.strokeText(text, 4, 6); ctx.strokeText(text, 0, 0); ctx.fillStyle = col; ctx.fillText(text, 0, 0); ctx.restore(); }

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.06);
  const cam = camera(36);
  const LOOKS = { street: { bloom: 0.15, aperture: 0.0012, maxblur: 0.008 }, room: { bloom: 0.3, aperture: 0.001, maxblur: 0.008 }, tv: { bloom: 0.35, aperture: 0.0008, maxblur: 0.006, fov: 50 } };
  const shoot = (scene, people, from, to, at, at2, k, look, focus) => {
    if (cam.fov !== (look.fov || 36)) { cam.fov = look.fov || 36; cam.updateProjectionMatrix(); }
    cam.position.copy(mix(from, to, k)); const aim = at2 ? mix(at, at2, k) : at; cam.lookAt(aim);
    people.forEach((p) => p.face(cam));
    E.render(scene, cam, { ...look, focus: focus ?? cam.position.distanceTo(aim) });
  };

  // ── sets ──
  const RM = WD.interior(E, { w: 7, depth: 6, wall: '#E8B44A', motif: '#F0C35E', ceiling: '#3A2A20', floor: '#8A5A36', signText: null, counterOn: false, litter: false, picture: true });
  const tvCan = document.createElement('canvas'); tvCan.width = 512; tvCan.height = 384; const tvG = tvCan.getContext('2d');
  const tvTex = new THREE.CanvasTexture(tvCan); tvTex.colorSpace = THREE.SRGBColorSpace;
  const TV = new THREE.Group(); TV.position.set(-1.3, 0, -4.3); TV.rotation.y = 0.4; RM.scene.add(TV);
  { const wood = WD.mat({ color: '#7A4A2E' }); const stand = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.75, 0.7), wood); stand.position.y = 0.375; stand.castShadow = stand.receiveShadow = true; TV.add(stand);
    const bodyM = WD.mat({ color: '#3A3440' }); const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 0.6), bodyM); body.position.y = 1.25; body.castShadow = true; TV.add(body);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.9), new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false })); scr.position.set(0, 1.25, 0.305); TV.add(scr);
    [-0.25, 0.25].forEach((dx) => { const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.6), bodyM); ant.position.set(dx, 1.95, 0); ant.rotation.z = -dx * 2; TV.add(ant); }); }
  const TVC = V3(-1.3 + Math.sin(0.4) * 0.305, 1.25, -4.3 + Math.cos(0.4) * 0.305), TVN = V3(Math.sin(0.4), 0, Math.cos(0.4));
  const tvAt = (dist) => TVC.clone().addScaledVector(TVN, dist);
  const johnR = person('john'); RM.scene.add(johnR.group); johnR.at(0.9, 0, -3.1);

  const ST = WD.mainStreet(E, {});
  const johnS = person('john'), laughA = person('laughA'), laughB = person('laughB'), invA = person('invA'), invB = person('invB');
  [johnS, laughA, laughB, invA, invB].forEach((p) => ST.scene.add(p.group));
  const stPeople = [johnS, laughA, laughB, invA, invB, ...ST.people];

  const CT = WD.interior(E, { w: 7, depth: 6, wall: '#6B4632', motif: '#7A5236', ceiling: '#2A2020', floor: '#7A3E24', signText: null, counterOn: false, litter: false, picture: false });
  const bench = PR.desk(2.6); bench.position.set(0, 0, -3.5); bench.scale.set(1, 1.3, 1); CT.scene.add(bench);
  { const sb = WD.signBoard('COURT', { w: 1.8, h: 0.45, bg: '#2A2638', fg: '#E2B33C' }); sb.position.set(0, 3.4, -5.88); CT.scene.add(sb); }
  const judge = person('judge'), johnC = person('john'); CT.scene.add(judge.group, johnC.group); judge.at(0, 0.3, -4.1); johnC.at(-1.0, 0, -1.7);

  // camera move: a quick punch at the cut, then a slow drift (keeps every shot alive)
  const punch = (lt, d) => 0.55 * eo(seg(lt, 0, 0.3)) + 0.45 * eio(clamp(lt / d));
  const tvShot = (id, st, mode, note, side = 0) => add({ id, at: st, note, draw(lt, d, t, blit) {
    drawTV(tvG, mode, lt, t); tvTex.needsUpdate = true; johnR.group.visible = false;
    const k = punch(lt, d), off = V3(Math.cos(0.4) * side, 0, -Math.sin(0.4) * side);
    shoot(RM.scene, [], tvAt(3.0).add(off).setY(1.3), tvAt(2.15).setY(1.28), TVC.clone().setY(1.0), null, k, LOOKS.tv);
    blit(); johnR.group.visible = true;
  } });
  const roomJohn = (id, st, note, from, to, aim, pose, over, look = LOOKS.room, tvMode = null) => add({ id, at: st, note, draw(lt, d, t, blit) {
    if (tvMode) { drawTV(tvG, tvMode, 3, t); tvTex.needsUpdate = true; }
    johnR.at(0.9, 0, -3.1); johnR.set(pose(lt, d, t)); const k = punch(lt, d);
    shoot(RM.scene, [johnR], from, to, aim, null, k, look); blit(); over && over(lt, d, t);
  } });
  const W = (w, i, o = 0) => Wd(w, i) + o;

  // ── 0 · HOOK: "This guy tried to buy a fighter jet, with soda points." ──
  tvShot('S01', 0, 'jet', 'hook: TV fighter jet slams in', -0.6);
  cue(0.02, 'zip', { gain: 0.7 }); cue(0.62, 'ding');
  roomJohn('S02', W('with', 0, -0.08), 'John grins, shakes a blue soda can: WITH SODA?!', V3(0.95, 1.7, -0.3), V3(0.95, 1.72, -1.2), V3(0.9, 1.62, -3.1),
    (lt, d, t) => ({ mood: 'smug', armR: [130 + Math.sin(t * 18) * 12, 30], holdR: sodaCan, v: 'can', blink: blink(t) }),
    (lt) => bigText('WITH SODA?!', 540, 360, 120, '#FFD43B', eob(seg(lt, 0.05, 0.3)), -0.06), LOOKS.room, 'jet');
  cue(W('with', 0), 'boing', { gain: 0.6 });

  // ── 1 · "In 1996, Pepsi ran an ad: collect points, get prizes." ──
  add({ id: 'S03', at: cut(1), note: 'living room wide: John watches TV, 1996 stamp', draw(lt, d, t, blit) {
    drawTV(tvG, 'prizes', 0.05, t); tvTex.needsUpdate = true;
    johnR.at(0.9, 0, -3.1); johnR.set({ mood: 'happy', look: [-1, 0], armR: [lt > 0.6 ? 120 : 70, 40], holdR: sodaCan, v: 'can', blink: blink(t) });
    shoot(RM.scene, [johnR], V3(-0.1, 1.8, 3.4), V3(-0.15, 1.6, 1.6), V3(-0.2, 1.2, -3.7), null, punch(lt, d), { ...LOOKS.room, fov: 50 });
    blit(); bigText('1996', 540, 330, 130, '#FFD43B', eob(seg(lt, 0.25, 0.5)), -0.05);
  } });
  cue(cut(1), 'whoosh', { gain: 0.5 }); cue(cut(1) + 0.28, 'stampit', { gain: 0.6 }); cue(cut(1) + 0.65, 'chug', { dur: 0.6, gain: 0.45 });
  tvShot('S04', W('collect', 1, -0.08), 'prizes', 'TV: COLLECT POINTS! (prizes flash in)', 0.5);
  cue(W('collect', 1), 'pop', { gain: 0.6 });

  // ── 2 · "T-shirts, sunglasses, and as a joke, a real fighter jet, for seven million points." ──
  tvShot('S05', cut(2), 'prizes', 'TV close: T-shirt pops, shades pop', -0.3);
  cue(cut(2) + 0.12, 'pop'); cue(cut(2) + 0.92, 'pop');
  tvShot('S06', W('real', 2, -0.1), 'jet', 'TV: fighter jet flies in, 7,000,000 POINTS', 0.4);
  cue(W('real', 2), 'zip', { gain: 0.6 }); cue(W('real', 2) + 0.65, 'ding');
  { const st = W('points', 2, -0.25);
    add({ id: 'S07', at: st, note: 'John spits out his soda', draw(lt, d, t, blit) {
      drawTV(tvG, 'jet', 3, t); tvTex.needsUpdate = true;
      johnR.at(0.9, 0, -3.1); johnR.set({ mood: 'shock', look: [-1, 0], armR: [60, 40], holdR: sodaCan, v: 'can', lean: -0.06 });
      shoot(RM.scene, [johnR], V3(1.4, 1.75, -0.2), V3(1.3, 1.75, -1.1), V3(0.9, 1.6, -3.1), null, punch(lt, d), LOOKS.room);
      blit(); if (lt < 0.7) { ctx.save(); ctx.fillStyle = 'rgba(80,140,230,0.85)'; for (let i = 0; i < 11; i++) { const a = i * 0.6 - 0.3, r = 60 + lt * 600; ctx.beginPath(); ctx.arc(540 + Math.cos(a) * r, 600 + Math.sin(a) * r * 0.45, 16, 0, 7); ctx.fill(); } ctx.restore(); }
    } });
    cue(st + 0.05, 'boing', { gain: 0.7 }); }

  // ── 3 · "Everyone laughed. John read the fine print." ──
  add({ id: 'S08', at: cut(3), note: 'street: neighbours crack up, HA HA HA', draw(lt, d, t, blit) {
    [johnS, invA, invB].forEach((p) => (p.group.visible = false)); laughA.group.visible = laughB.group.visible = true;
    laughA.at(-0.6, 0, 2); laughB.at(0.6, 0, 2.2);
    laughA.set({ mood: 'laugh', armL: [40, -60], armR: [40, -60], bob: Math.abs(Math.sin(t * 14)) * -14 }); laughB.set({ mood: 'laugh', armR: [120, 30], lean: Math.sin(t * 9) * 0.07 });
    ST.faceAll(cam); shoot(ST.scene, stPeople, V3(0.6, 1.6, 7.6), V3(0.1, 1.55, 5.4), V3(0, 1.3, 2), null, punch(lt, d), LOOKS.street);
    blit(); bigText('HA HA HA', 540, 380, 104, '#FFFFFF', eob(seg(lt, 0.05, 0.25)), Math.sin(t * 20) * 0.04 - 0.06);
  } });
  cue(cut(3), 'whoosh', { gain: 0.5 }); cue(cut(3) + 0.1, 'boing', { gain: 0.4 });
  roomJohn('S09', W('john', 3, -0.08), 'John squints at the FINE PRINT', V3(1.7, 1.7, 0.4), V3(1.25, 1.78, -1.1), V3(0.9, 1.55, -3.1),
    (lt, d, t) => ({ mood: 'sly', look: [0.5, 0.3], armR: [80, 60], holdR: finePrint, v: 'book', blink: blink(t) }),
    (lt) => bigText('FINE PRINT', 540, 340, 96, '#FFFFFF', eob(seg(lt, 0.4, 0.65)), -0.04));
  cue(W('john', 3), 'whoosh', { gain: 0.4 }); cue(W('print', 3), 'tock');

  // ── 4 · "You could just buy points. Ten cents each." ──
  { const st = cut(4), b = W('buy', 4) - st, tn = W('ten', 4) - st;
    roomJohn('S10', st, 'close-up: John gasps, 1 POINT = 10¢', V3(1.25, 1.85, -1.0), V3(1.15, 1.85, -1.7), V3(0.9, 1.72, -3.1),
      (lt, d, t) => ({ mood: lt > b ? 'shock' : 'sly', look: [0.4, 0.3], armR: [80, 60], holdR: finePrint, v: 'book', blink: lt > b ? 0 : blink(t) }),
      (lt) => { bigText('1 POINT', 540, 330, 110, '#FFFFFF', eob(seg(lt, b, b + 0.25)), -0.04); bigText('= 10¢', 540, 470, 140, '#FFD43B', eob(seg(lt, tn - 0.05, tn + 0.25)), 0.03); });
    cue(st + b, 'ding'); cue(st + tn, 'pop'); }

  // ── 5 · "So 7 million points cost $700,000, for a 30 million dollar jet." ──
  { const st = cut(5), mt = W('points', 5, -0.05);
    roomJohn('S11', st, 'John whips out a calculator', V3(0.9, 1.7, -0.1), V3(0.9, 1.76, -1.3), V3(0.9, 1.65, -3.1),
      (lt, d, t) => ({ mood: 'smug', armR: [lerp(40, 130, eob(seg(lt, 0.05, 0.35))), 30], holdR: calculator, v: 'calc', blink: blink(t) }));
    cue(st, 'whoosh', { gain: 0.5 }); cue(st + 0.35, 'tock'); cue(st + 0.5, 'tock'); cue(st + 0.65, 'tock');
    const w1 = W('dollars', 5) - mt, w3 = W('thirty', 5) - mt;
    add({ id: 'S12', at: mt, note: 'maths card: 7,000,000 × 10¢ = $700,000 vs JET = $30,000,000', draw(lt, d, t, blit) {
      johnR.at(0.9, 0, -3.1); johnR.set({ mood: lt > w3 ? 'laugh' : 'smug', armR: [90, 30], holdR: calculator, v: 'calc', blink: blink(t), bob: lt > w3 ? Math.abs(Math.sin(t * 12)) * -10 : 0 });
      shoot(RM.scene, [johnR], V3(0.2, 1.5, 1.6), V3(0.5, 1.55, 0.4), V3(0.9, 1.8, -3.1), null, punch(lt, d), { ...LOOKS.room, aperture: 0.004, maxblur: 0.012 }, 9);
      blit(); ctx.save(); ctx.fillStyle = 'rgba(31,28,51,0.55)'; ctx.fillRect(0, 220, 1080, 700); ctx.restore();
      bigText('7,000,000 PTS', 540, 320, 96, '#FFFFFF', eob(seg(lt, 0.0, 0.2)));
      bigText('× 10¢', 540, 440, 96, '#FFFFFF', eob(seg(lt, 0.25, 0.45)));
      bigText('= $700,000', 540, 580, 120, '#7CF29A', eob(seg(lt, w1 - 0.15, w1 + 0.15)));
      bigText('JET = $30,000,000', 540, 720, 80, '#FFD43B', eob(seg(lt, w3 - 0.1, w3 + 0.2)), -0.03);
      if (lt > w3 + 0.5) bigText('BARGAIN!', 540, 840, 70, '#E8604C', eob(seg(lt, w3 + 0.5, w3 + 0.7)), 0.08);
    } });
    cue(mt, 'pop'); cue(mt + 0.27, 'pop'); cue(mt + w1, 'ding'); cue(mt + w3, 'boing', { gain: 0.6 }); }

  // ── 6 · "He found five investors and mailed Pepsi the check." ──
  { const st = cut(6), mw = W('mailed', 6) - st - 0.1;
    add({ id: 'S13', at: st, note: 'street: rich investors hand John cash, he fires off the envelope', draw(lt, d, t, blit) {
      laughA.group.visible = laughB.group.visible = false; [johnS, invA, invB].forEach((p) => (p.group.visible = true));
      johnS.at(0, 0, 2); invA.at(-1.0, 0, 1.8); invB.at(1.0, 0, 1.9); const mail = lt > mw;
      invA.set({ mood: 'proud', armR: [mail ? 20 : 80, 20], holdR: mail ? null : PROPS.stack, v: mail ? 'a0' : 'a1', blink: blink(t) });
      invB.set({ mood: 'smug', armL: [mail ? 20 : 80, 20], holdL: mail ? null : PROPS.stack, v: mail ? 'b0' : 'b1', blink: blink(t, 1.3) });
      johnS.set({ mood: 'laugh', armR: [mail ? lerp(90, 165, eo(seg(lt, mw, mw + 0.3))) : 60, 20], holdR: mail ? PROPS.letters : PROPS.cash(3), v: mail ? 'mail' : 'cash', legs: mail && lt < mw + 0.5 ? 'jump' : 'stand', blink: blink(t, 0.5) });
      ST.faceAll(cam); shoot(ST.scene, stPeople, V3(-0.8, 1.6, 9.2), V3(0.5, 1.55, 7.4), V3(0, 1.3, 1.9), null, punch(lt, d), LOOKS.street);
      blit(); bigText('5 INVESTORS', 540, 330, 84, '#FFFFFF', lt < mw ? eob(seg(lt, 0.15, 0.4)) : 0, -0.04);
      if (mail) bigText('$700,008.50', 540, 330, 100, '#7CF29A', eob(seg(lt, mw + 0.1, mw + 0.35)), 0.04);
    } });
    cue(st, 'whoosh', { gain: 0.5 }); cue(st + 0.25, 'pop'); cue(st + 0.4, 'pop'); cue(st + mw + 0.1, 'zip', { gain: 0.5 }); }

  // ── 7 · "Pepsi said no. So, naturally, John sued a soda company." ──
  { const st = cut(7), sw = W('sued', 7) - st, sd = W('soda', 7) - st;
    roomJohn('S14', st, 'John reads NO. then holds up a LAWSUIT: JOHN vs. SODA', V3(0.4, 1.6, 0.9), V3(0.85, 1.72, -0.6), V3(0.9, 1.6, -3.1),
      (lt, d, t) => ({ mood: lt > sw ? 'smug' : 'angry', armR: [lt > sw ? 145 : 80, 30], holdR: lt > sw ? lawsuit : noLetter, v: lt > sw ? 'law' : 'no', blink: blink(t) }),
      (lt) => { if (lt < sw) bigText('NO.', 540, 360, 160, '#E8604C', eob(seg(lt, 0.1, 0.3)), -0.06); else { bigText('JOHN', 540, 300, 100, '#FFFFFF', eob(seg(lt, sw, sw + 0.2))); bigText('vs.', 540, 400, 70, '#FFD43B', eob(seg(lt, sw + 0.15, sw + 0.35))); bigText('A SODA', 540, 500, 100, '#FFFFFF', eob(seg(lt, sd - 0.1, sd + 0.15))); } });
    cue(st + 0.12, 'thud'); cue(st + sw, 'slam', { gain: 0.6 }); cue(st + sd, 'pop'); }

  // ── 8 · "The judge said no reasonable person thinks a soda ad is giving away a jet." ──
  { const st = cut(8), cw = W('thinks', 8, -0.08), gw = W('jet', 8) - cw;
    add({ id: 'S15', at: st, note: 'judge close-up, talking, eyebrow raised', draw(lt, d, t, blit) {
      judge.set({ mood: 'sly', talk: talk(t), armR: [70, 20], holdR: gavel, v: 'gavel', blink: blink(t) });
      shoot(CT.scene, [judge, johnC], V3(0.3, 2.0, 0.3), V3(0.2, 2.0, -0.7), V3(0, 1.85, -4.1), null, punch(lt, d), LOOKS.room);
      blit();
    } });
    cue(st, 'whoosh', { gain: 0.5 });
    add({ id: 'S16', at: cw, note: 'courtroom wide: gavel slams on "jet", DENIED, John deflates', draw(lt, d, t, blit) {
      const raise = lt < gw ? eo(seg(lt, gw - 0.6, gw - 0.1)) : 1 - eo(seg(lt, gw, gw + 0.08));
      judge.set({ mood: lt > gw ? 'smug' : 'neutral', talk: lt < gw ? talk(t) : 0, armR: [lerp(70, 150, raise), 20], holdR: gavel, v: 'gavel', blink: blink(t) });
      johnC.set({ mood: lt > gw ? 'sad' : 'worried', look: [1, -0.3], armR: [20, 10], blink: blink(t, 0.7), squash: lt > gw ? -0.05 : 0 });
      const shake = lt > gw ? Math.sin((lt - gw) * 60) * Math.exp(-(lt - gw) * 8) * 0.03 : 0;
      shoot(CT.scene, [judge, johnC], V3(-0.1 + shake, 1.8, 2.6), V3(-0.3, 1.8, 1.2), V3(-0.5, 1.55, -3.0), null, punch(lt, d), { ...LOOKS.room, fov: 50 });
      blit(); if (lt > gw) bigText('DENIED', 540, 340, 150, '#E8604C', eob(seg(lt, gw, gw + 0.2)), -0.08);
    } });
    cue(cw, 'whoosh', { gain: 0.4 }); cue(cw + gw, 'slam'); cue(cw + gw + 0.05, 'stampit', { gain: 0.6 }); }

  // ── 9 · "Pepsi's fix? The jet now costs 700 million points." ──
  tvShot('S17', cut(9), 'jet700', 'TV: same ad, now 700,000,000 POINTS (just kidding)', -0.4);
  cue(cut(9), 'whoosh', { gain: 0.5 }); cue(cut(9) + 0.65, 'ding');
  // ── 10–11 · "And poor John? No jet, no win, and now his lawsuit is homework. Law students still have to read it. Sorry, John." ──
  // a little rain cloud follows John around (2D, over his head)
  const rainCloud = (x, y, s, t, k) => { if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(s * k, s * k);
    ctx.strokeStyle = 'rgba(120,170,230,0.9)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const dx = -110 + i * 36, ph = ((t * 2.2 + i * 0.37) % 1); ctx.beginPath(); ctx.moveTo(dx, 40 + ph * 170); ctx.lineTo(dx - 6, 70 + ph * 170); ctx.stroke(); }
    ctx.fillStyle = '#8A93A6'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); [[-80, 0, 55], [-20, -30, 70], [50, -10, 60], [100, 15, 42]].forEach(([cx, cy, r]) => { ctx.moveTo(cx + r, cy); ctx.arc(cx, cy, r, 0, Math.PI * 2); }); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8A93A6'; ctx.fillRect(-130, 0, 270, 40); ctx.restore(); };
  const caseBook = PROPS.book('CONTRACTS', 0);
  { const st = cut(10), jt = W('jet', 10) - st, wn = W('win', 10) - st;
    roomJohn('S18', st, 'poor John sits under his own little rain cloud: NO JET, NO WIN', V3(0.95, 1.75, -0.7), V3(0.95, 1.74, -1.3), V3(0.9, 1.7, -3.1),
      (lt, d, t) => ({ mood: 'sad', armR: [15, 10], armL: [15, 10], blink: blink(t), squash: -0.04, lean: Math.sin(t * 1.3) * 0.02 }),
      (lt, d, t) => { rainCloud(540, 560, 1.3, t, eob(seg(lt, 0.05, 0.45))); bigText('NO JET', 300, 290, 92, '#E8604C', eob(seg(lt, jt - 0.05, jt + 0.2)), -0.08); bigText('NO WIN', 790, 290, 92, '#E8604C', eob(seg(lt, wn - 0.05, wn + 0.2)), 0.08); },
      LOOKS.room, 'jet700');
    cue(st, 'whoosh', { gain: 0.4 }); cue(st + 0.1, 'plop'); cue(st + jt, 'thud', { gain: 0.5 }); cue(st + wn, 'thud', { gain: 0.5 }); }
  { const st = W('homework', 10, -0.15);
    roomJohn('S19', st, 'John holds up the textbook with his own case in it: HOMEWORK', V3(0.7, 1.65, 1.4), V3(0.95, 1.7, 0.5), V3(1.15, 1.6, -3.1),
      (lt, d, t) => ({ mood: 'tired', armR: [lerp(40, 125, eob(seg(lt, 0.05, 0.35))), 40], holdR: caseBook, v: 'casebook', blink: blink(t) }),
      (lt, d, t) => { rainCloud(470, 560, 0.9, t, 1); bigText('LEONARD v. PEPSICO', 540, 250, 76, '#FFFFFF', eob(seg(lt, 0.2, 0.45)), -0.03); bigText('REQUIRED READING', 540, 360, 70, '#FFD43B', eob(seg(lt, 0.6, 0.85)), 0.03); });
    cue(st, 'whoosh', { gain: 0.4 }); cue(st + 0.35, 'stampit', { gain: 0.6 }); }
  { const st = W('sorry', 11, -0.1);
    roomJohn('S20', st, 'close-up: one tear, a slow sip of soda: SORRY, JOHN', V3(0.93, 1.78, -1.0), V3(0.93, 1.78, -1.35), V3(0.9, 1.68, -3.1),
      (lt, d, t) => ({ mood: 'sad', armR: [lt > 0.3 ? 120 : 70, 40], holdR: sodaCan, v: 'can', blink: 0, tear: 1 }),
      (lt, d, t) => { rainCloud(540, 560, 1.1, t, 1); bigText('SORRY, JOHN', 540, 290, 110, '#FFFFFF', eob(seg(lt, 0.05, 0.3)), -0.03); }, LOOKS.room, 'jet700');
    cue(st + 0.4, 'chug', { dur: 0.7, gain: 0.45 }); }

  return { shots: S, cues: CUES };
}
