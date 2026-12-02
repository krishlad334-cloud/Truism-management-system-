import mongoose from 'mongoose';

function isTransientMongoError(err) {
  const labels = err?.errorLabels || err?.errorLabelSet;
  if (labels && typeof labels.has === 'function') {
    return (
      labels.has('TransientTransactionError') ||
      labels.has('UnknownTransactionCommitResult')
    );
  }
  return Array.isArray(labels) && labels.includes('TransientTransactionError');
}

/**
 * Execute work inside a MongoDB replica-set transaction with bounded transient conflict retries.
 */
export async function runInTransaction(work, maxRetries = 5) {
  for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
    try {
      let output;
      await mongoose.connection.transaction(async (session) => {
        output = await work(session);
      });
      return output;
    } catch (err) {
      if (isTransientMongoError(err) && attempt < maxRetries) {
        continue;
      }
      throw err;
    }
  }
  throw new Error('Transaction exceeded maximum retry attempts');
}
