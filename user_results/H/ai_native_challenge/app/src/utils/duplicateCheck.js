// TTL 기반 메모리 관리로 메모리 누수 방지
const uploadCache = new Map();
const CACHE_TTL = 30 * 60 * 1000; // 30분
const MAX_CACHE_SIZE = 1000; // 최대 1000개 항목

function isDuplicate(filename, filesize, forceUpload = false) {
  const fileKey = `${filename}_${filesize}`;
  const now = Date.now();
  
  // 만료된 항목 정리 (간단한 LRU)
  if (uploadCache.size > MAX_CACHE_SIZE) {
    const oldestKey = uploadCache.keys().next().value;
    uploadCache.delete(oldestKey);
  }
  
  // 강제 업로드 옵션이 활성화된 경우 중복 검사 건너뛰기
  if (forceUpload) {
    uploadCache.set(fileKey, now);
    return false;
  }
  
  // 기존 파일 확인
  if (uploadCache.has(fileKey)) {
    const uploadTime = uploadCache.get(fileKey);
    
    // TTL 확인
    if (now - uploadTime < CACHE_TTL) {
      return { 
        isDuplicate: true, 
        uploadTime: new Date(uploadTime).toISOString(),
        remainingTTL: Math.ceil((CACHE_TTL - (now - uploadTime)) / 1000 / 60) // 분 단위
      };
    } else {
      uploadCache.delete(fileKey); // 만료된 항목 제거
    }
  }
  
  // 새 파일 등록
  uploadCache.set(fileKey, now);
  return false;
}

// 캐시 상태 확인 함수 추가
function getCacheStatus() {
  return {
    totalItems: uploadCache.size,
    maxSize: MAX_CACHE_SIZE,
    ttlMinutes: CACHE_TTL / 1000 / 60
  };
}

module.exports = {
  isDuplicate,
  getCacheStatus,
};
