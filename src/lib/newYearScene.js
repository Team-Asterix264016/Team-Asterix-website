/* Four New Year openings for the Team Asterix site.
   Each scene is a pure function of time: build(w, h) returns draw(ctx, t), so any
   moment can be drawn on its own. After `dur` seconds the canvas is fully clear and
   the site underneath is showing. */

const INK = '#0f172a';
const SANS = "'Plus Jakarta Sans', system-ui, sans-serif";
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, u) => a + (b - a) * u;
const outCubic = (u) => 1 - (1 - u) ** 3;
const inCubic = (u) => u ** 3;
const inOut = (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);
const outBack = (u) => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
const outBounce = (u) => {
    const n = 7.5625,
        d = 2.75;
    if (u < 1 / d) return n * u * u;
    if (u < 2 / d) return n * (u -= 1.5 / d) * u + 0.75;
    if (u < 2.5 / d) return n * (u -= 2.25 / d) * u + 0.9375;
    return n * (u -= 2.625 / d) * u + 0.984375;
};
const rng = (s) => () => {
    s = (s + 0x6d2b79f5) | 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};

/* Points that fill a line of text, in units of the font size, centred on 0,0. */
function textPoints(text, step) {
    const S = 200;
    const c = document.createElement('canvas');
    c.width = S * text.length;
    c.height = S * 1.2;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.font = `800 ${S}px ${SANS}`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillText(text, c.width / 2, S);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    const out = [];
    const px = step * S;
    for (let y = px / 2; y < c.height; y += px)
        for (let x = px / 2; x < c.width; x += px)
            if (d[((y | 0) * c.width + (x | 0)) * 4 + 3] > 128)
                out.push([(x - c.width / 2) / S, (y - S * 0.64) / S]);
    return out;
}

