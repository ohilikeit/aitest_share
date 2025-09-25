const request = require('supertest');
const path = require('path');
const fs = require('fs');
const app = require('../src/server');

describe('이력서 업로드 API 테스트', () => {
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

    test('기본 파일 업로드 테스트', async () => {
        const filePath = path.join(testFilesDir, 'sample_document.pdf');
        const res = await request(app)
            .post('/api/uploads/resume')
            .attach('resume', filePath);
        
        // TODO: 필요한 추가 검증을 구현해주세요
        
        console.log('응답 상태:', res.status);
        console.log('응답 본문:', res.body);
        console.log('응답 헤더:', res.headers);
    });

    // TODO: 다양한 시나리오에 대한 테스트를 추가해보세요
});