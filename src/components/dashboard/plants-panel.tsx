"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Check, ChevronDown, ImagePlus, LoaderCircle, MoreVertical, Pencil, Plus, Trash2, X } from "lucide-react";
import { activePlant, DEFAULT_PROFILE, MAX_PROFILES, parsePlantProfile, type PlantProfile } from "@/lib/plant-settings";
import type { CommandSettings, DeviceState, Output } from "@/lib/mqtt-protocol";

const inputClass = "mt-1.5 block min-h-11 w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 text-base text-[var(--ink)] placeholder:text-xs sm:text-sm";

function NumberField({ label, value, onChange, min, max, step = "any" }: { label: string; value: number; onChange: (value: number) => void; min: number; max: number; step?: number | "any" }) {
  return <label className="block min-w-0 text-[11px] font-medium text-[var(--muted)] sm:text-xs">{label}<input required type="number" inputMode="decimal" min={min} max={max} step={step} value={Number.isFinite(value) ? value : ""} onChange={event => onChange(event.target.value === "" ? NaN : Number(event.target.value))} className={inputClass} /></label>;
}

type Props = { operatorCode: string; onRequestAccess: () => void; deviceState: DeviceState | null; controlsConnected: boolean; pendingOutput: string | null; controlMessage: string; sendCommand: (output: Output, code: string, settings?: CommandSettings) => void };

function PlantVisual({ profile }: { profile: PlantProfile }) {
  return <><svg aria-hidden="true" viewBox="0 0 240 180" preserveAspectRatio="xMidYMid slice" className="h-full w-full"><path fill="#E8F1E5" d="M0 0h240v180H0z" /><ellipse cx="120" cy="151" rx="69" ry="8" fill="#C5DABD" /><path d="M76 124h88l-9 30H85z" fill="#628B66" /><path d="M120 128V55m0 50L86 78m34 12 35-36" fill="none" stroke="#437447" strokeWidth="6" strokeLinecap="round" /><path d="M119 88C93 82 75 61 84 45c28 2 40 22 35 43" fill="#8CBA62" /><path d="M121 104c31 0 57-20 54-45-27 1-53 20-54 45" fill="#6A9E50" /><path d="M119 66c-16-15-15-38 1-50 19 16 18 35-1 50" fill="#A1C66E" /></svg>{profile.imageUrl && <Image fill unoptimized sizes="(max-width: 640px) 45vw, 320px" src={profile.imageUrl} alt={profile.name || "Gambar tanaman"} className="absolute inset-0 h-full w-full object-cover" loading="lazy" onError={event => { event.currentTarget.style.display = "none"; }} />}</>;
}

