const IN_PROGRESS_TTL_MS = 5 * 60 * 1000; // 5분 TTL
const COMPLETED_TTL_MS = 10 * 60 * 1000; // 10분 TTL

const inProgressMap = new Map(); // key -> expiresAt
const completedMap = new Map(); // key -> expiresAt

function buildFileKey(filename, filesize) {
  return `${filename}_${filesize}`;
}

function sweepExpired(map) {
  const now = Date.now();
  for (const [key, expiresAt] of map.entries()) {
    if (expiresAt <= now) {
      map.delete(key);
    }
  }
}

function markInProgress(filename, filesize, ttlMs = IN_PROGRESS_TTL_MS) {
  sweepExpired(inProgressMap);
  const key = buildFileKey(filename, filesize);
  inProgressMap.set(key, Date.now() + ttlMs);
}

function markCompleted(filename, filesize, ttlMs = COMPLETED_TTL_MS) {
  sweepExpired(completedMap);
  const key = buildFileKey(filename, filesize);
  completedMap.set(key, Date.now() + ttlMs);
}

function getDuplicateStatus(filename, filesize) {
  sweepExpired(inProgressMap);
  sweepExpired(completedMap);
  const key = buildFileKey(filename, filesize);
  if (inProgressMap.has(key)) {
    return { duplicate: true, status: 'IN_PROGRESS' };
  }
  if (completedMap.has(key)) {
    return { duplicate: true, status: 'COMPLETED' };
  }
  return { duplicate: false, status: 'NONE' };
}

module.exports = {
  markInProgress,
  markCompleted,
  getDuplicateStatus,
};
