import path from 'node:path';
import { pathToFileURL } from 'node:url';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../src/config/db.js';
import '../src/config/env.js';
import * as m001 from './migrations/001-initial.js';
import * as m002 from './migrations/002-add-revision.js';

export const MIGRATIONS = [m001, m002].sort((a, b) =>
  a.version.localeCompare(b.version)
);

async function ensureLedger(db) {
  const existing = await db.listCollections({ name: 'schema_migrations' }).toArray();
  if (existing.length === 0) {
    try {
      await db.createCollection('schema_migrations');
    } catch (err) {
      if (err?.code !== 48) throw err;
    }
  }
  await db.collection('schema_migrations').createIndex({ version: 1 }, { unique: true });
}

async function supportsTransactions(db) {
  try {
    const hello = await db.admin().command({ hello: 1 });
    return Boolean(hello.setName);
  } catch {
    return false;
  }
}

/**
 * Inspect applied and pending migrations in ascending version order.
 */
export async function getMigrationStatus(connection = mongoose.connection) {
  const db = connection.db;
  const cols = await db.listCollections({ name: 'schema_migrations' }).toArray();
  const applied =
    cols.length === 0
      ? []
      : await db
          .collection('schema_migrations')
          .find({}, { projection: { _id: 0, version: 1, name: 1, appliedAt: 1 } })
          .sort({ version: 1 })
          .toArray();

  const appliedSet = new Set(applied.map((item) => item.version));
  const pending = MIGRATIONS.filter((m) => !appliedSet.has(m.version)).map((m) => ({
    version: m.version,
    name: m.name,
  }));

  return { applied, pending };
}

/**
 * Run all pending migrations in ascending order.
 */
export async function migrateUp(connection = mongoose.connection) {
  const db = connection.db;
  await ensureLedger(db);

  const { applied } = await getMigrationStatus(connection);
  const appliedSet = new Set(applied.map((item) => item.version));
  const pending = MIGRATIONS.filter((m) => !appliedSet.has(m.version));
  const canTransact = await supportsTransactions(db);

  const executed = [];
  for (const migration of pending) {
    if (migration.transactional && canTransact) {
      const session = connection.getClient().startSession();
      try {
        await session.withTransaction(async () => {
          await migration.up(db, session);
          await db.collection('schema_migrations').insertOne(
            {
              version: migration.version,
              name: migration.name,
              appliedAt: new Date(),
            },
            { session }
          );
        });
      } finally {
        await session.endSession();
      }
    } else {
      await migration.up(db, null);
      await db.collection('schema_migrations').insertOne({
        version: migration.version,
        name: migration.name,
        appliedAt: new Date(),
      });
    }

    executed.push({ version: migration.version, name: migration.name });
  }

  return { executed };
}

/**
 * Roll back only the latest applied migration.
 */
export async function migrateDown(connection = mongoose.connection) {
  const db = connection.db;
  const cols = await db.listCollections({ name: 'schema_migrations' }).toArray();
  if (cols.length === 0) {
    return { rolledBack: null };
  }

  const latest = await db
    .collection('schema_migrations')
    .find({})
    .sort({ version: -1 })
    .limit(1)
    .next();

  if (!latest) {
    return { rolledBack: null };
  }

  const migration = MIGRATIONS.find((m) => m.version === latest.version);
  if (!migration) {
    throw new Error(`Unknown applied migration version: ${latest.version}`);
  }

  const canTransact = await supportsTransactions(db);
  if (migration.transactional && canTransact) {
    const session = connection.getClient().startSession();
    try {
      await session.withTransaction(async () => {
        await migration.down(db, session);
        await db
          .collection('schema_migrations')
          .deleteOne({ version: migration.version }, { session });
      });
    } finally {
      await session.endSession();
    }
  } else {
    await migration.down(db, null);
    await db.collection('schema_migrations').deleteOne({ version: migration.version });
  }

  return {
    rolledBack: { version: migration.version, name: migration.name },
  };
}

async function runCli() {
  const command = process.argv[2];
  if (!['status', 'up', 'down'].includes(command)) {
    console.error('Usage: node scripts/migrate.js <status|up|down>');
    process.exit(1);
  }

  await connectDB();
  try {
    if (command === 'status') {
      const status = await getMigrationStatus();
      console.log('Applied migrations:', status.applied);
      console.log('Pending migrations:', status.pending);
    } else if (command === 'up') {
      const res = await migrateUp();
      console.log('Migrations applied:', res.executed);
    } else if (command === 'down') {
      const res = await migrateDown();
      console.log('Migration rolled back:', res.rolledBack);
    }
  } finally {
    await disconnectDB();
  }
}

const isMain =
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  runCli().catch((err) => {
    console.error('[MigrationError]', err.message);
    process.exit(1);
  });
}