export function PlantsPanel(props: Props) {
  const state = props.deviceState?.plants;
  const current = activePlant(state);
  const profiles = state?.profiles ?? [DEFAULT_PROFILE, { ...DEFAULT_PROFILE, id: "selada", name: "Selada", phMin: 6, phMax: 7, tdsMin: 600, tdsMax: 900 }];
  const [selected, setSelected] = useState<{ profile: PlantProfile; selectOnly: boolean } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [checked, setChecked] = useState<string[]>([]);
  const [requestedIds, setRequestedIds] = useState<string[]>([]);
  const menuRef = useRef<HTMLDetailsElement>(null);
  const confirmed = requestedIds.length > 0 && Boolean(state) && requestedIds.every(id => !profiles.some(p => p.id === id));
  const deleteMode = deleting && !confirmed;
  const removable = profiles.filter(p => p.id !== state?.activeId);
  const selectedIds = removable.filter(p => checked.includes(p.id)).map(p => p.id);
  const busy = Boolean(props.pendingOutput);
  function toggle(id: string) { setChecked(previous => previous.includes(id) ? previous.filter(value => value !== id) : [...previous, id]); }
  function deleteAction() {
    if (menuRef.current) menuRef.current.open = false;
    if (!deleteMode) { setDeleting(true); setChecked([]); setRequestedIds([]); return; }
    if (!selectedIds.length || busy || !state || !props.controlsConnected || props.deviceState?.calibrationActive) return;
    if (!props.operatorCode) { props.onRequestAccess(); return; }
    setRequestedIds(selectedIds);
    props.sendCommand("profiles-delete", props.operatorCode, { revision: state.revision, ids: selectedIds });
  }
  return <>
    <div className="mb-2 flex min-h-11 items-center justify-between gap-2">
      {deleteMode ? <label className="flex min-h-11 items-center gap-2 text-xs text-[var(--ink)]"><input type="checkbox" aria-label="Pilih semua tanaman" disabled={busy || !state || !removable.length} checked={removable.length > 0 && selectedIds.length === removable.length} onChange={event => setChecked(event.target.checked ? removable.map(p => p.id) : [])} className="h-5 w-5 accent-[var(--accent)]" />Pilih semua <span className="text-[var(--muted)]">({selectedIds.length})</span></label> : <span className="text-xs text-[var(--muted)]">{state ? `${profiles.length} tanaman` : "Menunggu data tanaman"}</span>}
      <div className="flex items-center gap-1">
        {deleteMode && <button type="button" disabled={busy} onClick={() => { setDeleting(false); setChecked([]); setRequestedIds([]); }} className="min-h-11 rounded-md px-3 text-xs text-[var(--muted)]">Batal</button>}
        <details ref={menuRef} className="relative"><summary aria-label="Menu tanaman" className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-md text-[var(--accent)] hover:bg-[var(--surface-soft)] [&::-webkit-details-marker]:hidden"><MoreVertical aria-hidden="true" className="h-5 w-5" /></summary>
          <div className="absolute right-0 z-30 min-w-44 rounded-md border border-[var(--line)] bg-[var(--surface)] p-1 shadow-lg"><button type="button" disabled={!state || busy || (deleteMode && (!selectedIds.length || !props.controlsConnected || props.deviceState?.calibrationActive))} onClick={deleteAction} className="flex min-h-11 w-full items-center gap-2 rounded-md px-3 text-left text-xs text-[var(--ink)] hover:bg-[var(--surface-soft)] disabled:opacity-40"><Trash2 aria-hidden="true" className="h-4 w-4" />{deleteMode ? `Hapus ${selectedIds.length} tanaman` : "Hapus tanaman"}</button></div>
        </details>
      </div>
    </div>
    {deleteMode && <p role="status" className="mb-3 text-xs text-[var(--muted)]">{!props.controlsConnected ? "Tunggu ESP32 terhubung untuk menghapus tanaman." : props.deviceState?.calibrationActive ? "Selesaikan kalibrasi dahulu." : !removable.length ? "Tidak ada tanaman yang bisa dihapus. Aktifkan tanaman lain terlebih dahulu." : "Pilih kartu, lalu tekan Hapus di menu. Tanaman yang sedang digunakan terkunci."}</p>}
    {requestedIds.length > 0 && <p role="status" className="mb-3 text-xs text-[var(--muted)]">{confirmed ? "Tanaman berhasil dihapus dari ESP32." : props.controlMessage || "Menunggu konfirmasi ESP32…"}</p>}
    <dl className="mb-3 flex min-h-11 items-center justify-between gap-3 rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 text-xs"><dt className="text-[var(--muted)]">{current && !props.controlsConnected ? "Terakhir digunakan" : "Tanaman aktif"}</dt><dd className="flex min-w-0 items-center gap-1.5 font-medium text-[var(--accent)]">{current && <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />}<span className="truncate">{current?.name ?? (state ? "Belum dipilih" : "Perbarui ESP32")}</span></dd></dl>
    <section aria-label="Daftar tanaman" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {profiles.map(profile => {
        const isActive = state?.activeId === profile.id;
        return <article key={profile.id} className={`relative min-w-0 overflow-hidden rounded-md border bg-[var(--surface)] ${deleteMode && selectedIds.includes(profile.id) ? "ring-2 ring-[var(--accent)]" : ""} ${isActive ? "border-[var(--accent)]" : "border-[var(--line)]"}`}>
          {deleteMode && <label className={`absolute inset-0 z-10 rounded-md ${isActive ? "cursor-not-allowed bg-[var(--surface)]/30" : "cursor-pointer"} ${selectedIds.includes(profile.id) ? "bg-[var(--accent)]/10" : ""}`}><span className="sr-only">Pilih {profile.name}</span><input type="checkbox" checked={selectedIds.includes(profile.id)} disabled={busy || isActive} onChange={() => toggle(profile.id)} className="absolute right-2 top-2 h-5 w-5 accent-[var(--accent)]" /></label>}
          <button disabled={deleteMode} type="button" aria-label={`Edit ${profile.name}`} aria-haspopup="dialog" onClick={() => setSelected({ profile, selectOnly: false })} className="group block w-full text-left focus-visible:outline-2 focus-visible:outline-[var(--accent)]">
            <div className="flex items-center gap-2.5 p-3 pb-2"><div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-[var(--positive-bg)]"><PlantVisual profile={profile} /></div><h2 className="min-w-0 flex-1 break-words text-xs font-semibold leading-snug text-[var(--ink)]">{profile.name}</h2>{!deleteMode && <Pencil aria-hidden="true" className="h-3 w-3 shrink-0 text-[var(--muted)]" />}</div>
            <dl className="space-y-1 px-3 pb-3 text-[10px]"><div className="flex justify-between gap-2"><dt className="text-[var(--muted)]">pH</dt><dd className="font-medium tabular-nums text-[var(--ink)]">{profile.phMin}–{profile.phMax}</dd></div><div className="flex flex-wrap justify-between gap-x-2"><dt className="text-[var(--muted)]">TDS</dt><dd className="font-medium tabular-nums text-[var(--ink)]">{profile.tdsMin.toLocaleString("id-ID")}–{profile.tdsMax.toLocaleString("id-ID")} <span className="text-[9px] font-normal text-[var(--muted)]">ppm</span></dd></div><div className="flex justify-between gap-2"><dt className="text-[var(--muted)]">Suhu</dt><dd className="font-medium tabular-nums text-[var(--ink)]">{profile.tempMin.toLocaleString("id-ID")}–{profile.tempMax.toLocaleString("id-ID")} °C</dd></div></dl>
          </button>
          <div className="flex justify-end border-t border-[var(--line)] px-2 py-1"><button type="button" aria-label={isActive ? `${profile.name} ${props.controlsConnected ? "sedang digunakan" : "terakhir digunakan"}` : `Gunakan ${profile.name}`} aria-haspopup={isActive ? undefined : "dialog"} disabled={deleteMode || isActive || Boolean(props.pendingOutput)} onClick={() => setSelected({ profile, selectOnly: true })} className={`inline-flex min-h-8 items-center justify-center gap-1.5 rounded-md px-2 text-[10px] font-medium disabled:cursor-default ${isActive ? "text-[var(--accent)]" : "text-[var(--accent)] hover:bg-[var(--surface-soft)] disabled:opacity-40"}`}>{isActive && <Check aria-hidden="true" className="h-3.5 w-3.5" />}{isActive ? props.controlsConnected ? "Sedang digunakan" : "Terakhir digunakan" : "Gunakan →"}</button></div>
        </article>;
      })}
      <button type="button" aria-haspopup="dialog" disabled={deleteMode || profiles.length >= MAX_PROFILES} onClick={() => setSelected({ profile: { ...DEFAULT_PROFILE, id: crypto.randomUUID().slice(0, 8), name: "" }, selectOnly: false })} className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-md border border-dashed border-[var(--line)] text-xs font-medium text-[var(--accent)] transition-colors hover:border-[var(--accent)] disabled:opacity-40"><Plus aria-hidden="true" className="h-5 w-5" />Tambah tanaman</button>
    </section>
    {selected && <PlantSettingsDialog key={`${selected.profile.id}-${selected.selectOnly}`} {...props} initialProfile={selected.profile} selectionOnly={selected.selectOnly} onClose={() => setSelected(null)} />}
  </>;
}

