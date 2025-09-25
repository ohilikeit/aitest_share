const request = require('supertest');
const path = require('path');
const fs = require('fs');
const app = require('../src/server');

describe('이력서 업로드 API 기본 테스트', () => {
    const testFilesDir = path.join(__dirname, 'test_files');
    
    beforeAll(async () => {
        // 테스트 파일 디렉토리 생성
        if (!fs.existsSync(testFilesDir)) {
            fs.mkdirSync(testFilesDir, { recursive: true });
        }

        // 테스트용 파일들 생성
        const files = {
            'sample_document.pdf': Buffer.alloc(100 * 1024, 'PDF'),
            'presentation.pdf': Buffer.alloc(5 * 1024 * 1024, 'PDF'),
            'portfolio.pdf': Buffer.alloc(15 * 1024 * 1024, 'PDF'),
            'profile_photo.jpg': Buffer.alloc(10 * 1024, 'JPG'),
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
        const { clearStoredFiles } = require('../src/utils/duplicateCheck');
        clearStoredFiles();
    });

    test('유효한 PDF 파일 업로드가 성공해야 함', async () => {
        const filePath = path.join(testFilesDir, 'sample_document.pdf');
        const res = await request(app)
            .post('/api/uploads/resume')
            .attach('resume', filePath);
        
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.message).toBe('Resume uploaded successfully!');
        expect(res.body.data.filename).toBe('sample_document.pdf');
        expect(res.body.data.size).toBe(100 * 1024);
        expect(res.body.data.mimetype).toBeDefined();
    });

    test('5MB 파일 업로드가 성공해야 함', async () => {
        const filePath = path.join(testFilesDir, 'presentation.pdf');
        const res = await request(app)
            .post('/api/uploads/resume')
            .attach('resume', filePath);
        
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.filename).toBe('presentation.pdf');
        expect(res.body.data.size).toBe(5 * 1024 * 1024);
    });

    test('15MB 파일 업로드가 실패해야 함 (크기 제한 초과)', async () => {
        const filePath = path.join(testFilesDir, 'portfolio.pdf');
        const res = await request(app)
            .post('/api/uploads/resume')
            .attach('resume', filePath);
        
        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
        expect(res.body.error).toContain('File size too large');
        expect(res.body.code).toBe('FILE_TOO_LARGE');
    });

    test('JPG 파일 업로드가 실패해야 함 (허용되지 않은 형식)', async () => {
        const filePath = path.join(testFilesDir, 'profile_photo.jpg');
        const res = await request(app)
            .post('/api/uploads/resume')
            .attach('resume', filePath);
        
        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
        expect(res.body.error).toContain('Invalid file type');
        expect(res.body.code).toBe('INVALID_FILE_TYPE');
    });

    test('중복 파일 업로드가 실패해야 함', async () => {
        const filePath = path.join(testFilesDir, 'sample_document.pdf');
        
        // 첫 번째 업로드
        const firstRes = await request(app)
            .post('/api/uploads/resume')
            .attach('resume', filePath);
        expect(firstRes.status).toBe(200);

        // 두 번째 업로드 (중복)
        const secondRes = await request(app)
            .post('/api/uploads/resume')
            .attach('resume', filePath);
        
        expect(secondRes.status).toBe(409);
        expect(secondRes.body.success).toBe(false);
        expect(secondRes.body.error).toContain('Duplicate file detected');
        expect(secondRes.body.code).toBe('DUPLICATE_FILE');
    });

    test('파일이 없는 요청이 실패해야 함', async () => {
        const res = await request(app)
            .post('/api/uploads/resume');
        
        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
        expect(res.body.error).toBe('No file uploaded.');
        expect(res.body.code).toBe('NO_FILE');
    });

    test('메모리 상태 조회가 정상 작동해야 함', async () => {
        const res = await request(app)
            .get('/api/uploads/status');
        
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.memory).toBeDefined();
        expect(res.body.data.storedFiles).toBeDefined();
        expect(res.body.data.storedFiles.count).toBe(0);
        expect(res.body.data.storedFiles.maxLimit).toBe(1000);
    });
});