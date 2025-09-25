const uploadedFiles = new Set();
const fileTimestamps = new Map(); // 파일 업로드 시간 추적

// 환경변수에서 설정값 가져오기 (기본값 제공)
const MAX_FILES = parseInt(process.env.MAX_FILES_IN_MEMORY) || 1000; // 최대 저장 파일 수
const CLEANUP_INTERVAL = parseInt(process.env.FILE_CLEANUP_INTERVAL) || 30 * 60 * 1000; // 30분마다 정리
const FILE_EXPIRY_TIME = parseInt(process.env.FILE_EXPIRY_TIME) || 60 * 60 * 1000; // 1시간 후 만료

// 주기적으로 오래된 파일 정보 정리
let cleanupInterval = null;

function startCleanupInterval() {
  if (cleanupInterval) {
    return; // 이미 실행 중이면 중복 실행 방지
  }
  
  cleanupInterval = setInterval(() => {
    const now = Date.now();
    const expiredFiles = [];
    
    for (const [fileKey, timestamp] of fileTimestamps.entries()) {
      if (now - timestamp > FILE_EXPIRY_TIME) {
        expiredFiles.push(fileKey);
      }
    }
    
    // 만료된 파일 정보 제거
    expiredFiles.forEach(fileKey => {
      uploadedFiles.delete(fileKey);
      fileTimestamps.delete(fileKey);
    });
    
    if (expiredFiles.length > 0) {
      console.log(`Cleaned up ${expiredFiles.length} expired file records`);
    }
  }, CLEANUP_INTERVAL);
}

function stopCleanupInterval() {
  if (cleanupInterval) {
    clearInterval(cleanupInterval);
    cleanupInterval = null;
  }
}

// 테스트 환경에서는 정리 작업을 시작하지 않음
if (process.env.NODE_ENV !== 'test') {
  startCleanupInterval();
}

function isDuplicate(filename, filesize) {
  const fileKey = `${filename}_${filesize}`;
  
  // 중복 체크: 이미 존재하는 파일인지 확인
  if (uploadedFiles.has(fileKey)) {
    return true; // 중복 파일
  }
  
  // 메모리 사용량 제한: 최대 파일 수 초과 시 오래된 파일부터 제거
  if (uploadedFiles.size >= MAX_FILES) {
    const oldestFile = fileTimestamps.entries().next().value;
    if (oldestFile) {
      const [oldestKey] = oldestFile;
      uploadedFiles.delete(oldestKey);
      fileTimestamps.delete(oldestKey);
      console.log(`Removed oldest file record: ${oldestKey}`);
    }
  }
  
  // 새 파일이므로 Set에 추가
  uploadedFiles.add(fileKey);
  fileTimestamps.set(fileKey, Date.now());
  
  return false; // 중복이 아님
}

// 현재 저장된 파일 수 조회 (디버깅용)
function getStoredFileCount() {
  return uploadedFiles.size;
}

module.exports = {
  isDuplicate,
  getStoredFileCount,
  startCleanupInterval,
  stopCleanupInterval,
};