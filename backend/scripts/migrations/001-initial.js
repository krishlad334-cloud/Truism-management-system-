export const version = '001';
export const name = 'initial';
export const transactional = false;

const BUSINESS_COLLECTIONS = [
  'users',
  'destinations',
  'vehicles',
  'packages',
  'bookings',
  'payments',
  'requests',
];

async function ensureCollection(db, collectionName) {
  const existing = await db.listCollections({ name: collectionName }).toArray();
  if (existing.length > 0) {
    return;
  }
  try {
    await db.createCollection(collectionName);
  } catch (err) {
    // Ignore NamespaceExists (48) for idempotency
    if (err?.code !== 48) {
      throw err;
    }
  }
}

/**
 * Create the 7 business collections, schema_migrations ledger, and all required indexes.
 */
export async function up(db) {
  for (const col of [...BUSINESS_COLLECTIONS, 'schema_migrations']) {
    await ensureCollection(db, col);
  }

  await db.collection('schema_migrations').createIndex({ version: 1 }, { unique: true });

  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('destinations').createIndex({ slug: 1 }, { unique: true });
  await db.collection('vehicles').createIndex({ registrationNo: 1 }, { unique: true });

  await db.collection('packages').createIndex({ slug: 1 }, { unique: true });
  await db.collection('packages').createIndex({ destinationId: 1, active: 1 });

  await db.collection('bookings').createIndex({ bookingCode: 1 }, { unique: true });
  await db.collection('bookings').createIndex({ userId: 1, checkoutKey: 1 }, { unique: true });
  await db.collection('bookings').createIndex({ userId: 1, createdAt: -1 });
  await db.collection('bookings').createIndex({ packageId: 1, departureId: 1 });

  await db.collection('payments').createIndex({ bookingId: 1 }, { unique: true });
  await db.collection('payments').createIndex({ reference: 1 }, { unique: true });

  await db.collection('requests').createIndex({ userId: 1, createdAt: -1 });
  await db.collection('requests').createIndex({ type: 1, status: 1 });
  await db.collection('requests').createIndex(
    { bookingId: 1 },
    { unique: true, partialFilterExpression: { status: 'pending' } }
  );
}

/**
 * Drop the 7 business collections only when all of them are completely empty.
 */
export async function down(db) {
  const existing = new Set(
    (await db.listCollections().toArray()).map((entry) => entry.name)
  );

  const nonEmpty = [];
  for (const col of BUSINESS_COLLECTIONS) {
    if (!existing.has(col)) continue;
    const count = await db.collection(col).countDocuments();
    if (count > 0) {
      nonEmpty.push(`${col}(${count})`);
    }
  }

  if (nonEmpty.length > 0) {
    throw new Error(
      `Refusing rollback 001-initial: non-empty collections present [${nonEmpty.join(', ')}]`
    );
  }

  for (const col of BUSINESS_COLLECTIONS) {
    if (existing.has(col)) {
      await db.collection(col).drop();
    }
  }
}
