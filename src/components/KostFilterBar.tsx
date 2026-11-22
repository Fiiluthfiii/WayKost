"use client";

import Link from "next/link";

export type KostFilterState = { q: string; tipe: string; harga: string; sort: string; fasilitas: string[] };

const TIPE_OPTIONS = [
  { value: "", label: "Semua" },
  { value: "PUTRI", label: "Putri" },
  { value: "PUTRA", label: "Putra" },
  { value: "CAMPUR", label: "Pasutri / Campur" },
];

const SORT_OPTIONS = [
  { value: "harga-asc", label: "Urutkan: Harga Terendah" },
  { value: "harga-desc", label: "Urutkan: Harga Tertinggi" },
  { value: "terbaru", label: "Urutkan: Terbaru" },
];

function href(state: KostFilterState, patch: Partial<KostFilterState>) {
  const next = { ...state, ...patch };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.tipe) params.set("tipe", next.tipe);
  if (next.harga) params.set("harga", next.harga);
  if (next.sort && next.sort !== "harga-asc") params.set("sort", next.sort);
  for (const facility of next.fasilitas) params.append("fasilitas", facility);
  const query = params.toString();
  return query ? `/kost?${query}` : "/kost";
}

export default function KostFilterBar({ state, facilities, hargaBuckets }: {
  state: KostFilterState;
  facilities: readonly string[];
  hargaBuckets: { value: string; label: string }[];
}) {
  return (
    <form className="wk-list-filters" action="/kost" method="get" role="search">
      <div className="wk-list-rail">
        <div className="wk-list-filter-top">
          <label className="wk-list-field wk-list-search">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="6"/><path d="M16 16l5 5"/></svg>
            <input name="q" type="search" defaultValue={state.q} placeholder="Cari nama kost, jalan, atau patokan di Dusun 7..."/>
          </label>

          <label className="wk-list-field">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l8 4v5c0 4.4-3.4 7.7-8 9-4.6-1.3-8-4.6-8-9V7z"/></svg>
            <select name="harga" defaultValue={state.harga} onChange={(event) => event.currentTarget.form?.requestSubmit()}>
              <option value="">Semua Rentang Harga</option>
              {hargaBuckets.map((bucket) => <option key={bucket.value} value={bucket.value}>{bucket.label}</option>)}
            </select>
            <svg aria-hidden="true" className="wk-list-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 9l6 6 6-6"/></svg>
          </label>

          <label className="wk-list-field">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 6h16M4 12h10M4 18h6"/></svg>
            <select name="sort" defaultValue={state.sort} onChange={(event) => event.currentTarget.form?.requestSubmit()}>
              {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <svg aria-hidden="true" className="wk-list-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 9l6 6 6-6"/></svg>
          </label>
        </div>

        {state.tipe ? <input type="hidden" name="tipe" value={state.tipe}/> : null}
        {state.fasilitas.map((facility) => <input key={facility} type="hidden" name="fasilitas" value={facility}/>)}

        <div className="wk-list-filter-mid">
          <div className="wk-list-tabs" role="group" aria-label="Tipe penghuni">
            <span className="wk-list-tabs-label">Tipe:</span>
            {TIPE_OPTIONS.map((option) => (
              <Link
                key={option.label}
                href={href(state, { tipe: option.value })}
                className={`wk-list-tab${state.tipe === option.value ? " is-active" : ""}`}
                aria-pressed={state.tipe === option.value}
              >
                {option.label}
              </Link>
            ))}
          </div>

          <div className="wk-list-chipbox">
            <span className="wk-list-chipbtn">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 7h16M7 12h10M10 17h4"/></svg>
              <span>Filter Fasilitas</span>
              <b>{facilities.length}</b>
            </span>
          </div>
        </div>

        <div className="wk-list-chips" id="fasilitas">
          <span className="wk-list-chips-label">FASILITAS POPULER:</span>
          {facilities.map((facility) => {
            const active = state.fasilitas.includes(facility);
            const next = active ? state.fasilitas.filter((value) => value !== facility) : [...state.fasilitas, facility];
            return (
              <Link
                key={facility}
                href={href(state, { fasilitas: next })}
                className={`wk-list-chip${active ? " is-active" : ""}`}
                aria-pressed={active}
              >
                <i aria-hidden="true">{active ? "✓" : ""}</i>
                {facility}
              </Link>
            );
          })}
        </div>
      </div>
    </form>
  );
}
