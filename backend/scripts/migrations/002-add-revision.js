export const version = '002';
export const name = 'add-revision';
export const transactional = true;

export const MIGRATION_002_MARKER = '_migration002BackfilledRevision';

/**
 * Backfill missing booking revision to 1 and tag only legacy records changed by this migration.
 */
export async function up(db, session) {
  const opts = session ? { session } : {};
  const result = await db.collection('bookings').updateMany(
    {
      $or: [{ revision: { $exists: false } }, { revision: null }],
    },
    {
      $set: {
        revision: 1,
        [MIGRATION_002_MARKER]: true,
      },
    },
    opts
  );

  return { modifiedCount: result.modifiedCount };
}

/**
 * Unset revision only on records tagged by 002-up that are still at revision 1; refuse if any changed.
 */
export async function down(db, session) {
  const opts = session ? { session } : {};
  const bookings = db.collection('bookings');

  const changedTaggedCount = await bookings.countDocuments(
    {
      [MIGRATION_002_MARKER]: true,
      revision: { $ne: 1 },
    },
    opts
  );

  if (changedTaggedCount > 0) {
    throw new Error(
      `Refusing rollback 002-add-revision: ${changedTaggedCount} tagged booking record(s) have modified revision values`
    );
  }

  const result = await bookings.updateMany(
    {
      [MIGRATION_002_MARKER]: true,
      revision: 1,
    },
    {
      $unset: {
        revision: '',
        [MIGRATION_002_MARKER]: '',
      },
    },
    opts
  );

  return { modifiedCount: result.modifiedCount };
}
