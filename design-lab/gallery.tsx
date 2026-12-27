import { render } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { VARIANTS, type VariantCohort, type VariantMeta } from './shared/variants.js';
import type { LabDemoScene } from './shared/useGameController.js';
import './gallery.css';

const FAV_KEY = 'twenty9.designLab.favorites.v1';

const SCENES: { id: LabDemoScene; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'lobby', label: 'Lobby' },
  { id: 'bidding', label: 'Bidding' },
  { id: 'playing', label: 'Gameplay' },
  { id: 'handover', label: 'Scoreboard' }
];

const VIEWPORTS = [
  { id: 'desktop', label: 'Desktop', w: '100%', h: '100%' },
  { id: 'tablet', label: 'Tablet', w: '768px', h: '100%' },
  { id: 'phone', label: 'Phone', w: '390px', h: '100%' }
] as const;

type ViewportId = (typeof VIEWPORTS)[number]['id'];

function cohortBadge(cohort: VariantCohort): { label: string; cls: string } {
  switch (cohort) {
    case 'helium-pure':
      return { label: 'Helium · Pure', cls: 'b-hp' };
    case 'helium-impeccable':
      return { label: 'Helium · Impeccable', cls: 'b-hi' };
    case 'deepseek-impeccable':
      return { label: 'DeepSeek · Impeccable', cls: 'b-di' };
  }
}

