import {mkdirSync, readFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {DatabaseSync} from 'node:sqlite';

function bindPostgres(sql) {
  const keys = new Map();
  let count = 0;
  const text = sql.replace(/\?|:([a-z][a-z_]*)/gi, (_, key) => {
    if (!key) return '$' + ++count;
    if (!keys.has(key)) keys.set(key, ++count);
    return '$' + keys.get(key);
  });
  return (executor, args) => executor.query(text,
    keys.size ? Array.from(keys.keys(), key => args[0][key]) : args);
}

export async function openDatabase(databasePath) {
  if (process.env.DATABASE_URL || process.env.ZENTRIXX_DATABASE === 'postgres') {
    const {default: pg} = await import('pg');
    const parse = pg.types.getTypeParser;
    const pool = new pg.Pool({
      ...(process.env.DATABASE_URL ? {connectionString: process.env.DATABASE_URL} : {}),
      types: {getTypeParser: (oid, format) => oid === 20 && format !== 'binary' ? Number : parse(oid, format)},
    });
    pool.on('error', error => console.error('PostgreSQL connection error:', error.code ?? error.name));
    const transaction = async action => {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await action(client);
        await client.query('COMMIT');
        return result;
      } catch (error) {
        try { await client.query('ROLLBACK'); } catch {}
        throw error;
      } finally {
        client.release();
      }
    };
    try {
      await transaction(async client => {
        await client.query('SELECT pg_advisory_xact_lock(726065311)');
        await client.query(readFileSync(new URL('./db/postgres.sql', import.meta.url), 'utf8'));
      });
    } catch (error) {
      await pool.end();
      throw error;
    }
    return {
      dialect: 'postgres',
      prepare(sql) {
        const execute = bindPostgres(sql);
        return {
          execute,
          get: async (...args) => (await execute(pool, args)).rows[0],
          all: async (...args) => (await execute(pool, args)).rows,
          run: async (...args) => ({changes: (await execute(pool, args)).rowCount}),
        };
      },
      batch: entries => transaction(async client => {
        for (const [statement, ...args] of entries) await statement.execute(client, args);
      }),
      close: () => pool.end(),
    };
  }

  mkdirSync(dirname(databasePath), {recursive: true, mode: 0o700});
  const sqlite = new DatabaseSync(databasePath, {timeout: 5000});
  sqlite.exec(readFileSync(new URL('./db/schema.sql', import.meta.url), 'utf8'));
  return {
    dialect: 'sqlite',
    prepare: sql => sqlite.prepare(sql),
    batch(entries) {
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        for (const [statement, ...args] of entries) statement.run(...args);
        sqlite.exec('COMMIT');
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
    close: () => sqlite.close(),
  };
}
