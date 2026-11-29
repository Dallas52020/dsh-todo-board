/**
 * Host half of @local/dsh-todo-board.
 *
 * Reads the live session log (the only trusted source of what the agent
 * planned), derives a task table from `todo_write` tool calls (falling back to
 * Markdown checkboxes in assistant messages), and exposes it over a small
 * same-origin JSON API so the Client drawer can render and update it.
 */

const PREFIX = '/todo-board/api';

const STATUS_ORDER = { in_progress: 0, pending: 1, completed: 2 };
const PRIORITY_ORDER = { high: 0, normal: 1, low: 2 };

const CATEGORY_RULES = [
  { key: 'research', label: '调研', words: ['调研', '检索', '查证', '资料', '文献', '研究', 'research', 'search'] },
  { key: 'design', label: '设计', words: ['设计', '排版', '布局', '视觉', '图', '样式', 'design', 'layout', 'css'] },
  { key: 'technical', label: '技术', words: ['插件', '代码', '接口', 'api', '构建', '安装', '部署', '修复', 'bug', '回写', 'build', 'deploy'] },
  { key: 'writing', label: '写作', words: ['写', '改稿', '润色', '文案', '正文', '论文', '初稿', 'draft', 'write'] },
  { key: 'review', label: '核对', words: ['核对', '检查', '校验', '验证', '审阅', '校对', 'review', 'check', 'verify'] },
];

const HIGH_WORDS = ['p0', 'p1', '高优先', '紧急', 'urgent', 'critical', '必须', '先做'];
const LOW_WORDS = ['p3', '低优先', '可选', '有空', 'nice to have', 'low'];

