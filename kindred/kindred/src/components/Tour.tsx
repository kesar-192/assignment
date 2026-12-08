"use client";
import { useEffect, useState } from "react";

export interface TourStep { title: string; body: string; target?: string }

/**
 * "Start walkthrough" button + first-visit "Start introduction" modal. Steps highlight elements marked
 * with data-tour="<target>". Completion is remembered per browser (localStorage; failures are ignored).
 */
export default function Tour({ id, intro, steps }: { id: string; intro: { title: string; body: string }; steps: TourStep[] }) {
  const [mode, setMode] = useState<"closed" | "intro" | "tour">("closed");
  const [i, setI] = useState(0);
  const key = `kindred-tour-${id}`;

  useEffect(() => { try { if (!localStorage.getItem(key)) setMode("intro"); } catch { /* storage blocked */ } }, [key]);

  const finish = () => { try { localStorage.setItem(key, "1"); } catch { /* ignore */ } setMode("closed"); };

  useEffect(() => {
    if (mode !== "tour") return;
    const el = steps[i]?.target ? document.querySelector<HTMLElement>(`[data-tour="${steps[i].target}"]`) : null;
    el?.classList.add("tour-highlight");
    el?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    return () => el?.classList.remove("tour-highlight");
  }, [mode, i, steps]);

  useEffect(() => {
    if (mode === "closed") return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && finish();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const s = steps[i];
  return (
    <>
      <button className="btn-ghost btn-sm" onClick={() => { setI(0); setMode("tour"); }}>Start walkthrough</button>

      {mode === "intro" && (
        <div className="anim-fade fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby={`${id}-t`} className="card anim-pop w-full max-w-md space-y-4 p-7 shadow-pop">
            <h2 id={`${id}-t`} className="text-3xl">{intro.title}</h2>
            <p className="text-ink/75">{intro.body}</p>
            <div className="flex flex-wrap justify-end gap-2">
              <button className="btn-ghost" onClick={finish}>Skip for now</button>
              <button autoFocus className="btn-primary" onClick={() => { setI(0); setMode("tour"); }}>Start introduction</button>
            </div>
          </div>
        </div>
      )}

      {mode === "tour" && s && (
        <div role="dialog" aria-label="Walkthrough" className="fixed inset-x-4 bottom-4 z-50 sm:inset-x-auto sm:right-6 sm:w-96">
          <div className="card anim-sheet space-y-3 border-royal p-5 shadow-pop">
            <p className="text-xs font-medium text-royal">Step {i + 1} of {steps.length}</p>
            <h3 className="text-2xl">{s.title}</h3>
            <p className="text-sm text-ink/80">{s.body}</p>
            <div className="flex items-center justify-between gap-2 pt-1">
              <button className="text-sm text-ink/60 hover:underline" onClick={finish}>Close</button>
              <div className="flex gap-2">
                <button className="btn-ghost btn-sm" disabled={i === 0} onClick={() => setI(i - 1)}>Back</button>
                {i < steps.length - 1 ? <button autoFocus className="btn-primary btn-sm" onClick={() => setI(i + 1)}>Next</button> : <button autoFocus className="btn-primary btn-sm" onClick={finish}>Done</button>}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
