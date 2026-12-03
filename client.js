/**
 * Client half of @local/dsh-todo-board.
 *
 * Registers a "任务清单" entry in the session header and a right-side drawer
 * that reads the derived task table from the host API and writes check state
 * back through the same API.
 */

window.__ModuleLoader__.load({
  id: '@local/dsh-todo-board',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } = React;
    let ReactDOM = null;
    try {
      ReactDOM = require('react-dom');
    } catch {
      ReactDOM = null;
    }

    const API = '/todo-board/api';
    const POLL_MS = 4000;

    const CSS = `
.tb-trigger{appearance:none;display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;font:500 12px/1 ui-sans-serif,-apple-system,"SF Pro Text","Segoe UI Variable Text","Segoe UI",system-ui,sans-serif;letter-spacing:.01em;transition:background-color .22s cubic-bezier(.32,.72,0,1),color .22s,border-color .22s}
.tb-trigger:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l2)}
.tb-trigger[data-open="true"]{background:var(--dsw-alias-interactive-bg-active);color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l2)}
.tb-trigger svg{display:block}
.tb-badge{min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-layer-1);font-size:10px;font-weight:600;line-height:18px;text-align:center;font-variant-numeric:tabular-nums}
.tb-drawer{--tb-bg:var(--dsw-alias-bg-layer-1,#fff);--tb-ink:var(--dsw-alias-label-primary,#1a1f27);--tb-ink-2:var(--dsw-alias-label-secondary,#5a6472);--tb-ink-3:var(--dsw-alias-label-tertiary,#8b95a3);--tb-line:var(--dsw-alias-border-l1,#e3e7ee);--tb-line-strong:var(--dsw-alias-label-primary,#000);--tb-hover:var(--dsw-alias-interactive-bg-hover,#f2f4f7);--tb-track:var(--dsw-alias-border-l1,#eef1f5);--tb-success:var(--dsw-alias-state-success-primary,#1a7f4b);--tb-danger:var(--dsw-alias-state-error-primary,#c0392b);position:fixed;z-index:801;display:flex;flex-direction:column;width:380px;max-width:92vw;height:min(1120px,83vh);background:var(--tb-bg);background:color-mix(in srgb,var(--tb-bg) 82%,transparent);-webkit-backdrop-filter:blur(30px) saturate(180%);backdrop-filter:blur(30px) saturate(180%);border-radius:20px;box-shadow:inset 0 .5px 0 rgba(255,255,255,.55),0 0 0 .5px color-mix(in srgb,var(--tb-ink) 14%,transparent),0 24px 60px -12px rgba(0,0,0,.30),0 8px 20px -8px rgba(0,0,0,.18);overflow:hidden;font:400 13px/1.45 ui-sans-serif,-apple-system,"SF Pro Text","Segoe UI Variable Text","Segoe UI",system-ui,sans-serif;letter-spacing:-.002em;color:var(--tb-ink);color-scheme:light dark;animation:tb-in .3s cubic-bezier(.32,.72,0,1)}
@keyframes tb-in{from{opacity:0;transform:scale(.97) translateY(-4px)}to{opacity:1;transform:none}}
.tb-head{display:flex;align-items:center;gap:8px;height:48px;padding:0 10px 0 16px;border-bottom:.5px solid var(--tb-line);cursor:move;user-select:none;touch-action:none}
.tb-head:active{cursor:grabbing}
.tb-title{flex:1;font-size:15px;font-weight:600;letter-spacing:-.01em}
.tb-close{appearance:none;flex:0 0 auto;width:28px;height:28px;padding:0;border:0;border-radius:50%;background:transparent;color:var(--tb-ink);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background-color .2s cubic-bezier(.32,.72,0,1),transform .16s}
.tb-close svg{display:block}
.tb-close:hover,.tb-close:focus-visible{background:color-mix(in srgb,var(--tb-ink) 8%,transparent)}
.tb-close:active{transform:scale(.92)}
.tb-body{flex:1;overflow:auto;overscroll-behavior:contain;padding:14px 16px 18px;scrollbar-width:thin}
.tb-progress{height:4px;border-radius:999px;background:color-mix(in srgb,var(--tb-ink) 9%,transparent);overflow:hidden;margin:12px 0 8px}
.tb-progress i{display:block;height:100%;border-radius:999px;background:var(--tb-success);transition:width .45s cubic-bezier(.32,.72,0,1)}
.tb-meta{display:flex;align-items:center;justify-content:space-between;color:var(--tb-ink-3);font-size:11px;letter-spacing:.01em;font-variant-numeric:tabular-nums;margin-bottom:10px}
.tb-row{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px}
.tb-chip{appearance:none;height:26px;padding:0 11px;border:0;border-radius:999px;background:color-mix(in srgb,var(--tb-ink) 6%,transparent);color:var(--tb-ink-2);font-size:11.5px;font-weight:500;letter-spacing:.005em;cursor:pointer;transition:background-color .2s cubic-bezier(.32,.72,0,1),color .2s,transform .14s}
.tb-chip:hover{background:color-mix(in srgb,var(--tb-ink) 10%,transparent)}
.tb-chip:active{transform:scale(.96)}
.tb-chip[data-active="true"]{background:var(--tb-ink);color:var(--tb-bg);font-weight:600}
.tb-group{margin:16px 0 6px;color:var(--tb-ink-3);font-size:11px;font-weight:600;letter-spacing:.04em;text-transform:uppercase}
.tb-item{display:flex;gap:10px;align-items:flex-start;padding:10px;border-radius:10px;cursor:grab;user-select:none;-webkit-user-select:none;touch-action:pan-y;transition:background-color .18s cubic-bezier(.32,.72,0,1)}
.tb-item:active{cursor:grabbing}
.tb-item:hover{background:color-mix(in srgb,var(--tb-ink) 5%,transparent)}
.tb-check{appearance:none;flex:0 0 auto;box-sizing:border-box;width:19px;height:19px;margin:1px 0 0;padding:0;display:inline-flex;align-items:center;justify-content:center;border:1.5px solid color-mix(in srgb,var(--tb-ink) 32%,transparent);border-radius:50%;background:transparent;color:transparent;cursor:pointer;transition:background-color .22s cubic-bezier(.32,.72,0,1),border-color .22s,color .18s,transform .22s cubic-bezier(.34,1.4,.5,1)}
.tb-check:hover{border-color:color-mix(in srgb,var(--tb-ink) 58%,transparent)}
.tb-check:active{transform:scale(.9)}
.tb-check[aria-checked="true"]{background:var(--tb-success);border-color:var(--tb-success);color:#fff}
.tb-check svg{display:block}
.tb-check-static{pointer-events:none;cursor:default}
.tb-text{flex:1;min-width:0;font-size:13px;line-height:1.42;letter-spacing:-.002em;word-break:break-word}
.tb-item[data-done="true"] .tb-text{color:var(--tb-ink-3);text-decoration:line-through;text-decoration-thickness:1px;text-decoration-color:color-mix(in srgb,var(--tb-ink) 30%,transparent)}
.tb-tags{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.tb-tag{font-size:10px;font-weight:500;letter-spacing:.01em;padding:2px 7px;border-radius:6px;border:0;background:color-mix(in srgb,var(--tb-ink) 6%,transparent);color:var(--tb-ink-3)}
.tb-tag[data-priority="high"]{background:color-mix(in srgb,var(--tb-danger) 13%,transparent);color:var(--tb-danger)}
.tb-tag[data-priority="low"]{opacity:.8}
.tb-del{flex:0 0 auto;width:32px;height:32px;margin:-4px -6px -4px 0;padding:0;border:0;border-radius:50%;background:transparent;color:var(--tb-ink-3);font-size:20px;line-height:32px;text-align:center;cursor:pointer;opacity:0;transition:opacity .18s,background-color .18s,color .18s}
.tb-item:hover .tb-del,.tb-del:focus-visible{opacity:1}
.tb-del:hover{background:color-mix(in srgb,var(--tb-danger) 12%,transparent);color:var(--tb-danger)}
.tb-drawer[data-dragging="true"] .tb-item{cursor:grabbing}
.tb-drawer[data-dragging="true"] .tb-item:hover{background:transparent}
.tb-drawer[data-dragging="true"] .tb-item:hover .tb-del{opacity:0}
.tb-ghost{position:fixed;left:0;top:0;will-change:transform;contain:layout paint;z-index:2400;box-sizing:border-box;display:flex;gap:10px;align-items:flex-start;padding:10px;border-radius:10px;background:color-mix(in srgb,var(--tb-bg,#fff) 88%,transparent);-webkit-backdrop-filter:blur(18px) saturate(170%);backdrop-filter:blur(18px) saturate(170%);color:var(--tb-ink,#1a1f27);box-shadow:0 20px 44px -12px rgba(0,0,0,.38),0 0 0 .5px color-mix(in srgb,var(--tb-ink,#000) 14%,transparent);pointer-events:none;opacity:.97;font-size:13px}
.tb-ghost .tb-text{flex:1;line-height:1.42;word-break:break-word}
.tb-ghost .tb-tags{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.tb-placeholder{box-sizing:border-box;border:1px dashed color-mix(in srgb,var(--tb-ink-3,#8b95a3) 70%,transparent);background:color-mix(in srgb,var(--tb-ink,#000) 4%,transparent);border-radius:10px;margin:0}
.tb-empty{color:var(--tb-ink-3);font-size:12px;line-height:1.7;padding:28px 6px;text-align:center}
.tb-error{color:var(--tb-danger);font-size:12px;padding:8px 0}
.tb-foot{height:44px;padding:0 74px 0 16px;border-top:.5px solid var(--tb-line);color:var(--tb-ink-3);font-size:11px;letter-spacing:.005em;display:flex;align-items:center;justify-content:space-between;gap:8px;font-variant-numeric:tabular-nums}
.tb-fab{position:absolute;right:16px;bottom:16px;z-index:4;box-sizing:border-box;width:48px;height:48px;min-width:48px;min-height:48px;padding:0;display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:50% !important;clip-path:circle(50% at 50% 50%);background:var(--tb-ink);color:var(--tb-bg);cursor:pointer;appearance:none;box-shadow:0 10px 24px -8px rgba(0,0,0,.45);transition:opacity .2s ease,transform .42s cubic-bezier(.34,1.56,.64,1)}
.tb-fab:hover{transform:scale(1.04)}
.tb-fab:active{transform:scale(.93)}
.tb-fab svg{display:block}
.tb-fab[data-open="true"]{opacity:0;transform:scale(.55) rotate(-90deg);pointer-events:none}
.tb-composer{position:absolute;right:16px;bottom:76px;z-index:5;box-sizing:border-box;width:calc(100% - 32px);height:44px;display:flex;align-items:center;overflow:hidden;border:0;border-radius:12px;background:color-mix(in srgb,var(--tb-bg) 88%,transparent);-webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);color:var(--tb-ink);box-shadow:0 0 0 .5px color-mix(in srgb,var(--tb-ink) 16%,transparent),0 20px 40px -14px rgba(0,0,0,.36);opacity:0;transform:translateY(56px) scale(.14);transform-origin:50% 100%;pointer-events:none;transition:opacity .2s ease,transform .26s cubic-bezier(.4,0,.55,1)}
.tb-composer[data-open="true"]{opacity:1;transform:none;pointer-events:auto;animation:tb-pop .46s cubic-bezier(.3,.9,.32,1) both}
@keyframes tb-pop{0%{opacity:0;transform:translateY(56px) scale(.14)}55%{opacity:1;transform:translateY(-3px) scale(1.016)}78%{transform:translateY(1px) scale(.996)}100%{opacity:1;transform:none}}
.tb-sheet{position:absolute;inset:0;display:flex;align-items:center}
.tb-composer-input{box-sizing:border-box;flex:1;min-width:0;height:100%;padding:0 52px 0 14px;border:0;background:transparent;color:inherit;font-family:inherit;font-size:13px;letter-spacing:-.002em;outline:none}
.tb-composer-input::placeholder{color:var(--tb-ink-3)}
.tb-composer-count{position:absolute;right:12px;top:0;bottom:0;display:flex;align-items:center;color:var(--tb-ink-3);font-size:11px;font-variant-numeric:tabular-nums;pointer-events:none}
@media (prefers-reduced-motion: reduce){.tb-drawer{animation:none}.tb-composer[data-open="true"]{animation:none}.tb-close,.tb-chip,.tb-item,.tb-check,.tb-progress i,.tb-fab,.tb-composer,.tb-del,.tb-trigger{transition-duration:.01ms !important}}

`;

    function sessionIdOf(props) {
      const candidates = [props && props.sessionId, props && props.session && props.session.id, props && props.session && props.session.header && props.session.header.id];
      for (const candidate of candidates) {
        if (typeof candidate === 'string' && candidate.length > 0) return candidate;
      }
      const match = /session-[0-9a-z]+/i.exec(String(window.location.href));
      return match ? match[0] : '';
    }

    async function call(path, init) {
      const response = await fetch(API + path, Object.assign({ credentials: 'same-origin' }, init));
      let payload;
      try {
        payload = await response.json();
      } catch {
        throw new Error('接口返回无法解析');
      }
      if (!payload || payload.ok !== true) {
        throw new Error((payload && payload.error && payload.error.message) || '请求失败');
      }
      return payload.value;
    }

    const LOCAL_PREFIX = 'tb.local.';

    function readLocalTasks(sessionId) {
      if (!sessionId) return [];
      try {
        const raw = window.localStorage.getItem(LOCAL_PREFIX + sessionId);
        if (!raw) return [];
        const list = JSON.parse(raw);
        if (!Array.isArray(list)) return [];
        return list.filter((entry) => entry && typeof entry.content === 'string' && entry.content.trim().length > 0);
      } catch {
        return [];
      }
    }

    function writeLocalTasks(sessionId, list) {
      if (!sessionId) return;
      try {
        window.localStorage.setItem(LOCAL_PREFIX + sessionId, JSON.stringify(list));
      } catch {
        // A full or blocked localStorage must not break the list.
      }
    }

    const ORDER_PREFIX = 'tb.order.';

    function readOrder(sessionId) {
      if (!sessionId) return [];
      try {
        const raw = window.localStorage.getItem(ORDER_PREFIX + sessionId);
        if (!raw) return [];
        const list = JSON.parse(raw);
        if (!Array.isArray(list)) return [];
        return list.filter((entry) => typeof entry === 'string');
      } catch {
        return [];
      }
    }

    function writeOrder(sessionId, list) {
      if (!sessionId) return;
      try {
        window.localStorage.setItem(ORDER_PREFIX + sessionId, JSON.stringify(list));
      } catch {
        // A full or blocked localStorage must not break the list.
      }
    }

    function statusLabel(status, done) {
      if (done || status === 'completed') return '已完成';
      if (status === 'in_progress') return '进行中';
      return '待办';
    }

    function priorityRank(priority) {
      if (priority === 'high') return 0;
      if (priority === 'normal') return 1;
      return 2;
    }

    function priorityLabel(priority) {
      if (priority === 'high') return '高';
      if (priority === 'low') return '低';
      return '中';
    }

    const FILTERS = [
      { key: 'all', label: '全部' },
      { key: 'open', label: '未完成' },
      { key: 'done', label: '已完成' },
    ];

    const SORTS = [
      { key: 'status', label: '按状态' },
      { key: 'priority', label: '按优先级' },
      { key: 'manual', label: '自定义' },
    ];

    function TodoBoardEntry(props) {
      const sessionId = sessionIdOf(props);
      const [open, setOpen] = useState(false);
      const [data, setData] = useState(null);
      const [error, setError] = useState('');
      const [sort, setSort] = useState('status');
      const [filter, setFilter] = useState('open');
      const [category, setCategory] = useState('all');
      const [busy, setBusy] = useState('');
      const [composer, setComposer] = useState(false);
      const [draft, setDraft] = useState('');
      const [localTasks, setLocalTasks] = useState([]);
      const [order, setOrder] = useState([]);
      const [dragState, setDragState] = useState(null);
      const [dropIndex, setDropIndex] = useState(-1);
      const ghostRef = useRef(null);
      const dragPosRef = useRef({ x: 0, y: 0 });
      const rowRefs = useRef(new Map());
      const flipRef = useRef(new Map());
      const flipRaf = useRef(new Map());
      const readShift = (el) => {
        try {
          const value = getComputedStyle(el).transform;
          if (!value || value === 'none') return 0;
          const matched = value.match(/matrix\(([^)]+)\)/);
          if (!matched) return 0;
          const parts = matched[1].split(',');
          return parts.length >= 6 ? (parseFloat(parts[5]) || 0) : 0;
        } catch (error) {
          return 0;
        }
      };
      const dragRef = useRef(null);
      const suppressClick = useRef(false);
      const visibleRef = useRef([]);
      const itemsRef = useRef([]);
      const commitRef = useRef(null);
      const inputRef = useRef(null);
      const composerRef = useRef(null);
      const alive = useRef(true);

      useEffect(() => {
        alive.current = true;
        return () => {
          alive.current = false;
        };
      }, []);

      useEffect(() => {
        setLocalTasks(readLocalTasks(sessionId));
      }, [sessionId]);

      useEffect(() => {
        setOrder(readOrder(sessionId));
      }, [sessionId]);

      useEffect(() => {
        if (composer && inputRef.current) inputRef.current.focus();
      }, [composer]);

      useEffect(() => {
        if (!composer) return undefined;
        const onPointerDown = (event) => {
          const node = composerRef.current;
          if (node && node.contains(event.target)) return;
          setComposer(false);
          setDraft('');
        };
        window.addEventListener('mousedown', onPointerDown, true);
        window.addEventListener('touchstart', onPointerDown, true);
        return () => {
          window.removeEventListener('mousedown', onPointerDown, true);
          window.removeEventListener('touchstart', onPointerDown, true);
        };
      }, [composer]);

      const WINDOW_W = 380;
      const posRef = useRef(null);
      const [pos, setPos] = useState(null);
      const [dragging, setDragging] = useState(false);
      const setPosition = useCallback((next) => {
        posRef.current = next;
        setPos(next);
      }, []);

      useEffect(() => {
        if (!open || posRef.current) return;
        const width = Math.min(WINDOW_W, window.innerWidth - 24);
        const left = Math.max(12, window.innerWidth - width - 28);
        const top = Math.max(12, Math.min(88, window.innerHeight - 260));
        setPosition({ x: left, y: top });
      }, [open, setPosition]);

      const beginDrag = useCallback((event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        const origin = posRef.current || { x: 0, y: 0 };
        const startX = event.clientX;
        const startY = event.clientY;
        setDragging(true);
        const move = (e) => {
          const maxX = Math.max(8, window.innerWidth - 96);
          const maxY = Math.max(8, window.innerHeight - 52);
          const minX = Math.min(8, maxX) - WINDOW_W + 120;
          setPosition({
            x: Math.min(Math.max(origin.x + (e.clientX - startX), minX), maxX),
            y: Math.min(Math.max(origin.y + (e.clientY - startY), 8), maxY),
          });
        };
        const end = () => {
          setDragging(false);
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', end);
          window.removeEventListener('pointercancel', end);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', end);
        window.addEventListener('pointercancel', end);
      }, [setPosition]);

      const load = useCallback(async () => {
        if (!sessionId) {
          setError('没有拿到当前会话标识');
          return;
        }
        try {
          const next = await call('/state?sessionId=' + encodeURIComponent(sessionId), { method: 'GET' });
          if (!alive.current) return;
          setData(next);
          setError('');
        } catch (cause) {
          if (!alive.current) return;
          setError(cause instanceof Error ? cause.message : String(cause));
        }
      }, [sessionId]);

      useEffect(() => {
        load();
        const timer = setInterval(load, POLL_MS);
        return () => clearInterval(timer);
      }, [load]);

      useEffect(() => {
        if (!open && !composer) return undefined;
        const onKey = (event) => {
          if (event.key !== 'Escape') return;
          if (composer) setComposer(false);
          else setOpen(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, [open, composer]);

      const removeLocalTask = useCallback((id) => {
        if (!sessionId) return;
        const nextList = readLocalTasks(sessionId).filter((task) => task.id !== id);
        writeLocalTasks(sessionId, nextList);
        setLocalTasks(nextList);
      }, [sessionId]);

      const commitDrop = useCallback((id, index) => {
        if (!id) return;
        const list = visibleRef.current.filter((entry) => entry.id !== id);
        const allIds = order.length > 0 ? order : itemsRef.current.map((entry) => entry.id);
        const base = allIds.filter((key) => key !== id);
        const anchor = index >= 0 && index < list.length ? list[index].id : null;
        const at = anchor ? base.indexOf(anchor) : base.length;
        const next = base.slice();
        next.splice(at < 0 ? base.length : at, 0, id);
        setOrder(next);
        writeOrder(sessionId, next);
        setSort('manual');
      }, [order, sessionId]);

      commitRef.current = commitDrop;

      useEffect(() => {
        let frame = 0;
        let pendingY = 0;

        const placeGhost = () => {
          const el = ghostRef.current;
          if (!el) return;
          const pos = dragPosRef.current;
          el.style.transform = 'translate3d(' + pos.x + 'px,' + pos.y + 'px,0)';
        };

        const measure = (info) => {
          const rest = visibleRef.current.filter((entry) => entry.id !== info.id);
          const mids = [];
          for (let i = 0; i < rest.length; i += 1) {
            const el = rowRefs.current.get(rest[i].id);
            if (!el) continue;
            const rect = el.getBoundingClientRect();
            mids.push(rect.top + rect.height / 2);
          }
          info.mids = mids;
        };

        const applyY = (clientY) => {
          const info = dragRef.current;
          if (!info || !info.active) return;
          if (!info.mids) measure(info);
          const mids = info.mids || [];
          let index = mids.length;
          for (let i = 0; i < mids.length; i += 1) {
            if (clientY < mids[i]) { index = i; break; }
          }
          if (index === info.index) return;
          if (typeof info.markY === 'number' && Math.abs(clientY - info.markY) < 8) return;
          info.index = index;
          info.markY = clientY;
          info.mids = null;
          setDropIndex(index);
        };

        const onMove = (event) => {
          const info = dragRef.current;
          if (!info) return;
          if (!info.active) {
            if (Math.abs(event.clientY - info.startY) + Math.abs(event.clientX - info.startX) < 5) return;
            info.active = true;
            setSort('manual');
            document.body.style.cursor = 'grabbing';
            if (info.index < 0) {
              const at = visibleRef.current.findIndex((entry) => entry.id === info.id);
              info.index = at < 0 ? visibleRef.current.length : at;
              info.markY = event.clientY;
              setDropIndex(info.index);
            }
            setDragState({ id: info.id, w: info.w, h: info.h });
          }
          event.preventDefault();
          dragPosRef.current = { x: event.clientX - info.offsetX, y: event.clientY - info.offsetY };
          pendingY = event.clientY;
          if (frame) return;
          frame = requestAnimationFrame(() => {
            frame = 0;
            placeGhost();
            applyY(pendingY);
          });
        };

        const onUp = () => {
          if (frame) cancelAnimationFrame(frame);
          frame = 0;
          const info = dragRef.current;
          dragRef.current = null;
          document.body.style.cursor = '';
          if (info && info.active) {
            suppressClick.current = true;
            if (commitRef.current) commitRef.current(info.id, info.index);
            setTimeout(() => { suppressClick.current = false; }, 350);
          }
          setDragState(null);
          setDropIndex(-1);
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
        return () => {
          if (frame) cancelAnimationFrame(frame);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
        };
      }, []);

      useLayoutEffect(() => {
        const next = new Map();
        rowRefs.current.forEach((el, key) => {
          if (el && el.isConnected) next.set(key, el.offsetTop);
        });
        const prev = flipRef.current;
        next.forEach((top, key) => {
          const was = prev.get(key);
          if (typeof was !== 'number') return;
          if (was === top) return;
          const el = rowRefs.current.get(key);
          if (!el) return;
          const dy = readShift(el) + (was - top);
          if (Math.abs(dy) < 0.5) return;
          const pending = flipRaf.current.get(key);
          if (pending) cancelAnimationFrame(pending);
          el.style.transition = 'none';
          el.style.transform = 'translateY(' + dy + 'px)';
          const frame = requestAnimationFrame(() => {
            flipRaf.current.delete(key);
            el.style.transition = 'transform .26s cubic-bezier(.2,.7,.3,1)';
            el.style.transform = 'none';
          });
          flipRaf.current.set(key, frame);
        });
        flipRef.current = next;
      });

      const toggle = useCallback(async (item) => {
        if (!sessionId || busy) return;
        const nextDone = !item.done;
        if (item.local) {
          const nextList = readLocalTasks(sessionId).map((task) => (task.id === item.id
            ? Object.assign({}, task, { done: nextDone })
            : task));
          writeLocalTasks(sessionId, nextList);
          setLocalTasks(nextList);
          return;
        }
        setBusy(item.id);
        setData((current) => {
          if (!current) return current;
          return Object.assign({}, current, {
            items: current.items.map((entry) => (entry.id === item.id
              ? Object.assign({}, entry, { done: nextDone, status: nextDone ? 'completed' : 'pending' })
              : entry)),
          });
        });
        try {
          const next = await call('/toggle', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ sessionId, id: item.id, done: nextDone }),
          });
          if (alive.current) {
            setData(next);
            setError('');
          }
        } catch (cause) {
          if (alive.current) setError(cause instanceof Error ? cause.message : String(cause));
          load();
        } finally {
          if (alive.current) setBusy('');
        }
      }, [busy, load, sessionId]);

      const addTask = useCallback(() => {
        const content = draft.trim();
        if (!content) return;
        if (!sessionId) {
          setError('没有拿到当前会话标识');
          return;
        }
        const task = {
          id: 'local-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
          content,
          done: false,
          createdAt: Date.now(),
        };
        const nextList = readLocalTasks(sessionId).concat(task);
        writeLocalTasks(sessionId, nextList);
        setLocalTasks(nextList);
        setDraft('');
        setError('');
        setComposer(true);
        if (inputRef.current) inputRef.current.focus();
      }, [draft, sessionId]);

      const serverItems = (data && data.items) || [];
      const localItems = localTasks.map((task) => ({
        id: task.id,
        content: task.content,
        status: task.done ? 'completed' : 'pending',
        done: Boolean(task.done),
        category: 'local',
        categoryLabel: '我加的',
        priority: 'normal',
        local: true,
      }));
      const items = localItems.concat(serverItems);
      itemsRef.current = items;

      const counts = { total: items.length, done: 0, pending: 0, inProgress: 0 };
      const categoryMap = new Map();
      for (const item of items) {
        if (item.done) counts.done += 1;
        else if (item.status === 'in_progress') counts.inProgress += 1;
        else counts.pending += 1;
        const known = categoryMap.get(item.category) || {
          key: item.category,
          label: item.categoryLabel,
          total: 0,
          done: 0,
        };
        known.total += 1;
        if (item.done) known.done += 1;
        categoryMap.set(item.category, known);
      }
      const badges = [...categoryMap.values()];

      const visible = useMemo(() => {
        let list = items.slice();
        if (filter === 'open') list = list.filter((item) => !item.done);
        if (filter === 'done') list = list.filter((item) => item.done);
        if (category !== 'all') list = list.filter((item) => item.category === category);
        if (sort === 'manual') {
          const rankOf = new Map();
          order.forEach((id, index) => rankOf.set(id, index));
          list.sort((a, b) => {
            const ra = rankOf.has(a.id) ? rankOf.get(a.id) : Number.MAX_SAFE_INTEGER;
            const rb = rankOf.has(b.id) ? rankOf.get(b.id) : Number.MAX_SAFE_INTEGER;
            return ra - rb;
          });
          return list;
        }
        if (sort === 'status') {
          list.sort((a, b) => {
            const rank = (item) => (item.done ? 2 : item.status === 'in_progress' ? 0 : 1);
            return rank(a) - rank(b) || priorityRank(a.priority) - priorityRank(b.priority);
          });
        } else {
          list.sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority) || Number(a.done) - Number(b.done));
        }
        return list;
      }, [items, filter, category, sort, order]);

      visibleRef.current = visible;

      const groups = useMemo(() => {
        if (sort === 'manual') return [[null, visible]];
        const bucket = new Map();
        for (const item of visible) {
          const key = sort === 'status'
            ? statusLabel(item.status, item.done)
            : priorityLabel(item.priority) + '优先级';
          if (!bucket.has(key)) bucket.set(key, []);
          bucket.get(key).push(item);
        }
        return [...bucket.entries()];
      }, [visible, sort]);

      const undone = counts.total - counts.done;
      const percent = counts.total === 0 ? 0 : Math.round((counts.done / counts.total) * 100);

      const trigger = h('button', {
        type: 'button',
        className: 'tb-trigger',
        'data-open': open ? 'true' : 'false',
        title: '会话任务清单',
        onClick: () => setOpen((value) => !value),
      },
      h('svg', { width: 14, height: 14, viewBox: '0 0 16 16', 'aria-hidden': true },
        h('rect', { x: 1.5, y: 2.5, width: 13, height: 11, rx: 2.5, fill: 'none', stroke: 'currentColor', strokeWidth: 1.3 }),
        h('path', { d: 'M4.6 6.2l1.2 1.2 2-2.4', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round' }),
        h('path', { d: 'M4.6 10.6l1.2 1.2 2-2.4', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round' }),
        h('path', { d: 'M9.6 6.3h2.4M9.6 10.7h2.4', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round' })),
      h('span', null, '任务清单'),
      undone > 0 ? h('span', { className: 'tb-badge' }, String(undone)) : null);

      let drawer = null;
      let ghostEl = null;
      if (open) {
        const header = h('div', {
          className: 'tb-head',
          onPointerDown: beginDrag,
          'data-dragging': dragging ? 'true' : 'false',
        },
          h('span', { className: 'tb-title' }, '会话任务清单'),
          h('button', {
            type: 'button',
            className: 'tb-close',
            onPointerDown: (event) => event.stopPropagation(),
            onClick: () => setOpen(false),
            title: '关闭',
            'aria-label': '关闭',
          }, h('svg', { width: 17, height: 17, viewBox: '0 0 16 16', 'aria-hidden': true },
            h('path', {
              d: 'M3 3l10 10M13 3l-10 10',
              fill: 'none',
              stroke: 'currentColor',
              strokeWidth: 1.5,
              strokeLinecap: 'round',
            }))));

        const progress = h('div', null,
          h('div', { className: 'tb-progress' }, h('i', { style: { width: percent + '%' } })),
          h('div', { className: 'tb-meta' },
            h('span', null, '完成 ' + counts.done + ' / ' + counts.total + '（' + percent + '%）'),
            h('span', null, '进行中 ' + counts.inProgress)));

        const filterRow = h('div', { className: 'tb-row' },
          FILTERS.map((entry) => h('button', {
            key: entry.key,
            type: 'button',
            className: 'tb-chip',
            'data-active': filter === entry.key ? 'true' : 'false',
            onClick: () => setFilter(entry.key),
          }, entry.label)),
          h('span', { style: { flex: 1 } }),
          SORTS.map((entry) => h('button', {
            key: entry.key,
            type: 'button',
            className: 'tb-chip',
            'data-active': sort === entry.key ? 'true' : 'false',
            onClick: () => setSort(entry.key),
          }, entry.label)));

        const categoryRow = badges.length === 0 ? null : h('div', { className: 'tb-row' },
          h('button', {
            type: 'button',
            className: 'tb-chip',
            'data-active': category === 'all' ? 'true' : 'false',
            onClick: () => setCategory('all'),
          }, '全部类别'),
          badges.map((entry) => h('button', {
            key: entry.key,
            type: 'button',
            className: 'tb-chip',
            'data-active': category === entry.key ? 'true' : 'false',
            onClick: () => setCategory(entry.key),
          }, entry.label + ' ' + entry.done + '/' + entry.total)));

        const renderRow = (item) => {
          if (dragState && dragState.id === item.id) return null;
          return h('div', {
            key: item.id,
            ref: (el) => {
              if (el) rowRefs.current.set(item.id, el);
              else rowRefs.current.delete(item.id);
            },
            className: 'tb-item',
            'data-done': item.done ? 'true' : 'false',
            onClick: (event) => {
              if (event.target.closest && event.target.closest('button')) return;
              if (suppressClick.current) {
                suppressClick.current = false;
                return;
              }
              toggle(item);
            },
            onPointerDown: (event) => {
              if (event.pointerType === 'mouse' && event.button !== 0) return;
              if (event.target.closest && event.target.closest('input,button')) return;
              const rect = event.currentTarget.getBoundingClientRect();
              dragRef.current = {
                id: item.id,
                startX: event.clientX,
                startY: event.clientY,
                offsetX: event.clientX - rect.left,
                offsetY: event.clientY - rect.top,
                w: rect.width,
                h: rect.height,
                active: false,
                index: -1,
              };
            },
          },
          h('button', {
            type: 'button',
            className: 'tb-check',
            role: 'checkbox',
            'aria-checked': item.done ? 'true' : 'false',
            'aria-label': item.content,
            disabled: busy === item.id,
            onPointerDown: (event) => event.stopPropagation(),
            onClick: (event) => {
              event.stopPropagation();
              toggle(item);
            },
          },
          h('svg', { width: 12, height: 12, viewBox: '0 0 16 16', 'aria-hidden': true },
            h('path', { d: 'M3.4 8.4l3 3 6.2-6.4', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }))),
          h('span', { className: 'tb-text' },
            item.content,
            h('span', { className: 'tb-tags' },
              h('span', { className: 'tb-tag' }, item.categoryLabel),
              h('span', { className: 'tb-tag', 'data-priority': item.priority }, priorityLabel(item.priority)))),
          item.local ? h('button', {
            type: 'button',
            className: 'tb-del',
            title: '删除这条',
            'aria-label': '删除这条',
            onClick: (event) => {
              event.preventDefault();
              event.stopPropagation();
              removeLocalTask(item.id);
            },
          }, '×') : null);
        };

        const placeholderSlot = () => h('div', {
          key: 'ph',
          className: 'tb-placeholder',
          style: { height: Math.max(28, dragState ? dragState.h : 40) + 'px' },
        });

        const list = items.length === 0
          ? h('div', { className: 'tb-empty' },
            '这个会话还没有任务清单。',
            h('br'),
            '规划任务（todo_write 或 Markdown 勾选清单）后会自动出现在这里。')
          : visible.length === 0
            ? h('div', { className: 'tb-empty' }, '当前筛选下没有任务。')
            : sort === 'manual'
              ? h('div', null, (() => {
                const rest = visible.filter((item) => !(dragState && dragState.id === item.id));
                const nodes = [];
                if (dragState && dropIndex === 0) nodes.push(placeholderSlot());
                rest.forEach((item, index) => {
                  nodes.push(renderRow(item));
                  if (dragState && dropIndex === index + 1) nodes.push(placeholderSlot());
                });
                return nodes;
              })())
              : groups.map(([label, list]) => h('div', { key: label },
                h('div', { className: 'tb-group' }, label + ' · ' + list.length),
                list.map((item) => renderRow(item))));

        if (dragState) {
          const dragItem = items.find((entry) => entry.id === dragState.id);
          ghostEl = h('div', {
            className: 'tb-ghost',
            ref: ghostRef,
            style: {
              transform: 'translate3d(' + dragPosRef.current.x + 'px,' + dragPosRef.current.y + 'px,0)',
              width: dragState.w + 'px',
              minHeight: dragState.h + 'px',
            },
          },
          h('span', { className: 'tb-check tb-check-static', role: 'presentation', 'aria-checked': dragItem && dragItem.done ? 'true' : 'false' },
            h('svg', { width: 12, height: 12, viewBox: '0 0 16 16', 'aria-hidden': true },
              h('path', { d: 'M3.4 8.4l3 3 6.2-6.4', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }))),
          h('span', { className: 'tb-text' },
            dragItem ? dragItem.content : '',
            dragItem ? h('span', { className: 'tb-tags' },
              h('span', { className: 'tb-tag' }, dragItem.categoryLabel),
              h('span', { className: 'tb-tag', 'data-priority': dragItem.priority }, priorityLabel(dragItem.priority))) : null));
        }

        const body = h('div', { className: 'tb-body' },
          progress,
          filterRow,
          categoryRow,
          error ? h('div', { className: 'tb-error' }, error) : null,
          list);

        const sourceBase = data && data.source === 'todo_write'
          ? '来源：任务清单工具'
          : data && data.source === 'checkbox'
            ? '来源：对话中的勾选清单'
            : '来源：等待规划';
        const sourceText = localItems.length > 0
          ? sourceBase + ' + 我加的 ' + localItems.length
          : sourceBase;

        const foot = h('div', { className: 'tb-foot' },
          h('span', null, sourceText),
          h('span', null, sort === 'status' ? '按状态排序' : sort === 'manual' ? '自定义排序 · 可拖动' : '按优先级排序'));

        const composerFab = h('button', {
          type: 'button',
          className: 'tb-fab',
          'data-open': composer ? 'true' : 'false',
          title: '添加任务',
          'aria-label': '添加任务',
          'aria-expanded': composer ? 'true' : 'false',
          tabIndex: composer ? -1 : 0,
          style: { borderRadius: '50%' },
          onClick: () => setComposer(true),
        },
        h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': true },
          h('path', { d: 'M8 3v10M3 8h10', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' })));

        const composerBar = h('div', {
          ref: composerRef,
          className: 'tb-composer',
          'data-open': composer ? 'true' : 'false',
          role: 'group',
          'aria-label': '添加任务',
        },
        h('div', { className: 'tb-sheet' },
        h('input', {
          ref: inputRef,
          type: 'text',
          className: 'tb-composer-input',
          value: draft,
          placeholder: '加一条任务，回车确认',
          maxLength: 200,
          tabIndex: composer ? 0 : -1,
          onChange: (event) => setDraft(event.target.value),
          onKeyDown: (event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              addTask();
            }
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              setComposer(false);
              setDraft('');
            }
          },
        }),
        h('span', { className: 'tb-composer-count' }, draft.trim().length > 0 ? draft.trim().length + '/200' : '')));

        drawer = h('div', {
          key: 'panel',
          className: 'tb-drawer',
          role: 'dialog',
          'aria-label': '会话任务清单',
          style: Object.assign({}, pos ? { left: pos.x + 'px', top: pos.y + 'px' } : { visibility: 'hidden' }),
        }, header, body, foot, composerBar, composerFab);
      }

      let overlay = null;
      if (drawer) {
        overlay = drawer;
        if (ReactDOM && typeof ReactDOM.createPortal === 'function') {
          overlay = ReactDOM.createPortal(drawer, document.body);
        }
      }

      let ghostNode = null;
      if (ghostEl) {
        ghostNode = ReactDOM && typeof ReactDOM.createPortal === 'function'
          ? ReactDOM.createPortal(ghostEl, document.body)
          : ghostEl;
      }

      return h(React.Fragment, null, trigger, overlay, ghostNode);
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        try {
          const style = document.createElement('style');
          style.setAttribute('data-dsh-todo-board', '');
          style.textContent = CSS;
          document.head.appendChild(style);
          if (ctx.effect) {
            ctx.effect(() => () => {
              style.remove();
            });
          }
        } catch {
          // Styling is best-effort; the drawer still renders unstyled.
        }

        ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
          name: 'conversation.session.header.utilities',
          id: 'dsh-todo-board',
          order: 30,
        }, TodoBoardEntry));
      },
    };
  },
});
