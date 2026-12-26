import mongoose from 'mongoose';

const globalCache = globalThis.__afcMongooseCache || { conn: null, promise: null };
globalThis.__afcMongooseCache = globalCache;

/**
 * Connect to MongoDB using a cached promise for both local and serverless environments.
 */
export async function connectDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    return { ok: false, mode: process.env.VERCEL ? 'unconfigured' : 'local-file' };
  }

  if (globalCache.conn && mongoose.connection.readyState === 1) {
    return { ok: true, mode: 'mongodb' };
  }

  if (!globalCache.promise) {
    globalCache.promise = mongoose
      .connect(uri, { bufferCommands: false, serverSelectionTimeoutMS: 8000 })
      .then((m) => m)
      .catch((err) => {
        globalCache.promise = null;
        throw err;
      });
  }

  globalCache.conn = await globalCache.promise;
  return { ok: true, mode: 'mongodb' };
}
