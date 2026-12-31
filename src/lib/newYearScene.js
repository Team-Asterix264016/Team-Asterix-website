/* The New Year 2027 opening: the team's buggy bounces across 2026, knocks the 6 away for a
   7, the jolt turns AIR 13 into AIR 1, and the buggy drives the screen open onto the site.
   The scene is a pure function of time: stunt(w, h) returns draw(ctx, t), so any moment can
   be drawn on its own. After DURATION seconds the canvas is fully clear. */

const INK = '#0f172a';
const SANS = "'Plus Jakarta Sans', system-ui, sans-serif";
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, u) => a + (b - a) * u;
const outCubic = (u) => 1 - (1 - u) ** 3;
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

const HOLD = 0.6; // time to read "2026, AIR 13" before the buggy arrives
const LAND = 2.62; // the 7 first touches the ground
const SHIFT = 3.0; // AIR 13 becomes AIR 1
const EXIT = 5.4;
const EXIT_END = 6.6;
const DURATION = HOLD + EXIT_END;

function stunt(w, h) {
    const r = rng(21);
    const tall = h > w;
    const fs = Math.min(w * 0.375, h * (tall ? 0.3 : 0.38));
    const adv = fs * 0.6;
    const base = tall ? h * 0.5 : h * 0.64;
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
    const digit = (ctx, ch, x, y, rot, sy = 1, fill = '#fff', size = fs) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.scale(1 + (1 - sy) * 0.5, sy);
        ctx.font = `800 ${size}px ${SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.lineJoin = 'round';
        const o = size * 0.045;
        ctx.fillStyle = ctx.strokeStyle = INK;
        ctx.lineWidth = size * 0.055;
        ctx.strokeText(ch, o, o);
        ctx.fillText(ch, o, o);
        ctx.strokeText(ch, 0, 0);
        ctx.fillStyle = fill;
        ctx.fillText(ch, 0, 0);
        ctx.restore();
    };
    // The rank line. Letter centres are measured once so the 3 can leave on its own.
    const rs = tall ? fs * 0.62 : fs * 0.42;
    const rankY = base + rs * (tall ? 1.2 : 1.02);
    const meter = document.createElement('canvas').getContext('2d');
    meter.font = `800 ${rs}px ${SANS}`;
    const wide = (str) => meter.measureText(str).width + str.length * rs * 0.04;
    const centre = (str, i) => wide(str.slice(0, i)) + wide(str[i]) / 2 - wide(str) / 2;
    const rank = (ctx, t) => {
        const jolt = t > LAND ? Math.exp(-(t - LAND) * 7) * Math.sin((t - LAND) * 38) * rs * 0.1 : 0;
        const u = inOut(span(t, SHIFT - 0.15, SHIFT + 0.2));
        const x = (i) => w / 2 + lerp(centre('AIR 13', i), centre('AIR 1', i), u);
        const y = rankY + jolt;
        for (let i = 0; i < 3; i++) digit(ctx, 'AIR'[i], x(i), y, 0, 1, '#fff', rs);
        const k = t - (SHIFT - 0.2);
        if (k < 0) digit(ctx, '3', w / 2 + centre('AIR 13', 5), y, jolt * 0.02, 1, '#fff', rs);
        else if (k < 1.2)
            digit(
                ctx,
                '3',
                w / 2 + centre('AIR 13', 5) + k * rs * 1.6,
                y - k * rs * 3.4 + k * k * rs * 8,
                k * 6,
                1,
                '#fff',
                rs
            );
        const won = t - SHIFT;
        const pop = won > 0 ? 1 + 0.45 * Math.exp(-won * 5) : 1;
        digit(ctx, '1', x(4), y + (pop - 1) * rs * 0.36, 0, 1, won > 0 ? '#00a6f4' : '#fff', rs * pop);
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
    return (ctx, clock) => {
        const t = clock - HOLD;
        const big = clamp(Math.max(w / 330, h / 520), 1.5, 3);
        const wipe = lerp(-90 * big, w + 110 * big, span(t, EXIT, EXIT_END) ** 1.35);
        const edge = Math.max(0, wipe - 20 * big);
        ctx.save();
        if (t > EXIT) {
            ctx.beginPath();
            ctx.rect(edge, 0, w, h);
            ctx.clip();
        }
        const shake = [HIT[3], LAND].reduce(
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
            dust(ctx, left + adv * 3, base, t - LAND, fs * 0.4, 18, 0);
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
        rank(ctx, t);
        const ca = t - SHIFT;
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
        const c = span(t, SHIFT + 0.45, SHIFT + 0.8);
        if (c > 0) {
            const cs = clamp(Math.min(w, h) * (tall ? 0.068 : 0.05), 20, 40);
            const bw = cs * 9.4;
            const y = rankY + (tall ? rs * 0.85 : Math.min(rs * 0.6, (h - rankY) * 0.55));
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
        if (t > EXIT && t < EXIT_END) {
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

export function play(canvas, onDone) {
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
        draw = stunt(w, h);
    };
    const frame = (now) => {
        // a long gap (tab hidden, slow first frame) pauses the scene instead of skipping it
        if (last !== null) t += clamp((now - last) / 1000, 0, 0.05);
        last = now;
        paint();
        if (t >= DURATION) return finish();
        raf = requestAnimationFrame(frame);
    };
    const paint = () => {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(k, 0, 0, k, 0, 0);
        if (t < DURATION) draw(ctx, t);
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
