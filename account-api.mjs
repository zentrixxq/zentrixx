import {createStore} from './store-products.mjs';
import {createContentHandler} from './content-api.mjs';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import {openDatabase} from './database.mjs';
import { promisify } from 'node:util';

const deriveKey = promisify(scrypt);
const sessionSeconds = 7 * 24 * 60 * 60;
const sessionCookie = 'zentrixx_session';
const dummySalt = randomBytes(16);
const dummyHash = Buffer.alloc(64);
const hashPassword = (password, salt) => deriveKey(password, salt, 64, {
  N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024,
});
const tokenDigest = token => createHash('sha256').update(token).digest('hex');

class RequestError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}

function send(res, status, data, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  res.end(JSON.stringify(data));
}

async function readJson(req, limit) {
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
    throw new RequestError(415, 'invalid_data');
  }
  if (Number(req.headers['content-length']) > limit) throw new RequestError(413, 'request_too_large');
  let length = 0;
  const chunks = [];
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > limit) {
      req.resume();
      throw new RequestError(413, 'request_too_large');
    }
    chunks.push(chunk);
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error();
    return data;
  } catch {
    throw new RequestError(400, 'invalid_data');
  }
}

function readName(value) {
  if (typeof value !== 'string' || value.length > 60 || !value.trim() || /[\u0000-\u001f]/.test(value)) {
    throw new RequestError(400, 'invalid_name');
  }
  return value.trim();
}

function readAvatar(value) {
  if (value === null) return null;
  const match = typeof value === 'string' && /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) throw new RequestError(400, 'invalid_avatar');
  const bytes = Buffer.from(match[1], 'base64');
  if (bytes.length > 128 * 1024 || bytes.length < 4 || bytes.toString('base64') !== match[1] ||
      bytes.readUInt16BE(0) !== 0xffd8 || bytes.readUInt16BE(bytes.length - 2) !== 0xffd9) {
    throw new RequestError(400, 'invalid_avatar');
  }
  return value;
}