function caption(ctx, text, x, y, size, color, weight = 700) {
    ctx.font = `${weight} ${size}px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
}

/* The team's blue tube-frame buggy, side on, facing right, with a LiDAR on the roof and
   nobody in the seat. Origin is on the ground midway between the wheels; about 130 wide. */
function buggy(ctx, x, y, s, { tilt = 0, spin = 0, flat = null, squat = 0 } = {}) {
    const R = 19;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(s, s);
    ctx.lineCap = ctx.lineJoin = 'round';
    const tubes = new Path2D(
        'M-50 -26 L-34 -30 L8 -28 L56 -26 L60 -34 L30 -46 L8 -50 L-34 -52 L-50 -26 M-34 -52 L-24 -92 L6 -92 L30 -46 M-24 -92 L-34 -30 M8 -50 L8 -28 M30 -46 L30 -27 M-34 -52 L8 -28 M8 -50 L30 -27 M-50 -26 L-34 -52'
    );
    ctx.translate(0, squat);
    if (!flat) {
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        const seat = new Path2D('M-22 -32 L-26 -72 Q-25 -80 -17 -78 L-10 -42 L6 -40 L6 -32 Z');
        ctx.fill(seat);
        ctx.stroke(seat);
        ctx.fillStyle = '#334155';
        ctx.fillRect(-52, -46, 16, 16);
    }
    ctx.strokeStyle = flat || INK;
    ctx.lineWidth = 9;
    ctx.stroke(tubes);
    if (!flat) {
        ctx.strokeStyle = '#1f8fdc';
        ctx.lineWidth = 4.5;
        ctx.stroke(tubes);
    }
    ctx.fillStyle = flat || INK;
    ctx.fillRect(-17, -104, 16, 10);
    if (!flat) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-17, -101, 16, 3);
    }
    ctx.fillStyle = flat ? '#fff3c4' : '#fde047';
    ctx.beginPath();
    ctx.arc(60, -38, 4.5, 0, TAU);
    ctx.fill();
    if (!flat) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.stroke();
    }
    ctx.translate(0, -squat);
    for (const wx of [-42, 44]) {
        ctx.save();
        ctx.translate(wx, -R);
        ctx.rotate(spin);
        ctx.fillStyle = flat || INK;
        ctx.beginPath();
        for (let i = 0; i < 28; i++) {
            const r = i % 2 ? R : R - 3;
            ctx.arc(0, 0, r, (i / 28) * TAU, ((i + 1) / 28) * TAU);
        }
        ctx.fill();
        if (!flat) {
            ctx.fillStyle = '#e2e8f0';
            ctx.beginPath();
            ctx.arc(0, 0, 9, 0, TAU);
            ctx.fill();
            ctx.fillStyle = INK;
            for (let i = 0; i < 5; i++) {
                ctx.beginPath();
                ctx.arc(Math.cos((i / 5) * TAU) * 5.5, Math.sin((i / 5) * TAU) * 5.5, 1.5, 0, TAU);
                ctx.fill();
            }
        }
        ctx.restore();
    }
    ctx.restore();
}

/* ---------------------------------------------------------------- Fireworks */
function fireworks(w, h) {
    const r = rng(7);
    const tall = h > w;
    const U = Math.min(w, h);
    const colors = ['#ffd166', '#7dd3fc', '#ff6b8b', '#a5f3c4', '#c9b6ff'];
    const digits = [];
    const size = tall ? Math.min(w * 0.74, h * 0.37) : Math.min(w * 0.36, h * 0.62);
    const cx = w / 2;
    const cy = tall ? h * 0.37 : h * 0.4;
    ['2', '0', '2', '7'].forEach((d, i) => {
        const x = tall ? cx + (i % 2 ? 0.31 : -0.31) * size : cx + (i - 1.5) * 0.62 * size;
        const y = tall ? cy + (i > 1 ? 0.41 : -0.41) * size : cy;
        digits.push({
            x,
            y,
            at: 2.3 + i * 0.22,
            color: colors[[0, 1, 2, 0][i]],
            pts: textPoints(d, 0.036).map(([px, py]) => {
                const a = r() * TAU;
                return {
                    x: x + px * size,
                    y: y + py * size,
                    a,
                    k: 0.5 + r() * 1.1,
                    g: (r() * 4) | 0,
                    f: 0.4 + r()
                };
            })
        });
    });
    const bursts = [
        [0.24, 0.3, 0.75],
        [0.76, 0.22, 1.1],
        [0.45, 0.17, 1.5],
        [0.18, 0.5, 1.85],
        [0.84, 0.45, 2.0],
        [0.12, 0.16, 3.7],
        [0.9, 0.14, 4.0],
        [0.5, 0.09, 4.35],
        [0.1, 0.68, 4.6],
        [0.92, 0.66, 4.85]
    ].map(([x, y, at], i) => ({
        x: x * w,
        y: y * h,
        at,
        color: colors[i % 5],
        R: U * (0.25 + r() * 0.12),
        sparks: Array.from({ length: 84 }, () => {
            const a = r() * TAU;
            const v = Math.sqrt(r()) * 0.35 + 0.65;
            return [Math.cos(a) * v * (i % 3 ? 1 : 0.7 + r() * 0.3), Math.sin(a) * v];
        })
    }));
    const stars = Array.from({ length: 90 }, () => [r() * w, r() * h * 0.75, r() * 1.2 + 0.4, r() * 6]);
    const ground = h * 0.88;
    const ridge = new Path2D();
    ridge.moveTo(0, h);
    for (let x = 0; x <= w + 8; x += 8)
        ridge.lineTo(
            x,
            ground - Math.sin((x / w) * 5 + 0.6) * h * 0.018 - Math.sin((x / w) * 13) * h * 0.006
        );
    ridge.lineTo(w + 8, h);
    ridge.closePath();
    const bx = w * (tall ? 0.24 : 0.16);
    const by = ground - Math.sin((bx / w) * 5 + 0.6) * h * 0.018 - Math.sin((bx / w) * 13) * h * 0.006 + 3;

    return (ctx, t) => {
        const out = span(t, 5.9, 7);
        const night = 1 - inOut(span(t, 6.0, 7));
        ctx.globalAlpha = night;
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#070b20');
        sky.addColorStop(0.6, '#142a5c');
        sky.addColorStop(1, '#2b5b93');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#fff';
        for (const [x, y, s, p] of stars) {
            ctx.globalAlpha = night * (0.35 + 0.3 * Math.sin(t * 2 + p));
            ctx.fillRect(x, y, s, s);
        }
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        const rocket = (x, y, at, color) => {
            const u = (t - (at - 0.7)) / 0.7;
            if (u <= 0 || u >= 1) return;
            const p = (v) => lerp(ground, y, outCubic(clamp(v)));
            const g = ctx.createLinearGradient(0, p(u), 0, p(u - 0.22));
            g.addColorStop(0, color);
            g.addColorStop(1, 'transparent');
            ctx.globalAlpha = night;
            ctx.strokeStyle = g;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(x, p(u));
            ctx.lineTo(x + Math.sin(u * 9) * 2, p(u - 0.22));
            ctx.stroke();
        };
        const flash = (x, y, at, R, color) => {
            const a = 1 - (t - at) / 0.5;
            if (t < at || a <= 0) return;
            const g = ctx.createRadialGradient(x, y, 0, x, y, R);
            g.addColorStop(0, '#fff');
            g.addColorStop(0.15, color);
            g.addColorStop(1, 'transparent');
            ctx.globalAlpha = a * 0.6 * night;
            ctx.fillStyle = g;
            ctx.fillRect(x - R, y - R, R * 2, R * 2);
        };
        for (const b of bursts) {
            rocket(b.x, b.y, b.at, b.color);
            flash(b.x, b.y, b.at, b.R * 1.5, b.color);
            const a = t - b.at;
            if (a < 0 || a > 1.9) continue;
            const pos = (s, q) => {
                const e = 1 - Math.exp(-3.2 * q);
                return [b.x + s[0] * b.R * e, b.y + s[1] * b.R * e + U * 0.075 * q * q];
            };
            const path = new Path2D();
            for (const s of b.sparks) {
                const [x1, y1] = pos(s, Math.max(0, a - 0.13));
                const [x2, y2] = pos(s, a);
                path.moveTo(x1, y1);
                path.lineTo(x2 + 0.1, y2);
            }
            const fade = (1 - span(a, 0.9, 1.9)) * night;
            ctx.strokeStyle = b.color;
            ctx.globalAlpha = fade * 0.22;
            ctx.lineWidth = 7;
            ctx.stroke(path);
            ctx.globalAlpha = fade;
            ctx.lineWidth = 2;
            ctx.stroke(path);
        }
        const dot = Math.max(1.6, size * 0.0125);
        for (const d of digits) {
            rocket(d.x, d.y, d.at, d.color);
            flash(d.x, d.y, d.at, size * 0.75, d.color);
            const q = (t - d.at) / 1.15;
            if (q <= 0) continue;
            const u = clamp(q);
            const e = outCubic(u);
            const paths = [0, 1, 2, 3].map(() => new Path2D());
            for (const p of d.pts) {
                const blow = size * 1.5 * p.k * u * (1 - u) ** 2;
                const x = lerp(d.x, p.x, e) + Math.cos(p.a) * (blow + out * out * size * 0.25 * p.f);
                const y = lerp(d.y, p.y, e) + Math.sin(p.a) * blow + inCubic(out) * h * 0.45 * p.f;
                paths[p.g].moveTo(x + dot, y);
                paths[p.g].arc(x, y, dot, 0, TAU);
            }
            paths.forEach((path, i) => {
                const tw = 0.72 + 0.28 * Math.sin(t * 7 + i * 1.6);
                ctx.fillStyle = ctx.strokeStyle = d.color;
                ctx.lineWidth = dot * 3;
                ctx.globalAlpha = 0.13 * tw * (1 - out);
                ctx.stroke(path);
                ctx.globalAlpha = tw * (1 - out);
                ctx.fill(path);
            });
        }
        ctx.globalCompositeOperation = 'source-over';
        const c = span(t, 3.7, 4.3) * (1 - span(t, 5.7, 6.1));
        ctx.globalAlpha = c;
        const ty = tall ? cy + size * 0.95 : cy + size * 0.55;
        caption(ctx, 'Happy New Year', cx, ty, clamp(U * 0.082, 24, 52), '#fff', 800);
        ctx.globalAlpha = night;
        ctx.fillStyle = '#050816';
        ctx.fill(ridge);
        const beam = ctx.createLinearGradient(bx, 0, bx + w * 0.5, 0);
        beam.addColorStop(0, 'rgba(255,240,180,.4)');
        beam.addColorStop(1, 'rgba(255,240,180,0)');
        const bs = clamp(U / 760, 0.5, 1);
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(bx + 62 * bs, by - 38 * bs);
        ctx.lineTo(bx + w * 0.5, by - 75 * bs);
        ctx.lineTo(bx + w * 0.5, by + 5);
        ctx.fill();
        buggy(ctx, bx, by, bs, { flat: '#050816' });
        ctx.globalAlpha = 1;
    };
}

/* ------------------------------------------------------------- Buggy stunt */
function stunt(w, h) {
    const r = rng(21);
    const tall = h > w;
    const fs = Math.min(w * 0.375, h * 0.5);
    const adv = fs * 0.6;
    const base = tall ? h * 0.56 : h * 0.7;
    const top = base - fs * 0.72;
    const left = w / 2 - adv * 1.5;
    const s = fs / 185;
    const COLORS = ['#ffffff', '#ff2056', '#00a6f4', INK, '#c4a1ff'];
    const confetti = Array.from({ length: 130 }, (_, i) => ({
        a: -Math.PI / 2 + (r() - 0.5) * 2.5,
        v: 0.45 + r() * 0.85,
        c: COLORS[i % 5],
        s: 6 + r() * 8,
        spin: (r() - 0.5) * 14,
        sway: r() * 6
    }));
    const puffs = Array.from({ length: 46 }, () => [r(), r(), r()]);
    // Wheels touch digit i at HIT[i]; between touches the buggy is in the air.
    const HIT = [0.95, 1.28, 1.61, 2.0];
    const X = (t) => {
        const xs = [left, left + adv, left + adv * 2, left + adv * 3];
        const v = adv / 0.33;
        if (t < HIT[0]) return xs[0] - (HIT[0] - t) * v;
        for (let i = 0; i < 3; i++)
            if (t < HIT[i + 1]) return lerp(xs[i], xs[i + 1], span(t, HIT[i], HIT[i + 1]));
        return xs[3] + (t - HIT[3]) * v * 1.5;
    };
    const arc = (t, a, b, k) => {
        const u = span(t, a, b);
        return 4 * k * u * (1 - u);
    };
    const digit = (ctx, ch, x, y, rot, sy = 1, fill = '#fff') => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.scale(1 + (1 - sy) * 0.5, sy);
        ctx.font = `800 ${fs}px ${SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.lineJoin = 'round';
        const o = fs * 0.045;
        ctx.fillStyle = ctx.strokeStyle = INK;
        ctx.lineWidth = fs * 0.055;
        ctx.strokeText(ch, o, o);
        ctx.fillText(ch, o, o);
        ctx.strokeText(ch, 0, 0);
        ctx.fillStyle = fill;
        ctx.fillText(ch, 0, 0);
        ctx.restore();
    };
    const dust = (ctx, x, y, age, R, n = 14, dir = -1) => {
        if (age < 0 || age > 0.9) return;
        ctx.fillStyle = '#b7791f';
        for (let i = 0; i < n; i++) {
            const [a, b, c] = puffs[i];
            ctx.globalAlpha = 0.75 * (1 - age / 0.9);
            ctx.beginPath();
            ctx.arc(
                x + (dir ? dir * a : a * 2 - 1) * R * 2 * outCubic(age / 0.9),
                y - b * R * outCubic(age / 0.9),
                R * (0.14 + 0.2 * c) * (0.5 + age),
                0,
                TAU
            );
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    };
    return (ctx, t) => {
        const big = clamp(Math.max(w / 330, h / 520), 1.5, 3);
        const wipe = lerp(-90 * big, w + 110 * big, span(t, 4.9, 6.1) ** 1.35);
        const edge = Math.max(0, wipe - 20 * big);
        ctx.save();
        if (t > 4.9) {
            ctx.beginPath();
            ctx.rect(edge, 0, w, h);
            ctx.clip();
        }
        const shake = [HIT[3], 2.62].reduce(
            (m, a) => m + (t > a ? Math.exp(-(t - a) * 9) * Math.sin((t - a) * 70) : 0),
            0
        );
        ctx.translate(0, shake * h * 0.012);
        ctx.fillStyle = '#ffd230';
        ctx.fillRect(0, -40, w, h + 80);
        ctx.fillStyle = '#ffe27a';
        ctx.beginPath();
        ctx.arc(w * 0.76, base - fs * 1.05, fs * 0.42, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#f4b400';
        ctx.beginPath();
        ctx.moveTo(0, base);
        for (let x = 0; x <= w + 10; x += 10)
            ctx.lineTo(
                x,
                base - fs * (0.2 + 0.13 * Math.sin((x / fs) * 1.7 + 1) + 0.05 * Math.sin((x / fs) * 4))
            );
        ctx.lineTo(w, base);
        ctx.fill();
        ctx.fillStyle = '#d98e04';
        ctx.fillRect(0, base, w, h);
        ctx.fillStyle = INK;
        ctx.fillRect(0, base, w, Math.max(4, fs * 0.03));
        ctx.fillStyle = '#b7740a';
        for (let i = 0; i < 40; i++) {
            const [a, b, c] = puffs[i];
            ctx.fillRect(a * w, base + 24 + b * (h - base), 8 + c * 26, 4);
        }
        // squash of each digit as the wheels land on it
        const sq = (i) => {
            const a = t - HIT[i];
            return a < 0 ? 1 : 1 - 0.26 * Math.exp(-a * 6) * Math.cos(a * 22);
        };
        ['2', '0', '2'].forEach((d, i) => digit(ctx, d, left + adv * i, base, 0, sq(i)));
        const k = t - HIT[3];
        if (k < 0) digit(ctx, '6', left + adv * 3, base, 0);
        else if (k < 1.1)
            digit(ctx, '6', left + adv * 3 + k * w * 0.75, base - k * fs * 2.4 + k * k * fs * 4.6, k * 7);
        if (t > 2.3) {
            const u = span(t, 2.3, 3.15);
            digit(
                ctx,
                '7',
                left + adv * 3,
                lerp(-fs * 0.2, base, outBounce(u)),
                (1 - u) * 0.25,
                1,
                '#00a6f4'
            );
            dust(ctx, left + adv * 3, base, t - 2.62, fs * 0.4, 18, 0);
        }
        HIT.forEach((a, i) => dust(ctx, left + adv * i, top, t - a, fs * 0.16, 9));
        if (t < 3) {
            let y = top;
            let tilt = 0;
            if (t < HIT[0]) {
                const u = span(t, 0.35, HIT[0]);
                y = lerp(base, top, u) - 4 * fs * 0.34 * u * (1 - u);
                tilt = lerp(-0.6, 0.25, u);
                if (t < 0.35) {
                    y = base;
                    tilt = 0;
                }
            } else
                for (let i = 0; i < 3; i++)
                    if (t >= HIT[i] && t < HIT[i + 1]) {
                        y = top - arc(t, HIT[i], HIT[i + 1], fs * (i === 2 ? 0.42 : 0.2));
                        tilt = lerp(-0.28, i === 2 ? 0.5 : 0.25, span(t, HIT[i], HIT[i + 1]));
                    }
            if (k >= 0) {
                const u = span(k, 0, 0.42);
                y = lerp(top, base, u * u) - 4 * fs * 0.12 * u * (1 - u);
                tilt = lerp(-0.2, 0, u);
            }
            buggy(ctx, X(t), y, s, { tilt, spin: t * 22 });
        }
        const ca = t - 2.75;
        if (ca > 0)
            for (const p of confetti) {
                const d = (p.v * Math.max(h * 0.95, 500) * (1 - Math.exp(-2.4 * ca))) / 1.5;
                ctx.save();
                ctx.translate(
                    w / 2 + Math.cos(p.a) * d * (tall ? 0.55 : 1.4) + Math.sin(ca * 3 + p.sway) * 10,
                    base + Math.sin(p.a) * d + ca * ca * h * 0.07
                );
                ctx.rotate(p.spin * ca);
                ctx.scale(1, Math.cos(ca * 8 + p.sway));
                ctx.fillStyle = p.c;
                ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66);
                ctx.restore();
            }
        const c = span(t, 3.1, 3.5);
        if (c > 0) {
            const cs = clamp(Math.min(w, h) * 0.074, 24, 46);
            const bw = cs * 9.4;
            const y = base + (tall ? fs * 0.52 : (h - base) * 0.5);
            ctx.save();
            ctx.translate(w / 2, y);
            ctx.scale(outBack(c), outBack(c));
            ctx.fillStyle = INK;
            ctx.fillRect(-bw / 2 + 6, -cs + 6, bw, cs * 2);
            ctx.fillStyle = '#fff';
            ctx.fillRect(-bw / 2, -cs, bw, cs * 2);
            ctx.strokeStyle = INK;
            ctx.lineWidth = 4;
            ctx.strokeRect(-bw / 2, -cs, bw, cs * 2);
            caption(ctx, 'Happy New Year', 0, 1, cs, INK, 800);
            ctx.restore();
        }
        ctx.restore();
        if (t > 4.9 && t < 6.1) {
            const by = h * (tall ? 0.8 : 0.94);
            // rooster tail that hides the edge of the wipe
            ctx.fillStyle = '#d98e04';
            for (let i = 0; i < 46; i++) {
                const [a, b, c2] = puffs[i];
                ctx.fillStyle = i % 3 ? '#e0a020' : '#ffd230';
                ctx.beginPath();
                ctx.arc(
                    edge - (i % 2 ? 6 : 26 * a + 14) * big,
                    ((i + b) / 45) * h + Math.sin(t * 9 + i) * 8,
                    (i % 2 ? 17 + c2 * 9 : 7 + c2 * 14) * big,
                    0,
                    TAU
                );
                ctx.fill();
            }
            ctx.globalAlpha = 1;
            buggy(ctx, wipe + 30 * big, by, big, { tilt: -0.1 + Math.sin(t * 24) * 0.02, spin: t * 20 });
        }
    };
}

/* ---------------------------------------------------------------- Redline */
function redline(w, h) {
    const tall = h > w;
    const R = Math.min(w * 0.42, h / 4.1);
    const cx = w / 2;
    const cy = (h - 3.85 * R) / 2 + 1.38 * R;
    const A0 = Math.PI * 0.75;
    const A1 = Math.PI * 2.25;
    const ang = (v) => lerp(A0, A1, v / 10);
    const layer = document.createElement('canvas');
    // engine speed in thousands of rpm, over time
    const KEYS = [
        [0, 0],
        [0.35, 0],
        [0.75, 10],
        [1.15, 1],
        [1.45, 1],
        [1.8, 5.6],
        [2.05, 2.2],
        [2.45, 7.6],
        [2.7, 3.6],
        [3.5, 9.8],
        [4.6, 9.7],
        [5.2, 1.2],
        [9, 1]
    ];
    const rev = (t) => {
        for (let i = 1; i < KEYS.length; i++)
            if (t < KEYS[i][0]) {
                const [a, va] = KEYS[i - 1],
                    [b, vb] = KEYS[i];
                return lerp(va, vb, inOut(span(t, a, b)));
            }
        return 1;
    };
    const scene = (ctx, t) => {
        const v = rev(t);
        const hot = span(v, 7.5, 9.6);
        const FLIP = 3.45;
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(0, 0, w, h);
        // speed streaks radiating behind the dial, longer with revs
        ctx.strokeStyle = '#38bdf8';
        for (let i = 0; i < 44; i++) {
            const a = (i / 44) * TAU + 0.05;
            const far = Math.hypot(w, h);
            const p = (t * (0.4 + v * 0.13) + i * 0.377) % 1;
            const d = R * 1.12 + p * far * 0.6;
            ctx.globalAlpha = 0.15 + v * 0.07;
            ctx.lineWidth = 3 + p * 5;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
            ctx.lineTo(cx + Math.cos(a) * (d + v * 14 + 8), cy + Math.sin(a) * (d + v * 14 + 8));
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.save();
        ctx.translate(Math.sin(t * 91) * hot * 4, Math.cos(t * 77) * hot * 4);
        // shift lights
        const n = 9;
        const lw = R * 0.15;
        for (let i = 0; i < n; i++) {
            const on = v > 3.2 + i * 0.68 && (hot < 0.9 || Math.sin(t * 50) > -0.3);
            const x = cx + (i - (n - 1) / 2) * lw * 1.35;
            ctx.fillStyle = on ? (i < 4 ? '#4ade80' : i < 7 ? '#ffd230' : '#ff2056') : '#075985';
            ctx.strokeStyle = INK;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(x, cy - R * 1.24, lw * 0.42, 0, TAU);
            ctx.fill();
            ctx.stroke();
        }
        // dial
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(cx + 7, cy + 7, R * 1.03, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = INK;
        ctx.lineWidth = R * 0.05;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.lineCap = 'butt';
        ctx.strokeStyle = '#ff2056';
        ctx.lineWidth = R * 0.09;
        ctx.beginPath();
        ctx.arc(cx, cy, R * 0.88, ang(8), ang(10));
        ctx.stroke();
        ctx.strokeStyle = INK;
        for (let i = 0; i <= 50; i++) {
            const a = ang(i / 5);
            const major = i % 5 === 0;
            ctx.lineWidth = major ? R * 0.026 : R * 0.011;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * R * 0.92, cy + Math.sin(a) * R * 0.92);
            ctx.lineTo(
                cx + Math.cos(a) * R * (major ? 0.79 : 0.85),
                cy + Math.sin(a) * R * (major ? 0.79 : 0.85)
            );
            ctx.stroke();
            if (major)
                caption(
                    ctx,
                    String(i / 5),
                    cx + Math.cos(a) * R * 0.65,
                    cy + Math.sin(a) * R * 0.65,
                    R * 0.135,
                    i / 5 >= 8 ? '#e11d48' : INK,
                    800
                );
        }
        caption(ctx, 'rpm × 1000', cx, cy + R * 0.42, Math.max(13, R * 0.085), '#475569', 600);
        const na = ang(v);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(na);
        ctx.fillStyle = '#ff2056';
        ctx.beginPath();
        ctx.moveTo(-R * 0.16, -R * 0.035);
        ctx.lineTo(R * 0.8, -R * 0.008);
        ctx.lineTo(R * 0.8, R * 0.008);
        ctx.lineTo(-R * 0.16, R * 0.035);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(cx, cy, R * 0.1, 0, TAU);
        ctx.fill();
        // odometer
        const pop = 1 + 0.12 * Math.exp(-Math.max(0, t - FLIP - 0.3) * 5) * (t > FLIP + 0.3);
        const dw = R * 0.5,
            dh = R * 0.72;
        const oy = cy + R * 1.18 + dh / 2;
        ctx.save();
        ctx.translate(cx, oy);
        ctx.scale(pop, pop);
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.roundRect(-dw * 2 - 12, -dh / 2 - 12, dw * 4 + 24, dh + 24, 14);
        ctx.fill();
        const roll = outBack(span(t, FLIP, FLIP + 0.45));
        [2, 0, 2].forEach((d, i) => drum(ctx, (i - 2) * dw, dw, dh, d, d, 0, false));
        drum(ctx, dw, dw, dh, 6, 7, roll, true);
        ctx.restore();
        const c = span(t, FLIP + 0.4, FLIP + 0.75);
        if (c > 0) {
            ctx.globalAlpha = c;
            caption(ctx, 'Happy New Year', cx, oy + dh / 2 + R * 0.36, clamp(R * 0.23, 24, 50), '#fff', 800);
            ctx.globalAlpha = 1;
        }
        ctx.restore();
        const f = t > FLIP + 0.2 ? Math.exp(-(t - FLIP - 0.2) * 6) : 0;
        if (f > 0.01) {
            ctx.globalAlpha = f * 0.85;
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, w, h);
            ctx.globalAlpha = 1;
        }
    };
    const drum = (ctx, x, dw, dh, a, b, u, last) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x + 2, -dh / 2, dw - 4, dh);
        ctx.clip();
        const g = ctx.createLinearGradient(0, -dh / 2, 0, dh / 2);
        const [e, m] = last ? ['#b45309', '#ffd230'] : ['#94a3b8', '#ffffff'];
        g.addColorStop(0, e);
        g.addColorStop(0.35, m);
        g.addColorStop(0.65, m);
        g.addColorStop(1, e);
        ctx.fillStyle = g;
        ctx.fillRect(x, -dh / 2, dw, dh);
        caption(ctx, a, x + dw / 2, dh * 0.04 - u * dh, dh * 0.82, INK, 800);
        if (a !== b) caption(ctx, b, x + dw / 2, dh * 0.04 + (1 - u) * dh, dh * 0.82, INK, 800);
        ctx.restore();
    };
    return (ctx, t) => {
        const o = inCubic(span(t, 5.3, 6.1));
        if (!o) return scene(ctx, t);
        // the panel splits like a garage door
        const k = ctx.getTransform().a;
        if (layer.width !== Math.round(w * k)) {
            layer.width = Math.round(w * k);
            layer.height = Math.round(h * k);
        }
        const g = layer.getContext('2d');
        g.setTransform(k, 0, 0, k, 0, 0);
        scene(g, t);
        const m = cy + R * 1.09;
        const up = o * (m + 12),
            dn = o * (h - m + 12);
        if (o < 1) {
            ctx.drawImage(layer, 0, 0, w * k, m * k, 0, -up, w, m);
            ctx.drawImage(layer, 0, m * k, w * k, (h - m) * k, 0, m + dn, w, h - m);
            ctx.fillStyle = INK;
            ctx.fillRect(0, m - up - 3, w, 6);
            ctx.fillRect(0, m + dn - 3, w, 6);
        }
    };
}

