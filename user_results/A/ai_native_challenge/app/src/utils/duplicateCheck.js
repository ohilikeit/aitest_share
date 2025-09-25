const uploadedFiles = new Set();
const MAX_STORED_FILES = 1000; // 최대 저장 파일 수 제한

function isDuplicate(filename, filesize) {
  const fileKey = `${filename}_${filesize}`;
  
  // 중복 파일 검사
  if (uploadedFiles.has(fileKey)) {
    return true; // 중복 파일 발견
  }
  
  // 메모리 관리: 최대 저장 파일 수 초과 시 오래된 파일 제거
  if (uploadedFiles.size >= MAX_STORED_FILES) {
    const firstFile = uploadedFiles.values().next().value;
    uploadedFiles.delete(firstFile);
  }
  
  // 새 파일이므로 저장
  uploadedFiles.add(fileKey);
  return false; // 새 파일
}

function getStoredFilesCount() {
  return uploadedFiles.size;
}

function clearStoredFiles() {
  uploadedFiles.clear();
}

module.exports = {
  isDuplicate,
  getStoredFilesCount,
  clearStoredFiles,
};
