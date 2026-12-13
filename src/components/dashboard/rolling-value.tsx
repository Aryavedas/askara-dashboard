"use client";

import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

export function RollingValue({ value, digits, unit, emptyMessage = "Menunggu data" }: { value: number | undefined; digits: number; unit?: string; emptyMessage?: string }) {
  const [snapshot, setSnapshot] = useState({ value: value, previous: value, rolling: false });
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setSnapshot(previous => previous.value === value ? previous : { value: value, previous: previous.value, rolling: previous.value !== undefined && value !== undefined && previous.value.toFixed(digits) !== value.toFixed(digits) });
    });
    return () => cancelAnimationFrame(frame);
  }, [value, digits]);
  useEffect(() => {
    if (!snapshot.rolling) return;
    const timeout = setTimeout(() => setSnapshot(previous => ({ ...previous, rolling: false })), 750);
    return () => clearTimeout(timeout);
  }, [snapshot.value, snapshot.rolling]);
  const delta = snapshot.value !== undefined && snapshot.previous !== undefined ? Number((snapshot.value - snapshot.previous).toFixed(digits)) : 0;
  const rising = delta > 0;
  const changed = delta !== 0;
  const animateStrip = useCallback((element: HTMLSpanElement | null) => {
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = element.animate(
      [{ transform: rising ? "translateY(0px)" : "translateY(-36px)" },
       { transform: rising ? "translateY(-36px)" : "translateY(0px)" }],
      { duration: 650, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" },
    );
    return () => animation.cancel();
  }, [rising]);
  const format = (number: number | undefined) => number === undefined ? "—" : number.toFixed(digits);
  const currentText = format(snapshot.value);
  const previousText = format(snapshot.previous);
  const width = snapshot.rolling ? Math.max(currentText.length, previousText.length) : currentText.length;
  const characters = currentText.padStart(width, " ").split("");
  const previousCharacters = previousText.padStart(width, " ");
  const DirectionIcon = changed ? rising ? ArrowUp : ArrowDown : Minus;

  return <>
    <div className="mt-2 min-[720px]:mt-4 flex min-h-9 min-[720px]:min-h-10 items-baseline gap-1.5">
      <strong className="inline-flex h-9 align-bottom text-[22px] min-[720px]:text-[30px] leading-9 font-semibold text-[var(--ink)] tabular-nums">
        <span className="sr-only">{currentText}</span>
        {characters.map((character, index) => {
          const oldCharacter = previousCharacters[index] ?? " ";
          const rollDigit = snapshot.rolling && character !== oldCharacter && (/[0-9]/.test(character) || /[0-9]/.test(oldCharacter));
          return <span key={width - index} aria-hidden="true" className={`relative inline-block h-9 overflow-hidden whitespace-pre ${character === "." ? "w-[0.3em]" : "w-[1ch]"}`}>
            {rollDigit ? <span key={`${oldCharacter}-${character}`} ref={animateStrip} className="absolute inset-x-0 top-0 block will-change-transform motion-reduce:hidden" style={{ transform: rising ? "translateY(0px)" : "translateY(-36px)" }}>
              <span className="flex h-9 items-center justify-center">{rising ? oldCharacter : character}</span>
              <span className="flex h-9 items-center justify-center">{rising ? character : oldCharacter}</span>
            </span> : null}
            <span className={`absolute inset-0 items-center justify-center ${rollDigit ? "hidden motion-reduce:flex" : "flex"}`}>{character}</span>
          </span>;
        })}
      </strong>
      {unit && <span className="text-[10px] min-[720px]:text-xs font-medium text-[var(--muted)]">{unit}</span>}
    </div>
    <span className="mt-1 flex h-4 items-center gap-1 text-[9px] min-[720px]:text-[10px] font-medium text-[var(--muted)]" aria-label={changed ? `${rising ? "Naik" : "Turun"} ${Math.abs(delta)} ${unit ?? "pH"} dari pembacaan sebelumnya` : "Belum ada perubahan"}>
      <DirectionIcon aria-hidden="true" className={`h-3 w-3 ${changed ? "text-[var(--accent)]" : "text-[var(--muted)]"}`} />
      {snapshot.value === undefined ? emptyMessage : changed ? `${rising ? "+" : "−"}${Math.abs(delta).toFixed(digits)} ${unit ?? "pH"}` : "Tetap"}
    </span>
  </>;
}
