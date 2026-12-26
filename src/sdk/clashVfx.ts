/**
 * Clash of Clans / Supercell Stylized 3D Blast & Destruction Animation Engine
 * Multi-phase cartoon-3D explosions:
 *  1) Incandescent white-gold ignition flash starburst
 *  2) Expanding ground shockwave ring
 *  3) Billowing 3D-shaded cartoon fire & smoke cloud puffs (Supercell Mortar/Bomb style!)
 *  4) Tumbling faceted 3D debris splinters & twinkling golden stars
 */

interface BlastFlash {
  x: number;
  y: number;
  maxR: number;
  rot: number;
  color: string;
  life: number;
  maxLife: number;
}

interface BlastCloud {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r0: number;
  rMax: number;
  kind: 'fire' | 'smoke' | 'elixir';
  hueCol: string;
  shadeCol: string;
  life: number;
  maxLife: number;
  delay: number;
}

interface BlastDebris {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  w: number;
  h: number;
  color: string;
  isStar: boolean;
  life: number;
  maxLife: number;
}

interface BlastRing {
  x: number;
  y: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
}

export class ClashVfxSystem {
  private flashes: BlastFlash[] = [];
  private clouds: BlastCloud[] = [];
  private debris: BlastDebris[] = [];
  private rings: BlastRing[] = [];

  clear(): void {
    this.flashes = [];
    this.clouds = [];
    this.debris = [];
    this.rings = [];
  }

  hasActive(): boolean {
    return (
      this.flashes.length > 0 ||
      this.clouds.length > 0 ||
      this.debris.length > 0 ||
      this.rings.length > 0
    );
  }

