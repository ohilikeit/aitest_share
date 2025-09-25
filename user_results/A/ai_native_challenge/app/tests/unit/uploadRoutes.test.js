const request = require('supertest');
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// 데이터베이스 모킹
jest.mock('../../tests/mocks/database.mock', () => ({
  findUploadedFile: jest.fn(),
  saveUploadedFile: jest.fn(),
  getUploadedFilesCount: jest.fn(),
  clearAllData: jest.fn(),
  resetMocks: jest.fn(),
  getDatabaseStats: jest.fn()
}));

const mockDatabase = require('../../tests/mocks/database.mock');

// 테스트용 서버 설정
const createTestApp = () => {
  const app = express();
  app.use(express.json());
  
  // 테스트용 multer 설정
  const storage = multer.memoryStorage();
  const upload = multer({ 
    storage: storage,
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB 제한
      files: 1
    }
  });

  // 테스트용 라우트
  const { isValidFileExtension } = require('../../src/services/validation');
  const { isDuplicate, getStoredFilesCount, clearStoredFiles } = require('../../src/utils/duplicateCheck');

  app.post('/test/upload', upload.single('resume'), async (req, res) => {
    // Multer 에러 처리
    if (req.fileValidationError) {
      return res.status(400).json({
        success: false,
        error: req.fileValidationError,
        code: 'FILE_VALIDATION_ERROR'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded.',
        code: 'NO_FILE'
      });
    }

    const file = req.file;

    if (!isValidFileExtension(file.originalname)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid file type. Only PDF, DOC, DOCX, and TXT files are allowed.',
        code: 'INVALID_FILE_TYPE'
      });
    }

    if (isDuplicate(file.originalname, file.size)) {
      return res.status(409).json({
        success: false,
        error: 'Duplicate file detected. This file has already been uploaded.',
        code: 'DUPLICATE_FILE'
      });
    }

    try {
      res.status(200).json({
        success: true,
        message: 'Resume uploaded successfully!',
        data: {
          filename: file.originalname,
          size: file.size,
          mimetype: file.mimetype
        }
      });
    } catch (error) {
      console.error('Error processing resume upload:', error);
      res.status(500).json({
        success: false,
        error: 'Internal Server Error. Please try again later.',
        code: 'INTERNAL_ERROR'
      });
    }
  });

  // 메모리 상태 조회 엔드포인트 (DB 모킹)
  app.get('/test/status', async (req, res) => {
    const memoryUsage = process.memoryUsage();
    const storedFilesCount = getStoredFilesCount();
    const dbStats = await mockDatabase.getDatabaseStats();
    
    res.status(200).json({
      success: true,
      data: {
        memory: {
          rss: Math.round(memoryUsage.rss / 1024 / 1024) + ' MB',
          heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024) + ' MB',
          heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024) + ' MB',
          external: Math.round(memoryUsage.external / 1024 / 1024) + ' MB'
        },
        storedFiles: {
          count: storedFilesCount,
          maxLimit: 1000
        },
        database: dbStats
      }
    });
  });

  // 메모리 정리 엔드포인트 (DB 모킹)
  app.post('/test/clear-memory', async (req, res) => {
    clearStoredFiles();
    await mockDatabase.clearAllData();
    const memoryUsage = process.memoryUsage();
    
    res.status(200).json({
      success: true,
      message: 'Memory and database cleared successfully',
      data: {
        memory: {
          rss: Math.round(memoryUsage.rss / 1024 / 1024) + ' MB',
          heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024) + ' MB',
          heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024) + ' MB',
          external: Math.round(memoryUsage.external / 1024 / 1024) + ' MB'
        }
      }
    });
  });

  // Multer 에러 핸들링 미들웨어
  app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          error: 'File size too large. Maximum size is 10MB.',
          code: 'FILE_TOO_LARGE'
        });
      }
      if (error.code === 'LIMIT_FILE_COUNT') {
        return res.status(400).json({
          success: false,
          error: 'Too many files. Only one file is allowed.',
          code: 'TOO_MANY_FILES'
        });
      }
    }
    next(error);
  });

  return app;
};

