import { drawCrushPiece, type CrushThemeId } from './themes';

export type SignatureAttackKind =
  | 'frog_tongue'
  | 'fox_dash'
  | 'bunny_carrot'
  | 'chick_cyclone'
  | 'piggy_wreck'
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
  | 'kitty_slash'
  | 'puppy_bone'
  | 'hamster_ball'
  | 'dino_fire'
  | 'bear_honey'
  | 'ruby_laser'
  | 'sapphire_icicles'
  | 'topaz_volt'
  | 'emerald_vines'
  | 'prism_refract'
  | 'void_implode'
  | 'soda_geyser'
  | 'sugar_tornado'
  | 'citrus_wheel'
  | 'mint_frost'
  | 'heart_shower'
  | 'pop_rocks';

export type WindupStyle =
  | 'mouth_open'
  | 'crouch_jump'
  | 'inflate_slam'
  | 'coil_dash'
  | 'spin_up'
  | 'eye_charge'
  | 'claw_clack'
  | 'breach_spout'
  | 'shell_tuck'
  | 'swell_plasma'
  | 'inhale_roar'
  | 'hover_lock'
  | 'collapse_core';

export interface SignatureTarget {
  x: number;
  y: number;
  color: string;
}

export interface SignatureAttackAnim {
  kind: SignatureAttackKind;
  windup: WindupStyle;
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

interface SigSpec {
  kind: SignatureAttackKind;
  windup: WindupStyle;
  label: string;
  soundKind: string;
  voiceKey: string;
}

/**
 * Resolves the bespoke 3-act borderless 3D signature attack, anticipation wind-up,
 * hype label, synced sound profile, and spoken announcer voiceKey for EVERY piece across ALL 6 themes (36 total!).
 */
export function resolveSignatureAttack(theme: CrushThemeId, typeId: number): SigSpec {
  const t = ((typeId % 6) + 6) % 6;
  if (theme === 'farm') {
    const map: SigSpec[] = [
      { kind: 'fox_dash', windup: 'coil_dash', label: '🔥 FOX FIRE DASH!', soundKind: 'dash', voiceKey: 'fox_dash' },
      { kind: 'bunny_carrot', windup: 'crouch_jump', label: '🥕 BUNNY CARROT BLAST!', soundKind: 'jump_carrot', voiceKey: 'bunny_carrot' },
      { kind: 'chick_cyclone', windup: 'spin_up', label: '🌪️ CHICK FEATHER CYCLONE!', soundKind: 'cyclone', voiceKey: 'chick_cyclone' },
      { kind: 'frog_tongue', windup: 'mouth_open', label: '🐸 TONGUE CHOMP!', soundKind: 'tongue', voiceKey: 'frog_tongue' },
      { kind: 'piggy_wreck', windup: 'inflate_slam', label: '💥 PIGGY BELLY SLAM!', soundKind: 'slam', voiceKey: 'piggy_wreck' },
      { kind: 'owl_beams', windup: 'eye_charge', label: '👁️ OWL LUNAR BEAMS!', soundKind: 'laser', voiceKey: 'owl_beams' },
    ];
    return map[t];
  }
  if (theme === 'space') {
    const map: SigSpec[] = [
      { kind: 'rocket_barrage', windup: 'coil_dash', label: '🚀 MISSILE SALVO!', soundKind: 'rocket', voiceKey: 'rocket_barrage' },
      { kind: 'saturn_saw', windup: 'spin_up', label: '🪐 SATURN RING SAW!', soundKind: 'saw', voiceKey: 'saturn_saw' },
      { kind: 'supernova', windup: 'collapse_core', label: '☀️ SUPERNOVA FLARE!', soundKind: 'nova', voiceKey: 'supernova' },
      { kind: 'tractor_beam', windup: 'hover_lock', label: '🛸 TRACTOR ABDUCTION!', soundKind: 'ufo', voiceKey: 'tractor_beam' },
      { kind: 'plasma_cannon', windup: 'eye_charge', label: '⚡ ORBITAL PLASMA!', soundKind: 'laser', voiceKey: 'plasma_cannon' },
      { kind: 'meteor_shower', windup: 'hover_lock', label: '☄️ METEOR BARRAGE!', soundKind: 'meteor', voiceKey: 'meteor_shower' },
    ];
    return map[t];
  }
  if (theme === 'ocean') {
    const map: SigSpec[] = [
      { kind: 'crab_claws', windup: 'claw_clack', label: '🦀 MEGA PINCER SNAP!', soundKind: 'snap', voiceKey: 'crab_claws' },
      { kind: 'whale_wave', windup: 'breach_spout', label: '🐋 TIDAL WAVE SURGE!', soundKind: 'wave', voiceKey: 'whale_wave' },
      { kind: 'starfish_shuriken', windup: 'spin_up', label: '⭐ STAR SHURIKEN!', soundKind: 'saw', voiceKey: 'starfish_shuriken' },
      { kind: 'turtle_shell', windup: 'shell_tuck', label: '🐢 HYDRO SHELL SPIN!', soundKind: 'dash', voiceKey: 'turtle_shell' },
      { kind: 'jelly_lightning', windup: 'swell_plasma', label: '⚡ VOLT LIGHTNING!', soundKind: 'zap', voiceKey: 'jelly_lightning' },
      { kind: 'octopus_whip', windup: 'swell_plasma', label: '🐙 TENTACLE INK WHIP!', soundKind: 'tongue', voiceKey: 'octopus_whip' },
    ];
    return map[t];
  }
  if (theme === 'pets') {
    const map: SigSpec[] = [
      { kind: 'kitty_slash', windup: 'coil_dash', label: '🐱 ROSE CLAW SLASH!', soundKind: 'snap', voiceKey: 'kitty_slash' },
      { kind: 'puppy_bone', windup: 'crouch_jump', label: '🦴 BONE BOOMERANG!', soundKind: 'jump_carrot', voiceKey: 'puppy_bone' },
      { kind: 'hamster_ball', windup: 'shell_tuck', label: '🐹 TURBO BALL ROLL!', soundKind: 'dash', voiceKey: 'hamster_ball' },
      { kind: 'dino_fire', windup: 'inhale_roar', label: '🦖 DINO FLAME BREATH!', soundKind: 'fire_breath', voiceKey: 'dino_fire' },
      { kind: 'bunny_carrot', windup: 'crouch_jump', label: '🐰 HYPER CARROT HOP!', soundKind: 'jump_carrot', voiceKey: 'hyper_carrot' },
      { kind: 'bear_honey', windup: 'inflate_slam', label: '🍯 GOLDEN HONEY SMASH!', soundKind: 'honey_splash', voiceKey: 'bear_honey' },
    ];
    return map[t];
  }
  if (theme === 'gems') {
    const map: SigSpec[] = [
      { kind: 'ruby_laser', windup: 'eye_charge', label: '♦️ RUBY INFERNO BEAM!', soundKind: 'laser', voiceKey: 'ruby_laser' },
      { kind: 'sapphire_icicles', windup: 'hover_lock', label: '💎 GLACIAL ICICLE STORM!', soundKind: 'meteor', voiceKey: 'sapphire_icicles' },
      { kind: 'topaz_volt', windup: 'swell_plasma', label: '⚡ TOPAZ THUNDERBOLT!', soundKind: 'zap', voiceKey: 'topaz_volt' },
      { kind: 'emerald_vines', windup: 'swell_plasma', label: '💚 EMERALD CRYSTAL VINES!', soundKind: 'tongue', voiceKey: 'emerald_vines' },
      { kind: 'prism_refract', windup: 'spin_up', label: '✨ PRISM REFRACTION!', soundKind: 'nova', voiceKey: 'prism_refract' },
      { kind: 'void_implode', windup: 'collapse_core', label: '🔮 VOID GRAVITY COLLAPSE!', soundKind: 'ufo', voiceKey: 'void_implode' },
    ];
    return map[t];
  }
  const candyMap: SigSpec[] = [
    { kind: 'soda_geyser', windup: 'breach_spout', label: '🍒 FIZZ SODA GEYSER!', soundKind: 'wave', voiceKey: 'soda_geyser' },
    { kind: 'sugar_tornado', windup: 'spin_up', label: '🌀 SUGAR TORNADO!', soundKind: 'cyclone', voiceKey: 'sugar_tornado' },
    { kind: 'citrus_wheel', windup: 'spin_up', label: '🍋 CITRUS SLICE WHEEL!', soundKind: 'saw', voiceKey: 'citrus_wheel' },
    { kind: 'mint_frost', windup: 'collapse_core', label: '❄️ MINT FROST SHATTER!', soundKind: 'meteor', voiceKey: 'mint_frost' },
    { kind: 'heart_shower', windup: 'crouch_jump', label: '💖 3D HEART SHOWER!', soundKind: 'nova', voiceKey: 'heart_shower' },
    { kind: 'pop_rocks', windup: 'swell_plasma', label: '🍇 POP-ROCKS VOLT!', soundKind: 'zap', voiceKey: 'pop_rocks' },
  ];
  return candyMap[t];
}

/** Helper: draw a glossy borderless 3D shaded sphere (ZERO 2D stroke borders!) */
function draw3DSphere(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  lightCol: string,
  midCol: string,
  darkCol: string,
  shadow = true,
): void {
  if (r <= 0.6) return;
  if (shadow) {
    ctx.fillStyle = 'rgba(10, 6, 24, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.28, r * 0.96, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const g = ctx.createRadialGradient(x - r * 0.34, y - r * 0.36, r * 0.06, x, y, r);
  g.addColorStop(0, lightCol);
  g.addColorStop(0.45, midCol);
  g.addColorStop(1, darkCol);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Crisp studio specular highlight dot
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.32, y - r * 0.34, r * 0.28, r * 0.16, -0.55, 0, Math.PI * 2);
  ctx.fill();
}

/** Helper: draw a glossy borderless 3D curved tube/cylinder via layered gradient passes */
function draw3DTube(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  mx: number,
  my: number,
  x1: number,
  y1: number,
  width: number,
  darkCol: string,
  midCol: string,
  specCol: string,
): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Soft floating 3D cast drop shadow underneath
  ctx.strokeStyle = 'rgba(12, 4, 24, 0.34)';
  ctx.lineWidth = width * 1.08;
  ctx.beginPath();
  ctx.moveTo(x0, y0 + width * 0.24);
  ctx.quadraticCurveTo(mx, my + width * 0.3, x1, y1 + width * 0.24);
  ctx.stroke();

