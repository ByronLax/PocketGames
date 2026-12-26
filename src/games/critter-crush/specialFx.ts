import { drawCrushPiece, type CrushThemeId } from './themes';

export type SignatureAttackKind =
  | 'frog_tongue'
  | 'fox_dash'
  | 'bunny_slam'
  | 'chick_cyclone'
  | 'piggy_slam'
  | 'owl_beams'
  | 'rocket_barrage'
  | 'saturn_saw'
  | 'supernova'
  | 'tractor_beam'
  | 'plasma_cannon'
  | 'meteor_shower'
  | 'crab_claws'
  | 'whale_wave'
  | 'starfish_shuriken'
  | 'turtle_shell'
  | 'jelly_lightning'
  | 'octopus_whip'
  | 'candy_burst'
  | 'gem_prism';

export interface SignatureTarget {
  x: number;
  y: number;
  color: string;
}

export interface SignatureAttackAnim {
  kind: SignatureAttackKind;
  theme: CrushThemeId;
  typeId: number;
  originX: number;
  originY: number;
  color: string;
  accent: string;
  targets: SignatureTarget[];
  dir: 'h' | 'v' | 'area';
  life: number;
  maxLife: number;
  label: string;
}

/**
 * Resolves the bespoke animated signature power-up attack & hype label for EVERY theme + character!
 */
export function resolveSignatureAttack(
  theme: CrushThemeId,
  typeId: number,
): { kind: SignatureAttackKind; label: string; soundKind: string } {
  const t = ((typeId % 6) + 6) % 6;
  if (theme === 'farm') {
    const map: { kind: SignatureAttackKind; label: string; soundKind: string }[] = [
      { kind: 'fox_dash', label: '🔥 FOX FIRE DASH!', soundKind: 'dash' },
      { kind: 'bunny_slam', label: '⚡ BUNNY MEGA STOMP!', soundKind: 'slam' },
      { kind: 'chick_cyclone', label: '🌪️ CHICK CYCLONE!', soundKind: 'cyclone' },
      { kind: 'frog_tongue', label: '🐸 TONGUE CHOMP!', soundKind: 'tongue' },
      { kind: 'piggy_slam', label: '💥 PIGGY BELLY SLAM!', soundKind: 'slam' },
      { kind: 'owl_beams', label: '👁️ OWL LUNAR BEAMS!', soundKind: 'laser' },
    ];
    return map[t];
  }
  if (theme === 'space') {
    const map: { kind: SignatureAttackKind; label: string; soundKind: string }[] = [
      { kind: 'rocket_barrage', label: '🚀 MISSILE SALVO!', soundKind: 'rocket' },
      { kind: 'saturn_saw', label: '🪐 SATURN RING SAW!', soundKind: 'saw' },
      { kind: 'supernova', label: '☀️ SUPERNOVA FLARE!', soundKind: 'nova' },
      { kind: 'tractor_beam', label: '🛸 TRACTOR ABDUCTION!', soundKind: 'ufo' },
      { kind: 'plasma_cannon', label: '⚡ ORBITAL PLASMA!', soundKind: 'laser' },
      { kind: 'meteor_shower', label: '☄️ METEOR BARRAGE!', soundKind: 'meteor' },
    ];
    return map[t];
  }
  if (theme === 'ocean') {
    const map: { kind: SignatureAttackKind; label: string; soundKind: string }[] = [
      { kind: 'crab_claws', label: '🦀 MEGA PINCER SNAP!', soundKind: 'snap' },
      { kind: 'whale_wave', label: '🐋 TIDAL WAVE SURGE!', soundKind: 'wave' },
      { kind: 'starfish_shuriken', label: '⭐ STAR SHURIKEN!', soundKind: 'saw' },
      { kind: 'turtle_shell', label: '🐢 HYDRO SHELL SPIN!', soundKind: 'dash' },
      { kind: 'jelly_lightning', label: '⚡ VOLT LIGHTNING!', soundKind: 'zap' },
      { kind: 'octopus_whip', label: '🐙 TENTACLE INK WHIP!', soundKind: 'tongue' },
    ];
    return map[t];
  }
  if (theme === 'pets') {
    const map: { kind: SignatureAttackKind; label: string; soundKind: string }[] = [
      { kind: 'crab_claws', label: '🐱 CLAW SLASH!', soundKind: 'snap' },
      { kind: 'whale_wave', label: '🐶 SONIC BARK WAVE!', soundKind: 'wave' },
      { kind: 'turtle_shell', label: '🐹 TURBO BALL ROLL!', soundKind: 'dash' },
      { kind: 'fox_dash', label: '🦖 DINO FLAME ROAR!', soundKind: 'rocket' },
      { kind: 'bunny_slam', label: '🐰 HYPER HOP SLAM!', soundKind: 'slam' },
      { kind: 'piggy_slam', label: '🐻 HONEY PAW SMASH!', soundKind: 'slam' },
    ];
    return map[t];
  }
  if (theme === 'gems') {
    const map: { kind: SignatureAttackKind; label: string; soundKind: string }[] = [
      { kind: 'owl_beams', label: '♦️ RUBY INFERNO BEAM!', soundKind: 'laser' },
      { kind: 'meteor_shower', label: '💎 GLACIAL FROST NOVA!', soundKind: 'meteor' },
      { kind: 'jelly_lightning', label: '⚡ TOPAZ THUNDER!', soundKind: 'zap' },
      { kind: 'octopus_whip', label: '💚 EMERALD VINE WHIP!', soundKind: 'tongue' },
      { kind: 'gem_prism', label: '✨ PRISM REFRACTION!', soundKind: 'nova' },
      { kind: 'supernova', label: '🔮 VOID IMPLOSION!', soundKind: 'ufo' },
    ];
    return map[t];
  }
  // Candy Wonderland
  const candyMap: { kind: SignatureAttackKind; label: string; soundKind: string }[] = [
    { kind: 'whale_wave', label: '🍒 FIZZ SODA SURGE!', soundKind: 'wave' },
    { kind: 'chick_cyclone', label: '🌀 SUGAR TORNADO!', soundKind: 'cyclone' },
    { kind: 'saturn_saw', label: '🍋 CITRUS SLICE SAW!', soundKind: 'saw' },
    { kind: 'meteor_shower', label: '❄️ MINT FROST SHATTER!', soundKind: 'meteor' },
    { kind: 'candy_burst', label: '💖 HEART CONFETTI!', soundKind: 'nova' },
    { kind: 'jelly_lightning', label: '🍇 POP-ROCKS ZAP!', soundKind: 'zap' },
  ];
  return candyMap[t];
}

