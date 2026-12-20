"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { ArrowLeft, ArrowRight, ArrowUp, BookOpen, Bookmark, Dices, GripVertical, Home, LayoutGrid, PanelBottom, Search, Settings2, Sparkles } from "lucide-react";
import OrbAvatar from "@/components/Orb";
import { useSettings } from "@/context/SettingsContext";
import { BUILTIN_ITEMS, RANDOM_ANIME_IDS, fetchRandomAnimeGirl } from "@/lib/orb";

interface DockItem {
  id: string;
  label: string;
  icon?: LucideIcon;
  image?: string;
  run: () => void;
  href?: string;
}

const ICONS: Record<string, LucideIcon> = {
  back: ArrowLeft, forward: ArrowRight, home: Home, catalog: LayoutGrid, search: Search,
  mylist: Bookmark, manga: BookOpen, random: Dices, top: ArrowUp, settings: Settings2,
};
const DRAG_THRESHOLD = 6;
const ITEM_SIZE = 46;

export default function FloatingDock() {
  const router = useRouter();
  const pathname = usePathname();
  const { settings, update, openPanel } = useSettings();
  const floating = settings.dockFloating;
  const orbMode = settings.dockMode === "orb";

  const wrapRef = useRef<HTMLElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pausedRef = useRef(false);
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  const [vp, setVp] = useState({ w: 1280, h: 800 });
  const [live, setLive] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [open, setOpen] = useState(false);
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);
  const [shuffling, setShuffling] = useState(false);

  useEffect(() => {
    const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const pos = live ?? (settings.dockPos ? { x: settings.dockPos.x * vp.w, y: settings.dockPos.y * vp.h } : null);

  // slide the docked (never-moved) bar away while scrolling down
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      setHidden(y > last && y > 160);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // anime-girl orb: pick a character the first time it's needed
  useEffect(() => {
    if (!orbMode || settings.orbShape !== "anime" || settings.orbCharacter || shuffling) return;
    setShuffling(true);
    fetchRandomAnimeGirl()
      .then((c) => update({ orbCharacter: c }))
      .catch(() => update({ orbShape: "orb" }))
      .finally(() => setShuffling(false));
  }, [orbMode, settings.orbShape, settings.orbCharacter, shuffling, update]);

  const items: DockItem[] = useMemo(() => {
    const built: DockItem[] = settings.orbItems
      .map((id) => BUILTIN_ITEMS.find((b) => b.id === id))
      .filter((b): b is (typeof BUILTIN_ITEMS)[number] => !!b)
      .map((b) => ({
        id: b.id,
        label: b.label,
        icon: ICONS[b.id],
        run: () => {
          switch (b.id) {
            case "back": return router.back();
            case "forward": return router.forward();
            case "home": return router.push("/home");
            case "catalog": return router.push("/catalog");
            case "search": return router.push("/search");
            case "mylist": return router.push("/profile");
            case "manga": return router.push("/manga");
            case "random": return router.push(`/watch/${RANDOM_ANIME_IDS[Math.floor(Math.random() * RANDOM_ANIME_IDS.length)]}`);
            case "top": return window.scrollTo({ top: 0, behavior: "smooth" });
            case "settings": return openPanel();
          }
        },
        href: ({ home: "/home", catalog: "/catalog", search: "/search", mylist: "/profile", manga: "/manga" } as Record<string, string>)[b.id],
      }));
    const custom: DockItem[] = settings.orbCustom.map((c) => ({
      id: c.id,
      label: c.label,
      image: c.image || undefined,
      run: () => (/^https?:\/\//i.test(c.href) ? window.open(c.href, "_blank", "noopener,noreferrer") : router.push(c.href)),
    }));
    return [...built, ...custom];
  }, [settings.orbItems, settings.orbCustom, router, openPanel]);

  const ringItems: DockItem[] = useMemo(
    () => [...items, { id: "__bar", label: "Switch to bar", icon: PanelBottom, run: () => update({ dockMode: "bar" }) }],
    [items, update]
  );

  const orbImage = settings.orbShape === "anime" ? settings.orbCharacter?.image : settings.orbShape === "image" ? settings.orbImage : undefined;
  const half = orbMode ? settings.orbSize / 2 : 0;

  const clampCenter = useCallback(
    (x: number, y: number) => {
      const el = wrapRef.current;
      const hw = (el?.offsetWidth ?? settings.orbSize) / 2 + 6;
      const hh = (el?.offsetHeight ?? settings.orbSize) / 2 + 6;
      return { x: Math.max(hw, Math.min(window.innerWidth - hw, x)), y: Math.max(hh, Math.min(window.innerHeight - hh, y)) };
    },
    [settings.orbSize]
  );

  // ── dragging ──────────────────────────────────────────────────────────
  const onPointerDown = (e: React.PointerEvent) => {
    if (!floating || e.button !== 0) return;
    const el = wrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    dragRef.current = { sx: e.clientX, sy: e.clientY, ox: r.left + r.width / 2, oy: r.top + r.height / 2, moved: false };

    const onMove = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = ev.clientX - d.sx;
      const dy = ev.clientY - d.sy;
      if (!d.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      if (!d.moved) { d.moved = true; setDragging(true); setOpen(false); }
      setLive(clampCenter(d.ox + dx, d.oy + dy));
    };
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const d = dragRef.current;
      dragRef.current = null;
      if (d?.moved) {
        const c = clampCenter(d.ox + (ev.clientX - d.sx), d.oy + (ev.clientY - d.sy));
        update({ dockPos: { x: c.x / window.innerWidth, y: c.y / window.innerHeight } });
        suppressClick.current = true;
        setTimeout(() => (suppressClick.current = false), 60);
      }
      setLive(null);
      setDragging(false);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };
  const swallowClickAfterDrag = (e: React.MouseEvent) => {
    if (suppressClick.current) { e.stopPropagation(); e.preventDefault(); }
  };

  // ── orbit ring: revolve, and shrink/grow near screen edges & corners ──
  useEffect(() => {
    if (!open || !orbMode) return;
    const n = ringItems.length;
    const reduce = settings.reduceMotion;
    const speed = reduce ? 0 : (settings.orbSpeed / 100) * 1.4; // radians / second
    const openAt = performance.now();
    let last = openAt;
    let idle = 0;
    let raf = 0;

    const frame = (t: number) => {
      const wrap = wrapRef.current;
      if (wrap) {
        const r = wrap.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dt = Math.min(0.05, (t - last) / 1000);
        last = t;
        if (!pausedRef.current) idle += dt * speed;
        const p = reduce ? 1 : Math.min(1, (t - openAt) / 950);
        const e = 1 - Math.pow(1 - p, 3);
        const radius = (r.width / 2 + 52) * e;
        const spin = reduce ? 0 : (1 - e) * -Math.PI * 2.2; // buttons spiral out while revolving
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        for (let i = 0; i < n; i++) {
          const el = itemRefs.current[i];
          if (!el) continue;
          const a = (i / n) * Math.PI * 2 - Math.PI / 2 + spin + idle;
          let x = cx + Math.cos(a) * radius;
          let y = cy + Math.sin(a) * radius;
          // the closer to an edge/corner, the smaller; grows again as it revolves away
          const edge = Math.min(x, y, vw - x, vh - y);
          const edgeScale = Math.max(0.28, Math.min(1, edge / 80));
          const s = edgeScale * (0.35 + 0.65 * e);
          const m = (ITEM_SIZE * s) / 2 + 4;
          x = Math.max(m, Math.min(vw - m, x));
          y = Math.max(m, Math.min(vh - m, y));
          el.style.transform = `translate(${x - ITEM_SIZE / 2}px, ${y - ITEM_SIZE / 2}px) scale(${s})`;
          el.style.opacity = String(Math.min(1, e * 1.5));
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [open, orbMode, ringItems.length, settings.orbSpeed, settings.reduceMotion, settings.orbSize, pos?.x, pos?.y, vp.w, vp.h]);

  // close the ring on outside click / Escape / leaving orb mode
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest(".z-orb-item, .z-orb-wrap")) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); window.removeEventListener("keydown", onKey); };
  }, [open]);
  useEffect(() => { if (!orbMode) setOpen(false); }, [orbMode]);

  if (pathname === "/admin") return null;

  // ── ORB MODE ──────────────────────────────────────────────────────────
  if (orbMode) {
    const wrapStyle: React.CSSProperties = pos
      ? { left: pos.x - half, top: pos.y - half }
      : { right: 28, bottom: 28 };
    return (
      <>
        <div ref={wrapRef as React.RefObject<HTMLDivElement>} className="z-orb-wrap" style={wrapStyle} onPointerDown={onPointerDown} onClickCapture={swallowClickAfterDrag}>
          {open && hoverLabel && <div className="z-orb-label">{hoverLabel}</div>}
          <button className="z-orb-btn" aria-label={open ? "Close orbit menu" : "Open orbit menu"} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <OrbAvatar size={settings.orbSize} shape={settings.orbShape} anim={settings.orbAnim} imageUrl={orbImage} />
          </button>
        </div>
        {open &&
          ringItems.map((it, i) => {
            const Icon = it.icon;
            return (
              <button
                key={it.id}
                ref={(el) => { itemRefs.current[i] = el; }}
                className="z-orb-item"
                aria-label={it.label}
                title={it.label}
                onPointerEnter={() => { pausedRef.current = true; setHoverLabel(it.label); }}
                onPointerLeave={() => { pausedRef.current = false; setHoverLabel(null); }}
                onClick={() => { it.run(); setOpen(false); setHoverLabel(null); pausedRef.current = false; }}
              >
                {it.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={it.image} alt="" referrerPolicy="no-referrer" /> : Icon ? <Icon size={19} /> : it.label.slice(0, 1)}
              </button>
            );
          })}
      </>
    );
  }

  // ── BAR MODE ──────────────────────────────────────────────────────────
  const barStyle: React.CSSProperties = pos
    ? { left: pos.x, top: pos.y, bottom: "auto", transform: "translate(-50%, -50%)", touchAction: "none" }
    : { touchAction: floating ? "none" : "auto" };

  return (
    <nav
      ref={wrapRef as React.RefObject<HTMLElement>}
      className={`z-dock glass-panel${hidden && !pos ? " z-dock-hidden" : ""}${dragging ? " z-dragging" : ""}`}
      style={barStyle}
      aria-label="Quick navigation"
      onPointerDown={onPointerDown}
      onClickCapture={swallowClickAfterDrag}
    >
      {floating && <span className="z-dock-grip" title="Drag to move"><GripVertical size={16} /></span>}
      {items.map((it) => {
        const Icon = it.icon;
        const active = !!it.href && pathname === it.href;
        return (
          <button key={it.id} className={`z-dock-btn${active ? " z-dock-active" : ""}`} data-label={it.label} aria-label={it.label} onClick={it.run}>
            {it.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={it.image} alt="" style={{ width: 24, height: 24, borderRadius: "50%", objectFit: "cover" }} referrerPolicy="no-referrer" /> : Icon ? <Icon size={19} /> : it.label.slice(0, 1)}
          </button>
        );
      })}
      <span className="z-dock-sep" />
      <button className="z-dock-btn" data-label="Turn into orb" aria-label="Turn the bar into an orb" onClick={() => update({ dockMode: "orb" })}>
        <Sparkles size={19} />
      </button>
    </nav>
  );
}