/* ------------------------------------------------------------- LiDAR scan */
function lidar(w, h) {
    const r = rng(3);
    const tall = h > w;
    const PAL = ['#3b82f6', '#0284c7', '#06b6d4', '#10b981', '#84cc16', '#facc15', '#fb923c', '#f43f5e'];
    const top = tall ? 4.7 : 2.3;
    const pts = [];
    const bin = (y) => clamp(Math.floor((y / top) * 7.99), 0, 7);
    const add = (x, y, z, scan) => {
        const az = (Math.atan2(x, 4.5 - z) / TAU + 1) % 1;
        pts.push({ x, y, z, c: bin(y), at: 0.25 + (scan + az) * 0.8 });
    };
    const bump = (x, z) =>
        0.1 + 0.1 * Math.sin(x * 1.1) * Math.cos(z * 0.9) + (Math.abs(x) > 4 ? (Math.abs(x) - 4) * 0.13 : 0);
    for (let i = 0; i < 26; i++) {
        const rad = 0.9 + i * 0.36 + i * i * 0.012;
        const n = 60 + i * 9;
        for (let j = 0; j < n; j++) {
            const a = (j / n) * TAU;
            const x = Math.sin(a) * rad,
                z = 4.5 - Math.cos(a) * rad;
            add(x, bump(x, z), z, i % 2);
        }
    }
    // course cones either side of the lane
    for (let i = 0; i < 6; i++)
        for (const sx of [-1, 1])
            for (let j = 0; j < 46; j++) {
                const q = r(),
                    a = r() * TAU,
                    rr = 0.2 * (1 - q);
                const x = sx * (2.3 + i * 0.16) + Math.cos(a) * rr,
                    z = 3.2 - i * 1.5 + Math.sin(a) * rr;
                add(x, 0.12 + q * 0.62, z, 1);
            }
    const lines = tall
        ? [
              ['20', 3.62],
              ['27', 1.25]
          ]
        : [['2027', 1.25]];
    for (const [txt, y] of lines)
        for (const [px, py] of textPoints(txt, tall ? 0.03 : 0.034)) {
            const S = 2.65;
            for (let k = 0; k < 2; k++)
                add(
                    px * S + (r() - 0.5) * 0.02,
                    y - py * S + (r() - 0.5) * 0.02,
                    k ? 0.24 : -0.24 + r() * 0.44,
                    2 + ((r() * 2) | 0)
                );
        }
    const f = tall ? Math.min(w * 1.95, h * 1.02) : Math.min(w * 0.86, h * 1.35);
    const aimY = tall ? 2.3 : 1.15;
    return (ctx, t) => {
        const out = span(t, 5.7, 6.9);
        const bg = 1 - inOut(span(t, 6.0, 6.9));
        ctx.globalAlpha = bg;
        ctx.fillStyle = '#04111f';
        ctx.fillRect(0, 0, w, h);
        const u = inOut(span(t, 0.2, 3.1));
        const yaw = lerp(0.9, 0, u) + Math.sin((t - 3.1) * 0.9) * 0.2 * span(t, 3.1, 4);
        const pitch = lerp(1.05, 0.13, u);
        const dist = lerp(15, 8.4, u) - out * out * 9.6;
        const sy = Math.sin(yaw),
            cyw = Math.cos(yaw),
            sp = Math.sin(pitch),
            cp = Math.cos(pitch);
        const hy = tall ? h * 0.42 : h * 0.47;
        const proj = (x, y, z) => {
            y -= aimY * lerp(0.2, 1, u);
            const a = x * cyw + z * sy,
                b = -x * sy + z * cyw;
            const yy = y * cp - b * sp,
                zz = y * sp + b * cp;
            const d = dist - zz;
            return d < 0.25 ? null : [w / 2 + (a * f) / d, hy - (yy * f) / d, d];
        };
        // the rotating beam
        const turn = (t - 0.25) / 0.8;
        if (t > 0.25 && t < 5.7) {
            const o = proj(0, 0.5, 4.5);
            ctx.globalCompositeOperation = 'lighter';
            if (o)
                for (let i = 0; i < 9; i++) {
                    const a = (turn - i * 0.008) * TAU;
                    const e = proj(Math.sin(a) * 7, 0.2, 4.5 - Math.cos(a) * 7);
                    if (!e) continue;
                    ctx.globalAlpha = (0.4 - i * 0.042) * (1 - span(t, 3.4, 4.2) * 0.75);
                    ctx.strokeStyle = '#38bdf8';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(o[0], o[1]);
                    ctx.lineTo(e[0], e[1]);
                    ctx.stroke();
                }
            ctx.globalCompositeOperation = 'source-over';
        }
        const px = clamp(Math.min(w, h) / 165, 2.3, 4);
        const groups = Array.from({ length: 9 }, () => new Path2D());
        for (const p of pts) {
            const age = t - p.at;
            if (age < 0) continue;
            const q = proj(p.x, p.y, p.z);
            if (!q || q[0] < -9 || q[0] > w + 9 || q[1] < -9 || q[1] > h + 9) continue;
            const s = Math.min(12, ((px * 8.4) / q[2]) * (age < 0.16 ? 1.7 : 1));
            groups[age < 0.16 ? 8 : p.c].rect(q[0] - s / 2, q[1] - s / 2, s, s);
        }
        ctx.globalAlpha = 1 - inCubic(out);
        groups.forEach((g, i) => {
            ctx.fillStyle = PAL[i] || '#ffffff';
            ctx.fill(g);
        });
        ctx.globalAlpha = span(t, 3.7, 4.2) * (1 - span(t, 5.6, 5.95));
        caption(
            ctx,
            'Happy New Year',
            w / 2,
            tall ? h * 0.82 : h * 0.86,
            clamp(Math.min(w, h) * 0.082, 24, 50),
            '#fff',
            800
        );
        ctx.globalAlpha = 1;
    };
}