export async function createAccountHandler(databasePath, port, publicOrigin) {
  const db = await openDatabase(databasePath);
  const store = await createStore(db, {send, readJson, RequestError});
  const handleContent = createContentHandler(db, {send, readJson, RequestError});
  const adminById = db.prepare('SELECT 1 FROM account_admins WHERE account_id = ?');
  const publicProfile = async ({ id, name, email, avatar }) => ({
    name, email, avatar, isAdmin: Boolean(await adminById.get(id)),
  });
  const adminStats = db.prepare(`
    SELECT (SELECT COUNT(*) FROM accounts) AS accounts,
           (SELECT COUNT(*) FROM account_demo_orders) AS orders
  `);
  const adminOrders = db.prepare(`
    SELECT o.id, o.product, o.email, o.method, o.amount, o.created_at, COALESCE(n.note, '') AS note,
      COALESCE(t.title, p.title) AS product_title, COALESCE(s.stage, 'new') AS stage
    FROM account_demo_orders o LEFT JOIN admin_order_notes n ON n.order_id = o.id
    LEFT JOIN admin_order_stages s ON s.order_id = o.id
    LEFT JOIN store_order_titles t ON t.order_id = o.id
    LEFT JOIN store_products p ON p.slug = o.product
    ORDER BY o.created_at DESC, o.id DESC LIMIT 50
  `);
  const saveOrderStage = db.prepare(`
    INSERT INTO admin_order_stages (order_id, stage)
    SELECT id, ? FROM account_demo_orders WHERE id = ?
    ON CONFLICT(order_id) DO UPDATE SET stage = excluded.stage
  `);
  const saveOrderNote = db.prepare(`
    INSERT INTO admin_order_notes (order_id, note)
    SELECT id, ? FROM account_demo_orders WHERE id = ?
    ON CONFLICT(order_id) DO UPDATE SET note = excluded.note
  `);
  const accountByEmail = db.prepare('SELECT * FROM accounts WHERE email = ?');
  const addAccount = db.prepare(`
    INSERT INTO accounts (email, name, salt, password_hash) VALUES (?, ?, ?, ?)
    ON CONFLICT(email) DO NOTHING RETURNING id, email, name, avatar
  `);
  const accountBySession = db.prepare(`
    SELECT accounts.id, email, name, avatar FROM accounts
    JOIN account_sessions ON account_id = accounts.id
    WHERE token_hash = ? AND expires_at > ?
  `);
  const getNotices = db.prepare(`
    SELECT 'welcome' AS kind, NULL AS order_id, created_at, read FROM account_notices WHERE account_id = :account
    UNION ALL
    SELECT 'order', order_id, created_at, read FROM account_order_notices WHERE account_id = :account
    ORDER BY created_at DESC
  `);
  const readNotices = db.prepare('UPDATE account_notices SET read = 1 WHERE account_id = ?');
  const deleteNotices = db.prepare('DELETE FROM account_notices WHERE account_id = ?');
  const readOrderNotices = db.prepare('UPDATE account_order_notices SET read = 1 WHERE account_id = ?');
  const deleteOrderNotices = db.prepare('DELETE FROM account_order_notices WHERE account_id = ?');
  const listOrders = db.prepare(`
    SELECT o.id, o.product, o.amount, o.created_at, 'test' AS status,
      COALESCE(t.title, p.title) AS product_title, CASE WHEN t.title IS NULL OR t.title = p.title THEN p.title_en END AS product_title_en
    FROM account_demo_orders o LEFT JOIN store_order_titles t ON t.order_id = o.id
    LEFT JOIN store_products p ON p.slug = o.product WHERE o.account_id = :account
    UNION ALL
    SELECT d.id, d.product, d.amount, d.created_at, 'draft', p.title, p.title_en
    FROM account_order_drafts d LEFT JOIN store_products p ON p.slug = d.product WHERE d.account_id = :account
    AND NOT EXISTS (
      SELECT 1 FROM account_demo_orders o WHERE o.account_id = d.account_id AND o.product = d.product
    )
    ORDER BY created_at DESC
  `);
  const saveTestOrder = db.prepare(`
    INSERT INTO account_demo_orders (account_id, product, email, promotion, method, amount, created_at)
    SELECT ?, slug, ?, ?, ?, ?, ? FROM store_products
    WHERE slug = ? AND visible = 1 AND price = ?
    ON CONFLICT(account_id, product) DO NOTHING
  `);
  const getTestOrder = db.prepare('SELECT id, amount FROM account_demo_orders WHERE account_id = ? AND product = ?');
  const saveDraft = db.prepare(`
    INSERT INTO account_order_drafts (account_id, product, amount, created_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(account_id, product) DO NOTHING
  `);
  const updateProfile = db.prepare('UPDATE accounts SET name = ?, avatar = ? WHERE id = ?');
  const addSession = db.prepare('INSERT INTO account_sessions VALUES (?, ?, ?)');
  const removeSession = db.prepare('DELETE FROM account_sessions WHERE token_hash = ?');
  const removeExpired = db.prepare('DELETE FROM account_sessions WHERE expires_at <= ?');
  const attempts = new Map();
  const cookieAttributes = 'Path=/; HttpOnly; SameSite=Strict' + (publicOrigin?.protocol === 'https:' ? '; Secure' : '');
  const allowedHosts = new Set(publicOrigin ? [publicOrigin.host] : [`127.0.0.1:${port}`, `localhost:${port}`]);
  const routes = {
    '/api/account/admin': new Set(['GET']),
    '/api/account/admin/content': new Set(['GET', 'PATCH']),
    '/api/account/admin/blocks': new Set(['POST', 'PATCH', 'DELETE']),
    '/api/account/admin/products': new Set(['GET', 'POST', 'PATCH']),
    '/api/account/admin/order-stage': new Set(['PATCH']),
    '/api/content/product-media': new Set(['GET', 'HEAD']),
    '/api/account/admin/order-note': new Set(['PATCH']),
    '/api/content': new Set(['GET']),
    '/api/content/media': new Set(['GET', 'HEAD']),
    '/api/account': new Set(['GET', 'PATCH']),
    '/api/account/register': new Set(['POST']),
    '/api/account/login': new Set(['POST']),
    '/api/account/logout': new Set(['POST']),
    '/api/account/notices': new Set(['GET', 'PATCH', 'DELETE']),
    '/api/account/orders': new Set(['GET', 'POST']),
    '/api/account/checkout': new Set(['POST']),
  };

  async function setSession(user, previousSession) {
    const token = randomBytes(32).toString('base64url');
    const now = Date.now();
    const writes = [[removeExpired, now], [addSession, tokenDigest(token), user.id, now + sessionSeconds * 1000]];
    if (previousSession) writes.push([removeSession, previousSession]);
    await db.batch(writes);
    return `${sessionCookie}=${token}; ${cookieAttributes}; Max-Age=${sessionSeconds}`;
  }

  function currentSession(req) {
    const match = (req.headers.cookie ?? '').match(/(?:^|;\s*)zentrixx_session=([\w-]{43})(?:;|$)/);
    return match ? tokenDigest(match[1]) : null;
  }

  async function authenticate(req, res, pathname, session) {
    const isRegister = pathname === '/api/account/register';
    const now = Date.now();
    const remoteAddress = process.env.ZENTRIXX_TRUST_PROXY === '1' ? req.headers['x-real-ip'] ?? req.socket.remoteAddress : req.socket.remoteAddress;
    const key = `${remoteAddress}:${pathname}`;
    const attempt = attempts.get(key);
    if (attempt?.until > now && attempt.count >= 10) {
      return send(res, 429, { error: 'too_many_attempts' }, {
        'Retry-After': String(Math.ceil((attempt.until - now) / 1000)),
      });
    }
    const input = await readJson(req, 2048);
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = input.password;
    const name = isRegister ? readName(input.name) : null;
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new RequestError(400, 'invalid_email');
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      throw new RequestError(400, 'invalid_password');
    }
    const window = attempts.get(key);
    if (window?.until > now && window.count >= 10) throw new RequestError(429, 'too_many_attempts');
    if (window?.until > now) window.count += 1;
    else attempts.set(key, { count: 1, until: now + 10 * 60 * 1000 });

    let user;
    if (isRegister) {
      const salt = randomBytes(16);
      user = await addAccount.get(email, name, salt, await hashPassword(password, salt));
      if (!user) throw new RequestError(409, 'registration_conflict');
    } else {
      user = await accountByEmail.get(email);
      const passwordHash = await hashPassword(password, user?.salt ?? dummySalt);
      if (!timingSafeEqual(passwordHash, user?.password_hash ?? dummyHash) || !user) {
        throw new RequestError(401, 'invalid_credentials');
      }
    }
    return send(res, isRegister ? 201 : 200, { user: await publicProfile(user) }, {
      'Set-Cookie': await setSession(user, session),
    });
  }

  async function getAdmin(req) {
    const session = currentSession(req);
    const user = session ? await accountBySession.get(session, Date.now()) : null;
    return {user, isAdmin: Boolean(user && await adminById.get(user.id))};
  }

  async function handleAccount(req, res, pathname) {
    const productMedia = /^\/api\/content\/product-media\/([a-z0-9-]+)$/.exec(pathname);
    const route = productMedia ? '/api/content/product-media' : pathname.startsWith('/api/content/media/') ? '/api/content/media' : pathname;
    const methods = routes[route];
    if (!methods) return send(res, 404, { error: 'not_found' });
    if (!methods.has(req.method)) {
      return send(res, 405, { error: 'method_not_allowed' }, { Allow: [...methods].join(', ') });
    }
    const host = req.headers.host;
    const origin = publicOrigin?.origin ?? `http://${host}`;
    if (!allowedHosts.has(host) || (!['GET', 'HEAD'].includes(req.method) && req.headers.origin !== origin)) {
      return send(res, 403, { error: 'invalid_origin' });
    }
    const session = currentSession(req);
    try {
      if (pathname === '/api/account/register' || pathname === '/api/account/login') {
        return await authenticate(req, res, pathname, session);
      }
      if (pathname === '/api/account/logout') {
        if (session) await removeSession.run(session);
        return send(res, 200, { user: null }, {
          'Set-Cookie': `${sessionCookie}=; ${cookieAttributes}; Max-Age=0`,
        });
      }
      if (productMedia) return await store.media(req, res, productMedia[1], (await getAdmin(req)).isAdmin);
      if (pathname === '/api/content' || pathname.startsWith('/api/content/media/')) {
        return await handleContent(req, res, pathname, (await getAdmin(req)).isAdmin);
      }
      if (pathname.startsWith('/api/account/admin')) {
        const {user, isAdmin} = await getAdmin(req);
        if (!user) throw new RequestError(401, 'session_expired');
        if (!isAdmin) throw new RequestError(403, 'forbidden');
        if (pathname === '/api/account/admin') {
          return send(res, 200, { stats: await adminStats.get(), orders: await adminOrders.all() });
        }
        if (pathname === '/api/account/admin/products') return await store.manage(req, res);
        if (pathname === '/api/account/admin/order-stage') {
          const {id, stage} = await readJson(req, 512);
          if (!Number.isSafeInteger(id) || !['new', 'review', 'done'].includes(stage)) {
            throw new RequestError(400, 'invalid_data');
          }
          if (!(await saveOrderStage.run(stage, id)).changes) throw new RequestError(404, 'not_found');
          return send(res, 200, {});
        }
        if (pathname === '/api/account/admin/order-note') {
          const {id, note} = await readJson(req, 8000);
          if (!Number.isSafeInteger(id) || typeof note !== 'string' || note.length > 1000) {
            throw new RequestError(400, 'invalid_data');
          }
          if (!(await saveOrderNote.run(note.trim(), id)).changes) throw new RequestError(404, 'not_found');
          return send(res, 200, {});
        }
        return await handleContent(req, res, pathname, true);
      }
      if (pathname === '/api/account/notices' || pathname === '/api/account/orders' || pathname === '/api/account/checkout') {
        const user = session ? await accountBySession.get(session, Date.now()) : null;
        if (!user) throw new RequestError(401, 'session_expired');
        if (pathname === '/api/account/notices') {
          if (req.method === 'PATCH') {
            await db.batch([[readNotices, user.id], [readOrderNotices, user.id]]);
          }
          if (req.method === 'DELETE') {
            await db.batch([[deleteNotices, user.id], [deleteOrderNotices, user.id]]);
          }
          return send(res, 200, {notices: await getNotices.all({account: user.id})});
        }
        if (pathname === '/api/account/checkout') {
          const { product, email, promotion, method, expectedPrice } = await readJson(req, 2048);
          const offer = await store.get(product);
          if (!offer?.visible || offer.price == null) throw new RequestError(409, 'product_unavailable');
          if (expectedPrice !== undefined && expectedPrice !== offer.price) throw new RequestError(409, 'price_changed');
          if (!['card', 'sbp'].includes(method)) throw new RequestError(400, 'invalid_data');
          if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            throw new RequestError(400, 'invalid_email');
          }
          if (promotion !== '' && promotion !== 'DEMO10') throw new RequestError(400, 'invalid_promotion');
          const price = offer.price;
          const amount = promotion === 'DEMO10' ? Math.round(price * 0.9) : price;
          const created = await saveTestOrder.run(user.id, email.trim(), promotion, method, amount, Date.now(), product, price);
          const order = await getTestOrder.get(user.id, product);
          if (!order) throw new RequestError(409, 'price_changed');
          return send(res, created.changes ? 201 : 200, {order});
        }
        if (req.method === 'POST') {
          const { product } = await readJson(req, 512);
          const offer = await store.get(product);
          if (!offer?.visible || offer.price == null) throw new RequestError(409, 'product_unavailable');
          await saveDraft.run(user.id, product, offer.price, Date.now());
        }
        return send(res, 200, { orders: await listOrders.all({account: user.id}) });
      }
      if (req.method === 'GET') {
        const user = session ? await accountBySession.get(session, Date.now()) : null;
        return send(res, 200, { user: user ? await publicProfile(user) : null });
      }
      if (!session) throw new RequestError(401, 'session_expired');
      const input = await readJson(req, 180 * 1024);
      const user = await accountBySession.get(session, Date.now());
      if (!user) throw new RequestError(401, 'session_expired');
      const name = Object.hasOwn(input, 'name') ? readName(input.name) : user.name;
      const avatar = Object.hasOwn(input, 'avatar') ? readAvatar(input.avatar) : user.avatar;
      await updateProfile.run(name, avatar, user.id);
      return send(res, 200, { user: await publicProfile({ ...user, name, avatar }) });
    } catch (error) {
      if (error instanceof RequestError) return send(res, error.status, { error: error.message });
      console.error('Account request failed:', error.code ?? error.name);
      return send(res, 500, { error: 'unavailable' });
    }
  }

  return {handleAccount, getAdmin, store};
}
