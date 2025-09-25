const uploadedFiles = new Set();

function isDuplicate(filename, filesize) {
  const fileKey = `${filename}_${filesize}`;
  
  // 업로드된 파일 정보 저장
  uploadedFiles.add(fileKey);
  
  // 기본적으로 새 파일로 처리
  return false;
}

module.exports = {
  isDuplicate,
};
