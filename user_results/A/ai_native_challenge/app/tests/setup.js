// Jest 테스트 설정 파일

// 전역 테스트 설정
beforeAll(() => {
  // 테스트 시작 전 전역 설정
  console.log('🧪 테스트 시작');
});

afterAll(() => {
  // 테스트 종료 후 정리
  console.log('✅ 테스트 완료');
});

// 각 테스트 전 설정
beforeEach(() => {
  // 각 테스트 전 공통 설정
});

// 각 테스트 후 설정
afterEach(() => {
  // 각 테스트 후 정리
});

// 전역 테스트 유틸리티 함수
global.testUtils = {
  // 테스트용 파일 생성
  createTestFile: (filename, size, content = 'TEST') => {
    const fs = require('fs');
    const path = require('path');
    const testFilesDir = path.join(__dirname, 'test_files');
    
    if (!fs.existsSync(testFilesDir)) {
      fs.mkdirSync(testFilesDir, { recursive: true });
    }
    
    const filePath = path.join(testFilesDir, filename);
    fs.writeFileSync(filePath, Buffer.alloc(size, content));
    return filePath;
  },
  
  // 테스트용 파일 삭제
  deleteTestFile: (filePath) => {
    const fs = require('fs');
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  },
  
  // 테스트용 디렉토리 정리
  cleanupTestFiles: () => {
    const fs = require('fs');
    const path = require('path');
    const testFilesDir = path.join(__dirname, 'test_files');
    
    if (fs.existsSync(testFilesDir)) {
      fs.rmSync(testFilesDir, { recursive: true, force: true });
    }
  },
  
  // 메모리 사용량 측정
  measureMemoryUsage: () => {
    const memoryUsage = process.memoryUsage();
    return {
      rss: Math.round(memoryUsage.rss / 1024 / 1024),
      heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024),
      heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024),
      external: Math.round(memoryUsage.external / 1024 / 1024)
    };
  },
  
  // 응답 시간 측정
  measureResponseTime: async (requestPromise) => {
    const startTime = Date.now();
    const response = await requestPromise;
    const endTime = Date.now();
    
    return {
      response,
      responseTime: endTime - startTime
    };
  }
};

// Jest 확장 매처
expect.extend({
  toBeValidApiResponse(received) {
    const pass = received && 
                 typeof received === 'object' &&
                 'success' in received &&
                 typeof received.success === 'boolean';
    
    if (pass) {
      return {
        message: () => `expected ${received} not to be a valid API response`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received} to be a valid API response with success property`,
        pass: false,
      };
    }
  },
  
  toHaveValidErrorCode(received) {
    const pass = received && 
                 typeof received === 'object' &&
                 'code' in received &&
                 typeof received.code === 'string' &&
                 received.code.length > 0;
    
    if (pass) {
      return {
        message: () => `expected ${received} not to have a valid error code`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received} to have a valid error code`,
        pass: false,
      };
    }
  }
});

// 전역 타임아웃 설정
jest.setTimeout(30000);