  // Cylindrical deep-shaded lower volume
  ctx.strokeStyle = darkCol;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0 + width * 0.06);
  ctx.quadraticCurveTo(mx, my + width * 0.06, x1, y1 + width * 0.06);
  ctx.stroke();

  // Mid lit volume shifted slightly upward for 3D cylindrical form
  ctx.strokeStyle = midCol;
  ctx.lineWidth = width * 0.78;
  ctx.beginPath();
  ctx.moveTo(x0, y0 - width * 0.03);
  ctx.quadraticCurveTo(mx, my - width * 0.04, x1, y1 - width * 0.03);
  ctx.stroke();

  // Wet studio top specular highlight ribbon
  ctx.strokeStyle = specCol;
  ctx.lineWidth = width * 0.26;
  ctx.beginPath();
  ctx.moveTo(x0, y0 - width * 0.19);
  ctx.quadraticCurveTo(mx, my - width * 0.22, x1, y1 - width * 0.19);
  ctx.stroke();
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
  ): { label: string; soundKind: string; voiceKey: string } {
    const info = resolveSignatureAttack(theme, typeId);
    // ~1.18s–1.28s total: 0.00..0.34s expressive anticipation wind-up, 0.34..1.25s synced 3D strike!
    const maxLife =
      info.kind === 'frog_tongue' || info.kind === 'octopus_whip' || info.kind === 'emerald_vines' || info.kind === 'puppy_bone'
        ? 1.28
        : 1.18;
    this.anims.push({
      kind: info.kind,
      windup: info.windup,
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
    return { label: info.label, soundKind: info.soundKind, voiceKey: info.voiceKey };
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
      // Act 1: Expressive anticipation wind-up w in [0..1] over t in [0..0.28] (~0.34s)
      // Act 2+3: Synced 3D strike s in [0..1] over t in [0.28..1.0] (~0.88s, synced with tile destruction!)
      const w = Math.min(1, t / 0.28);
      const s = t <= 0.28 ? 0 : (t - 0.28) / 0.72;

      ctx.save();
      switch (a.kind) {
        case 'frog_tongue':
          this.drawFrogTongue(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'bunny_carrot':
          this.drawBunnyCarrots(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'piggy_wreck':
          this.drawPiggyWreck(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'fox_dash':
          this.drawFoxFireDash(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'chick_cyclone':
        case 'sugar_tornado':
          this.drawFeatherCyclone(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'owl_beams':
        case 'plasma_cannon':
        case 'ruby_laser':
          this.drawVolumetricTwinBeams(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'crab_claws':
          this.drawCrabPincers3D(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'whale_wave':
        case 'soda_geyser':
          this.drawTidalWave3D(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'starfish_shuriken':
        case 'citrus_wheel':
          this.drawSpinningShurikens3D(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'turtle_shell':
        case 'hamster_ball':
          this.drawRollingSphere3D(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'jelly_lightning':
        case 'topaz_volt':
        case 'pop_rocks':
          this.drawBioLightning3D(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'octopus_whip':
        case 'emerald_vines':
          this.drawTentacles3D(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'kitty_slash':
          this.drawKittySlash3D(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'puppy_bone':
          this.drawPuppyBone3D(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'dino_fire':
          this.drawDinoFireBreath3D(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'bear_honey':
          this.drawBearHoneySplash3D(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'rocket_barrage':
          this.drawRocketSalvo3D(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'saturn_saw':
          this.drawSaturnRingSaw3D(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'tractor_beam':
          this.drawTractorBeam3D(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'meteor_shower':
        case 'sapphire_icicles':
        case 'mint_frost':
          this.drawCrystalMeteors3D(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'heart_shower':
          this.drawHeartShower3D(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'void_implode':
          this.drawVoidImplosion3D(ctx, a, t, w, s, cellPx, timeSec);
          break;
        case 'supernova':
        case 'prism_refract':
        default:
          this.drawSupernova3D(ctx, a, t, w, s, cellPx, timeSec);
          break;
      }
      ctx.restore();
    }
  }

  /**
   * Expressive Staged 3D Hero Performer!
   * Animates a distinct Disney/Pixar anticipation move during w (0..1) — puffing up,
   * crouching & jumping high, opening mouth, spinning up, charging eyes, clacking, or inhaling!
   */
  private drawStagedHero(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
    peakScale = 1.56,
  ): { hx: number; hy: number; scale: number } {
    const exit = t > 0.82 ? Math.max(0, 1 - (t - 0.82) / 0.18) : 1;
    let hx = a.originX;
    let hy = a.originY;
    let sx = 1;
    let sy = 1;
    let rot = 0;

    if (t < 0.28) {
      // ACT 1: Distinct character anticipation wind-up!
      switch (a.windup) {
        case 'mouth_open': {
          // Swell cheeks wide & rise slightly preparing to whip tongue!
          const ease = Math.sin(w * Math.PI * 0.5);
          sx = 1 + ease * (peakScale * 1.08 - 1);
          sy = 1 + ease * (peakScale * 0.92 - 1);
          hy -= ease * cs * 0.16;
          break;
        }
        case 'crouch_jump': {
          // Squash crouch (0..0.42), then energetic high leap (0.42..1.0)!
          if (w < 0.42) {
            const c = w / 0.42;
            sx = 1 + c * 0.42;
            sy = 1 - c * 0.26;
            hy += c * cs * 0.2;
          } else {
            const j = (w - 0.42) / 0.58;
            const arc = Math.sin(j * Math.PI * 0.65);
            sx = 1.15 + arc * 0.35;
            sy = 1.2 + arc * 0.45;
            hy -= arc * cs * 0.92;
            rot = Math.sin(j * Math.PI) * 0.22;
          }
          break;
        }
        case 'inflate_slam': {
          // Inflate giant like a balloon + leap up before belly-slam!
          const inf = Math.sin(w * Math.PI * 0.5);
          sx = 1 + inf * (peakScale * 1.16 - 1);
          sy = 1 + inf * (peakScale * 1.12 - 1);
          hy -= Math.sin(w * Math.PI * 0.85) * cs * 0.78;
          rot = Math.sin(w * 20) * 0.08;
          break;
        }
        case 'coil_dash': {
          // Pull coiled back crouching & vibrating with energy!
          sx = 1.2 + w * 0.36;
          sy = 0.88 + w * 0.28;
          hx += Math.sin(w * 32) * cs * 0.08;
          rot = -0.16 * w;
          break;
        }
        case 'spin_up': {
          // Rapid rev-up spin growing bigger!
          const sc = 1 + w * (peakScale - 1);
          sx = sc;
          sy = sc;
          rot = w * w * Math.PI * 2.5;
          hy -= Math.sin(w * Math.PI) * cs * 0.24;
          break;
        }
        case 'eye_charge':
        case 'hover_lock': {
          // Levitate upward with dramatic aura!
          const sc = 1 + Math.sin(w * Math.PI * 0.5) * (peakScale - 1);
          sx = sc;
          sy = sc;
          hy -= w * cs * 0.42;
          break;
        }
        case 'claw_clack':
        case 'inhale_roar': {
          // Puff chest hugely shaking & roaring!
          const puff = Math.sin(w * Math.PI * 0.5);
          sx = 1 + puff * (peakScale * 1.06 - 1);
          sy = 1 + puff * (peakScale * 1.08 - 1);
          hy -= puff * cs * 0.25;
          rot = Math.sin(w * 28) * 0.12;
          break;
        }
        case 'breach_spout': {
          // Dip then breach upward!
          const breach = Math.sin(w * Math.PI * 0.85);
          sx = 1.05 + breach * 0.46;
          sy = 1.05 + breach * 0.5;
          hy -= breach * cs * 0.65;
          break;
        }
        case 'shell_tuck': {
          const sc = 1 + w * 0.46;
          sx = sc;
          sy = sc;
          rot = w * w * Math.PI * 3.5;
          break;
        }
        case 'collapse_core': {
          // Pull inward dramatically before huge supernova blast!
          const sq = w < 0.7 ? 1 - (w / 0.7) * 0.28 : 0.72 + ((w - 0.7) / 0.3) * 0.95;
          sx = sq;
          sy = sq;
          break;
        }
        case 'swell_plasma':
        default: {
          const sc = 1 + Math.sin(w * Math.PI * 0.5) * (peakScale - 1);
          sx = sc * (1 + Math.sin(w * 20) * 0.08);
          sy = sc * (1 - Math.sin(w * 20) * 0.08);
          break;
        }
      }
    } else {
      // ACT 2+3: Heroic strike pose + elastic recoil!
      const slamDrop = (a.windup === 'crouch_jump' || a.windup === 'inflate_slam' || a.windup === 'breach_spout')
        ? Math.max(0, 1 - s * 4.5) * cs * 0.55
        : 0;
      const bounce = 1 + Math.sin(s * 18) * 0.09 * (1 - s);
      const sc = peakScale * (0.45 + 0.55 * exit);
      sx = sc * bounce;
      sy = sc * (2 - bounce);
      hy -= slamDrop;
    }

    ctx.save();
    ctx.globalAlpha = exit;

    // Volumetric 3D radial power-up halo behind hero (ZERO border strokes!)
    const haloR = cs * (t < 0.28 ? 0.65 + w * 0.65 : 1.18 * (1 - s * 0.25));
    const halo = ctx.createRadialGradient(hx, hy, cs * 0.06, hx, hy, haloR);
    halo.addColorStop(0, 'rgba(255, 255, 240, 0.92)');
    halo.addColorStop(0.45, `${a.color}88`);
    halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(hx, hy, haloR, 0, Math.PI * 2);
    ctx.fill();

    // Act 1 converging power-up charge orbs rushing INWARD toward the hero!
    if (t < 0.28) {
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + w * 4.2;
        const dist = cs * (1.25 * (1 - w) + 0.22);
        draw3DSphere(
          ctx,
          hx + Math.cos(ang) * dist,
          hy + Math.sin(ang) * dist,
          cs * 0.12 * (0.5 + w * 0.5),
          '#ffffff',
          a.accent,
          a.color,
          false,
        );
      }
    }

    // Soft floating 3D ground drop shadow beneath jumping hero
    const elev = Math.max(0, a.originY - hy);
    ctx.fillStyle = `rgba(8, 6, 24, ${Math.max(0.12, 0.36 - elev / (cs * 4))})`;
    ctx.beginPath();
    ctx.ellipse(hx, a.originY + cs * 0.42, cs * 0.52 * (1 - elev / (cs * 4.5)), cs * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(hx, hy);
    if (rot) ctx.rotate(rot);
    drawCrushPiece(ctx, a.theme, a.typeId, 'none', 0, 0, cs * 0.52, timeSec, 0, sx, false, sy);

    // Extra character-specific facial anticipation props (Frog open mouth, Owl glowing eyes, Dino magma mouth!)
    if (a.windup === 'mouth_open' && t > 0.08 && t < 0.88) {
      // Wide-open 3D shaded Frog mouth cavity!
      const openAmt = t < 0.28 ? Math.min(1, (t - 0.08) / 0.2) : t < 0.8 ? 1 : Math.max(0, (0.88 - t) / 0.08);
      const mr = cs * 0.26 * openAmt * sx * 0.68;
      const mg = ctx.createRadialGradient(0, cs * 0.18, 1, 0, cs * 0.18, mr);
      mg.addColorStop(0, '#5a0024');
      mg.addColorStop(0.65, '#9d023c');
      mg.addColorStop(1, '#ff4d88');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.ellipse(0, cs * 0.22, mr * 1.25, mr * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (a.windup === 'eye_charge' && t < 0.48) {
      // Two bright glowing volumetric 3D charging eye orbs!
      const glow = t < 0.28 ? w : Math.max(0, 1 - (t - 0.28) / 0.2);
      for (const side of [-1, 1]) {
        draw3DSphere(ctx, side * cs * 0.2, -cs * 0.08, cs * 0.18 * glow, '#ffffff', '#7df9ff', a.color, false);
      }
    } else if (a.windup === 'inhale_roar' && t < 0.36) {
      // Glowing magma fire-breath charge inside Dino's open jaws!
      draw3DSphere(ctx, 0, cs * 0.12, cs * 0.24 * w, '#ffffff', '#ffe047', '#ff3800', false);
    }
    ctx.restore();
    ctx.restore();
    return { hx, hy, scale: (sx + sy) * 0.5 };
  }

  private pickFurthestTips(a: SignatureAttackAnim, ox: number, oy: number, cs: number, maxTips: number): SignatureTarget[] {
    const sorted = [...a.targets].sort(
      (p, q) => Math.hypot(q.x - ox, q.y - oy) - Math.hypot(p.x - ox, p.y - oy),
    );
    const tips: SignatureTarget[] = [];
    for (const cand of sorted) {
      if (Math.hypot(cand.x - ox, cand.y - oy) < cs * 0.5) continue;
      if (
        tips.every((ex) => {
          const a1 = Math.atan2(cand.y - oy, cand.x - ox);
          const a2 = Math.atan2(ex.y - oy, ex.x - ox);
          let da = Math.abs(a1 - a2);
          if (da > Math.PI) da = Math.PI * 2 - da;
          return da > 0.65;
        })
      ) {
        tips.push(cand);
      }
      if (tips.length >= maxTips) break;
    }
    return tips;
  }

  /** 1. FROG — Open-Mouth Wind-Up -> Borderless Glossy 3D Elastic Pink Tongue Whip & Chomp! */
  private drawFrogTongue(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    const { hx, hy } = this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.56);
    if (s <= 0) return;

    const ext = s < 0.28 ? Math.sin((s / 0.28) * (Math.PI / 2)) : s < 0.52 ? 1.0 : Math.max(0, 1 - (s - 0.52) / 0.42);
    const alpha = s < 0.9 ? 1 : Math.max(0, (1 - s) / 0.1);
    const mouthX = hx;
    const mouthY = hy + cs * 0.2;
    const tips = this.pickFurthestTips(a, mouthX, mouthY, cs, a.dir === 'area' ? 5 : 2);

    ctx.save();
    ctx.globalAlpha = alpha;
    for (const tip of tips) {
      const tx = mouthX + (tip.x - mouthX) * ext;
      const ty = mouthY + (tip.y - mouthY) * ext;
      const dx = tx - mouthX;
      const dy = ty - mouthY;
      const len = Math.hypot(dx, dy);
      if (len < 4) continue;
      const nx = -dy / len;
      const ny = dx / len;
      const whip = Math.sin(s * 22) * cs * 0.24 * (1 - s * 0.45);
      const midX = (mouthX + tx) * 0.5 + nx * whip;
      const midY = (mouthY + ty) * 0.5 + ny * whip;

      // Pure 3D cylindrical shaded tongue — ZERO flat 2D outlines!
      draw3DTube(ctx, mouthX, mouthY, midX, midY, tx, ty, cs * 0.32, '#b3004b', '#ff3380', '#ffd6eb');

      // Plump wet 3D glossy pink tongue tip bulb!
      const bulbR = cs * (0.31 + (s > 0.24 && s < 0.55 ? 0.08 : 0));
      draw3DSphere(ctx, tx, ty, bulbR, '#ffe6f2', '#ff2e7a', '#99003d', true);

      // Snagged glossy 3D glowing candy orb getting reeled straight into the Frog's mouth!
      if (s >= 0.46 && s < 0.92 && ext > 0.15) {
        draw3DSphere(ctx, tx, ty - cs * 0.06, cs * 0.24 * ext, '#ffffff', tip.color, '#200a38', false);
      }
    }
    ctx.restore();
  }

  /** 2. BUNNY & MAGIC BUNNY — High Jump Wind-Up -> Spinning 3D Glossy Carrots Burst! */
  private drawBunnyCarrots(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    const { hx, hy } = this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.54);
    if (s <= 0) return;

    const alpha = s < 0.78 ? 1 : Math.max(0, (1 - s) / 0.22);
    const prog = Math.min(1, s * 1.32);
    ctx.save();
    ctx.globalAlpha = alpha;
    const targets = a.targets.slice(0, 7);
    for (let i = 0; i < targets.length; i++) {
      const tar = targets[i];
      const arc = Math.sin(prog * Math.PI) * cs * 1.15;
      const cx = hx + (tar.x - hx) * prog;
      const cy = hy + (tar.y - hy) * prog - arc;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(s * 14 + i * 1.2);

      // Soft drop shadow
      ctx.fillStyle = 'rgba(12, 6, 22, 0.26)';
      ctx.beginPath();
      ctx.ellipse(0, cs * 0.22, cs * 0.36, cs * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3D shaded glossy orange carrot cone (borderless!)
      const cg = ctx.createLinearGradient(-cs * 0.35, -cs * 0.18, cs * 0.35, cs * 0.2);
      cg.addColorStop(0, '#ffd080');
      cg.addColorStop(0.45, '#ff7300');
      cg.addColorStop(1, '#b53800');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(cs * 0.44, 0);
      ctx.quadraticCurveTo(cs * 0.1, -cs * 0.22, -cs * 0.28, -cs * 0.18);
      ctx.quadraticCurveTo(-cs * 0.36, 0, -cs * 0.28, cs * 0.18);
      ctx.quadraticCurveTo(cs * 0.1, cs * 0.22, cs * 0.44, 0);
      ctx.closePath();
      ctx.fill();

      // Glossy specular ridge along carrot top
      ctx.fillStyle = 'rgba(255, 245, 220, 0.65)';
      ctx.beginPath();
      ctx.ellipse(cs * 0.02, -cs * 0.07, cs * 0.22, cs * 0.045, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // 3D glossy green leafy carrot crown tufts
      for (const ang of [-0.45, 0, 0.45]) {
        ctx.save();
        ctx.translate(-cs * 0.28, 0);
        ctx.rotate(ang);
        const lg = ctx.createLinearGradient(-cs * 0.26, -cs * 0.08, 0, cs * 0.08);
        lg.addColorStop(0, '#a3ff5c');
        lg.addColorStop(1, '#11802c');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.ellipse(-cs * 0.14, 0, cs * 0.16, cs * 0.065, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  /** 3. PIGGY — Giant Balloon Inflate + Jump -> Belly-Slam 3D Shockwave & Flying 3D Gold Coins! */
  private drawPiggyWreck(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    if (s > 0) {
      // Soft glowing volumetric 3D golden-pink ground impact discs (NO hard rings!)
      for (let ring = 0; ring < 3; ring++) {
        const rt = Math.max(0, Math.min(1, (s - ring * 0.12) / 0.72));
        if (rt <= 0 || rt >= 1) continue;
        const rad = cs * (0.45 + rt * 2.95);
        const rg = ctx.createRadialGradient(a.originX, a.originY, rad * 0.58, a.originX, a.originY, rad);
        rg.addColorStop(0, 'rgba(255, 220, 90, 0)');
        rg.addColorStop(0.75, ring === 1 ? `rgba(255, 212, 48, ${(1 - rt) * 0.75})` : `rgba(255, 72, 165, ${(1 - rt) * 0.65})`);
        rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(a.originX, a.originY, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      // Flying 3D glossy golden piggy-bank coins!
      const alpha = s < 0.78 ? 1 : Math.max(0, (1 - s) / 0.22);
      ctx.save();
      ctx.globalAlpha = alpha;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + 0.3;
        const dist = cs * (0.5 + s * 2.45);
        const cx = a.originX + Math.cos(ang) * dist;
        const cy = a.originY + Math.sin(ang) * dist - Math.sin(s * Math.PI) * cs * 0.85;
        const spinW = Math.max(0.28, Math.abs(Math.cos(s * 16 + i)));
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(spinW, 1);
        draw3DSphere(ctx, 0, 0, cs * 0.24, '#fff8b8', '#ffbf00', '#a65e00', true);
        ctx.restore();
      }
      ctx.restore();
    }
    this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.66);
  }

  /** 4. FOX — Crouched Ember Coil -> Blazing Volumetric 3D Fire-Tail Comet Dash! */
  private drawFoxFireDash(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    if (s > 0) {
      const alpha = s < 0.75 ? 1 : Math.max(0, (1 - s) / 0.25);
      const dist = s * cs * 8.2;
      ctx.save();
      ctx.globalAlpha = alpha;
      for (const sign of [-1, 1]) {
        const x2 = a.dir === 'v' ? a.originX : a.originX + sign * dist;
        const y2 = a.dir === 'v' ? a.originY + sign * dist : a.originY;
        const g = ctx.createLinearGradient(a.originX, a.originY, x2, y2);
        g.addColorStop(0, 'rgba(255, 80, 0, 0)');
        g.addColorStop(0.55, 'rgba(255, 92, 0, 0.85)');
        g.addColorStop(0.88, '#ffd43b');
        g.addColorStop(1, '#ffffff');
        ctx.strokeStyle = g;
        ctx.lineWidth = cs * 0.72 * (1 - s * 0.35);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a.originX, a.originY);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Trailing volumetric 3D flame spheres along the comet path!
        for (let k = 0; k < 4; k++) {
          const frac = Math.max(0, 1 - k * 0.22);
          const fx = a.originX + (x2 - a.originX) * frac;
          const fy = a.originY + (y2 - a.originY) * frac + Math.sin(s * 24 + k * 2) * cs * 0.14;
          draw3DSphere(ctx, fx, fy, cs * (0.34 - k * 0.05) * (1 - s * 0.3), '#fff7b0', '#ff6d00', '#b81d00', false);
        }
      }
      ctx.restore();
    }
    this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.5);
  }

  /** 5. CHICK / CANDY SWIRL — Spin-Up Wind-Up -> Volumetric 3D Swirling Golden Feather Cyclone! */
  private drawFeatherCyclone(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    if (s > 0) {
      const alpha = s < 0.72 ? 1 : Math.max(0, (1 - s) / 0.28);
      ctx.save();
      ctx.globalAlpha = alpha;
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + s * 14;
        const rad = cs * (0.4 + s * 2.85) * (0.75 + (i % 3) * 0.15);
        const fx = a.originX + Math.cos(ang) * rad;
        const fy = a.originY + Math.sin(ang) * rad;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(ang + Math.PI * 0.35);
        const fg = ctx.createLinearGradient(-cs * 0.3, 0, cs * 0.3, 0);
        fg.addColorStop(0, '#ffffff');
        fg.addColorStop(0.45, a.accent);
        fg.addColorStop(1, a.color);
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.ellipse(0, 0, cs * 0.34, cs * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.52);
  }

  /** 6. OWL / PLASMA / RUBY — Glowing Eye Charge Wind-Up -> Volumetric Borderless 3D Twin Energy Beams! */
  private drawVolumetricTwinBeams(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    const { hx, hy } = this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.52);
    if (s <= 0) return;
    const alpha = s < 0.72 ? 1 : Math.max(0, (1 - s) / 0.28);
    const prog = Math.min(1, s * 2.6);
    ctx.save();
    ctx.globalAlpha = alpha;
    const tips = this.pickFurthestTips(a, hx, hy, cs, a.dir === 'area' ? 5 : 2);
    for (const tip of tips) {
      const tx = hx + (tip.x - hx) * prog;
      const ty = hy + (tip.y - hy) * prog;
      for (const offset of [-cs * 0.16, cs * 0.16]) {
        const ox = hx + (a.dir === 'v' ? offset : 0);
        const oy = hy + (a.dir === 'v' ? 0 : offset);
        // Fast volumetric translucent outer bloom (replaces slow ctx.shadowBlur = 22!)
        ctx.save();
        ctx.globalAlpha = alpha * 0.32;
        ctx.strokeStyle = a.color;
        ctx.lineCap = 'round';
        ctx.lineWidth = cs * 0.56 * (1 - s * 0.3);
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.restore();
        draw3DTube(ctx, ox, oy, (ox + tx) * 0.5, (oy + ty) * 0.5, tx, ty, cs * 0.28 * (1 - s * 0.3), a.color, a.accent, '#ffffff');
      }
      draw3DSphere(ctx, tx, ty, cs * 0.32 * (1 - s * 0.4), '#ffffff', a.accent, a.color, false);
    }
    ctx.restore();
  }

  /** 7. CRAB — Clacking Open Wind-Up -> Borderless Sculpted 3D Crimson Crescent Pincers! (ZERO 2D White Borders!) */
  private drawCrabPincers3D(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    const alpha = t < 0.82 ? 1 : Math.max(0, (1 - t) / 0.18);
    // Act 1 (w): Claws spread wide open and clack once; Act 2 (s): Violent SNAP SHUT!
    const spread = t < 0.28 ? 0.55 + Math.sin(w * Math.PI) * 0.35 : Math.max(0.06, 0.78 * (1 - Math.min(1, s * 2.4)));
    const scaleIn = t < 0.28 ? 0.45 + w * 0.55 : 1.0;
    const reach = cs * 1.65 * scaleIn;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(a.originX, a.originY);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.translate(cs * 0.24, 0);
      ctx.rotate(-spread * 0.65);

      // Soft floating 3D drop shadow beneath crimson shell
      ctx.fillStyle = 'rgba(20, 4, 16, 0.32)';
      ctx.beginPath();
      ctx.moveTo(cs * 0.44, cs * 0.96);
      ctx.bezierCurveTo(reach * 1.04, cs * 0.72, reach * 1.12, -reach * 0.45, cs * 0.24, -reach * 0.84);
      ctx.bezierCurveTo(reach * 0.62, -reach * 0.32, reach * 0.52, cs * 0.15, cs * 0.22, cs * 0.32);
      ctx.closePath();
      ctx.fill();

      // Volumetric 3D shaded glossy crimson crab claw (ZERO 2D border stroke!)
      const cg = ctx.createRadialGradient(reach * 0.55, -reach * 0.25, cs * 0.08, reach * 0.45, 0, reach * 1.15);
      cg.addColorStop(0, '#ffa3b5');
      cg.addColorStop(0.32, '#ff2644');
      cg.addColorStop(0.75, '#c40024');
      cg.addColorStop(1, '#6e0012');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(cs * 0.42, cs * 0.88);
      ctx.bezierCurveTo(reach * 1.02, cs * 0.62, reach * 1.1, -reach * 0.52, cs * 0.22, -reach * 0.9);
      ctx.bezierCurveTo(reach * 0.62, -reach * 0.36, reach * 0.52, cs * 0.1, cs * 0.22, cs * 0.24);
      ctx.lineTo(cs * 0.06, -cs * 0.04);
      ctx.bezierCurveTo(cs * 0.1, cs * 0.42, cs * 0.2, cs * 0.74, cs * 0.42, cs * 0.88);
      ctx.closePath();
      ctx.fill();

      // Creamy warm inner shell specular highlight
      ctx.fillStyle = 'rgba(255, 232, 238, 0.58)';
      ctx.beginPath();
      ctx.ellipse(reach * 0.66, -reach * 0.22, cs * 0.12, reach * 0.32, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.5);

    // Volumetric glowing snap impact cross-flare (borderless!)
    if (s > 0.22) {
      const f = Math.min(1, (s - 0.22) / 0.28);
      ctx.save();
      ctx.globalAlpha = alpha * (1 - Math.max(0, s - 0.5) / 0.5);
      ctx.translate(a.originX, a.originY);
      const sl = cs * 2.15 * f;
      for (const ang of [-0.55, 0.55]) {
        ctx.save();
        ctx.rotate(ang);
        const sg = ctx.createLinearGradient(-sl, 0, sl, 0);
        sg.addColorStop(0, 'rgba(255, 255, 255, 0)');
        sg.addColorStop(0.5, 'rgba(255, 255, 255, 0.95)');
        sg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.ellipse(0, 0, sl, cs * 0.14 * (1 - s * 0.4), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  /** 8. WHALE / SODA GEYSER — Breach & Spout Wind-Up -> Volumetric 3D Crashing Tidal Wave! */
  private drawTidalWave3D(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    const { hx, hy } = this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.52);

    // Act 1: 3D glossy water-spout fountain spraying up from Whale's blowhole!
    if (t < 0.36) {
      const sp = Math.sin(Math.min(1, t / 0.36) * Math.PI);
      for (let i = -2; i <= 2; i++) {
        const sx = hx + i * cs * 0.22 * sp;
        const sy = hy - cs * (0.65 + (2 - Math.abs(i)) * 0.22) * sp;
        draw3DSphere(ctx, sx, sy, cs * 0.16 * sp, '#ffffff', '#67e8f9', a.color, false);
      }
    }
    if (s <= 0) return;

    const alpha = s < 0.74 ? 0.95 : Math.max(0, (1 - s) / 0.26);
    const sweep = s * cs * 8.2;
    ctx.save();
    ctx.globalAlpha = alpha;
    for (const sign of [-1, 1]) {
      const wx = a.dir === 'v' ? a.originX : a.originX + sign * sweep;
      const wy = a.dir === 'v' ? a.originY + sign * sweep : a.originY;
      const r = cs * (1.05 + 0.32 * Math.sin(s * Math.PI));
      const wg = ctx.createRadialGradient(wx - r * 0.2, wy - r * 0.2, 3, wx, wy, r);
      wg.addColorStop(0, '#e6fcff');
      wg.addColorStop(0.45, a.color);
      wg.addColorStop(1, 'rgba(0, 90, 210, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(wx, wy, r, 0, Math.PI * 2);
      ctx.fill();

      // 3D glossy pearl seafoam bubbles riding the wave crest!
      for (let k = -2; k <= 2; k++) {
        const bx = wx + (a.dir === 'v' ? k * cs * 0.28 : sign * cs * 0.26);
        const by = wy + (a.dir === 'v' ? sign * cs * 0.26 : k * cs * 0.28);
        draw3DSphere(ctx, bx, by, cs * 0.15, '#ffffff', '#c7f9ff', a.color, false);
      }
    }
    ctx.restore();
  }

  /** 9. STARFISH / CITRUS WHEEL — Gyro Spin-Up -> 5 Spinning 3D Bevel-Shaded Shurikens! */
  private drawSpinningShurikens3D(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    const { hx, hy } = this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.5);
    if (s <= 0) return;

    const alpha = s < 0.76 ? 1 : Math.max(0, (1 - s) / 0.24);
    ctx.save();
    ctx.globalAlpha = alpha;
    for (const tar of a.targets.slice(0, 6)) {
      const p = Math.min(1, s * 1.4);
      const px = hx + (tar.x - hx) * p;
      const py = hy + (tar.y - hy) * p;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(s * 26);

      const sg = ctx.createRadialGradient(-cs * 0.1, -cs * 0.1, 2, 0, 0, cs * 0.48);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.4, '#ffea47');
      sg.addColorStop(1, '#cc6200');
      ctx.fillStyle = sg;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI) / 5;
        const rr = i % 2 === 0 ? cs * 0.48 : cs * 0.2;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      ctx.closePath();
      ctx.fill();
      draw3DSphere(ctx, 0, 0, cs * 0.14, '#ffffff', '#ffe57f', '#c25e00', false);
      ctx.restore();
    }
    ctx.restore();
  }

  /** 10. SEA TURTLE / HAMSTER — Tuck & Spin Wind-Up -> Rolling 3D Hydro-Shell / Crystal-Gold Turbo Ball! */
  private drawRollingSphere3D(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    if (s > 0) {
      const alpha = s < 0.78 ? 1 : Math.max(0, (1 - s) / 0.22);
      const dist = s * cs * 8.0;
      ctx.save();
      ctx.globalAlpha = alpha;
      for (const sign of [-1, 1]) {
        const bx = a.dir === 'v' ? a.originX : a.originX + sign * dist;
        const by = a.dir === 'v' ? a.originY + sign * dist : a.originY;

        // Luminous speed wake ribbon
        const wg = ctx.createLinearGradient(a.originX, a.originY, bx, by);
        wg.addColorStop(0, 'rgba(255, 255, 255, 0)');
        wg.addColorStop(1, `${a.color}cc`);
        ctx.strokeStyle = wg;
        ctx.lineWidth = cs * 0.65 * (1 - s * 0.35);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a.originX, a.originY);
        ctx.lineTo(bx, by);
        ctx.stroke();

        // Spinning glossy 3D shell / translucent crystal hamster sphere!
        const isHamster = a.kind === 'hamster_ball';
        draw3DSphere(
          ctx,
          bx,
          by,
          cs * 0.48,
          '#ffffff',
          isHamster ? '#ffe066' : '#00f28a',
          isHamster ? '#d97706' : '#006b3c',
          true,
        );
      }
      ctx.restore();
    }
    this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.5);
  }

  /** 11. JELLYFISH / TOPAZ / POP-ROCKS — Swell Plasma Wind-Up -> Volumetric 3D Electric Tendrils! */
  private drawBioLightning3D(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    const { hx, hy } = this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.52);
    if (s <= 0) return;

    const alpha = s < 0.72 ? 1 : Math.max(0, (1 - s) / 0.28);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const tar of a.targets) {
      const pts: [number, number][] = [[hx, hy]];
      for (let seg = 1; seg < 5; seg++) {
        const f = seg / 5;
        const jx = Math.sin(s * 52 + seg * 7 + tar.x) * cs * 0.28;
        const jy = Math.cos(s * 48 + seg * 5 + tar.y) * cs * 0.28;
        pts.push([hx + (tar.x - hx) * f + jx, hy + (tar.y - hy) * f + jy]);
      }
      pts.push([tar.x, tar.y]);

      // Outer volumetric bloom bolt (fast layered glow — ZERO ctx.shadowBlur!)
      ctx.save();
      ctx.globalAlpha = alpha * 0.32;
      ctx.strokeStyle = a.color;
      ctx.lineWidth = cs * 0.42 * (1 - s * 0.35);
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = a.color;
      ctx.lineWidth = cs * 0.2 * (1 - s * 0.35);
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();

      // Hot plasma inner core
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = cs * 0.08;
      ctx.stroke();

      draw3DSphere(ctx, tar.x, tar.y, cs * 0.24 * (1 - s * 0.4), '#ffffff', a.accent, a.color, false);
    }
    ctx.restore();
  }

  /** 12. OCTOPUS / EMERALD VINES — Swell Wind-Up -> 6 Borderless Cylindrical 3D Tentacles & 3D Suction Orbs! */
  private drawTentacles3D(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    const isVine = a.kind === 'emerald_vines';
    if (s > 0) {
      const ext = s < 0.32 ? Math.sin((s / 0.32) * (Math.PI / 2)) : s < 0.56 ? 1.0 : Math.max(0, 1 - (s - 0.56) / 0.44);
      const alpha = s < 0.85 ? 1 : Math.max(0, (1 - s) / 0.15);
      ctx.save();
      ctx.globalAlpha = alpha;
      const count = Math.min(7, Math.max(4, a.targets.length));
      for (let i = 0; i < count; i++) {
        const tar = a.targets[Math.floor((i * a.targets.length) / count)];
        if (!tar) continue;
        const tx = a.originX + (tar.x - a.originX) * ext;
        const ty = a.originY + (tar.y - a.originY) * ext;
        const dx = tx - a.originX;
        const dy = ty - a.originY;
        const len = Math.hypot(dx, dy);
        if (len < 4) continue;
        const nx = -dy / len;
        const ny = dx / len;
        const curl = Math.sin(s * 16 + i * 1.6) * cs * 0.46;
        const mx = (a.originX + tx) * 0.5 + nx * curl;
        const my = (a.originY + ty) * 0.5 + ny * curl;

        draw3DTube(
          ctx,
          a.originX,
          a.originY,
          mx,
          my,
          tx,
          ty,
          cs * 0.28,
          isVine ? '#065f46' : '#4c1d95',
          isVine ? '#10b981' : '#a855f7',
          isVine ? '#bbf7d0' : '#f5d0fe',
        );

        // 3D glossy suction-cup pearls / emerald crystal buds along each tentacle!
        for (const frac of [0.34, 0.6, 0.86]) {
          const sx = (1 - frac) * (1 - frac) * a.originX + 2 * (1 - frac) * frac * mx + frac * frac * tx;
          const sy = (1 - frac) * (1 - frac) * a.originY + 2 * (1 - frac) * frac * my + frac * frac * ty;
          draw3DSphere(ctx, sx, sy, cs * 0.1, '#ffffff', isVine ? '#6ee7b7' : '#f9a8d4', isVine ? '#047857' : '#86198f', false);
        }
      }
      ctx.restore();
    }
    this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.54);
  }

  /** 13. KITTY (Magic Pets) — Crouched Coil -> Triple Curved Volumetric 3D Rose-Gold Claw Arcs! */
  private drawKittySlash3D(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.52);
    if (s <= 0) return;

    const alpha = s < 0.72 ? 1 : Math.max(0, (1 - s) / 0.28);
    const prog = Math.min(1, s * 2.1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(a.originX, a.originY);
    ctx.rotate(-0.45);
    for (const rowOff of [-cs * 0.44, 0, cs * 0.44]) {
      const span = cs * 2.4 * prog;
      draw3DTube(ctx, -span, rowOff - cs * 0.2, 0, rowOff - cs * 0.52, span, rowOff + cs * 0.18, cs * 0.22 * (1 - s * 0.35), '#be123c', '#ff4d8d', '#ffffff');
    }
    ctx.restore();
  }

  /** 14. PUPPY (Magic Pets) — Howl Jump -> Spinning Glossy 3D Ivory Bone Boomerang! */
  private drawPuppyBone3D(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    const { hx, hy } = this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.52);
    if (s <= 0) return;

    const alpha = s < 0.84 ? 1 : Math.max(0, (1 - s) / 0.16);
    const tips = this.pickFurthestTips(a, hx, hy, cs, a.dir === 'area' ? 3 : 2);
    // Out-and-back boomerang path!
    const ext = Math.sin(s * Math.PI);
    ctx.save();
    ctx.globalAlpha = alpha;
    for (const tip of tips) {
      const bx = hx + (tip.x - hx) * ext;
      const by = hy + (tip.y - hy) * ext - Math.sin(s * Math.PI * 2) * cs * 0.45;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(s * 24);
      // 3D glossy bone shaft + 4 plump ivory knobs (ZERO flat outlines!)
      draw3DTube(ctx, -cs * 0.36, 0, 0, 0, cs * 0.36, 0, cs * 0.24, '#cbd5e1', '#f8fafc', '#ffffff');
      for (const sx of [-cs * 0.36, cs * 0.36]) {
        for (const sy of [-cs * 0.13, cs * 0.13]) {
          draw3DSphere(ctx, sx, sy, cs * 0.16, '#ffffff', '#f1f5f9', '#94a3b8', true);
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }

  /** 15. DINO (Magic Pets) — Deep Inhale Magma Glow -> Volumetric Billowing 3D Fire-Breath Cone! */
  private drawDinoFireBreath3D(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    const { hx, hy } = this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.56);
    if (s <= 0) return;

    const alpha = s < 0.78 ? 1 : Math.max(0, (1 - s) / 0.22);
    const tips = this.pickFurthestTips(a, hx, hy, cs, a.dir === 'area' ? 4 : 2);
    ctx.save();
    ctx.globalAlpha = alpha;
    for (const tip of tips) {
      for (let k = 1; k <= 6; k++) {
        const frac = Math.min(1, s * 1.55) * (k / 6);
        const fx = hx + (tip.x - hx) * frac + Math.sin(s * 28 + k * 2) * cs * 0.18;
        const fy = hy + (tip.y - hy) * frac + Math.cos(s * 24 + k * 2) * cs * 0.18;
        const fr = cs * (0.22 + frac * 0.36) * (1 - s * 0.22);
        draw3DSphere(ctx, fx, fy, fr, '#fffde0', k <= 2 ? '#ffe033' : '#ff6200', '#a60d00', false);
      }
    }
    ctx.restore();
  }

  /** 16. BEAR (Magic Pets) — Rear-Up Glow -> Lush Glossy 3D Golden Honey Splash & Amber Droplets! */
  private drawBearHoneySplash3D(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    if (s > 0) {
      const alpha = s < 0.78 ? 1 : Math.max(0, (1 - s) / 0.22);
      const rad = cs * (0.5 + 2.4 * Math.sin(Math.min(1, s * 1.4) * (Math.PI / 2)));
      ctx.save();
      ctx.globalAlpha = alpha;
      // Rich volumetric golden amber honey splash pool
      const hg = ctx.createRadialGradient(a.originX - rad * 0.2, a.originY - rad * 0.2, cs * 0.1, a.originX, a.originY, rad);
      hg.addColorStop(0, '#fff4b8');
      hg.addColorStop(0.5, 'rgba(255, 179, 0, 0.85)');
      hg.addColorStop(0.85, 'rgba(194, 90, 0, 0.55)');
      hg.addColorStop(1, 'rgba(180, 75, 0, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(a.originX, a.originY, rad, 0, Math.PI * 2);
      ctx.fill();

      // Glossy flying 3D golden honey droplets!
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2 + 0.2;
        const d = cs * (0.4 + s * 2.55);
        const dx = a.originX + Math.cos(ang) * d;
        const dy = a.originY + Math.sin(ang) * d - Math.sin(s * Math.PI) * cs * 0.55;
        draw3DSphere(ctx, dx, dy, cs * 0.2 * (1 - s * 0.35), '#fff9d6', '#ffb703', '#9a4d00', true);
      }
      ctx.restore();
    }
    this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.56);
  }

  /** 17. ROCKET (Cosmic Pop) — Ignition Shake -> Volumetric 3D Micro-Rocket Salvo! */
  private drawRocketSalvo3D(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    const { hx, hy } = this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.52);
    if (s <= 0) return;

    const prog = Math.min(1, s * 1.45);
    const alpha = s < 0.8 ? 1 : Math.max(0, (1 - s) / 0.2);
    ctx.save();
    ctx.globalAlpha = alpha;
    const step = Math.max(1, Math.floor(a.targets.length / 6));
    for (let i = 0; i < a.targets.length; i += step) {
      const tar = a.targets[i];
      const arcH = (i % 2 === 0 ? -1 : 1) * cs * 0.95;
      const mx = (hx + tar.x) * 0.5;
      const my = (hy + tar.y) * 0.5 + arcH;
      const u = prog;
      const rx = (1 - u) * (1 - u) * hx + 2 * (1 - u) * u * mx + u * u * tar.x;
      const ry = (1 - u) * (1 - u) * hy + 2 * (1 - u) * u * my + u * u * tar.y;

      draw3DTube(ctx, hx, hy, mx, my, rx, ry, cs * 0.16 * (1 - s * 0.35), 'rgba(255,110,0,0.55)', 'rgba(255,210,90,0.85)', '#ffffff');
      draw3DSphere(ctx, rx, ry, cs * 0.22, '#ffffff', '#ff5252', '#9e001c', true);
    }
    ctx.restore();
  }

  /** 18. SATURN — Rev-Up Spin -> Borderless Volumetric 3D Golden Asteroid Ring Saw! */
  private drawSaturnRingSaw3D(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    if (s > 0) {
      const alpha = s < 0.76 ? 1 : Math.max(0, (1 - s) / 0.24);
      const maxR = cs * (a.dir === 'area' ? 2.6 : 4.2) * (0.38 + 0.62 * (1 - Math.pow(1 - s, 3)));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(a.originX, a.originY);
      ctx.rotate(-0.24 + s * 9.5);
      ctx.scale(1, a.dir === 'h' ? 0.36 : a.dir === 'v' ? 2.1 : 0.64);

      // Fast layered neon aura (ZERO ctx.shadowBlur!)
      ctx.strokeStyle = 'rgba(255, 136, 0, 0.32)';
      ctx.lineWidth = cs * 0.78 * (1 - s * 0.35);
      ctx.beginPath();
      ctx.arc(0, 0, maxR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 136, 0, 0.82)';
      ctx.lineWidth = cs * 0.42 * (1 - s * 0.35);
      ctx.stroke();

      ctx.strokeStyle = '#ffea47';
      ctx.lineWidth = cs * 0.22 * (1 - s * 0.35);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = cs * 0.08;
      ctx.stroke();

      // 3D glossy orbiting golden asteroid spheres!
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        draw3DSphere(ctx, Math.cos(ang) * maxR, Math.sin(ang) * maxR, cs * 0.16, '#ffffff', '#ffe066', '#b45309', false);
      }
      ctx.restore();
    }
    this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.54);
  }

  /** 19. UFO — Hover Lock Wind-Up -> Volumetric 3D Conical Emerald Tractor Beam Lifting Orbs! */
  private drawTractorBeam3D(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    if (s > 0) {
      const alpha = Math.sin(s * Math.PI);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha * 0.88);
      for (const tar of a.targets) {
        const g = ctx.createLinearGradient(a.originX, a.originY, tar.x, tar.y);
        g.addColorStop(0, 'rgba(180, 255, 210, 0.92)');
        g.addColorStop(1, 'rgba(0, 230, 120, 0.15)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(a.originX, a.originY);
        ctx.lineTo(tar.x - cs * 0.38, tar.y + cs * 0.26);
        ctx.lineTo(tar.x + cs * 0.38, tar.y - cs * 0.26);
        ctx.closePath();
        ctx.fill();
        draw3DSphere(ctx, tar.x, tar.y - s * cs * 0.85, cs * 0.24, '#ffffff', '#6ee7b7', '#047857', false);
      }
      ctx.restore();
    }
    this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.54);
  }

  /** 20. COMET / SAPPHIRE / MINT — Diagonal 3D Ice-Crystal Meteor Shower! */
  private drawCrystalMeteors3D(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.5);
    if (s <= 0) return;

    const prog = Math.min(1, s * 1.55);
    const alpha = s < 0.72 ? 1 : Math.max(0, (1 - s) / 0.28);
    ctx.save();
    ctx.globalAlpha = alpha;
    for (const tar of a.targets.slice(0, 9)) {
      const sx = tar.x - cs * 2.4;
      const sy = tar.y - cs * 2.8;
      const cx = sx + (tar.x - sx) * prog;
      const cy = sy + (tar.y - sy) * prog;
      draw3DTube(ctx, cx - (tar.x - sx) * 0.35, cy - (tar.y - sy) * 0.35, cx - (tar.x - sx) * 0.16, cy - (tar.y - sy) * 0.16, cx, cy, cs * 0.2, a.color, '#7dd3fc', '#ffffff');
      draw3DSphere(ctx, cx, cy, cs * 0.22, '#ffffff', '#bae6fd', a.color, false);
    }
    ctx.restore();
  }

  /** 21. BERRY HEART (Candy) — Jump Wind-Up -> Bursting Glossy 3D Hearts! */
  private drawHeartShower3D(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    const { hx, hy } = this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.52);
    if (s <= 0) return;

    const alpha = s < 0.78 ? 1 : Math.max(0, (1 - s) / 0.22);
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2;
      const dist = cs * (0.4 + s * 2.65);
      const x = hx + Math.cos(ang) * dist;
      const y = hy + Math.sin(ang) * dist - Math.sin(s * Math.PI) * cs * 0.6;
      const hr = cs * 0.26;
      const g = ctx.createRadialGradient(x - hr * 0.3, y - hr * 0.3, 1, x, y, hr * 1.2);
      g.addColorStop(0, '#ffd6ec');
      g.addColorStop(0.5, '#ff2e93');
      g.addColorStop(1, '#99004d');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, y + hr * 0.8);
      ctx.bezierCurveTo(x - hr * 1.2, y, x - hr * 1.1, y - hr, x, y - hr * 0.3);
      ctx.bezierCurveTo(x + hr * 1.1, y - hr, x + hr * 1.2, y, x, y + hr * 0.8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /** 22. AMETHYST VOID — Core Collapse -> Swirling 3D Gravity Black-Hole Implosion! */
  private drawVoidImplosion3D(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    if (s > 0) {
      const rad = cs * (2.6 * Math.sin(s * Math.PI));
      const vg = ctx.createRadialGradient(a.originX, a.originY, cs * 0.1, a.originX, a.originY, Math.max(4, rad));
      vg.addColorStop(0, '#090218');
      vg.addColorStop(0.45, 'rgba(139, 92, 246, 0.85)');
      vg.addColorStop(0.8, 'rgba(232, 121, 249, 0.45)');
      vg.addColorStop(1, 'rgba(139, 92, 246, 0)');
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.arc(a.originX, a.originY, Math.max(4, rad), 0, Math.PI * 2);
      ctx.fill();
    }
    this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.54);
  }

  /** 23. SOLAR NOVA / PRISM — Collapse Wind-Up -> Volumetric 3D Radiant Supernova Flare! */
  private drawSupernova3D(
    ctx: CanvasRenderingContext2D,
    a: SignatureAttackAnim,
    t: number,
    w: number,
    s: number,
    cs: number,
    timeSec: number,
  ): void {
    if (s > 0) {
      const rad = cs * (0.45 + 3.1 * (1 - Math.pow(1 - s, 3)));
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - s);
      const sg = ctx.createRadialGradient(a.originX, a.originY, 2, a.originX, a.originY, rad);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.32, a.accent);
      sg.addColorStop(0.7, a.color);
      sg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(a.originX, a.originY, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    this.drawStagedHero(ctx, a, t, w, s, cs, timeSec, 1.56);
  }
}