function hashId(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function classify(content) {
  const lower = content.toLowerCase();
  for (const rule of CATEGORY_RULES) {
    if (rule.words.some((word) => lower.includes(word))) return rule;
  }
  return { key: 'other', label: '其他' };
}

function priorityOf(content) {
  const lower = content.toLowerCase();
  if (HIGH_WORDS.some((word) => lower.includes(word))) return 'high';
  if (LOW_WORDS.some((word) => lower.includes(word))) return 'low';
  return 'normal';
}

function normalizeStatus(value) {
  if (value === 'completed' || value === 'done') return 'completed';
  if (value === 'in_progress' || value === 'active') return 'in_progress';
  return 'pending';
}

function readTodoWrite(argumentsText) {
  try {
    const parsed = JSON.parse(argumentsText);
    if (Array.isArray(parsed?.todos)) return parsed.todos;
  } catch {
    // A truncated or non-JSON argument payload is not a task table.
  }
  return undefined;
}

function textOf(message) {
  const content = message?.content;
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .filter((block) => block && block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('\n');
}

function parseCheckboxes(text) {
  const found = [];
  for (const line of text.split('\n')) {
    const match = /^\s*[-*+]\s+\[( |x|X)\]\s+(.+?)\s*$/.exec(line);
    if (!match) continue;
    const content = match[2].replace(/[*`]/g, '').trim();
    if (content.length === 0) continue;
    found.push({ content, status: match[1] === ' ' ? 'pending' : 'completed' });
  }
  return found;
}

/** @returns {{items: Array<{id: string, content: string, status: string}>, source: string, seq: number}} */
function deriveRawTasks(session) {
  const events = session.snapshotEvents();
  let latest = undefined;
  let latestSeq = 0;
  let checkboxItems = [];
  let checkboxSeq = 0;

  for (const event of events) {
    if (event.type === 'tool/call' && event.data?.name === 'todo_write') {
      const todos = readTodoWrite(event.data.arguments);
      if (todos) {
        latest = todos;
        latestSeq = event.seq;
      }
      continue;
    }
    if (event.type === 'assistant/message') {
      const items = parseCheckboxes(textOf(event.data?.message));
      if (items.length > 0) {
        checkboxItems = items;
        checkboxSeq = event.seq;
      }
    }
  }

  if (latest) {
    const items = latest
      .filter((todo) => todo && typeof todo.content === 'string' && todo.content.trim().length > 0)
      .map((todo, index) => ({
        content: todo.content.trim(),
        status: normalizeStatus(todo.status),
        index,
      }))
      .map((todo) => ({ ...todo, id: hashId(`${todo.index}:${todo.content}`) }));
    return { items, source: 'todo_write', seq: latestSeq };
  }

  if (checkboxItems.length > 0) {
    const seen = new Set();
    const items = [];
    for (const item of checkboxItems) {
      if (seen.has(item.content)) continue;
      seen.add(item.content);
      items.push({ ...item, index: items.length });
    }
    return {
      items: items.map((todo) => ({ ...todo, id: hashId(`${todo.index}:${todo.content}`) })),
      source: 'checkbox',
      seq: checkboxSeq,
    };
  }

  return { items: [], source: 'none', seq: 0 };
}

function buildState(session, overrides) {
  const raw = deriveRawTasks(session);
  const items = raw.items.map((task) => {
    const category = classify(task.content);
    const override = overrides.get(task.id);
    const done = override === undefined ? task.status === 'completed' : override;
    return {
      id: task.id,
      content: task.content,
      status: done ? 'completed' : task.status === 'completed' ? 'pending' : task.status,
      category: category.key,
      categoryLabel: category.label,
      priority: priorityOf(task.content),
      done,
    };
  });

  const counts = { total: items.length, done: 0, pending: 0, inProgress: 0 };
  const categories = new Map();
  for (const item of items) {
    if (item.done) counts.done += 1;
    else if (item.status === 'in_progress') counts.inProgress += 1;
    else counts.pending += 1;
    const entry = categories.get(item.category) ?? {
      key: item.category,
      label: item.categoryLabel,
      total: 0,
      done: 0,
    };
    entry.total += 1;
    if (item.done) entry.done += 1;
    categories.set(item.category, entry);
  }

  return {
    sessionId: session.id,
    source: raw.source,
    updatedAt: Date.now(),
    items,
    counts,
    categories: [...categories.values()],
  };
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(body);
}

function sendOk(res, value) {
  sendJson(res, 200, { ok: true, value });
}

function sendError(res, status, code, message) {
  sendJson(res, status, { ok: false, error: { code, message } });
}

function trusted(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

async function readJsonBody(req, limit = 64 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error('request body too large');
    chunks.push(chunk);
  }
  if (size === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export const inject = ['webServer'];

export function apply(ctx) {
  /** sessionId -> Map<taskId, boolean done> */
  const overrides = new Map();

  const sessionsOf = () => {
    try {
      return ctx.get('sessions');
    } catch {
      return undefined;
    }
  };

  const resolveSession = (rawId) => {
    if (typeof rawId !== 'string' || rawId.length === 0) return undefined;
    const store = sessionsOf();
    if (!store) return undefined;
    try {
      return store.get(rawId);
    } catch {
      return undefined;
    }
  };

  const overrideMapFor = (sessionId) => {
    let map = overrides.get(sessionId);
    if (!map) {
      map = new Map();
      overrides.set(sessionId, map);
    }
    return map;
  };

  const route = async (req, res) => {
    if (!trusted(req)) {
      sendError(res, 403, 'forbidden', 'cross-origin request rejected');
      return;
    }

    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

    try {
      if (req.method === 'GET' && url.pathname === `${PREFIX}/state`) {
        const session = resolveSession(url.searchParams.get('sessionId'));
        if (!session) {
          sendError(res, 404, 'no-session', 'session is not live in this process');
          return;
        }
        sendOk(res, buildState(session, overrideMapFor(session.id)));
        return;
      }

      if (req.method === 'POST' && url.pathname === `${PREFIX}/toggle`) {
        const body = await readJsonBody(req);
        const session = resolveSession(body.sessionId);
        if (!session) {
          sendError(res, 404, 'no-session', 'session is not live in this process');
          return;
        }
        if (typeof body.id !== 'string' || body.id.length === 0) {
          sendError(res, 400, 'bad-id', 'task id is required');
          return;
        }
        if (typeof body.done !== 'boolean') {
          sendError(res, 400, 'bad-state', 'done must be a boolean');
          return;
        }
        overrideMapFor(session.id).set(body.id, body.done);
        sendOk(res, buildState(session, overrideMapFor(session.id)));
        return;
      }

      sendError(res, 404, 'not-found', 'unknown todo-board route');
    } catch (error) {
      sendError(res, 400, 'bad-request', error instanceof Error ? error.message : String(error));
    }
  };

  const dispose = ctx.webServer.register({ kind: 'prefix', path: '/todo-board', handler: route });
  ctx.effect(() => () => {
    dispose();
    overrides.clear();
  });
}