function PlantSettingsDialog({ deviceState, controlsConnected, pendingOutput, controlMessage, sendCommand, operatorCode: code, onRequestAccess, initialProfile, selectionOnly = false, onClose }: Props & { initialProfile: PlantProfile; selectionOnly?: boolean; onClose: () => void }) {
  const state = deviceState?.plants;
  const current = activePlant(state);
  const [editing, setEditing] = useState<{ profile: PlantProfile; revision: number } | null>({ profile: initialProfile, revision: state?.revision ?? 1 });
  const dialogRef = useRef<HTMLDialogElement>(null);
  const uploadAbort = useRef<AbortController | null>(null);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [uploading, setUploading] = useState(false);
  useEffect(() => {
    const dialog = dialogRef.current;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    dialog?.showModal(); document.body.style.overflow = "hidden";
    return () => { uploadAbort.current?.abort(); dialog?.close(); document.body.style.overflow = overflow; trigger?.focus({ preventScroll: true }); };
  }, []);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const [requested, setRequested] = useState(false);
  const [error, setError] = useState("");
  const draft = editing?.profile ?? current ?? DEFAULT_PROFILE;
  const same = current && JSON.stringify(draft) === JSON.stringify(current);
  const conflict = Boolean(editing && state && editing.revision !== state.revision && !same);
  function update(patch: Partial<PlantProfile>) {
    setError(""); setRequested(false);
    setEditing({ profile: { ...draft, ...patch }, revision: same ? state?.revision ?? 1 : editing?.revision ?? state?.revision ?? 1 });
  }
  const effectiveDraft = { ...draft, mode: current?.mode ?? "manual", autoPh: current?.autoPh ?? false, autoTds: current?.autoTds ?? false };
  const alreadyActive = selectionOnly && state?.activeId === draft.id;
  const blocked = alreadyActive || uploading || !controlsConnected || !state || Boolean(pendingOutput) || conflict || deviceState?.calibrationActive;

  return <dialog ref={dialogRef} aria-labelledby="plant-dialog-title" onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-lg overflow-hidden rounded-md border border-[var(--line)] bg-[var(--surface)] p-0 text-[var(--ink)] backdrop:bg-black/45">
    <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
    <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--line)] pl-4 pr-2 py-1"><h2 id="plant-dialog-title" className="min-w-0 break-words text-sm font-semibold">{selectionOnly ? `Gunakan ${initialProfile.name}` : initialProfile.name || "Tanaman baru"}</h2><button type="button" onClick={onClose} aria-label="Tutup pengaturan tanaman" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[var(--muted)] hover:bg-[var(--surface-soft)]"><X aria-hidden="true" className="h-4 w-4" /></button></header>
    <form className="flex min-h-0 flex-col" noValidate onSubmit={async event => {
      event.preventDefault();
      if (!code) { onRequestAccess(); return; }
      let profile = parsePlantProfile(effectiveDraft);
      if (!profile) { setError("Periksa nama dan rentang target. Batas atas harus lebih tinggi dari batas bawah."); return; }
      if (blocked || !state) return;
      setError("");
      if (image) {
        const controller = new AbortController(); uploadAbort.current = controller;
        setUploading(true);
        try {
          const bitmap = await createImageBitmap(image);
          const canvas = document.createElement("canvas"); canvas.width = 960; canvas.height = 720;
          const scale = Math.max(960 / bitmap.width, 720 / bitmap.height);
          canvas.getContext("2d")!.drawImage(bitmap, (960 - bitmap.width * scale) / 2, (720 - bitmap.height * scale) / 2, bitmap.width * scale, bitmap.height * scale);
          bitmap.close();
          const body = await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Gambar tidak dapat diproses.")), "image/jpeg", 0.85));
          const response = await fetch("/api/plants/image", { method: "POST", headers: { Authorization: `Bearer ${code}`, "Content-Type": "image/jpeg" }, body, signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]) });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || "Gambar belum tersimpan.");
          if (controller.signal.aborted) return;
          profile = parsePlantProfile({ ...profile, imageUrl: result.url });
          if (!profile) throw new Error("Alamat gambar tidak valid.");
          update({ imageUrl: profile.imageUrl }); setImage(null); setPreview("");
        } catch (cause) { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Gambar belum tersimpan."); return; }
        finally { setUploading(false); }
      }
      setRequested(true);
      sendCommand("profile-set", code, { revision: state.revision, profile });
    }}>
      <fieldset disabled={uploading || pendingOutput === "profile-set"} className="contents">
      {!selectionOnly && <div className="min-h-0 overflow-y-auto overscroll-contain">
      <div className="p-4">
        <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-stretch gap-3 sm:grid-cols-[5rem_minmax(0,1fr)]">
          <div className="relative min-h-[4.5rem] overflow-hidden rounded-md bg-[var(--positive-bg)]"><PlantVisual profile={{ ...draft, imageUrl: preview || draft.imageUrl }} /></div>
          <div className="flex min-w-0 flex-col justify-between gap-1"><div className="flex min-h-8 items-center justify-between gap-2"><label className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 text-[11px] font-medium text-[var(--accent)]"><ImagePlus aria-hidden="true" className="h-3.5 w-3.5" />Ganti foto<input aria-label="Gambar tanaman" type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} className="sr-only" onChange={event => { const file = event.target.files?.[0]; if (!file) return; if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 15 * 1024 * 1024) { setError("Gunakan JPG, PNG, atau WebP maksimal 15 MB."); return; } setImage(file); setPreview(URL.createObjectURL(file)); setError(""); }} /></label>{(preview || draft.imageUrl) && <button type="button" disabled={uploading} onClick={() => { update({ imageUrl: "" }); setImage(null); setPreview(""); }} className="min-h-8 text-[10px] text-[var(--muted)]">Hapus</button>}</div>
          <label className="block min-w-0"><span className="sr-only">Nama tanaman</span><input required value={draft.name} maxLength={48} placeholder="Nama tanaman" onChange={event => update({ name: event.target.value })} className="block h-9 w-full min-w-0 rounded-md border border-[var(--line)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)] placeholder:text-xs" /></label></div>
        </div>
      </div>
      <details open className="group border-t border-[var(--line)] px-4"><summary className="flex min-h-12 list-none items-center justify-between gap-3 text-xs font-medium text-[var(--accent)]"><span>Target pH, TDS & suhu</span><ChevronDown aria-hidden="true" className="h-4 w-4 text-[var(--accent)] transition-transform group-open:rotate-180" /></summary><div className="grid grid-cols-2 items-end gap-3 pb-4">
        <NumberField label="pH minimum" value={draft.phMin} min={3} max={9} onChange={v => update({ phMin: v })} /><NumberField label="pH maksimum" value={draft.phMax} min={3} max={9} onChange={v => update({ phMax: v })} />
        <NumberField label="TDS minimum (ppm)" value={draft.tdsMin} min={100} max={5000} onChange={v => update({ tdsMin: v })} /><NumberField label="TDS maksimum (ppm)" value={draft.tdsMax} min={100} max={5000} onChange={v => update({ tdsMax: v })} />
        <NumberField label="Suhu minimum (°C)" value={draft.tempMin} min={5} max={40} onChange={v => update({ tempMin: v })} /><NumberField label="Suhu maksimum (°C)" value={draft.tempMax} min={5} max={40} onChange={v => update({ tempMax: v })} />
        <p className="col-span-2 text-[11px] text-[var(--muted)]">Rentang suhu digunakan sebagai acuan status suhu air.</p>
      </div></details>
      <details open className="group border-t border-[var(--line)] px-4">
        <summary className="flex min-h-12 list-none items-center justify-between gap-3 text-xs font-medium text-[var(--accent)]">
          Batas pompa harian <ChevronDown aria-hidden="true" className="h-4 w-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="grid grid-cols-2 gap-3 pb-3">
          <NumberField label="AB Mix (menit)" value={draft.limitAbMinutes} min={0} max={1440} step={1} onChange={v => update({ limitAbMinutes: v })} />
          <NumberField label="pH Up (menit)" value={draft.limitUpMinutes} min={0} max={1440} step={1} onChange={v => update({ limitUpMinutes: v })} />
          <NumberField label="pH Down (menit)" value={draft.limitDownMinutes} min={0} max={1440} step={1} onChange={v => update({ limitDownMinutes: v })} />
        </div>
        <p className="pb-4 text-[11px] text-[var(--muted)]">Total pemakaian manual dan otomatis. Reset pukul 02.00 WIB. Angka 0 menonaktifkan pompa terkait.</p>
      </details>
      </div>}
      <div className="shrink-0 space-y-2 border-t border-[var(--line)] bg-[var(--surface)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {conflict && <p role="alert" className="text-xs text-[var(--warning-ink)]">Profil berubah di perangkat lain. <button type="button" onClick={() => { setEditing({ profile: state?.profiles.find(profile => profile.id === draft.id) ?? draft, revision: state?.revision ?? 1 }); setError(""); }} className="underline">Muat pengaturan terbaru</button> sebelum menyimpan rancangan ini.</p>}
        <button type="submit" disabled={Boolean(blocked)} className="ml-auto flex min-h-9 w-fit items-center justify-center gap-1.5 rounded-md bg-[var(--action-bg)] px-3 text-[11px] font-semibold text-[var(--on-action)] disabled:bg-[var(--surface-soft)] disabled:text-[var(--muted)]">{(uploading || pendingOutput === "profile-set") ? <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Check aria-hidden="true" className="h-4 w-4" />}{uploading ? "Menyimpan gambar…" : !state ? "Perbarui perangkat" : deviceState?.calibrationActive ? "Kalibrasi aktif" : !controlsConnected ? "ESP32 offline" : !code ? "Buka akses & status" : alreadyActive ? "Sedang digunakan" : selectionOnly ? `Gunakan ${draft.name}` : "Simpan & gunakan"}</button>
        {error && <p role="alert" className="text-xs text-[var(--warning-ink)]">{error}</p>}
        {requested && <p role="status" className="text-xs leading-relaxed text-[var(--muted)]">{controlMessage}</p>}
      </div>
      </fieldset>
    </form>
    </div>
  </dialog>;
}
