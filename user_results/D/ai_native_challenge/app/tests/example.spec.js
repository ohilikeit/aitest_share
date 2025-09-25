const request = require('supertest');
const path = require('path');
const fs = require('fs');
const app = require('../src/server');
const { clearUploadedFiles } = require('../src/utils/duplicateCheck');

describe('이력서 업로드 API 테스트', () => {
    const testFilesDir = path.join(__dirname, 'test_files');
    let server;
    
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

        // 서버 시작 (테스트용)
        server = app.listen(0); // 포트 0은 사용 가능한 포트를 자동 할당
    });

    beforeEach(() => {
        // 각 테스트 전에 중복 체크 상태 초기화
        clearUploadedFiles();
    });

    afterAll(async () => {
        // 서버 종료
        if (server) {
            await new Promise((resolve) => {
                server.close(resolve);
            });
        }
        
        // 테스트 파일 정리
        if (fs.existsSync(testFilesDir)) {
            fs.rmSync(testFilesDir, { recursive: true, force: true });
        }
    });

    test('기본 파일 업로드 테스트 - 성공 케이스', async () => {
        const filePath = path.join(testFilesDir, 'sample_document.pdf');
        const res = await request(app)
            .post('/api/uploads/resume')
            .attach('resume', filePath);
        
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.message).toBe('Resume uploaded successfully!');
        expect(res.body.data).toHaveProperty('filename', 'sample_document.pdf');
        expect(res.body.data).toHaveProperty('size');
        expect(res.body.data).toHaveProperty('mimetype');
        expect(res.body.data).toHaveProperty('uploadId');
        expect(res.body).toHaveProperty('timestamp');
    });

    test('파일 없이 업로드 시도 - 에러 케이스', async () => {
        const res = await request(app)
            .post('/api/uploads/resume');
        
        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
        expect(res.body.error).toBe('NO_FILE_UPLOADED');
        expect(res.body.message).toBe('No file uploaded.');
        expect(res.body).toHaveProperty('timestamp');
    });

    test('잘못된 파일 형식 업로드 - 에러 케이스', async () => {
        const filePath = path.join(testFilesDir, 'profile_photo.jpg');
        const res = await request(app)
            .post('/api/uploads/resume')
            .attach('resume', filePath);
        
        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
        expect(res.body.error).toBe('INVALID_FILE_TYPE');
        expect(res.body.message).toContain('Only PDF, DOC, DOCX, TXT files are allowed');
        expect(res.body).toHaveProperty('timestamp');
    });

    test('대용량 파일 업로드 - 에러 케이스', async () => {
        const filePath = path.join(testFilesDir, 'portfolio.pdf');
        const res = await request(app)
            .post('/api/uploads/resume')
            .attach('resume', filePath);
        
        expect(res.status).toBe(413);
        expect(res.body.success).toBe(false);
        expect(res.body.error).toBe('FILE_TOO_LARGE');
        expect(res.body.message).toContain('File size too large');
        expect(res.body).toHaveProperty('timestamp');
    });

    test('중복 파일 업로드 - 에러 케이스', async () => {
        const filePath = path.join(testFilesDir, 'sample_document.pdf');
        
        // 첫 번째 업로드
        const res1 = await request(app)
            .post('/api/uploads/resume')
            .attach('resume', filePath);
        expect(res1.status).toBe(200);
        
        // 두 번째 업로드 (중복)
        const res2 = await request(app)
            .post('/api/uploads/resume')
            .attach('resume', filePath);
        expect(res2.status).toBe(409);
        expect(res2.body.success).toBe(false);
        expect(res2.body.error).toBe('DUPLICATE_FILE');
        expect(res2.body.message).toBe('Duplicate file detected.');
    });

    test('API 응답 형식 일관성 검증', async () => {
        const filePath = path.join(testFilesDir, 'sample_document.pdf');
        const res = await request(app)
            .post('/api/uploads/resume')
            .attach('resume', filePath);
        
        // 모든 응답이 JSON 형식인지 확인
        expect(res.headers['content-type']).toMatch(/application\/json/);
        
        // 공통 필드 존재 확인
        expect(res.body).toHaveProperty('success');
        expect(res.body).toHaveProperty('timestamp');
        
        if (res.body.success) {
            expect(res.body).toHaveProperty('message');
            expect(res.body).toHaveProperty('data');
            expect(res.body.data).toHaveProperty('processingTime');
        } else {
            expect(res.body).toHaveProperty('error');
            expect(res.body).toHaveProperty('message');
        }
    });

    test('헬스체크 엔드포인트 테스트', async () => {
        const res = await request(app)
            .get('/health');
        
        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty('status', 'healthy');
        expect(res.body).toHaveProperty('timestamp');
        expect(res.body).toHaveProperty('memory');
        expect(res.body).toHaveProperty('uptime');
        expect(res.body.memory).toHaveProperty('heapUsed');
        expect(res.body.memory).toHaveProperty('fileCount');
    });

    test('메모리 사용량 모니터링 테스트', async () => {
        const { getMemoryUsage } = require('../src/utils/duplicateCheck');
        const memory = getMemoryUsage();
        
        expect(memory).toHaveProperty('rss');
        expect(memory).toHaveProperty('heapTotal');
        expect(memory).toHaveProperty('heapUsed');
        expect(memory).toHaveProperty('external');
        expect(memory).toHaveProperty('fileCount');
        expect(typeof memory.heapUsed).toBe('number');
        expect(typeof memory.fileCount).toBe('number');
    });

    test('동시 요청 제한 테스트', async () => {
        const filePath = path.join(testFilesDir, 'sample_document.pdf');
        
        // 동시에 많은 요청을 보내서 제한 테스트
        const promises = Array.from({ length: 60 }, () => 
            request(app)
                .post('/api/uploads/resume')
                .attach('resume', filePath)
        );
        
        const results = await Promise.allSettled(promises);
        
        // 일부 요청은 503 에러를 받아야 함
        const serviceUnavailableCount = results.filter(result => 
            result.status === 'fulfilled' && result.value.status === 503
        ).length;
        
        expect(serviceUnavailableCount).toBeGreaterThan(0);
    });
});