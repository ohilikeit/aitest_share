const ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx", ".txt"];

function isValidFileExtension(filename) {
  if (!filename || typeof filename !== "string") {
    return false;
  }
  const lastDotIndex = filename.lastIndexOf(".");
  if (lastDotIndex === -1) return false;

  const extension = filename.substring(lastDotIndex).toLowerCase();
  return ALLOWED_EXTENSIONS.includes(extension);
}

/**
 * 파일 확장자 검증 및 에러 처리
 * @param {string} filename - 파일명
 * @throws {ApiError} 유효하지 않은 파일 형식일 때
 */
function validateFileExtension(filename) {
  if (!isValidFileExtension(filename)) {
    const ApiError = require("../utils/ApiError");
    throw ApiError.invalidFileType(filename, ALLOWED_EXTENSIONS);
  }
}

module.exports = {
  isValidFileExtension,
  validateFileExtension,
};