export class SignatureFxSystem {
  private anims: SignatureAttackAnim[] = [];

  clear(): void {
    this.anims = [];
  }

  spawn(
    theme: CrushThemeId,
    typeId: number,
    originX: number,
    originY: number,
    color: string,
    accent: string,
    targets: SignatureTarget[],
    dir: 'h' | 'v' | 'area',
  ): { label: string; soundKind: string } {
    const info = resolveSignatureAttack(theme, typeId);
    const maxLife =
      info.kind === 'frog_tongue' || info.kind === 'octopus_whip'
        ? 0.86
        : info.kind === 'saturn_saw' || info.kind === 'crab_claws' || info.kind === 'whale_wave' || info.kind === 'rocket_barrage'
          ? 0.78
          : 0.72;
    this.anims.push({
      kind: info.kind,
      theme,
      typeId,
      originX,
      originY,
      color,
      accent,
      targets: targets.slice(0, 18),
      dir,
      life: 0,
      maxLife,
      label: info.label,
    });
    return { label: info.label, soundKind: info.soundKind };
  }

  update(dt: number): void {
    for (let i = this.anims.length - 1; i >= 0; i--) {
      this.anims[i].life += dt;
      if (this.anims[i].life >= this.anims[i].maxLife) {
        this.anims.splice(i, 1);
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D, cellPx: number, timeSec = 0): void {
    for (const a of this.anims) {
      const t = Math.min(1, a.life / a.maxLife);
      ctx.save();
      switch (a.kind) {
        case 'frog_tongue':
          this.drawFrogTongue(ctx, a, t, cellPx, timeSec);
          break;
        case 'octopus_whip':
          this.drawTentacleWhip(ctx, a, t, cellPx, timeSec);
          break;
        case 'saturn_saw':
          this.drawSaturnSaw(ctx, a, t, cellPx, timeSec);
          break;
        case 'rocket_barrage':
          this.drawRocketBarrage(ctx, a, t, cellPx);
          this.drawHeroPerformer(ctx, a, t, cellPx, timeSec, 1.38);
          break;
        case 'whale_wave':
          this.drawTidalWave(ctx, a, t, cellPx);
          this.drawHeroPerformer(ctx, a, t, cellPx, timeSec, 1.38);
          break;
        case 'crab_claws':
          this.drawCrabClaws(ctx, a, t, cellPx, timeSec);
          break;
        case 'jelly_lightning':
          this.drawChainLightning(ctx, a, t, cellPx);
          this.drawHeroPerformer(ctx, a, t, cellPx, timeSec, 1.38);
          break;
        case 'owl_beams':
        case 'plasma_cannon':
          this.drawTwinBeams(ctx, a, t, cellPx);
          this.drawHeroPerformer(ctx, a, t, cellPx, timeSec, 1.38);
          break;
        case 'chick_cyclone':
          this.drawCyclone(ctx, a, t, cellPx);
          this.drawHeroPerformer(ctx, a, t, cellPx, timeSec, 1.35);
          break;
        case 'fox_dash':
        case 'turtle_shell':
          this.drawCometDash(ctx, a, t, cellPx);
          this.drawHeroPerformer(ctx, a, t, cellPx, timeSec, 1.38);
          break;
        case 'tractor_beam':
          this.drawTractorBeam(ctx, a, t, cellPx);
          this.drawHeroPerformer(ctx, a, t, cellPx, timeSec, 1.4);
          break;
        case 'meteor_shower':
          this.drawMeteorShower(ctx, a, t, cellPx);
          this.drawHeroPerformer(ctx, a, t, cellPx, timeSec, 1.35);
          break;
        case 'starfish_shuriken':
          this.drawShuriken(ctx, a, t, cellPx);
          this.drawHeroPerformer(ctx, a, t, cellPx, timeSec, 1.35);
          break;
        case 'bunny_slam':
        case 'piggy_slam':
          this.drawSeismicSlam(ctx, a, t, cellPx);
          this.drawHeroPerformer(ctx, a, t, cellPx, timeSec, 1.44);
          break;
        case 'supernova':
        case 'gem_prism':
        case 'candy_burst':
        default:
          this.drawSupernova(ctx, a, t, cellPx);
          this.drawHeroPerformer(ctx, a, t, cellPx, timeSec, 1.38);
          break;
      }
      ctx.restore();
    }
  }

  /** Renders the heroic 3D character visibly enlarged & pulsing as it performs its signature power-up! */
  private drawHeroPerformer(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    cs: number,
    timeSec: number,
    peakScale = 1.42,
  ): void {
    const enter = Math.min(1, t / 0.14);
    const exit = t > 0.78 ? Math.max(0, 1 - (t - 0.78) / 0.22) : 1;
    const sc = (0.9 + (peakScale - 0.9) * Math.sin(enter * (Math.PI / 2))) * (0.4 + 0.6 * exit);
    const bounce = 1 + Math.sin(t * 24) * 0.08;
    ctx.save();
    ctx.globalAlpha = exit;
    // Soft spotlight aura behind performing hero
    const g = ctx.createRadialGradient(a.originX, a.originY, cs * 0.1, a.originX, a.originY, cs * 0.95);
    g.addColorStop(0, 'rgba(255, 255, 235, 0.85)');
    g.addColorStop(0.55, `${a.color}66`);
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(a.originX, a.originY, cs * 0.95, 0, Math.PI * 2);
    ctx.fill();

    drawCrushPiece(
      ctx,
      a.theme,
      a.typeId,
      'none',
      a.originX,
      a.originY,
      cs * 0.48,
      timeSec,
      0,
      sc * bounce,
      false,
      sc * (2 - bounce),
    );
    ctx.restore();
  }

  /**
   * Iconic Frog Sticky Elastic Tongue Whip & Chomp!
   * Enlarged 3D Frog sits at origin while its bright glossy pink elastic tongue whips all the way
   * across every target cell, sticks onto them with a wet splat bulb, and reels them back into its mouth!
   */
  private drawFrogTongue(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    cs: number,
    timeSec: number,
  ): void {
    // Fast whip out (0..0.28), juicy hold at full reach (0.28..0.48), elastic reel-in chomp (0.48..0.88)!
    const ext =
      t < 0.28
        ? Math.sin((t / 0.28) * (Math.PI / 2))
        : t < 0.48
          ? 1.0
          : t < 0.88
            ? Math.max(0, 1 - (t - 0.48) / 0.4)
            : 0;
    const alpha = t < 0.88 ? 1 : Math.max(0, (1 - t) / 0.12);

    // Draw enlarged 3D Frog performer FIRST so its tongue visibly shoots OUT of its mouth!
    this.drawHeroPerformer(ctx, a, t, cs, timeSec, 1.52);

    ctx.save();
    ctx.globalAlpha = alpha;
    const mouthX = a.originX;
    const mouthY = a.originY + cs * 0.18;

    // Pick furthest tips along each direction (row -> far left + far right; bomb -> 5 radial directions!)
    const sorted = [...a.targets].sort(
      (p, q) =>
        Math.hypot(q.x - mouthX, q.y - mouthY) -
        Math.hypot(p.x - mouthX, p.y - mouthY),
    );
    const tips: SignatureTarget[] = [];
    for (const cand of sorted) {
      if (Math.hypot(cand.x - mouthX, cand.y - mouthY) < cs * 0.5) continue;
      if (
        tips.every((ex) => {
          const a1 = Math.atan2(cand.y - mouthY, cand.x - mouthX);
          const a2 = Math.atan2(ex.y - mouthY, ex.x - mouthX);
          let da = Math.abs(a1 - a2);
          if (da > Math.PI) da = Math.PI * 2 - da;
          return da > 0.65;
        })
      ) {
        tips.push(cand);
      }
      if (tips.length >= (a.dir === 'area' ? 5 : 2)) break;
    }

    for (const tip of tips) {
      const tx = mouthX + (tip.x - mouthX) * ext;
      const ty = mouthY + (tip.y - mouthY) * ext;
      const dx = tx - mouthX;
      const dy = ty - mouthY;
      const len = Math.hypot(dx, dy);
      if (len < 4) continue;
      const nx = -dy / len;
      const ny = dx / len;
      const whip = Math.sin(t * 24) * cs * 0.24 * (1 - t * 0.45);
      const midX = (mouthX + tx) * 0.5 + nx * whip;
      const midY = (mouthY + ty) * 0.5 + ny * whip;

      ctx.lineCap = 'round';
      // Deep berry-plum outer depth rim so the pink tongue POPS off every tile!
      ctx.strokeStyle = '#7a002b';
      ctx.lineWidth = cs * 0.36;
      ctx.beginPath();
      ctx.moveTo(mouthX, mouthY);
      ctx.quadraticCurveTo(midX, midY, tx, ty);
      ctx.stroke();

      // Vibrant hot-pink elastic frog tongue body
      ctx.strokeStyle = '#ff2a78';
      ctx.lineWidth = cs * 0.26;
      ctx.beginPath();
      ctx.moveTo(mouthX, mouthY);
      ctx.quadraticCurveTo(midX, midY, tx, ty);
      ctx.stroke();

      // Glossy wet bubblegum-pink specular sheen ribbon
      ctx.strokeStyle = '#ffd1e6';
      ctx.lineWidth = cs * 0.1;
      ctx.beginPath();
      ctx.moveTo(mouthX, mouthY - 2);
      ctx.quadraticCurveTo(midX, midY - 2.5, tx, ty - 2);
      ctx.stroke();

      // Plump glossy sticky frog-tongue tip splat!
      const bulbR = cs * (0.31 + (t > 0.32 && t < 0.55 ? 0.11 : 0));
      const bg = ctx.createRadialGradient(tx - bulbR * 0.3, ty - bulbR * 0.3, 1.5, tx, ty, bulbR);
      bg.addColorStop(0, '#ffe4f2');
      bg.addColorStop(0.5, '#ff2e77');
      bg.addColorStop(1, '#8c0036');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(tx, ty, bulbR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Snagged glowing candy/critter orb getting reeled straight back into the Frog's mouth!
      if (t >= 0.38 && t < 0.88) {
        ctx.fillStyle = tip.color;
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(tx, ty, cs * 0.26 * Math.max(0.3, ext), 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    // Lime-green comic CHOMP sparkle ring when tongue finishes reeling in!
    if (t > 0.72) {
      const ct = (t - 0.72) / 0.28;
      const mouthR = cs * (0.4 + ct * 0.9);
      ctx.strokeStyle = '#a3ff3b';
      ctx.lineWidth = cs * 0.14 * (1 - ct);
      ctx.beginPath();
      ctx.arc(mouthX, mouthY, mouthR, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Octopus 6-Tentacle / Emerald Vine Whip Slash! */
  private drawTentacleWhip(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    cs: number,
    timeSec: number,
  ): void {
    const ext = Math.sin(Math.min(1, t * 1.35) * Math.PI);
    const alpha = Math.max(0, 1 - Math.max(0, t - 0.68) / 0.32);
    ctx.save();
    ctx.globalAlpha = alpha;
    const count = Math.min(7, Math.max(3, a.targets.length));
    for (let i = 0; i < count; i++) {
      const target = a.targets[Math.floor((i * a.targets.length) / count)];
      if (!target) continue;
      const tx = a.originX + (target.x - a.originX) * ext;
      const ty = a.originY + (target.y - a.originY) * ext;
      const dx = tx - a.originX;
      const dy = ty - a.originY;
      const len = Math.hypot(dx, dy);
      if (len < 4) continue;
      const nx = -dy / len;
      const ny = dx / len;
      const curl = Math.sin(t * 18 + i * 1.5) * cs * 0.45;
      const mx = (a.originX + tx) * 0.5 + nx * curl;
      const my = (a.originY + ty) * 0.5 + ny * curl;

      ctx.lineCap = 'round';
      ctx.strokeStyle = '#3b0764';
      ctx.lineWidth = cs * 0.3;
      ctx.beginPath();
      ctx.moveTo(a.originX, a.originY);
      ctx.quadraticCurveTo(mx, my, tx, ty);
      ctx.stroke();

      ctx.strokeStyle = a.color;
      ctx.lineWidth = cs * 0.22;
      ctx.stroke();

      // Suction-cup highlights along tentacle
      ctx.fillStyle = '#fde6ff';
      for (const frac of [0.32, 0.58, 0.84]) {
        const sx = (1 - frac) * (1 - frac) * a.originX + 2 * (1 - frac) * frac * mx + frac * frac * tx;
        const sy = (1 - frac) * (1 - frac) * a.originY + 2 * (1 - frac) * frac * my + frac * frac * ty;
        ctx.beginPath();
        ctx.arc(sx, sy, cs * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    this.drawHeroPerformer(ctx, a, t, cs, timeSec, 1.42);
  }

  /** Saturn Spinning Golden Asteroid Ring Sawblade! */
  private drawSaturnSaw(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    cs: number,
    timeSec: number,
  ): void {
    const alpha = t < 0.74 ? 1 : (1 - t) / 0.26;
    const maxR = cs * (a.dir === 'area' ? 2.55 : 4.2) * (0.35 + 0.65 * (1 - Math.pow(1 - t, 3)));
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(a.originX, a.originY);
    ctx.rotate(-0.24 + t * 8.5);
    ctx.scale(1, a.dir === 'h' ? 0.36 : a.dir === 'v' ? 2.1 : 0.64);

    // Outer fiery plasma halo
    ctx.shadowColor = '#ffd43b';
    ctx.shadowBlur = 24;
    ctx.strokeStyle = '#ff9500';
    ctx.lineWidth = cs * 0.42 * (1 - t * 0.35);
    ctx.beginPath();
    ctx.arc(0, 0, maxR, 0, Math.PI * 2);
    ctx.stroke();

    // Bright gold razor disc
    ctx.strokeStyle = '#ffea47';
    ctx.lineWidth = cs * 0.24 * (1 - t * 0.35);
    ctx.beginPath();
    ctx.arc(0, 0, maxR, 0, Math.PI * 2);
    ctx.stroke();

    // White-hot inner saw edge
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = cs * 0.09;
    ctx.beginPath();
    ctx.arc(0, 0, maxR * 0.94, 0, Math.PI * 2);
    ctx.stroke();

    // Orbiting diamond asteroid saw-teeth along the spinning ring!
    ctx.fillStyle = '#fff9d6';
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * maxR, Math.sin(ang) * maxR, cs * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Draw the enlarged 3D Saturn right inside its blazing spinning ring-saw!
    this.drawHeroPerformer(ctx, a, t, cs, timeSec, 1.44);
  }

  /** Orbital Micro-Rocket Missile Salvo with Smoky Trails! */
  private drawRocketBarrage(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    cs: number,
  ): void {
    const prog = Math.min(1, t * 1.45);
    const alpha = t < 0.78 ? 1 : Math.max(0, (1 - t) / 0.22);
    ctx.globalAlpha = alpha;
    const step = Math.max(1, Math.floor(a.targets.length / 6));
    for (let i = 0; i < a.targets.length; i += step) {
      const tar = a.targets[i];
      const arcH = (i % 2 === 0 ? -1 : 1) * cs * 0.9;
      const mx = (a.originX + tar.x) * 0.5;
      const my = (a.originY + tar.y) * 0.5 + arcH;
      const u = prog;
      const rx = (1 - u) * (1 - u) * a.originX + 2 * (1 - u) * u * mx + u * u * tar.x;
      const ry = (1 - u) * (1 - u) * a.originY + 2 * (1 - u) * u * my + u * u * tar.y;

      // Glowing smoke trail
      ctx.strokeStyle = 'rgba(255, 190, 90, 0.72)';
      ctx.lineWidth = cs * 0.12 * (1 - t * 0.4);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.originX, a.originY);
      ctx.quadraticCurveTo(mx, my, rx, ry);
      ctx.stroke();

      // Blazing rocket warhead dot
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#ff3844';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(rx, ry, cs * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  /** Whale Crashing Ocean Tidal Wave Surge! */
  private drawTidalWave(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    cs: number,
  ): void {
    const alpha = t < 0.72 ? 0.92 : Math.max(0, (1 - t) / 0.28);
    ctx.globalAlpha = alpha;
    const sweep = t * cs * 8.5;
    for (const dirSign of [-1, 1]) {
      const wx = a.dir === 'v' ? a.originX : a.originX + dirSign * sweep;
      const wy = a.dir === 'v' ? a.originY + dirSign * sweep : a.originY;
      const r = cs * (0.95 + 0.35 * Math.sin(t * Math.PI));
      const wg = ctx.createRadialGradient(wx, wy, 2, wx, wy, r);
      wg.addColorStop(0, '#e0fbff');
      wg.addColorStop(0.45, '#00b4ff');
      wg.addColorStop(1, 'rgba(0, 110, 230, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(wx, wy, r, 0, Math.PI * 2);
      ctx.fill();

      // Curling white seafoam crest droplets
      ctx.fillStyle = '#ffffff';
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.arc(
          wx + (a.dir === 'v' ? k * cs * 0.24 : dirSign * cs * 0.25),
          wy + (a.dir === 'v' ? dirSign * cs * 0.25 : k * cs * 0.24),
          cs * 0.11,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
  }

  /** Crab Giant Articulated Crescent Crimson Pincer Snap-Slash! */
  private drawCrabClaws(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    cs: number,
    timeSec: number,
  ): void {
    const alpha = t < 0.78 ? 1 : Math.max(0, (1 - t) / 0.22);
    // Claws spread wide open (0..0.24), then VIOLENTLY SNAP SHUT (0.24..0.46) with blazing X-slash!
    const spread =
      t < 0.24
        ? 0.45 + (t / 0.24) * 0.35
        : t < 0.44
          ? 0.8 * (1 - (t - 0.24) / 0.2) + 0.08
          : 0.08;
    const reach = cs * 1.68;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(a.originX, a.originY);

    // Draw TWO sculpted crescent crab/lobster pincers flanking the Crab hero cleanly!
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.rotate(-spread * 0.65);

      // Outer curved giant lobster claw crescent (hollow inner pinch gap so Crab stays visible!)
      const cg = ctx.createLinearGradient(cs * 0.25, -reach, reach, reach * 0.7);
      cg.addColorStop(0, '#ff8aa0');
      cg.addColorStop(0.45, '#ff1f40');
      cg.addColorStop(1, '#8f0019');
      ctx.fillStyle = cg;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      // Start at claw wrist at bottom-right
      ctx.moveTo(cs * 0.45, cs * 0.92);
      // Sweeping thick outer curved claw shell up to sharp hooked pincer tip
      ctx.bezierCurveTo(reach * 1.05, cs * 0.65, reach * 1.15, -reach * 0.55, cs * 0.26, -reach * 0.92);
      // Inner jagged jaw curving back down to claw joint
      ctx.bezierCurveTo(reach * 0.65, -reach * 0.38, reach * 0.55, cs * 0.1, cs * 0.24, cs * 0.25);
      // Lower thumb pincer tooth
      ctx.lineTo(cs * 0.05, -cs * 0.05);
      ctx.bezierCurveTo(cs * 0.1, cs * 0.45, cs * 0.2, cs * 0.78, cs * 0.45, cs * 0.92);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glossy wet shell highlight along outer claw curve
      ctx.strokeStyle = 'rgba(255, 224, 232, 0.8)';
      ctx.lineWidth = cs * 0.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(reach * 0.78, cs * 0.38);
      ctx.quadraticCurveTo(reach * 0.92, -reach * 0.25, cs * 0.42, -reach * 0.72);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Enlarged 3D Red Crab hero roaring proudly right between its giant clamping pincers!
    this.drawHeroPerformer(ctx, a, t, cs, timeSec, 1.44);

    // Crisp blazing X-slash + spark impact right at the snap!
    if (t >= 0.32) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(a.originX, a.originY);
      ctx.strokeStyle = '#ffffff';
      ctx.shadowColor = '#ff2442';
      ctx.shadowBlur = 18;
      ctx.lineWidth = cs * 0.18 * (1 - t * 0.52);
      ctx.lineCap = 'round';
      const sl = cs * 2.25 * Math.min(1, (t - 0.32) * 3.8);
      ctx.beginPath();
      ctx.moveTo(-sl, -sl * 0.62);
      ctx.lineTo(sl, sl * 0.62);
      ctx.moveTo(sl, -sl * 0.62);
      ctx.lineTo(-sl, sl * 0.62);
      ctx.stroke();
      ctx.restore();
    }
  }

  /** Jellyfish / Topaz Jagged Bio-Electric Chain Lightning! */
  private drawChainLightning(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    cs: number,
  ): void {
    const alpha = Math.max(0, 1 - Math.max(0, t - 0.55) / 0.45);
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const tar of a.targets) {
      const drawBolt = (col: string, lw: number) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(a.originX, a.originY);
        const segs = 5;
        for (let s = 1; s < segs; s++) {
          const f = s / segs;
          const jx = (Math.sin(t * 60 + s * 7 + tar.x) * cs) * 0.24;
          const jy = (Math.cos(t * 55 + s * 5 + tar.y) * cs) * 0.24;
          ctx.lineTo(a.originX + (tar.x - a.originX) * f + jx, a.originY + (tar.y - a.originY) * f + jy);
        }
        ctx.lineTo(tar.x, tar.y);
        ctx.stroke();
      };
      ctx.shadowColor = a.color;
      ctx.shadowBlur = 16;
      drawBolt(a.color, cs * 0.17);
      drawBolt('#ffffff', cs * 0.065);
      ctx.shadowBlur = 0;
    }
  }

  /** Owl Twin Lunar Optic Eye-Beams / Orbital Plasma Railgun! */
  private drawTwinBeams(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    cs: number,
  ): void {
    const alpha = Math.max(0, 1 - Math.max(0, t - 0.58) / 0.42);
    ctx.globalAlpha = alpha;
    const lw = cs * (0.28 + 0.14 * Math.sin(t * Math.PI)) * (1 - t * 0.35);
    for (const offset of [-cs * 0.16, cs * 0.16]) {
      for (const tar of a.targets) {
        const ox = a.originX + (a.dir === 'v' ? offset : 0);
        const oy = a.originY + (a.dir === 'v' ? 0 : offset);
        ctx.shadowColor = a.color;
        ctx.shadowBlur = 18;
        ctx.strokeStyle = a.color;
        ctx.lineWidth = lw;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(tar.x, tar.y);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = lw * 0.38;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }
  }

  /** Chick Feather Cyclone / Sugar Tornado! */
  private drawCyclone(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    cs: number,
  ): void {
    const alpha = Math.max(0, 1 - Math.max(0, t - 0.65) / 0.35);
    ctx.globalAlpha = alpha;
    for (const tar of a.targets.slice(0, 8)) {
      const px = a.originX + (tar.x - a.originX) * Math.min(1, t * 1.6);
      const py = a.originY + (tar.y - a.originY) * Math.min(1, t * 1.6);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * 20);
      ctx.strokeStyle = '#ffe552';
      ctx.lineWidth = cs * 0.11;
      ctx.beginPath();
      ctx.arc(0, 0, cs * 0.45, 0, Math.PI * 1.35);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = cs * 0.06;
      ctx.beginPath();
      ctx.arc(0, 0, cs * 0.28, Math.PI, Math.PI * 2.25);
      ctx.stroke();
      ctx.restore();
    }
  }

  /** Fox Blazing Fire-Dash / Sea Turtle Hydro-Shell Torpedo! */
  private drawCometDash(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    cs: number,
  ): void {
    const alpha = Math.max(0, 1 - Math.max(0, t - 0.68) / 0.32);
    ctx.globalAlpha = alpha;
    const dist = t * cs * 8.5;
    for (const sign of [-1, 1]) {
      const x2 = a.dir === 'v' ? a.originX : a.originX + sign * dist;
      const y2 = a.dir === 'v' ? a.originY + sign * dist : a.originY;
      const g = ctx.createLinearGradient(a.originX, a.originY, x2, y2);
      g.addColorStop(0, `${a.color}00`);
      g.addColorStop(0.65, a.color);
      g.addColorStop(1, '#ffffff');
      ctx.strokeStyle = g;
      ctx.lineWidth = cs * 0.56 * (1 - t * 0.35);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.originX, a.originY);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }

  /** UFO Emerald Tractor-Beam Abduction Cone! */
  private drawTractorBeam(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    cs: number,
  ): void {
    const alpha = Math.sin(t * Math.PI);
    ctx.globalAlpha = Math.max(0, alpha * 0.85);
    for (const tar of a.targets) {
      const g = ctx.createLinearGradient(a.originX, a.originY, tar.x, tar.y);
      g.addColorStop(0, 'rgba(130, 255, 160, 0.85)');
      g.addColorStop(1, 'rgba(0, 230, 104, 0.28)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(a.originX, a.originY);
      ctx.lineTo(tar.x - cs * 0.35, tar.y + cs * 0.25);
      ctx.lineTo(tar.x + cs * 0.35, tar.y - cs * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#c4ffde';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tar.x, tar.y - t * cs * 0.45, cs * 0.32, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  /** Cryo Comet Meteor Shower! */
  private drawMeteorShower(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    cs: number,
  ): void {
    const prog = Math.min(1, t * 1.65);
    const alpha = Math.max(0, 1 - Math.max(0, t - 0.65) / 0.35);
    ctx.globalAlpha = alpha;
    for (const tar of a.targets.slice(0, 9)) {
      const sx = tar.x - cs * 2.2;
      const sy = tar.y - cs * 2.6;
      const cx = sx + (tar.x - sx) * prog;
      const cy = sy + (tar.y - sy) * prog;
      const g = ctx.createLinearGradient(sx, sy, cx, cy);
      g.addColorStop(0, 'rgba(120, 220, 255, 0)');
      g.addColorStop(1, '#a6f4ff');
      ctx.strokeStyle = g;
      ctx.lineWidth = cs * 0.16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - (tar.x - sx) * 0.35, cy - (tar.y - sy) * 0.35);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, cs * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** Starfish Spinning Shuriken Ricochet Barrage! */
  private drawShuriken(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    cs: number,
  ): void {
    const alpha = Math.max(0, 1 - Math.max(0, t - 0.68) / 0.32);
    ctx.globalAlpha = alpha;
    for (const tar of a.targets.slice(0, 6)) {
      const px = a.originX + (tar.x - a.originX) * Math.min(1, t * 1.5);
      const py = a.originY + (tar.y - a.originY) * Math.min(1, t * 1.5);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * 28);
      ctx.fillStyle = '#ffd400';
      ctx.shadowColor = '#ff8800';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI) / 5;
        const rr = i % 2 === 0 ? cs * 0.42 : cs * 0.16;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  /** Bunny / Piggy Seismic Hop & Belly-Flop Triple Shockwave! */
  private drawSeismicSlam(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    cs: number,
  ): void {
    for (let ring = 0; ring < 3; ring++) {
      const rt = Math.max(0, Math.min(1, (t - ring * 0.11) / 0.72));
      if (rt <= 0 || rt >= 1) continue;
      ctx.globalAlpha = (1 - rt) * 0.9;
      ctx.strokeStyle = ring === 1 ? '#ffd43b' : a.color;
      ctx.lineWidth = cs * 0.22 * (1 - rt);
      ctx.beginPath();
      ctx.arc(a.originX, a.originY, cs * (0.4 + rt * 2.8), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  /** Supernova / Prism Refraction / Candy Confetti Nova! */
  private drawSupernova(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    cs: number,
  ): void {
    const rad = cs * (0.4 + 2.9 * (1 - Math.pow(1 - t, 3)));
    ctx.globalAlpha = Math.max(0, 1 - t);
    const sg = ctx.createRadialGradient(a.originX, a.originY, 2, a.originX, a.originY, rad);
    sg.addColorStop(0, '#ffffff');
    sg.addColorStop(0.35, a.accent);
    sg.addColorStop(0.7, a.color);
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(a.originX, a.originY, rad, 0, Math.PI * 2);
    ctx.fill();
  }
}
