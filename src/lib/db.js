import dns from 'dns';
import mongoose from 'mongoose';

// Configure public DNS resolvers to handle Node.js SRV resolution issues on Windows
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {
  // Graceful fallback if system does not allow overriding DNS servers
}

const MONGODB_URI = process.env.MONGODB_URI;

/**
 * Global cache for MongoDB connection and resolved URI across Next.js reloads.
 */
let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = {
    conn: null,
    promise: null,
    effectiveUri: null,
  };
}

/**
 * Resolves mongodb+srv:// to direct replica set hosts once and caches the result.
 */
async function getEffectiveUri(rawUri) {
  if (!rawUri || !rawUri.startsWith('mongodb+srv://')) {
    return rawUri;
  }

  // Return cached effective URI if already resolved
  if (cached.effectiveUri) {
    return cached.effectiveUri;
  }

  try {
    const resolver = new dns.promises.Resolver();
    resolver.setServers(['8.8.8.8', '1.1.1.1']);

    const urlPattern = /^mongodb\+srv:\/\/([^:]+):([^@]+)@([^/?]+)(\/[^?]*)?(\?.*)?$/;
    const match = rawUri.match(urlPattern);

    if (!match) return rawUri;

    const [, user, pass, hostname, dbPart = '', queryPart = ''] = match;
    const srvName = `_mongodb._tcp.${hostname}`;

    const [srvRecords, txtRecords] = await Promise.all([
      resolver.resolveSrv(srvName).catch(() => null),
      resolver.resolveTxt(hostname).catch(() => null),
    ]);

    if (!srvRecords || srvRecords.length === 0) {
      cached.effectiveUri = rawUri;
      return rawUri;
    }

    const hostList = srvRecords.map((r) => `${r.name}:${r.port}`).join(',');
    let extraParams = 'ssl=true';

    if (txtRecords && txtRecords.length > 0) {
      const txtJoined = txtRecords.flat().join('&');
      if (txtJoined) {
        extraParams += `&${txtJoined}`;
      }
    }

    const cleanQuery = queryPart ? queryPart.replace(/^\?/, '') : '';
    const fullQuery = cleanQuery ? `${extraParams}&${cleanQuery}` : extraParams;

    cached.effectiveUri = `mongodb://${user}:${pass}@${hostList}${dbPart}?${fullQuery}`;
    return cached.effectiveUri;
  } catch (err) {
    console.warn('SRV resolution fallback encountered error, using raw URI:', err.message);
    cached.effectiveUri = rawUri;
    return rawUri;
  }
}

async function connectDB() {
  // If already connected, return in 0ms without re-querying
  if (mongoose.connection && mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (cached.conn && cached.conn.connection?.readyState === 1) {
    return cached.conn;
  }

  const rawUri = process.env.MONGODB_URI || MONGODB_URI;

  if (!rawUri) {
    throw new Error('Please define the MONGODB_URI environment variable inside .env.local');
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      maxPoolSize: 10,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      family: 4, // Force IPv4 to prevent Windows dual-stack delay
    };

    cached.promise = (async () => {
      const effectiveUri = await getEffectiveUri(rawUri);
      return mongoose.connect(effectiveUri, opts);
    })();
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}

export default connectDB;
