const { isDuplicate, getStoredFilesCount, clearStoredFiles } = require('../../src/utils/duplicateCheck');

// 데이터베이스 모킹
jest.mock('../../tests/mocks/database.mock', () => ({
  findUploadedFile: jest.fn(),
  saveUploadedFile: jest.fn(),
  getUploadedFilesCount: jest.fn(),
  clearAllData: jest.fn(),
  resetMocks: jest.fn()
}));

const mockDatabase = require('../../tests/mocks/database.mock');

describe('중복 검사 로직 단위 테스트 (DB 모킹)', () => {
  beforeEach(() => {
    // 각 테스트 전에 저장된 파일 정보 초기화
    clearStoredFiles();
    
    // 데이터베이스 모킹 리셋
    mockDatabase.resetMocks();
    
    // 기본 모킹 설정
    mockDatabase.findUploadedFile.mockResolvedValue(null);
    mockDatabase.saveUploadedFile.mockResolvedValue({
      id: '1',
      filename: 'test.pdf',
      size: 1024,
      uploadedAt: new Date()
    });
    mockDatabase.getUploadedFilesCount.mockResolvedValue(0);
  });

  describe('isDuplicate 함수 (DB 모킹)', () => {
    test('새로운 파일은 중복이 아님을 반환해야 함', () => {
      // DB에서 파일을 찾지 못함 (새 파일)
      mockDatabase.findUploadedFile.mockResolvedValue(null);
      
      const result = isDuplicate('test.pdf', 1024);
      expect(result).toBe(false);
      expect(mockDatabase.findUploadedFile).toHaveBeenCalledWith('test.pdf', 1024);
    });

    test('동일한 파일명과 크기의 파일은 중복임을 반환해야 함', () => {
      // 첫 번째 업로드 - DB에서 파일을 찾지 못함
      mockDatabase.findUploadedFile.mockResolvedValueOnce(null);
      const firstResult = isDuplicate('test.pdf', 1024);
      expect(firstResult).toBe(false);

      // 두 번째 업로드 - DB에서 파일을 찾음 (중복)
      mockDatabase.findUploadedFile.mockResolvedValueOnce({
        id: '1',
        filename: 'test.pdf',
        size: 1024,
        uploadedAt: new Date()
      });
      const secondResult = isDuplicate('test.pdf', 1024);
      expect(secondResult).toBe(true);
    });

    test('파일명이 같고 크기가 다른 파일은 중복이 아님을 반환해야 함', () => {
      // 첫 번째 업로드
      const firstResult = isDuplicate('test.pdf', 1024);
      expect(firstResult).toBe(false);

      // 크기가 다른 파일 (중복 아님)
      const secondResult = isDuplicate('test.pdf', 2048);
      expect(secondResult).toBe(false);
    });

    test('파일명이 다르고 크기가 같은 파일은 중복이 아님을 반환해야 함', () => {
      // 첫 번째 업로드
      const firstResult = isDuplicate('test1.pdf', 1024);
      expect(firstResult).toBe(false);

      // 파일명이 다른 파일 (중복 아님)
      const secondResult = isDuplicate('test2.pdf', 1024);
      expect(secondResult).toBe(false);
    });

    test('여러 파일의 중복 검사가 정상적으로 작동해야 함', () => {
      // 여러 파일 업로드
      expect(isDuplicate('file1.pdf', 1024)).toBe(false);
      expect(isDuplicate('file2.doc', 2048)).toBe(false);
      expect(isDuplicate('file3.txt', 512)).toBe(false);

      // 중복 파일 검사
      expect(isDuplicate('file1.pdf', 1024)).toBe(true);
      expect(isDuplicate('file2.doc', 2048)).toBe(true);
      expect(isDuplicate('file3.txt', 512)).toBe(true);

      // 새로운 파일 (중복 아님)
      expect(isDuplicate('file4.pdf', 1024)).toBe(false);
    });

    test('대용량 파일명과 크기로도 정상 작동해야 함', () => {
      const largeFilename = 'very_long_filename_with_special_characters_한글_파일명.pdf';
      const largeSize = 10 * 1024 * 1024; // 10MB

      expect(isDuplicate(largeFilename, largeSize)).toBe(false);
      expect(isDuplicate(largeFilename, largeSize)).toBe(true);
    });
  });

  describe('getStoredFilesCount 함수 (DB 모킹)', () => {
    test('초기 상태에서는 0을 반환해야 함', () => {
      mockDatabase.getUploadedFilesCount.mockResolvedValue(0);
      expect(getStoredFilesCount()).toBe(0);
      expect(mockDatabase.getUploadedFilesCount).toHaveBeenCalled();
    });

    test('파일 업로드 후 정확한 개수를 반환해야 함', () => {
      // DB에서 파일 개수 모킹
      mockDatabase.getUploadedFilesCount
        .mockResolvedValueOnce(0)  // 초기 상태
        .mockResolvedValueOnce(1)  // 첫 번째 파일 후
        .mockResolvedValueOnce(2)  // 두 번째 파일 후
        .mockResolvedValueOnce(3); // 세 번째 파일 후

      isDuplicate('file1.pdf', 1024);
      expect(getStoredFilesCount()).toBe(1);

      isDuplicate('file2.doc', 2048);
      expect(getStoredFilesCount()).toBe(2);

      isDuplicate('file3.txt', 512);
      expect(getStoredFilesCount()).toBe(3);
    });

    test('중복 파일은 개수에 포함되지 않아야 함', () => {
      isDuplicate('file1.pdf', 1024);
      expect(getStoredFilesCount()).toBe(1);

      // 중복 파일 업로드 시도
      isDuplicate('file1.pdf', 1024);
      expect(getStoredFilesCount()).toBe(1); // 개수 증가하지 않음
    });
  });

  describe('clearStoredFiles 함수 (DB 모킹)', () => {
    test('저장된 모든 파일 정보를 삭제해야 함', () => {
      // 파일들 업로드
      isDuplicate('file1.pdf', 1024);
      isDuplicate('file2.doc', 2048);
      isDuplicate('file3.txt', 512);
      
      mockDatabase.getUploadedFilesCount.mockResolvedValue(3);
      expect(getStoredFilesCount()).toBe(3);

      // 모든 파일 정보 삭제
      mockDatabase.clearAllData.mockResolvedValue({ success: true });
      clearStoredFiles();
      
      mockDatabase.getUploadedFilesCount.mockResolvedValue(0);
      expect(getStoredFilesCount()).toBe(0);
      expect(mockDatabase.clearAllData).toHaveBeenCalled();
    });

    test('삭제 후 새로운 파일 업로드가 정상 작동해야 함', () => {
      // 파일 업로드
      isDuplicate('file1.pdf', 1024);
      expect(getStoredFilesCount()).toBe(1);

      // 삭제
      clearStoredFiles();
      expect(getStoredFilesCount()).toBe(0);

      // 동일한 파일 다시 업로드 (중복이 아님)
      expect(isDuplicate('file1.pdf', 1024)).toBe(false);
      expect(getStoredFilesCount()).toBe(1);
    });
  });

  describe('메모리 관리 테스트 (DB 모킹)', () => {
    test('최대 저장 파일 수 제한이 정상 작동해야 함', () => {
      const MAX_FILES = 1000;
      
      // DB에서 파일 개수 모킹
      mockDatabase.getUploadedFilesCount.mockResolvedValue(MAX_FILES);
      
      // 최대 개수까지 파일 업로드
      for (let i = 0; i < MAX_FILES; i++) {
        isDuplicate(`file${i}.pdf`, 1024);
      }
      
      expect(getStoredFilesCount()).toBe(MAX_FILES);

      // 추가 파일 업로드 시 오래된 파일이 삭제되어야 함
      mockDatabase.getUploadedFilesCount.mockResolvedValue(MAX_FILES);
      isDuplicate('new_file.pdf', 1024);
      expect(getStoredFilesCount()).toBe(MAX_FILES); // 개수는 유지

      // 첫 번째 파일은 삭제되어 중복이 아님
      mockDatabase.findUploadedFile.mockResolvedValue(null);
      expect(isDuplicate('file0.pdf', 1024)).toBe(false);
    });

    test('메모리 효율성: 대량 파일 처리 후 정상 작동해야 함', () => {
      // 대량의 파일 업로드 시뮬레이션
      for (let i = 0; i < 100; i++) {
        isDuplicate(`test_file_${i}.pdf`, Math.floor(Math.random() * 10000));
      }
      
      expect(getStoredFilesCount()).toBe(100);
      
      // 중복 검사 정상 작동 확인
      expect(isDuplicate('test_file_0.pdf', 1024)).toBe(true);
      expect(isDuplicate('new_unique_file.pdf', 9999)).toBe(false);
    });
  });

  describe('엣지 케이스 테스트 (DB 모킹)', () => {
    test('빈 문자열 파일명 처리', () => {
      mockDatabase.findUploadedFile.mockResolvedValue(null);
      expect(isDuplicate('', 1024)).toBe(false);
      
      mockDatabase.findUploadedFile.mockResolvedValue({
        id: '1',
        filename: '',
        size: 1024,
        uploadedAt: new Date()
      });
      expect(isDuplicate('', 1024)).toBe(true);
    });

    test('0 바이트 파일 크기 처리', () => {
      mockDatabase.findUploadedFile.mockResolvedValue(null);
      expect(isDuplicate('empty.pdf', 0)).toBe(false);
      
      mockDatabase.findUploadedFile.mockResolvedValue({
        id: '1',
        filename: 'empty.pdf',
        size: 0,
        uploadedAt: new Date()
      });
      expect(isDuplicate('empty.pdf', 0)).toBe(true);
    });

    test('특수 문자가 포함된 파일명 처리', () => {
      const specialFilename = '파일명 with spaces & symbols!@#$%.pdf';
      expect(isDuplicate(specialFilename, 1024)).toBe(false);
      expect(isDuplicate(specialFilename, 1024)).toBe(true);
    });

    test('매우 긴 파일명 처리', () => {
      const longFilename = 'a'.repeat(255) + '.pdf';
      expect(isDuplicate(longFilename, 1024)).toBe(false);
      expect(isDuplicate(longFilename, 1024)).toBe(true);
    });
  });
});
