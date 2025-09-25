// 인메모리 파일 관리 (메모리 누수 방지)
const uploadedFiles = new Map(); // Set → Map으로 변경 (타임스탬프 저장용)
const MAX_CACHE_SIZE = 1000; // 최대 캐시 크기 제한

function isDuplicate(filename, filesize) {
  const fileKey = `${filename}_${filesize}`;
  
  // 실제 중복 체크 (기존 로직 수정)
  if (uploadedFiles.has(fileKey)) {
    return true; // 중복 파일 감지
  }
  
  // 메모리 누수 방지 - LRU 방식으로 캐시 크기 제한
  if (uploadedFiles.size >= MAX_CACHE_SIZE) {
    // 가장 오래된 파일 정보 삭제 (FIFO 방식)
    const firstKey = uploadedFiles.keys().next().value;
    uploadedFiles.delete(firstKey);
  }
  
  // 새 파일 정보 저장 (타임스탬프 포함)
  uploadedFiles.set(fileKey, Date.now());
  return false; // 새 파일
}

// 메모리 정리 함수 (주기적 실행용)
function cleanupOldFiles() {
  const now = Date.now();
  const oneHour = 60 * 60 * 1000; // 1시간
  
  for (const [key, timestamp] of uploadedFiles.entries()) {
    if (now - timestamp > oneHour) {
      uploadedFiles.delete(key);
    }
  }
}

// 주기적 메모리 정리 (5분마다 실행)
setInterval(cleanupOldFiles, 5 * 60 * 1000);

module.exports = {
  isDuplicate,
};