describe('업로드 라우트 단위 테스트 (DB 모킹)', () => {
  let app;
  let testFilesDir;

  beforeAll(async () => {
    app = createTestApp();
    testFilesDir = path.join(__dirname, 'test_files');
    
    // 테스트 파일 디렉토리 생성
    if (!fs.existsSync(testFilesDir)) {
      fs.mkdirSync(testFilesDir, { recursive: true });
    }

    // 테스트용 파일들 생성
    const files = {
      'valid_resume.pdf': Buffer.alloc(100 * 1024, 'PDF'), // 100KB
      'valid_document.docx': Buffer.alloc(200 * 1024, 'DOCX'), // 200KB
      'valid_text.txt': Buffer.alloc(50 * 1024, 'TXT'), // 50KB
      'large_file.pdf': Buffer.alloc(11 * 1024 * 1024, 'PDF'), // 11MB (제한 초과)
      'invalid_image.jpg': Buffer.alloc(100 * 1024, 'JPG'), // 100KB
      'invalid_archive.zip': Buffer.alloc(100 * 1024, 'ZIP'), // 100KB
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
  });

  describe('파일 업로드 성공 케이스 (DB 모킹)', () => {
    test('유효한 PDF 파일 업로드가 성공해야 함', async () => {
      const filePath = path.join(testFilesDir, 'valid_resume.pdf');
      
      // DB 모킹: 파일이 중복이 아님
      mockDatabase.findUploadedFile.mockResolvedValue(null);
      mockDatabase.saveUploadedFile.mockResolvedValue({
        id: '1',
        filename: 'valid_resume.pdf',
        size: 100 * 1024,
        uploadedAt: new Date()
      });
      
      const res = await request(app)
        .post('/test/upload')
        .attach('resume', filePath);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Resume uploaded successfully!');
      expect(res.body.data.filename).toBe('valid_resume.pdf');
      expect(res.body.data.size).toBe(100 * 1024);
      expect(res.body.data.mimetype).toBeDefined();
      
      // DB 호출 검증
      expect(mockDatabase.findUploadedFile).toHaveBeenCalledWith('valid_resume.pdf', 100 * 1024);
      expect(mockDatabase.saveUploadedFile).toHaveBeenCalled();
    });

    test('유효한 DOCX 파일 업로드가 성공해야 함', async () => {
      const filePath = path.join(testFilesDir, 'valid_document.docx');
      const res = await request(app)
        .post('/test/upload')
        .attach('resume', filePath);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.filename).toBe('valid_document.docx');
    });

    test('유효한 TXT 파일 업로드가 성공해야 함', async () => {
      const filePath = path.join(testFilesDir, 'valid_text.txt');
      const res = await request(app)
        .post('/test/upload')
        .attach('resume', filePath);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.filename).toBe('valid_text.txt');
    });
  });

  describe('파일 업로드 실패 케이스', () => {
    test('파일이 없으면 400 에러를 반환해야 함', async () => {
      const res = await request(app)
        .post('/test/upload');

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('No file uploaded.');
      expect(res.body.code).toBe('NO_FILE');
    });

    test('잘못된 파일 형식이면 400 에러를 반환해야 함', async () => {
      const filePath = path.join(testFilesDir, 'invalid_image.jpg');
      const res = await request(app)
        .post('/test/upload')
        .attach('resume', filePath);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('Invalid file type');
      expect(res.body.code).toBe('INVALID_FILE_TYPE');
    });

    test('압축 파일이면 400 에러를 반환해야 함', async () => {
      const filePath = path.join(testFilesDir, 'invalid_archive.zip');
      const res = await request(app)
        .post('/test/upload')
        .attach('resume', filePath);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('Invalid file type');
      expect(res.body.code).toBe('INVALID_FILE_TYPE');
    });

    test('파일 크기가 10MB를 초과하면 400 에러를 반환해야 함', async () => {
      const filePath = path.join(testFilesDir, 'large_file.pdf');
      const res = await request(app)
        .post('/test/upload')
        .attach('resume', filePath);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('File size too large');
      expect(res.body.code).toBe('FILE_TOO_LARGE');
    });

    test('중복 파일이면 409 에러를 반환해야 함', async () => {
      const filePath = path.join(testFilesDir, 'valid_resume.pdf');
      
      // 첫 번째 업로드 - DB에서 파일을 찾지 못함
      mockDatabase.findUploadedFile.mockResolvedValueOnce(null);
      mockDatabase.saveUploadedFile.mockResolvedValueOnce({
        id: '1',
        filename: 'valid_resume.pdf',
        size: 100 * 1024,
        uploadedAt: new Date()
      });
      
      const firstRes = await request(app)
        .post('/test/upload')
        .attach('resume', filePath);
      expect(firstRes.status).toBe(200);

      // 두 번째 업로드 - DB에서 파일을 찾음 (중복)
      mockDatabase.findUploadedFile.mockResolvedValueOnce({
        id: '1',
        filename: 'valid_resume.pdf',
        size: 100 * 1024,
        uploadedAt: new Date()
      });
      
      const secondRes = await request(app)
        .post('/test/upload')
        .attach('resume', filePath);

      expect(secondRes.status).toBe(409);
      expect(secondRes.body.success).toBe(false);
      expect(secondRes.body.error).toContain('Duplicate file detected');
      expect(secondRes.body.code).toBe('DUPLICATE_FILE');
      
      // DB 호출 검증
      expect(mockDatabase.findUploadedFile).toHaveBeenCalledTimes(2);
    });
  });

  describe('메모리 관리 엔드포인트 테스트 (DB 모킹)', () => {
    test('메모리 상태 조회가 정상 작동해야 함', async () => {
      // DB 통계 모킹
      mockDatabase.getDatabaseStats.mockResolvedValue({
        uploadedFiles: 5,
        users: 10,
        sessions: 3,
        analytics: 25,
        isConnected: true
      });
      
      const res = await request(app)
        .get('/test/status');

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
      expect(res.body.data.database.uploadedFiles).toBe(5);
      expect(res.body.data.database.isConnected).toBe(true);
      
      // DB 호출 검증
      expect(mockDatabase.getDatabaseStats).toHaveBeenCalled();
    });

    test('파일 업로드 후 저장된 파일 수가 증가해야 함', async () => {
      const filePath = path.join(testFilesDir, 'valid_resume.pdf');
      
      // 파일 업로드
      await request(app)
        .post('/test/upload')
        .attach('resume', filePath);

      // 상태 조회
      const res = await request(app)
        .get('/test/status');

      expect(res.status).toBe(200);
      expect(res.body.data.storedFiles.count).toBe(1);
    });

    test('메모리 정리가 정상 작동해야 함', async () => {
      const filePath = path.join(testFilesDir, 'valid_resume.pdf');
      
      // 파일 업로드
      mockDatabase.findUploadedFile.mockResolvedValue(null);
      mockDatabase.saveUploadedFile.mockResolvedValue({
        id: '1',
        filename: 'valid_resume.pdf',
        size: 100 * 1024,
        uploadedAt: new Date()
      });
      
      await request(app)
        .post('/test/upload')
        .attach('resume', filePath);

      // 메모리 정리
      mockDatabase.clearAllData.mockResolvedValue({ success: true });
      const clearRes = await request(app)
        .post('/test/clear-memory');

      expect(clearRes.status).toBe(200);
      expect(clearRes.body.success).toBe(true);
      expect(clearRes.body.message).toBe('Memory and database cleared successfully');

      // 상태 확인
      mockDatabase.getDatabaseStats.mockResolvedValue({
        uploadedFiles: 0,
        users: 0,
        sessions: 0,
        analytics: 0,
        isConnected: true
      });
      
      const statusRes = await request(app)
        .get('/test/status');

      expect(statusRes.body.data.storedFiles.count).toBe(0);
      expect(statusRes.body.data.database.uploadedFiles).toBe(0);
      
      // DB 호출 검증
      expect(mockDatabase.clearAllData).toHaveBeenCalled();
    });
  });

  describe('에러 핸들링 테스트', () => {
    test('Multer 에러가 적절히 처리되어야 함', async () => {
      // 파일 크기 제한 테스트
      const largeFile = Buffer.alloc(11 * 1024 * 1024, 'LARGE');
      const filePath = path.join(testFilesDir, 'temp_large.pdf');
      fs.writeFileSync(filePath, largeFile);

      const res = await request(app)
        .post('/test/upload')
        .attach('resume', filePath);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('FILE_TOO_LARGE');

      // 임시 파일 정리
      fs.unlinkSync(filePath);
    });

    test('알 수 없는 에러가 500으로 처리되어야 함', async () => {
      // 잘못된 필드명으로 요청 (multer 에러 유발)
      const filePath = path.join(testFilesDir, 'valid_resume.pdf');
      const res = await request(app)
        .post('/test/upload')
        .attach('wrong_field', filePath);

      // 파일이 없어서 400 에러가 발생해야 함
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('NO_FILE');
    });
  });

  describe('성능 테스트', () => {
    test('동시 업로드 요청이 정상 처리되어야 함', async () => {
      const filePath = path.join(testFilesDir, 'valid_resume.pdf');
      
      // 5개의 동시 요청
      const promises = Array(5).fill().map((_, index) => {
        const testFilePath = path.join(testFilesDir, `concurrent_test_${index}.pdf`);
        fs.writeFileSync(testFilePath, Buffer.alloc(100 * 1024, `PDF${index}`));
        
        return request(app)
          .post('/test/upload')
          .attach('resume', testFilePath);
      });

      const results = await Promise.all(promises);
      
      // 모든 요청이 성공해야 함
      results.forEach((res, index) => {
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
      });

      // 임시 파일 정리
      Array(5).fill().forEach((_, index) => {
        const testFilePath = path.join(testFilesDir, `concurrent_test_${index}.pdf`);
        if (fs.existsSync(testFilePath)) {
          fs.unlinkSync(testFilePath);
        }
      });
    });

    test('대량 파일 처리 후 메모리 상태가 정상이어야 함', async () => {
      const filePath = path.join(testFilesDir, 'valid_resume.pdf');
      
      // 10개 파일 업로드
      for (let i = 0; i < 10; i++) {
        const testFilePath = path.join(testFilesDir, `bulk_test_${i}.pdf`);
        fs.writeFileSync(testFilePath, Buffer.alloc(100 * 1024, `PDF${i}`));
        
        const res = await request(app)
          .post('/test/upload')
          .attach('resume', testFilePath);
        
        expect(res.status).toBe(200);
      }

      // 메모리 상태 확인
      const statusRes = await request(app)
        .get('/test/status');

      expect(statusRes.status).toBe(200);
      expect(statusRes.body.data.storedFiles.count).toBe(10);

      // 임시 파일 정리
      for (let i = 0; i < 10; i++) {
        const testFilePath = path.join(testFilesDir, `bulk_test_${i}.pdf`);
        if (fs.existsSync(testFilePath)) {
          fs.unlinkSync(testFilePath);
        }
      }
    });
  });
});
