import { useCallback, useEffect, useRef, useState } from 'react';
import { isNewYearWindow } from '../lib/newYearWindow';

const SEEN_KEY = 'asterix-new-year-2027';

/* Once per visit, during the New Year window. Adding ?newyear to the address plays it on
   any date, every time, so the team can check it. */
function shouldPlay() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (new URLSearchParams(window.location.search).has('newyear')) return true;
    if (!isNewYearWindow()) return false;
    try {
        return !sessionStorage.getItem(SEEN_KEY);
    } catch {
        return true;
    }
}

function markSeen() {
    try {
        sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
        // Private browsing can refuse storage; the overlay still closes.
    }
}

/**
 * NewYearOverlay
 * A full-screen opening that plays over the landing page and then gets out of the way.
 * A tap, a key press or a scroll skips it.
 */
export default function NewYearOverlay() {
    const [open, setOpen] = useState(shouldPlay);
    const [started, setStarted] = useState(false);
    const canvasRef = useRef(null);

    const close = useCallback(() => {
        markSeen();
        setOpen(false);
    }, []);

    useEffect(() => {
        if (!open) return;
        let cancelled = false;
        let run = null;
        // The digits are drawn in the site's own face, so give it a moment to arrive.
        const font = Promise.race([
            document.fonts.load("800 100px 'Plus Jakarta Sans'", '2027'),
            new Promise((resolve) => setTimeout(resolve, 1500))
        ]).catch(() => {});

        Promise.all([import('../lib/newYearScene'), font])
            .then(([{ play }]) => {
                if (cancelled) return;
                run = play(canvasRef.current, 'stunt', close);
                setStarted(true);
            })
            .catch(close);

        // On a connection too slow to fetch the scene, show the site instead of a blank cover.
        const giveUp = setTimeout(() => !run && close(), 3000);

        window.addEventListener('keydown', close);
        window.addEventListener('wheel', close, { passive: true });
        return () => {
            cancelled = true;
            clearTimeout(giveUp);
            run?.stop();
            window.removeEventListener('keydown', close);
            window.removeEventListener('wheel', close);
        };
    }, [open, close]);

    if (!open) return null;

    return (
        <button
            type="button"
            aria-label="Happy New Year 2027. Skip animation"
            onClick={close}
            /* Covered in the scene's opening colour until its first frame, so the page does not flash. */
            className={`fixed inset-0 z-[9999] block h-full w-full cursor-pointer touch-none ${started ? '' : 'bg-[#ffd230]'}`}
        >
            <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
            <span className="absolute right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] border-2 border-slate-900 bg-white px-3 py-1.5 text-sm font-bold text-slate-900">
                Skip
            </span>
        </button>
    );
}
