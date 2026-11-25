import { SUITS } from "./deck.mjs";
import { paint } from "../palette";

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** When the first chips reach the balance, in seconds. The balance counts up from then. */
export const ARRIVES = 1.2;

const START = 0.3; // let the last card land first
const BURST = 0.55;
const FLY = 0.5;
const between = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * A win, sized by how many bets it paid: a shockwave and a burst of suits,
 * while chips jump out and fly to the balance. Ten bets or more also rains.
 */
export function celebrate(from: Element, ratio: number) {
    const balance = document.querySelector("[data-balance]");
    if (calm() || !balance) return;

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:60";
    const [w, h, dpr] = [innerWidth, innerHeight, Math.min(devicePixelRatio, 2)];
    [canvas.width, canvas.height] = [w * dpr, h * dpr];
    const ctx = canvas.getContext("2d")!;
    document.body.append(canvas);

    const center = (el: Element) => {
        const r = el.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };
    const o = center(from);
    const to = center(balance);
    const jackpot = ratio >= 10;
    const color = () => paint(Math.floor(Math.random() * 15));

    const chips = Array.from({ length: Math.min(36, Math.round(10 + ratio * 6)) }, (_, i) => {
        const angle = between(0, Math.PI * 2);
        const far = between(50, 130 + Math.min(ratio, 10) * 8);
        return { delay: i * 0.02, x: o.x + Math.cos(angle) * far, y: o.y + Math.sin(angle) * far * 0.8, spin: between(6, 14), color: color() };
    });
    const suit = (extra: object) => ({ delay: 0, x: o.x, y: o.y, vx: 0, vy: 0, size: between(12, 24), spin: between(-7, 7), glyph: SUITS[Math.floor(Math.random() * 4)] + "︎", color: color(), ...extra });
    const suits = Array.from({ length: Math.min(160, Math.round(36 + ratio * 24)) }, () => {
        const angle = between(0, Math.PI * 2);
        const speed = between(150, 700 + Math.min(ratio, 10) * 60);
        return suit({ vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 250 });
    });
    if (jackpot)
        for (let i = 0; i < 200; i++) suits.push(suit({ delay: between(0.2, 2), x: between(0, w), y: -30, vx: between(-60, 60), vy: between(0, 200) }));

    const end = jackpot ? 5 : 3;
    const rings = jackpot ? 3 : ratio > 1 ? 2 : 1;

    const drawRing = (t: number) => {
        if (t <= 0 || t >= 0.8) return;
        const k = 1 - (1 - t / 0.8) ** 3;
        ctx.globalAlpha = 1 - t / 0.8;
        ctx.lineWidth = 10 * (1 - k) + 1;
        const g = ctx.createConicGradient(t * 3, o.x, o.y);
        for (let i = 0; i <= 15; i++) g.addColorStop(i / 15, paint((i % 15) as number));
        ctx.strokeStyle = g;
        ctx.beginPath();
        ctx.arc(o.x, o.y, 30 + k * 260, 0, Math.PI * 2);
        ctx.stroke();
    };

    const drawSuit = (p: (typeof suits)[number], t: number) => {
        if (t <= 0) return;
        const drag = (1 - Math.exp(-2.5 * t)) / 2.5;
        const [x, y] = [p.x + p.vx * drag, p.y + p.vy * drag + 190 * t * t];
        if (y > h + 40) return;
        ctx.globalAlpha = Math.max(0, Math.min(1, (2.6 - t) * 1.5));
        ctx.translate(x, y);
        ctx.rotate(p.spin * t);
        ctx.scale(Math.cos(p.spin * t * 1.3), 1);
        ctx.fillStyle = p.color;
        ctx.font = `${p.size}px sans-serif`;
        ctx.fillText(p.glyph, 0, 0);
    };

    const drawChip = (p: (typeof chips)[number], t: number) => {
        if (t <= 0 || t >= BURST + FLY) return;
        const out = 1 - (1 - Math.min(1, t / BURST)) ** 3;
        const fly = Math.max(0, (t - BURST) / FLY) ** 3;
        const x = o.x + (p.x - o.x) * out;
        const y = o.y + (p.y - o.y) * out;
        ctx.globalAlpha = 1;
        // A little sideways arc on the way to the balance.
        ctx.translate(x + (to.x - x) * fly + Math.sin(fly * Math.PI) * 40, y + (to.y - y) * fly);
        ctx.rotate(t * 2);
        ctx.scale((1 - fly * 0.5) * Math.cos(p.spin * t * (1 - fly * 0.5)), 1 - fly * 0.5);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 4;
        ctx.setLineDash([5.6, 5.6]);
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
    };

    balance.animate([{ transform: "scale(1)" }, { transform: "scale(1.2)" }, { transform: "scale(1)" }], {
        delay: ARRIVES * 1000,
        duration: 140,
        iterations: Math.ceil((chips.length * 20) / 140) + 1,
    });

    const t0 = performance.now();
    const frame = (now: number) => {
        const t = (now - t0) / 1000 - START;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (let i = 0; i < rings; i++) drawRing(t - i * 0.18);
        for (const s of suits) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            drawSuit(s, t - s.delay);
        }
        for (const c of chips) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            drawChip(c, t - c.delay);
        }
        if (t < end) requestAnimationFrame(frame);
        else canvas.remove();
    };
    requestAnimationFrame(frame);
}
