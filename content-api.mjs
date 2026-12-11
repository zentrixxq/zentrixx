const pages = new Set(['home', 'store', 'works', 'services']);
export const maxMedia = 15 * 1024 * 1024;

function mediaType(bytes) {
  if (bytes.length < 16) return null;
  if (bytes.readUInt16BE(0) === 0xffd8 && bytes.readUInt16BE(bytes.length - 2) === 0xffd9) return 'image/jpeg';
  if (bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'image/png';
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  if (bytes.toString('ascii', 4, 8) === 'ftyp') return 'video/mp4';
  if (bytes.readUInt32BE(0) === 0x1a45dfa3 && bytes.subarray(0, 128).includes('webm')) return 'video/webm';
  return null;
}

export function decodeMedia(input, RequestError) {
  if (input == null) return {bytes: null, type: null};
  if (typeof input !== 'string') throw new RequestError(400, 'invalid_media');
  const bytes = Buffer.from(input, 'base64');
  const type = mediaType(bytes);
  if (bytes.length > maxMedia || !type || bytes.toString('base64') !== input) {
    throw new RequestError(400, 'invalid_media');
  }
  return {bytes, type};
}

export function serveMedia(req, res, bytes, type) {
  const size = bytes.length;
  const headers = {
    'Content-Type': type,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
    'Accept-Ranges': 'bytes',
  };
  let start = 0;
  let end = size - 1;
  if (req.headers.range) {
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if (range?.[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(end, Number(range[2]));
    } else if (range?.[2]) {
      start = Math.max(0, size - Number(range[2]));
    }
    if (!range || !(range[1] || range[2]) || start > end) {
      res.writeHead(416, {...headers, 'Content-Range': 'bytes */' + size});
      return res.end();
    }
    headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + size;
  }
  headers['Content-Length'] = end - start + 1;
  res.writeHead(req.headers.range ? 206 : 200, headers);
  res.end(req.method === 'HEAD' ? undefined : bytes.subarray(start, end + 1));
}

export function createContentHandler(db, {send, readJson, RequestError}) {
  const columns = 'id, page, title, body, position, published, media_type, media_alt, revision';
  const blocks = db.prepare('SELECT ' + columns + ' FROM site_blocks ORDER BY page, position, id');
  const publicBlocks = db.prepare('SELECT ' + columns + ' FROM site_blocks WHERE page = ? AND published = 1 ORDER BY position, id');
  const copies = db.prepare('SELECT page, title, body FROM site_page_copy');
  const copy = db.prepare('SELECT title, body FROM site_page_copy WHERE page = ?');
  const saveCopy = db.prepare(
    'INSERT INTO site_page_copy VALUES (?, ?, ?) ON CONFLICT(page) DO UPDATE SET title = excluded.title, body = excluded.body'
  );
  const create = db.prepare(`
    INSERT INTO site_blocks (page, title, body, position, published, media_alt, media_type, media)
    VALUES (:page, :title, :body, :position, :published, :alt, :type, :bytes) RETURNING id
  `);
  const update = db.prepare(`
    UPDATE site_blocks SET page = :page, title = :title, body = :body, position = :position,
      published = :published, media_alt = :alt,
      media_type = CASE WHEN :replace = 1 THEN :type ELSE media_type END,
      media = CASE WHEN :replace = 1 THEN :bytes ELSE media END,
      revision = revision + 1
    WHERE id = :id AND revision = :revision
  `);
  const remove = db.prepare('DELETE FROM site_blocks WHERE id = ? AND revision = ?');
  const media = db.prepare('SELECT media_type, media FROM site_blocks WHERE id = ? AND (published = 1 OR ? = 1)');

  function string(value, limit, required = false) {
    if (typeof value !== 'string' || value.length > limit || (required && !value.trim())) {
      throw new RequestError(400, 'invalid_data');
    }
    return value.trim();
  }

  return async function handleContent(req, res, pathname, isAdmin) {
    const file = /^\/api\/content\/media\/(\d+)$/.exec(pathname);
    if (file && ['GET', 'HEAD'].includes(req.method)) {
      const row = await media.get(Number(file[1]), Number(isAdmin));
      if (!row?.media) throw new RequestError(404, 'not_found');
      return serveMedia(req, res, row.media, row.media_type);
    }
    if (pathname === '/api/content' && req.method === 'GET') {
      const page = new URL(req.url, 'http://localhost').searchParams.get('page');
      if (!pages.has(page)) throw new RequestError(400, 'invalid_data');
      return send(res, 200, {copy: await copy.get(page), blocks: await publicBlocks.all(page)});
    }
    if (pathname === '/api/account/admin/content' && req.method === 'GET') {
      return send(res, 200, {copies: await copies.all(), blocks: await blocks.all()});
    }
    if (pathname === '/api/account/admin/content' && req.method === 'PATCH') {
      const {page, title, body} = await readJson(req, 16000);
      if (!pages.has(page)) throw new RequestError(400, 'invalid_data');
      await saveCopy.run(page, string(title, 140), string(body, 2000));
      return send(res, 200, {});
    }
    if (pathname !== '/api/account/admin/blocks') throw new RequestError(404, 'not_found');
    const input = await readJson(req, Math.ceil(maxMedia * 4 / 3) + 32 * 1024);
    if (req.method !== 'POST' && (!Number.isSafeInteger(input.id) || !Number.isSafeInteger(input.revision))) {
      throw new RequestError(400, 'invalid_data');
    }
    if (req.method === 'DELETE') {
      if (!(await remove.run(input.id, input.revision)).changes) throw new RequestError(409, 'changed');
      return send(res, 200, {});
    }
    const {page, position, published} = input;
    if (!pages.has(page) || !Number.isInteger(position) || position < 0 || position > 9999 || typeof published !== 'boolean') {
      throw new RequestError(400, 'invalid_data');
    }
    const {bytes, type} = decodeMedia(input.media, RequestError);
    const fields = {
      page, position, published: Number(published), title: string(input.title, 140, true),
      body: string(input.body, 4000), alt: string(input.alt, 200), bytes, type,
    };
    if (req.method === 'POST') {
      const {id} = await create.get(fields);
      return send(res, 201, {id});
    }
    const {id, revision} = input;
    const replace = Number(Boolean(bytes) || input.removeMedia === true);
    if (!(await update.run({...fields, id, revision, replace})).changes) throw new RequestError(409, 'changed');
    return send(res, 200, {id});
  };
}
