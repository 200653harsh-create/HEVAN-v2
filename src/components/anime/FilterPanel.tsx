"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { FilterGroup, FilterOption, fetchFilterOptions } from "@/lib/filters";

export interface FilterState {
  options: FilterOption[];
  type: string;
  status: string;
  rating: string;
  minScore: number;
  orderBy: string;
}

export const EMPTY_FILTERS: FilterState = { options: [], type: "", status: "", rating: "", minScore: 0, orderBy: "" };

export const filtersActive = (f: FilterState) =>
  f.options.length > 0 || !!f.type || !!f.status || !!f.rating || f.minScore > 0 || !!f.orderBy;

const same = (a: FilterOption, b: FilterOption) => a.name === b.name && a.group === b.group;
const GROUPS: FilterGroup[] = ["Genres", "Themes", "Demographics"];

const select: React.CSSProperties = { width: "100%", background: "rgba(4,5,7,0.6)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "8px", padding: "8px", color: "#fff", fontSize: "12px" };
const lbl: React.CSSProperties = { fontSize: "10px", color: "#94a3b8", display: "block", marginBottom: "4px", textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 800 };

export default function FilterPanel({ value, onChange, mature }: { value: FilterState; onChange: (v: FilterState) => void; mature: boolean }) {
  const [all, setAll] = useState<FilterOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [find, setFind] = useState("");

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchFilterOptions(mature).then((o) => alive && (setAll(o), setLoading(false)));
    return () => { alive = false; };
  }, [mature]);

  const visible = useMemo(() => {
    const q = find.trim().toLowerCase();
    return q ? all.filter((o) => o.name.toLowerCase().includes(q)) : all;
  }, [all, find]);

  const toggle = (o: FilterOption) => {
    const on = value.options.some((s) => same(s, o));
    // options loaded before Jikan came back carry no id — keep what the list currently provides
    onChange({ ...value, options: on ? value.options.filter((s) => !same(s, o)) : [...value.options, o] });
  };
  const set = (partial: Partial<FilterState>) => onChange({ ...value, ...partial });

  return (
    <div className="glass-panel" style={{ borderRadius: "16px", padding: "18px", display: "flex", flexDirection: "column", gap: "16px", marginBottom: "22px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" }}>
        <h3 style={{ margin: 0, fontSize: "13px", fontWeight: 900, color: "var(--accent)", textTransform: "uppercase" }}>
          Filters {value.options.length > 0 && `· ${value.options.length} selected`}
        </h3>
        {filtersActive(value) && (
          <button onClick={() => onChange(EMPTY_FILTERS)} style={{ background: "none", border: "1px solid rgba(248,113,113,0.4)", borderRadius: "999px", padding: "4px 12px", color: "#f87171", fontSize: "11px", fontWeight: 800, cursor: "pointer" }}>Clear all</button>
        )}
      </div>

      {value.options.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {value.options.map((o) => (
            <button key={o.group + o.name} onClick={() => toggle(o)} style={{ display: "inline-flex", alignItems: "center", gap: "5px", padding: "4px 10px", borderRadius: "999px", fontSize: "11px", fontWeight: 800, cursor: "pointer", background: "rgba(var(--accent-rgb),0.22)", border: "1px solid var(--accent)", color: "var(--accent)" }}>
              {o.name} <X size={11} />
            </button>
          ))}
        </div>
      )}

      <div style={{ position: "relative" }}>
        <Search size={14} color="#64748b" style={{ position: "absolute", left: "12px", top: "11px" }} />
        <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find a genre, theme or demographic…" style={{ ...select, padding: "9px 12px 9px 34px" }} />
      </div>

      <div style={{ maxHeight: "250px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "12px", paddingRight: "4px" }}>
        {loading && <span style={{ fontSize: "12px", color: "#64748b" }}>Loading genres…</span>}
        {GROUPS.map((g) => {
          const opts = visible.filter((o) => o.group === g);
          if (!opts.length) return null;
          return (
            <div key={g}>
              <span style={lbl}>{g}</span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {opts.map((o) => {
                  const on = value.options.some((s) => same(s, o));
                  return (
                    <button key={o.group + o.name} onClick={() => toggle(o)} style={{ padding: "5px 12px", borderRadius: "999px", fontSize: "11px", cursor: "pointer", background: on ? "rgba(var(--accent-rgb),0.25)" : "rgba(255,255,255,0.05)", border: `1px solid ${on ? "var(--accent)" : "rgba(255,255,255,0.1)"}`, color: on ? "var(--accent)" : "#94a3b8" }}>{o.name}</button>
                  );
                })}
              </div>
            </div>
          );
        })}
        {!loading && visible.length === 0 && <span style={{ fontSize: "12px", color: "#64748b" }}>No match.</span>}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "12px" }}>
        <div><label style={lbl}>Type</label>
          <select style={select} value={value.type} onChange={(e) => set({ type: e.target.value })}>
            {[["", "Any"], ["tv", "TV"], ["movie", "Movie"], ["ova", "OVA"], ["ona", "ONA"], ["special", "Special"], ["music", "Music"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></div>
        <div><label style={lbl}>Status</label>
          <select style={select} value={value.status} onChange={(e) => set({ status: e.target.value })}>
            {[["", "Any"], ["airing", "Airing"], ["complete", "Completed"], ["upcoming", "Upcoming"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></div>
        <div><label style={lbl}>Age rating</label>
          <select style={select} value={value.rating} onChange={(e) => set({ rating: e.target.value })}>
            {[["", "Any"], ["g", "G – All ages"], ["pg", "PG – Children"], ["pg13", "PG-13 – Teens"], ["r17", "R – 17+"], ...(mature ? [["r", "R+ – Mild nudity"], ["rx", "Rx – Explicit adult"]] : [])].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></div>
        <div><label style={lbl}>Sort by</label>
          <select style={select} value={value.orderBy} onChange={(e) => set({ orderBy: e.target.value })}>
            {[["", "Best match"], ["popularity", "Popularity"], ["score", "Score"], ["start_date", "Newest"], ["title", "Title A–Z"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></div>
      </div>

      <div>
        <label style={lbl}>Minimum score: {value.minScore || "any"}</label>
        <input type="range" min={0} max={9} step={0.5} value={value.minScore} onChange={(e) => set({ minScore: Number(e.target.value) })} style={{ width: "100%" }} />
      </div>
      <p style={{ margin: 0, fontSize: "10px", color: "#475569" }}>Age rating applies when MyAnimeList is reachable; with the AniList fallback it is ignored.</p>
    </div>
  );
}