export const SCENES = {
    fireworks: { dur: 7, build: fireworks },
    stunt: { dur: 6.1, build: stunt },
    redline: { dur: 6.1, build: redline },
    lidar: { dur: 6.9, build: lidar }
};

/* Plays a scene on a canvas that covers its parent. Returns stop(). */
export function play(canvas, name, onDone) {
    const { dur, build } = SCENES[name];
    const ctx = canvas.getContext('2d');
    let w, h, k, draw, raf;
    let t = 0;
    let last = null;
    const fit = () => {
        k = Math.min(2, window.devicePixelRatio || 1);
        w = canvas.clientWidth;
        h = canvas.clientHeight;
        canvas.width = Math.round(w * k);
        canvas.height = Math.round(h * k);
        draw = build(w, h);
    };
    const frame = (now) => {
        // a long gap (tab hidden, slow first frame) pauses the scene instead of skipping it
        if (last !== null) t += clamp((now - last) / 1000, 0, 0.05);
        last = now;
        paint();
        if (t >= dur) return finish();
        raf = requestAnimationFrame(frame);
    };
    const paint = () => {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(k, 0, 0, k, 0, 0);
        if (t < dur) draw(ctx, t);
    };
    const finish = () => {
        stop();
        onDone?.();
    };
    const stop = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener('resize', fit);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    fit();
    window.addEventListener('resize', fit);
    raf = requestAnimationFrame(frame);
    return {
        stop,
        seek: (s) => {
            cancelAnimationFrame(raf);
            t = s;
            paint();
        }
    };
}