function loadFavs(): string[] {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function GalleryApp() {
  const [filter, setFilter] = useState<'all' | VariantCohort | 'favs'>('all');
  const [scene, setScene] = useState<LabDemoScene>('home');
  const [viewport, setViewport] = useState<ViewportId>('desktop');
  const [mode, setMode] = useState<'single' | 'compare' | 'grid'>('single');
  const [activeId, setActiveId] = useState<string>(VARIANTS[0]!.id);
  const [compareId, setCompareId] = useState<string>(VARIANTS[5]!.id);
  const [favs, setFavs] = useState<string[]>(loadFavs);
  const [copied, setCopied] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(favs));
    } catch {
      // ignore
    }
  }, [favs]);

  const filtered = useMemo(() => {
    if (filter === 'all') return VARIANTS;
    if (filter === 'favs') return VARIANTS.filter((v) => favs.includes(v.id));
    return VARIANTS.filter((v) => v.cohort === filter);
  }, [filter, favs]);

  const active = useMemo(() => VARIANTS.find((v) => v.id === activeId) ?? VARIANTS[0]!, [activeId]);
  const compare = useMemo(() => VARIANTS.find((v) => v.id === compareId) ?? VARIANTS[1]!, [compareId]);

  const toggleFav = (id: string) => {
    setFavs((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const broadcastScene = (nextScene: LabDemoScene) => {
    setScene(nextScene);
    document.querySelectorAll('iframe.stage-frame').forEach((el) => {
      const frame = el as HTMLIFrameElement;
      frame.contentWindow?.postMessage({ type: 'twenty9-demo-scene', scene: nextScene }, '*');
    });
  };

  const copySelection = () => {
    const names = VARIANTS.filter((v) => favs.includes(v.id)).map((v) => `${v.num} - ${v.title} (${v.model}${v.impeccable ? ' + Impeccable' : ''})`);
    const text = names.length > 0 ? `Selected 29 Redesign Concepts:\n${names.join('\n')}` : `Currently viewing: ${active.num} - ${active.title}`;
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  const vp = VIEWPORTS.find((x) => x.id === viewport) ?? VIEWPORTS[0];

  const renderFrame = (v: VariantMeta, label?: string) => (
    <div class="frame-shell" style={{ width: mode === 'compare' ? '100%' : vp.w }}>
      <div class="frame-bar">
        <div class="frame-title">
          {label && <span class="frame-slot">{label}</span>}
          <span class="frame-num">{v.num}</span>
          <strong>{v.title}</strong>
          <span class={`cohort-chip ${cohortBadge(v.cohort).cls}`}>{cohortBadge(v.cohort).label}</span>
        </div>
        <div class="frame-actions">
          <button
            type="button"
            class={`icon-btn ${favs.includes(v.id) ? 'is-fav' : ''}`}
            onClick={() => toggleFav(v.id)}
            title="Shortlist this design"
          >
            {favs.includes(v.id) ? '★ Saved' : '☆ Save'}
          </button>
          <a
            class="icon-btn"
            href={`./variants/${v.id}/index.html?scene=${scene}`}
            target="_blank"
            rel="noopener"
          >
            Open Tab ↗
          </a>
        </div>
      </div>
      <div class="frame-wrap">
        <iframe
          key={`${v.id}-${mode === 'grid' ? 'g' : 's'}`}
          class="stage-frame"
          src={`./variants/${v.id}/index.html?scene=${scene}`}
          title={v.title}
        />
      </div>
      <div class="frame-meta">
        <div class="swatches">
          {v.palette.map((c) => (
            <span key={c} class="swatch" style={{ background: c }} title={c} />
          ))}
        </div>
        <p>{v.thoughtProcess}</p>
      </div>
    </div>
  );

  return (
    <div class="lab-shell">
      <header class="lab-topbar">
        <div class="lab-brand">
          <span class="lab-logo">29</span>
          <div>
            <h1>Redesign Concept Lab</h1>
            <p>15 independent web concepts · Live playable engine</p>
          </div>
        </div>

        <div class="lab-controls">
          <div class="seg" role="group" aria-label="Demo screen">
            {SCENES.map((s) => (
              <button
                key={s.id}
                type="button"
                class={scene === s.id ? 'on' : ''}
                onClick={() => broadcastScene(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div class="seg" role="group" aria-label="Layout mode">
            <button type="button" class={mode === 'single' ? 'on' : ''} onClick={() => setMode('single')}>Single</button>
            <button type="button" class={mode === 'compare' ? 'on' : ''} onClick={() => setMode('compare')}>Compare</button>
            <button type="button" class={mode === 'grid' ? 'on' : ''} onClick={() => setMode('grid')}>All Cards</button>
          </div>

          {mode === 'single' && (
            <div class="seg" role="group" aria-label="Viewport size">
              {VIEWPORTS.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  class={viewport === x.id ? 'on' : ''}
                  onClick={() => setViewport(x.id)}
                >
                  {x.label}
                </button>
              ))}
            </div>
          )}

          <button type="button" class="copy-btn" onClick={copySelection}>
            {copied ? 'Copied!' : `Copy Picks (${favs.length})`}
          </button>
          <button type="button" class="toggle-btn" onClick={() => setSidebarOpen((o) => !o)}>
            {sidebarOpen ? 'Hide List' : 'Show List'}
          </button>
        </div>
      </header>

      <div class={`lab-body ${sidebarOpen && mode !== 'grid' ? 'has-side' : ''}`}>
        {sidebarOpen && mode !== 'grid' && (
          <aside class="lab-sidebar">
            <div class="filter-row">
              <button type="button" class={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>All ({VARIANTS.length})</button>
              <button type="button" class={filter === 'helium-pure' ? 'on' : ''} onClick={() => setFilter('helium-pure')}>Helium (5)</button>
              <button type="button" class={filter === 'helium-impeccable' ? 'on' : ''} onClick={() => setFilter('helium-impeccable')}>H+Imp (5)</button>
              <button type="button" class={filter === 'deepseek-impeccable' ? 'on' : ''} onClick={() => setFilter('deepseek-impeccable')}>DS+Imp (5)</button>
              <button type="button" class={filter === 'favs' ? 'on' : ''} onClick={() => setFilter('favs')}>Saved ({favs.length})</button>
            </div>

            <div class="variant-list">
              {filtered.map((v) => {
                const isActive = v.id === activeId;
                const isCompare = mode === 'compare' && v.id === compareId;
                const b = cohortBadge(v.cohort);
                return (
                  <div key={v.id} class={`v-item ${isActive ? 'is-active' : ''} ${isCompare ? 'is-compare' : ''}`}>
                    <button type="button" class="v-item-main" onClick={() => setActiveId(v.id)}>
                      <div class="v-item-top">
                        <span class="v-num">{v.num}</span>
                        <strong>{v.title}</strong>
                        {favs.includes(v.id) && <span class="star-mark">★</span>}
                      </div>
                      <p>{v.tagline}</p>
                      <div class="v-item-bot">
                        <span class={`cohort-chip ${b.cls}`}>{b.label}</span>
                        <span class="swatches mini">
                          {v.palette.map((c) => (
                            <span key={c} class="swatch" style={{ background: c }} />
                          ))}
                        </span>
                      </div>
                    </button>
                    {mode === 'compare' && (
                      <button
                        type="button"
                        class={`cmp-btn ${isCompare ? 'on' : ''}`}
                        onClick={() => setCompareId(v.id)}
                      >
                        {isCompare ? 'Slot B' : 'Set B'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
        )}

        <main class="lab-stage">
          {mode === 'single' && (
            <div class="single-stage">{renderFrame(active)}</div>
          )}

          {mode === 'compare' && (
            <div class="compare-stage">
              {renderFrame(active, 'A')}
              {renderFrame(compare, 'B')}
            </div>
          )}

          {mode === 'grid' && (
            <div class="grid-stage">
              <div class="filter-row grid-filters">
                <button type="button" class={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>All ({VARIANTS.length})</button>
                <button type="button" class={filter === 'helium-pure' ? 'on' : ''} onClick={() => setFilter('helium-pure')}>Helium Pure (5)</button>
                <button type="button" class={filter === 'helium-impeccable' ? 'on' : ''} onClick={() => setFilter('helium-impeccable')}>Helium + Impeccable (5)</button>
                <button type="button" class={filter === 'deepseek-impeccable' ? 'on' : ''} onClick={() => setFilter('deepseek-impeccable')}>DeepSeek + Impeccable (5)</button>
                <button type="button" class={filter === 'favs' ? 'on' : ''} onClick={() => setFilter('favs')}>Saved ({favs.length})</button>
              </div>
              <div class="concept-grid">
                {filtered.map((v) => {
                  const b = cohortBadge(v.cohort);
                  return (
                    <article key={v.id} class="concept-card">
                      <div class="concept-preview">
                        <iframe
                          class="stage-frame mini-frame"
                          src={`./variants/${v.id}/index.html?scene=${scene}`}
                          title={v.title}
                          loading="lazy"
                        />
                        <button
                          type="button"
                          class="preview-hit"
                          onClick={() => {
                            setActiveId(v.id);
                            setMode('single');
                          }}
                          aria-label={`Inspect ${v.title}`}
                        />
                      </div>
                      <div class="concept-card-body">
                        <div class="v-item-top">
                          <span class="v-num">{v.num}</span>
                          <strong>{v.title}</strong>
                          <span class={`cohort-chip ${b.cls}`}>{b.label}</span>
                        </div>
                        <p>{v.tagline}</p>
                        <div class="concept-card-foot">
                          <span class="swatches">
                            {v.palette.map((c) => (
                              <span key={c} class="swatch" style={{ background: c }} />
                            ))}
                          </span>
                          <div class="concept-actions">
                            <button
                              type="button"
                              class={`icon-btn ${favs.includes(v.id) ? 'is-fav' : ''}`}
                              onClick={() => toggleFav(v.id)}
                            >
                              {favs.includes(v.id) ? '★' : '☆'}
                            </button>
                            <button
                              type="button"
                              class="icon-btn primary"
                              onClick={() => {
                                setActiveId(v.id);
                                setMode('single');
                              }}
                            >
                              Play
                            </button>
                            <a
                              class="icon-btn"
                              href={`./variants/${v.id}/index.html?scene=${scene}`}
                              target="_blank"
                              rel="noopener"
                            >
                              ↗
                            </a>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

render(<GalleryApp />, document.getElementById('app')!);