  /**
   * Full Clash of Clans Mortar / Bomb / Cannonball Destruction Blast!
   */
  spawnBlast(
    x: number,
    y: number,
    radius = 48,
    accentHex = '#ff9500',
    style: 'fire' | 'elixir' | 'crystal' = 'fire',
  ): void {
    // 1. Instant white-gold ignition starburst flash
    this.flashes.push({
      x,
      y,
      maxR: radius * 1.15,
      rot: Math.random() * Math.PI,
      color: style === 'elixir' ? '#ff9ef0' : style === 'crystal' ? '#b8f7ff' : '#fff28a',
      life: 0,
      maxLife: 0.22,
    });

    // 2. Expanding punchy shockwave ring
    this.rings.push({
      x,
      y,
      maxR: radius * 1.65,
      color: accentHex,
      life: 0,
      maxLife: 0.36,
    });

    // 3. Billowing 3D-shaded fiery inner core puffs (capped for guaranteed 60-120fps on mega combos!)
    if (this.clouds.length > 36) this.clouds.splice(0, this.clouds.length - 30);
    const coreCount = Math.max(4, Math.min(7, Math.round(radius / 10)));
    for (let i = 0; i < coreCount; i++) {
      const a = (i / coreCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const spd = radius * (1.2 + Math.random() * 1.6);
      this.clouds.push({
        x: x + Math.cos(a) * radius * 0.12,
        y: y + Math.sin(a) * radius * 0.12,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 22,
        r0: radius * 0.22,
        rMax: radius * (0.42 + Math.random() * 0.24),
        kind: style === 'elixir' ? 'elixir' : 'fire',
        hueCol: style === 'elixir' ? '#f062ff' : style === 'crystal' ? '#5ef2ff' : '#ffae19',
        shadeCol: style === 'elixir' ? '#9c12b8' : style === 'crystal' ? '#0077d4' : '#e03400',
        life: 0,
        maxLife: 0.34 + Math.random() * 0.14,
        delay: 0,
      });
    }

    // 4. Plump Supercell cartoon billowing smoke clouds (warm ivory/stone shaded spheres!)
    const smokeCount = Math.max(4, Math.min(7, Math.round(radius / 10)));
    for (let i = 0; i < smokeCount; i++) {
      const a = (i / smokeCount) * Math.PI * 2 + Math.random() * 0.5;
      const spd = radius * (1.5 + Math.random() * 1.8);
      this.clouds.push({
        x: x + Math.cos(a) * radius * 0.18,
        y: y + Math.sin(a) * radius * 0.18,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 42,
        r0: radius * 0.16,
        rMax: radius * (0.36 + Math.random() * 0.22),
        kind: 'smoke',
        hueCol: '#fffaf0',
        shadeCol: '#cbbba6',
        life: 0,
        maxLife: 0.54 + Math.random() * 0.22,
        delay: 0.04 + Math.random() * 0.05,
      });
    }

    // 5. Tumbling debris chunks + twinkling Supercell 4-point golden stars (capped at 56 active)
    if (this.debris.length > 56) this.debris.splice(0, this.debris.length - 44);
    const debCount = Math.max(5, Math.min(11, Math.round(radius / 6)));
    for (let i = 0; i < debCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = radius * (2.2 + Math.random() * 3.4);
      const isStar = i % 2 === 0;
      this.debris.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 95,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
        w: isStar ? 5 + Math.random() * 4.5 : 4.5 + Math.random() * 4.5,
        h: isStar ? 5 + Math.random() * 4.5 : 3 + Math.random() * 3.5,
        color: isStar ? (i % 4 === 0 ? '#ffffff' : '#ffe14d') : accentHex,
        isStar,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.28,
      });
    }
  }

  /**
   * Snappy Clash-style Impact Puff & Golden Star Sparks (for hits, drops, matches)
   */
  spawnHit(x: number, y: number, color = '#ffe04d', scale = 1): void {
    this.flashes.push({
      x,
      y,
      maxR: 18 * scale,
      rot: Math.random() * Math.PI,
      color: '#fff9c4',
      life: 0,
      maxLife: 0.15,
    });
    for (let i = 0; i < 3; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (36 + Math.random() * 46) * scale;
      this.clouds.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 16,
        r0: 4 * scale,
        rMax: (10 + Math.random() * 5) * scale,
        kind: 'smoke',
        hueCol: '#fffcf5',
        shadeCol: '#d6cab8',
        life: 0,
        maxLife: 0.34,
        delay: 0,
      });
    }
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (75 + Math.random() * 95) * scale;
      this.debris.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 55,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 12,
        w: (4 + Math.random() * 3) * scale,
        h: (4 + Math.random() * 3) * scale,
        color: i % 2 === 0 ? '#ffe44d' : color,
        isStar: true,
        life: 0,
        maxLife: 0.36 + Math.random() * 0.16,
      });
    }
  }

  update(dt: number): void {
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      this.flashes[i].life += dt;
      if (this.flashes[i].life >= this.flashes[i].maxLife) this.flashes.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life += dt;
      if (this.rings[i].life >= this.rings[i].maxLife) this.rings.splice(i, 1);
    }
    for (let i = this.clouds.length - 1; i >= 0; i--) {
      const c = this.clouds[i];
      if (c.delay > 0) {
        c.delay -= dt;
        continue;
      }
      c.life += dt;
      const drag = Math.pow(0.06, dt);
      c.vx *= drag;
      c.vy = c.vy * drag - 18 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.life >= c.maxLife) this.clouds.splice(i, 1);
    }
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life += dt;
      d.vy += 420 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.rot += d.vRot * dt;
      if (d.life >= d.maxLife) this.debris.splice(i, 1);
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    if (!this.hasActive()) return;

    // 1. Expanding Shockwave Rings
    for (const rg of this.rings) {
      const t = rg.life / rg.maxLife;
      const ease = 1 - Math.pow(1 - t, 3);
      const rad = Math.max(2, rg.maxR * ease);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t) * 0.85;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = Math.max(2, 7.5 * (1 - t));
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, 3 * (1 - t));
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rad * 0.92, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Billowing 3D-shaded Cartoon Smoke & Fireball Clouds (draw smoke first, then blazing core!)
    for (const pass of ['smoke', 'fire'] as const) {
      for (const c of this.clouds) {
        if (c.delay > 0) continue;
        const isSmoke = c.kind === 'smoke';
        if ((pass === 'smoke') !== isSmoke) continue;
        const t = Math.min(1, c.life / c.maxLife);
        // Fast billow-up then gentle fade & shrink at very end
        const rEase = t < 0.35 ? c.r0 + (c.rMax - c.r0) * (t / 0.35) : c.rMax * (1 + (t - 0.35) * 0.16);
        const alpha = t < 0.22 ? 0.95 : Math.max(0, 0.95 * (1 - (t - 0.22) / 0.78));
        if (alpha <= 0.01 || rEase <= 0.5) continue;

        ctx.save();
        ctx.globalAlpha = alpha;
        const g = ctx.createRadialGradient(
          c.x - rEase * 0.3,
          c.y - rEase * 0.32,
          rEase * 0.08,
          c.x,
          c.y + rEase * 0.1,
          rEase,
        );
        if (isSmoke) {
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.55, c.hueCol);
          g.addColorStop(1, c.shadeCol);
        } else {
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.32, '#fff078');
          g.addColorStop(0.68, c.hueCol);
          g.addColorStop(1, c.shadeCol);
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(c.x, c.y, rEase, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 3. Incandescent Clash Ignition Starburst Flash!
    for (const fl of this.flashes) {
      const t = fl.life / fl.maxLife;
      const sc = t < 0.35 ? 0.4 + (t / 0.35) * 0.75 : 1.15 * (1 - (t - 0.35) / 0.65);
      const rad = fl.maxR * Math.max(0.05, sc);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t * 0.95);
      ctx.translate(fl.x, fl.y);
      ctx.rotate(fl.rot + t * 0.8);
      ctx.fillStyle = fl.color;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        const rr = i % 2 === 0 ? rad : rad * 0.42;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.44, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4. Tumbling 3D Debris Chunks & Twinkling Supercell Golden Stars
    for (const d of this.debris) {
      const alpha = Math.max(0, 1 - d.life / d.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      ctx.fillStyle = d.color;
      if (d.isStar) {
        const rr = d.w * (0.6 + 0.5 * alpha);
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const sr = i % 2 === 0 ? rr : rr * 0.36;
          if (i === 0) ctx.moveTo(Math.cos(a) * sr, Math.sin(a) * sr);
          else ctx.lineTo(Math.cos(a) * sr, Math.sin(a) * sr);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(-d.w * 0.5, -d.h * 0.5, d.w, d.h);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
        ctx.fillRect(-d.w * 0.5, -d.h * 0.5, d.w, d.h * 0.35);
      }
      ctx.restore();
    }
  }
}
