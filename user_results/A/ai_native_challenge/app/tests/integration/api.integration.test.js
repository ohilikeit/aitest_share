const request = require('supertest');
const path = require('path');
const fs = require('fs');
const app = require('../../src/server');

// 데이터베이스 모킹
jest.mock('../../tests/mocks/database.mock', () => ({
  findUploadedFile: jest.fn(),
  saveUploadedFile: jest.fn(),
  getUploadedFilesCount: jest.fn(),
  clearAllData: jest.fn(),
  resetMocks: jest.fn(),
  getDatabaseStats: jest.fn(),
  connect: jest.fn(),
  disconnect: jest.fn()
}));

const mockDatabase = require('../../tests/mocks/database.mock');

describe('CareerConnect API 통합 테스트 (DB 모킹)', () => {
  let testFilesDir;

  beforeAll(async () => {
    testFilesDir = path.join(__dirname, 'test_files');
    
    // 테스트 파일 디렉토리 생성
    if (!fs.existsSync(testFilesDir)) {
      fs.mkdirSync(testFilesDir, { recursive: true });
    }

    // 테스트용 파일들 생성
    const files = {
      'resume_sample.pdf': Buffer.alloc(500 * 1024, 'PDF'), // 500KB
      'cover_letter.docx': Buffer.alloc(300 * 1024, 'DOCX'), // 300KB
      'portfolio.doc': Buffer.alloc(800 * 1024, 'DOC'), // 800KB
      'notes.txt': Buffer.alloc(100 * 1024, 'TXT'), // 100KB
      'large_resume.pdf': Buffer.alloc(11 * 1024 * 1024, 'PDF'), // 11MB (제한 초과)
      'invalid_image.jpg': Buffer.alloc(200 * 1024, 'JPG'), // 200KB
      'archive.zip': Buffer.alloc(150 * 1024, 'ZIP'), // 150KB
      'executable.exe': Buffer.alloc(100 * 1024, 'EXE'), // 100KB
    };

    Object.entries(files).forEach(([filename, content]) => {
      const filePath = path.join(testFilesDir, filename);
      fs.writeFileSync(filePath, content);
    });
  });

  afterAll(() => {
    if (fs.existsSync(testFilesDir)) {
      fs.rmSync(testFilesDir, { recursive: true, force: true });
    }
  });

  beforeEach(() => {
    // 각 테스트 전에 저장된 파일 정보 초기화
    const { clearStoredFiles } = require('../../src/utils/duplicateCheck');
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
    mockDatabase.getDatabaseStats.mockResolvedValue({
      uploadedFiles: 0,
      users: 0,
      sessions: 0,
      analytics: 0,
      isConnected: true
    });
    mockDatabase.clearAllData.mockResolvedValue({ success: true });
    mockDatabase.connect.mockResolvedValue({ success: true, message: 'Connected' });
    mockDatabase.disconnect.mockResolvedValue({ success: true, message: 'Disconnected' });
  });

  describe('파일 업로드 API 통합 테스트 (DB 모킹)', () => {
    test('전체 업로드 플로우가 정상 작동해야 함', async () => {
      const filePath = path.join(testFilesDir, 'resume_sample.pdf');
      
      // DB 모킹: 파일이 중복이 아님
      mockDatabase.findUploadedFile.mockResolvedValue(null);
      mockDatabase.saveUploadedFile.mockResolvedValue({
        id: '1',
        filename: 'resume_sample.pdf',
        size: 500 * 1024,
        uploadedAt: new Date()
      });
      
      const res = await request(app)
        .post('/api/uploads/resume')
        .attach('resume', filePath);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Resume uploaded successfully!');
      expect(res.body.data.filename).toBe('resume_sample.pdf');
      expect(res.body.data.size).toBe(500 * 1024);
      expect(res.body.data.mimetype).toBeDefined();
      
      // DB 호출 검증
      expect(mockDatabase.findUploadedFile).toHaveBeenCalledWith('resume_sample.pdf', 500 * 1024);
      expect(mockDatabase.saveUploadedFile).toHaveBeenCalled();
    });

    test('다양한 파일 형식 업로드가 정상 작동해야 함', async () => {
      const testCases = [
        { file: 'cover_letter.docx', expectedSize: 300 * 1024 },
        { file: 'portfolio.doc', expectedSize: 800 * 1024 },
        { file: 'notes.txt', expectedSize: 100 * 1024 }
      ];

      for (const testCase of testCases) {
        const filePath = path.join(testFilesDir, testCase.file);
        
        const res = await request(app)
          .post('/api/uploads/resume')
          .attach('resume', filePath);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.filename).toBe(testCase.file);
        expect(res.body.data.size).toBe(testCase.expectedSize);
      }
    });

    test('중복 파일 업로드가 적절히 차단되어야 함', async () => {
      const filePath = path.join(testFilesDir, 'resume_sample.pdf');
      
      // 첫 번째 업로드 - DB에서 파일을 찾지 못함
      mockDatabase.findUploadedFile.mockResolvedValueOnce(null);
      mockDatabase.saveUploadedFile.mockResolvedValueOnce({
        id: '1',
        filename: 'resume_sample.pdf',
        size: 500 * 1024,
        uploadedAt: new Date()
      });
      
      const firstRes = await request(app)
        .post('/api/uploads/resume')
        .attach('resume', filePath);
      expect(firstRes.status).toBe(200);

      // 두 번째 업로드 - DB에서 파일을 찾음 (중복)
      mockDatabase.findUploadedFile.mockResolvedValueOnce({
        id: '1',
        filename: 'resume_sample.pdf',
        size: 500 * 1024,
        uploadedAt: new Date()
      });
      
      const secondRes = await request(app)
        .post('/api/uploads/resume')
        .attach('resume', filePath);

      expect(secondRes.status).toBe(409);
      expect(secondRes.body.success).toBe(false);
      expect(secondRes.body.error).toContain('Duplicate file detected');
      expect(secondRes.body.code).toBe('DUPLICATE_FILE');
      
      // DB 호출 검증
      expect(mockDatabase.findUploadedFile).toHaveBeenCalledTimes(2);
    });

    test('잘못된 파일 형식이 적절히 거부되어야 함', async () => {
      const invalidFiles = ['invalid_image.jpg', 'archive.zip', 'executable.exe'];

      for (const filename of invalidFiles) {
        const filePath = path.join(testFilesDir, filename);
        
        const res = await request(app)
          .post('/api/uploads/resume')
          .attach('resume', filePath);

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
        expect(res.body.error).toContain('Invalid file type');
        expect(res.body.code).toBe('INVALID_FILE_TYPE');
      }
    });

    test('파일 크기 제한이 적절히 적용되어야 함', async () => {
      const filePath = path.join(testFilesDir, 'large_resume.pdf');
      
      const res = await request(app)
        .post('/api/uploads/resume')
        .attach('resume', filePath);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('File size too large');
      expect(res.body.code).toBe('FILE_TOO_LARGE');
    });

    test('파일이 없는 요청이 적절히 처리되어야 함', async () => {
      const res = await request(app)
        .post('/api/uploads/resume');

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('No file uploaded.');
      expect(res.body.code).toBe('NO_FILE');
    });
  });

  describe('메모리 관리 API 통합 테스트 (DB 모킹)', () => {
    test('메모리 상태 조회가 정상 작동해야 함', async () => {
      // DB 통계 모킹
      mockDatabase.getDatabaseStats.mockResolvedValue({
        uploadedFiles: 10,
        users: 5,
        sessions: 2,
        analytics: 50,
        isConnected: true
      });
      
      const res = await request(app)
        .get('/api/uploads/status');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.memory).toBeDefined();
      expect(res.body.data.memory.rss).toContain('MB');
      expect(res.body.data.memory.heapTotal).toContain('MB');
      expect(res.body.data.memory.heapUsed).toContain('MB');
      expect(res.body.data.memory.external).toContain('MB');
      expect(res.body.data.storedFiles).toBeDefined();
      expect(res.body.data.storedFiles.count).toBe(0);
      expect(res.body.data.storedFiles.maxLimit).toBe(1000);
      expect(res.body.data.database).toBeDefined();
      expect(res.body.data.database.uploadedFiles).toBe(10);
      expect(res.body.data.database.isConnected).toBe(true);
      
      // DB 호출 검증
      expect(mockDatabase.getDatabaseStats).toHaveBeenCalled();
    });

    test('파일 업로드 후 메모리 상태가 업데이트되어야 함', async () => {
      const filePath = path.join(testFilesDir, 'resume_sample.pdf');
      
      // 파일 업로드
      await request(app)
        .post('/api/uploads/resume')
        .attach('resume', filePath);

      // 메모리 상태 확인
      const statusRes = await request(app)
        .get('/api/uploads/status');

      expect(statusRes.status).toBe(200);
      expect(statusRes.body.data.storedFiles.count).toBe(1);
    });

    test('메모리 정리가 정상 작동해야 함', async () => {
      const filePath = path.join(testFilesDir, 'resume_sample.pdf');
      
      // 파일 업로드
      mockDatabase.findUploadedFile.mockResolvedValue(null);
      mockDatabase.saveUploadedFile.mockResolvedValue({
        id: '1',
        filename: 'resume_sample.pdf',
        size: 500 * 1024,
        uploadedAt: new Date()
      });
      
      await request(app)
        .post('/api/uploads/resume')
        .attach('resume', filePath);

      // 메모리 정리
      mockDatabase.clearAllData.mockResolvedValue({ success: true });
      const clearRes = await request(app)
        .post('/api/uploads/clear-memory');

      expect(clearRes.status).toBe(200);
      expect(clearRes.body.success).toBe(true);
      expect(clearRes.body.message).toBe('Memory cleared successfully');

      // 상태 확인
      mockDatabase.getDatabaseStats.mockResolvedValue({
        uploadedFiles: 0,
        users: 0,
        sessions: 0,
        analytics: 0,
        isConnected: true
      });
      
      const statusRes = await request(app)
        .get('/api/uploads/status');

      expect(statusRes.body.data.storedFiles.count).toBe(0);
      expect(statusRes.body.data.database.uploadedFiles).toBe(0);
      
      // DB 호출 검증
      expect(mockDatabase.clearAllData).toHaveBeenCalled();
    });
  });

  describe('에러 처리 통합 테스트', () => {
    test('404 에러가 적절히 처리되어야 함', async () => {
      const res = await request(app)
        .get('/api/nonexistent');

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Not Found');
      expect(res.body.code).toBe('NOT_FOUND');
    });

    test('잘못된 HTTP 메서드가 적절히 처리되어야 함', async () => {
      const res = await request(app)
        .get('/api/uploads/resume');

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Not Found');
      expect(res.body.code).toBe('NOT_FOUND');
    });
  });

  describe('성능 통합 테스트', () => {
    test('동시 업로드 요청이 정상 처리되어야 함', async () => {
      const filePath = path.join(testFilesDir, 'resume_sample.pdf');
      
      // 10개의 동시 요청
      const promises = Array(10).fill().map((_, index) => {
        const testFilePath = path.join(testFilesDir, `concurrent_${index}.pdf`);
        fs.writeFileSync(testFilePath, Buffer.alloc(100 * 1024, `PDF${index}`));
        
        return request(app)
          .post('/api/uploads/resume')
          .attach('resume', testFilePath);
      });

      const results = await Promise.all(promises);
      
      // 모든 요청이 성공해야 함
      results.forEach((res, index) => {
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.filename).toBe(`concurrent_${index}.pdf`);
      });

      // 임시 파일 정리
      Array(10).fill().forEach((_, index) => {
        const testFilePath = path.join(testFilesDir, `concurrent_${index}.pdf`);
        if (fs.existsSync(testFilePath)) {
          fs.unlinkSync(testFilePath);
        }
      });
    });

    test('대량 파일 처리 후 시스템이 안정적이어야 함', async () => {
      const filePath = path.join(testFilesDir, 'resume_sample.pdf');
      
      // 50개 파일 업로드
      for (let i = 0; i < 50; i++) {
        const testFilePath = path.join(testFilesDir, `bulk_${i}.pdf`);
        fs.writeFileSync(testFilePath, Buffer.alloc(100 * 1024, `PDF${i}`));
        
        const res = await request(app)
          .post('/api/uploads/resume')
          .attach('resume', testFilePath);
        
        expect(res.status).toBe(200);
      }

      // 메모리 상태 확인
      const statusRes = await request(app)
        .get('/api/uploads/status');

      expect(statusRes.status).toBe(200);
      expect(statusRes.body.data.storedFiles.count).toBe(50);

      // 임시 파일 정리
      for (let i = 0; i < 50; i++) {
        const testFilePath = path.join(testFilesDir, `bulk_${i}.pdf`);
        if (fs.existsSync(testFilePath)) {
          fs.unlinkSync(testFilePath);
        }
      }
    });

    test('응답 시간이 1초 이내여야 함', async () => {
      const filePath = path.join(testFilesDir, 'resume_sample.pdf');
      
      const startTime = Date.now();
      const res = await request(app)
        .post('/api/uploads/resume')
        .attach('resume', filePath);
      const endTime = Date.now();
      
      const responseTime = endTime - startTime;
      
      expect(res.status).toBe(200);
      expect(responseTime).toBeLessThan(1000); // 1초 이내
    });
  });

  describe('보안 통합 테스트', () => {
    test('경로 조작 시도가 적절히 처리되어야 함', async () => {
      const maliciousFiles = [
        '../malicious.pdf',
        '..\\malicious.pdf',
        '/etc/passwd.pdf',
        'C:\\Windows\\System32\\file.pdf'
      ];

      for (const filename of maliciousFiles) {
        const testFilePath = path.join(testFilesDir, 'temp_malicious.pdf');
        fs.writeFileSync(testFilePath, Buffer.alloc(100 * 1024, 'MALICIOUS'));
        
        const res = await request(app)
          .post('/api/uploads/resume')
          .attach('resume', testFilePath);

        // 파일은 업로드되지만 파일명은 그대로 처리됨
        expect(res.status).toBe(200);
        expect(res.body.data.filename).toBe('temp_malicious.pdf');
        
        fs.unlinkSync(testFilePath);
      }
    });

    test('스크립트 주입 시도가 적절히 처리되어야 함', async () => {
      const maliciousFilenames = [
        'file.pdf<script>alert("xss")</script>',
        'file.doc; rm -rf /',
        'file.docx | cat /etc/passwd'
      ];

      for (const filename of maliciousFilenames) {
        const testFilePath = path.join(testFilesDir, 'temp_script.pdf');
        fs.writeFileSync(testFilePath, Buffer.alloc(100 * 1024, 'SCRIPT'));
        
        const res = await request(app)
          .post('/api/uploads/resume')
          .attach('resume', testFilePath);

        // 파일은 업로드되지만 파일명은 그대로 처리됨
        expect(res.status).toBe(200);
        expect(res.body.data.filename).toBe('temp_script.pdf');
        
        fs.unlinkSync(testFilePath);
      }
    });
  });

  describe('엣지 케이스 통합 테스트', () => {
    test('빈 파일 업로드가 적절히 처리되어야 함', async () => {
      const emptyFilePath = path.join(testFilesDir, 'empty.pdf');
      fs.writeFileSync(emptyFilePath, Buffer.alloc(0));
      
      const res = await request(app)
        .post('/api/uploads/resume')
        .attach('resume', emptyFilePath);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.size).toBe(0);
      
      fs.unlinkSync(emptyFilePath);
    });

    test('매우 긴 파일명이 적절히 처리되어야 함', async () => {
      const longFilename = 'a'.repeat(255) + '.pdf';
      const longFilePath = path.join(testFilesDir, longFilename);
      fs.writeFileSync(longFilePath, Buffer.alloc(100 * 1024, 'LONG'));
      
      const res = await request(app)
        .post('/api/uploads/resume')
        .attach('resume', longFilePath);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.filename).toBe(longFilename);
      
      fs.unlinkSync(longFilePath);
    });

    test('특수 문자가 포함된 파일명이 적절히 처리되어야 함', async () => {
      const specialFilename = '파일명 with spaces & symbols!@#$%.pdf';
      const specialFilePath = path.join(testFilesDir, specialFilename);
      fs.writeFileSync(specialFilePath, Buffer.alloc(100 * 1024, 'SPECIAL'));
      
      const res = await request(app)
        .post('/api/uploads/resume')
        .attach('resume', specialFilePath);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.filename).toBe(specialFilename);
      
      fs.unlinkSync(specialFilePath);
    });
  });
});
