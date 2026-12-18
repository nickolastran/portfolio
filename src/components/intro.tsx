"use client";

import { JetBrains_Mono } from "next/font/google";
import { useEffect, useRef, useState } from "react";

const mono = JetBrains_Mono({ subsets: ["latin"], display: "swap" });

type Step = {
    cmd: string;
    out?: string[]; // dim lines printed after Enter
    cd?: string; // new prompt path
    progress?: number; // ms for an ASCII bar to fill to 100%
    ok?: string; // printed after everything else, with a green ✓
    reveal?: boolean; // Enter opens the portfolio
};

/** The whole intro. Edit freely; times are in ms. */
const INTRO = {
    user: "nick",
    host: "portfolio",
    path: "~", // the tab title follows the path: "nick@portfolio: ~"
    oncePerSession: false, // true: show only on a tab's first visit
    typing: { min: 40, max: 95, space: 50, think: 420, enter: 260 },
    reveal: { duration: 1100, skip: 700 },
    script: [
        { cmd: "who_am_i", out: ["nick — developer & designer"] },
        { cmd: "cd ~/portfolio", cd: "~/portfolio" },
        { cmd: "npm run build", out: ["> compiling components…"], progress: 1100, ok: "build complete in 1.42s" },
        { cmd: "open ./portfolio", reveal: true },
    ] as Step[],
};

const SEEN = "intro-seen";
const BAR = 24;

type Line =
    | { kind: "cmd"; path: string; text: string }
    | { kind: "out" | "ok"; text: string }
    | { kind: "bar"; pct: number };

