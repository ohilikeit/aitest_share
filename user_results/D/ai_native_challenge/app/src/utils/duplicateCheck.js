const uploadedFiles = new Map();
const MAX_FILES = 1000; // 최대 파일 수 제한
const CLEANUP_INTERVAL = 5 * 60 * 1000; // 5분마다 정리
const MAX_AGE = 2 * 60 * 60 * 1000; // 2시간 후 정리 (기존 24시간에서 단축)

// 메모리 사용량 모니터링
function getMemoryUsage() {
  const used = process.memoryUsage();
  return {
    rss: Math.round(used.rss / 1024 / 1024), // MB
    heapTotal: Math.round(used.heapTotal / 1024 / 1024), // MB
    heapUsed: Math.round(used.heapUsed / 1024 / 1024), // MB
    external: Math.round(used.external / 1024 / 1024), // MB
    fileCount: uploadedFiles.size
  };
}

function isDuplicate(filename, filesize) {
  const fileKey = `${filename}_${filesize}`;
  
  // 중복 체크
  if (uploadedFiles.has(fileKey)) {
    return true;
  }
  
  return false;
}

// 파일 업로드 성공 후 호출하는 함수
function markAsUploaded(filename, filesize) {
  const fileKey = `${filename}_${filesize}`;
  
  // 메모리 사용량 체크 - 최대 파일 수 초과 시 오래된 파일부터 삭제
  if (uploadedFiles.size >= MAX_FILES) {
    cleanupOldFiles(MAX_AGE / 2); // 더 적극적으로 정리
  }
  
  uploadedFiles.set(fileKey, {
    filename,
    filesize,
    uploadTime: new Date().toISOString(),
    uploadId: `upload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  });
  
  // 메모리 사용량 로깅 (개발 환경에서만)
  if (process.env.NODE_ENV === 'development') {
    const memory = getMemoryUsage();
    if (memory.fileCount % 100 === 0) { // 100개마다 로깅
      console.log(`Memory usage: ${memory.heapUsed}MB, Files: ${memory.fileCount}`);
    }
  }
}

// 메모리 정리를 위한 함수 개선
function cleanupOldFiles(maxAge = MAX_AGE) {
  const now = new Date().getTime();
  let cleanedCount = 0;
  
  for (const [key, fileInfo] of uploadedFiles.entries()) {
    const fileAge = now - new Date(fileInfo.uploadTime).getTime();
    if (fileAge > maxAge) {
      uploadedFiles.delete(key);
      cleanedCount++;
    }
  }
  
  // 정리된 파일 수 로깅
  if (cleanedCount > 0 && process.env.NODE_ENV === 'development') {
    console.log(`Cleaned up ${cleanedCount} old file records. Remaining: ${uploadedFiles.size}`);
  }
  
  return cleanedCount;
}

// 강제 메모리 정리 (메모리 부족 시 호출)
function forceCleanup() {
  const beforeCount = uploadedFiles.size;
  uploadedFiles.clear();
  console.warn(`Force cleanup: Removed ${beforeCount} file records due to memory pressure`);
}

// 주기적으로 오래된 파일 정보 정리 (메모리 절약)
// 테스트 환경이 아닐 때만 setInterval 실행
if (process.env.NODE_ENV !== 'test') {
  setInterval(() => {
    cleanupOldFiles();
    
    // 메모리 사용량이 너무 높으면 강제 정리
    const memory = getMemoryUsage();
    if (memory.heapUsed > 500) { // 500MB 초과 시
      console.warn(`High memory usage detected: ${memory.heapUsed}MB`);
      forceCleanup();
    }
  }, CLEANUP_INTERVAL);
}

// 테스트를 위한 상태 초기화 함수
function clearUploadedFiles() {
  uploadedFiles.clear();
}

module.exports = {
  isDuplicate,
  markAsUploaded,
  clearUploadedFiles,
  getMemoryUsage,
  cleanupOldFiles,
  forceCleanup,
};