// Wraps the site. While the intro plays the site sits fixed on top of the
// terminal, clipped to nothing; `open` grows that clip into a circle from the
// cursor. Styles: "Terminal intro" in globals.css, which also hides the intro
// before any JS runs for reduced motion, no JS, or an already-seen session.
// No fade-up of its own: the cards' own whileInView entrances fire as the
// circle uncovers them, and a second animation made them fade in twice.
export default function Intro({ children }: { children: React.ReactNode }) {
    const [done, setDone] = useState(false);
    const [opening, setOpening] = useState(false);
    const [lines, setLines] = useState<Line[]>([]);
    const [path, setPath] = useState(INTRO.path);
    const [typed, setTyped] = useState("");
    const [typing, setTyping] = useState(false);
    const site = useRef<HTMLDivElement>(null);
    const cursor = useRef<HTMLSpanElement>(null);
    const skip = useRef<() => void>(() => {});

    useEffect(() => {
        const el = site.current;
        if (!el) return;
        const timers = new Set<number>();
        let anim: Animation | undefined;
        let revealing = false;

        // A cleared timer never resolves, which simply stops the script.
        const sleep = (ms: number) =>
            new Promise<void>((resolve) => {
                const t = window.setTimeout(() => (timers.delete(t), resolve()), ms);
                timers.add(t);
            });
        const stopTimers = () => (timers.forEach(clearTimeout), timers.clear());

        const finish = () => {
            el.style.clipPath = "none"; // holds until React drops the class
            anim?.cancel();
            document.body.classList.add("revealed");
            setDone(true);
        };

        const reveal = (duration: number) => {
            if (revealing) return;
            revealing = true;
            stopTimers();
            setOpening(true);
            const c = cursor.current?.getBoundingClientRect();
            const x = c ? c.left + c.width / 2 : innerWidth / 2;
            const y = c ? c.top + c.height / 2 : innerHeight / 2;
            const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
            const at = `at ${x}px ${y}px`;
            anim = el.animate(
                [
                    { clipPath: `circle(0px ${at})` },
                    { clipPath: `circle(14px ${at})`, offset: 0.12 },
                    { clipPath: `circle(${r}px ${at})` },
                ],
                { duration, easing: "cubic-bezier(.76,0,.24,1)", fill: "forwards" },
            );
            anim.onfinish = finish;
        };
        skip.current = () => reveal(INTRO.reveal.skip);

        let seen = false;
        if (INTRO.oncePerSession) {
            try {
                seen = sessionStorage.getItem(SEEN) === "1";
                sessionStorage.setItem(SEEN, "1");
            } catch {
                // storage blocked: just play it
            }
        }
        if (seen || matchMedia("(prefers-reduced-motion: reduce)").matches) {
            finish();
            return;
        }

        const { min, max, space, think, enter } = INTRO.typing;
        const print = (line: Line) => setLines((l) => [...l, line]);
        const run = async () => {
            let cwd = INTRO.path;
            await sleep(450); // let the window settle in
            for (const step of INTRO.script) {
                await sleep(think);
                setTyping(true);
                for (let i = 1; i <= step.cmd.length; i++) {
                    await sleep(min + Math.random() * (max - min) + (step.cmd[i - 1] === " " ? space : 0));
                    setTyped(step.cmd.slice(0, i));
                }
                setTyping(false);
                await sleep(enter);
                if (step.reveal) return reveal(INTRO.reveal.duration);

                print({ kind: "cmd", path: cwd, text: step.cmd });
                setTyped("");
                if (step.cd) setPath((cwd = step.cd));
                for (const text of step.out ?? []) {
                    await sleep(140);
                    print({ kind: "out", text });
                }
                if (step.progress) {
                    let pct = 0;
                    print({ kind: "bar", pct });
                    while (pct < 100) {
                        await sleep(step.progress * 0.09); // ~11 uneven steps
                        pct = Math.min(100, pct + 4 + Math.round(Math.random() * 10));
                        const now = pct;
                        setLines((l) => [...l.slice(0, -1), { kind: "bar", pct: now }]);
                    }
                }
                if (step.ok) {
                    await sleep(180);
                    print({ kind: "ok", text: step.ok });
                }
            }
        };
        run();

        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Enter" || e.key === "Escape") skip.current();
        };
        addEventListener("keydown", onKey);
        return () => {
            removeEventListener("keydown", onKey);
            stopTimers();
            anim?.cancel();
        };
    }, []);

    // Once the site is in place, drop the inline clip finish() left on it.
    useEffect(() => {
        if (done) site.current?.style.removeProperty("clip-path");
    }, [done]);

    return (
        <>
            {INTRO.oncePerSession && (
                <script
                    dangerouslySetInnerHTML={{
                        __html: `try{if(sessionStorage.getItem("${SEEN}")==="1")document.documentElement.dataset.intro="seen"}catch(e){}`,
                    }}
                />
            )}
            <noscript>
                <style>{".term-loader,.term-skip{display:none}.term-site{position:static;clip-path:none}html{overflow:auto!important}"}</style>
            </noscript>

            {!done && (
                <div className={`term-loader ${mono.className}`} aria-hidden>
                    <div className="term-window">
                        <div className="term-bar">
                            <div className="term-tab">
                                <span className="term-tab-icon">&gt;_</span>
                                <span className="term-tab-title">
                                    {INTRO.user}@{INTRO.host}: {path}
                                </span>
                                <Glyph d="M2 2l6 6M8 2L2 8" size={8} />
                            </div>
                            <span className="term-new">+</span>
                            <span className="term-new term-menu">
                                <Glyph d="M1 3l4 4 4-4" />
                            </span>
                            <div className="term-controls">
                                <Glyph d="M0 5h10" />
                                <Glyph d="M.5.5h9v9h-9z" />
                                <Glyph d="M0 0l10 10M10 0L0 10" />
                            </div>
                        </div>
                        <div className="term-body">
                            {lines.map((line, i) => (
                                <div key={i}>{renderLine(line)}</div>
                            ))}
                            <div>
                                <Prompt path={path} />
                                {typed}
                                <span ref={cursor} className="term-cursor" data-typing={typing} />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div ref={site} className={done ? undefined : "term-site"}>
                {children}
            </div>

            {!done && !opening && (
                <button type="button" className={`term-skip ${mono.className}`} onClick={() => skip.current()} aria-label="Skip intro">
                    skip ↵
                </button>
            )}
        </>
    );
}

// Thin line icons for the Windows-style title bar.
function Glyph({ d, size = 10 }: { d: string; size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth={1}>
            <path d={d} />
        </svg>
    );
}

function Prompt({ path }: { path: string }) {
    return (
        <>
            <span className="term-user">
                {INTRO.user}@{INTRO.host}
            </span>
            :<span className="term-path">{path}</span>${" "}
        </>
    );
}

function renderLine(line: Line) {
    switch (line.kind) {
        case "cmd":
            return (
                <>
                    <Prompt path={line.path} />
                    {line.text}
                </>
            );
        case "out":
            return <span className="term-dim">{line.text}</span>;
        case "ok":
            return (
                <>
                    <span className="term-ok">✓</span> {line.text}
                </>
            );
        case "bar": {
            const filled = Math.round((line.pct / 100) * BAR);
            return (
                <span className="term-dim">
                    [<span className="term-accent">{"█".repeat(filled)}</span>
                    {"░".repeat(BAR - filled)}] {line.pct}%
                </span>
            );
        }
    }
}
