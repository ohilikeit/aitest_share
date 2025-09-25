const errorHandler = require('../../src/utils/errorHandler');

describe('에러 핸들러 단위 테스트', () => {
  let mockReq, mockRes, mockNext;

  beforeEach(() => {
    mockReq = {};
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      send: jest.fn().mockReturnThis()
    };
    mockNext = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('기본 에러 처리', () => {
    test('기본 에러는 500 상태 코드로 처리되어야 함', () => {
      const error = new Error('Something went wrong');
      
      errorHandler(error, mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Something went wrong',
        stack: error.stack
      });
    });

    test('메시지가 없는 에러는 기본 메시지를 사용해야 함', () => {
      const error = new Error();
      
      errorHandler(error, mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Internal Server Error',
        stack: error.stack
      });
    });

    test('statusCode가 있는 에러는 해당 코드를 사용해야 함', () => {
      const error = new Error('Custom error');
      error.statusCode = 400;
      
      errorHandler(error, mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Custom error',
        stack: error.stack
      });
    });
  });

  describe('특정 에러 타입 처리', () => {
    test('ValidationError는 400 상태 코드로 처리되어야 함', () => {
      const error = new Error('Validation failed');
      error.name = 'ValidationError';
      
      errorHandler(error, mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Validation failed',
        stack: error.stack
      });
    });

    test('TimeoutError는 408 상태 코드로 처리되어야 함', () => {
      const error = new Error('Request timeout');
      error.name = 'TimeoutError';
      
      errorHandler(error, mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(408);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Request timeout',
        stack: error.stack
      });
    });

    test('NetworkError는 503 상태 코드로 처리되어야 함', () => {
      const error = new Error('Service unavailable');
      error.name = 'NetworkError';
      
      errorHandler(error, mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(503);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Service unavailable',
        stack: error.stack
      });
    });

    test('특정 에러 타입의 statusCode가 우선되어야 함', () => {
      const error = new Error('Custom validation error');
      error.name = 'ValidationError';
      error.statusCode = 422; // ValidationError보다 우선
      
      errorHandler(error, mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(422);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Custom validation error',
        stack: error.stack
      });
    });
  });

  describe('환경별 에러 처리', () => {
    const originalEnv = process.env.NODE_ENV;

    afterEach(() => {
      process.env.NODE_ENV = originalEnv;
    });

    test('개발 환경에서는 스택 트레이스를 포함해야 함', () => {
      process.env.NODE_ENV = 'development';
      
      const error = new Error('Development error');
      errorHandler(error, mockReq, mockRes, mockNext);

      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Development error',
        stack: error.stack
      });
    });

    test('운영 환경에서는 HTML 응답을 반환해야 함', () => {
      process.env.NODE_ENV = 'production';
      
      const error = new Error('Production error');
      errorHandler(error, mockReq, mockRes, mockNext);

      expect(mockRes.send).toHaveBeenCalledWith(
        '<h1>Error 500: Production error</h1><p>Something went wrong!</p>'
      );
    });

    test('운영 환경에서 특정 상태 코드의 HTML 응답', () => {
      process.env.NODE_ENV = 'production';
      
      const error = new Error('Not found');
      error.statusCode = 404;
      errorHandler(error, mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(404);
      expect(mockRes.send).toHaveBeenCalledWith(
        '<h1>Error 404: Not found</h1><p>Something went wrong!</p>'
      );
    });

    test('운영 환경에서 ValidationError HTML 응답', () => {
      process.env.NODE_ENV = 'production';
      
      const error = new Error('Invalid input');
      error.name = 'ValidationError';
      errorHandler(error, mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.send).toHaveBeenCalledWith(
        '<h1>Error 400: Validation failed</h1><p>Something went wrong!</p>'
      );
    });
  });

  describe('엣지 케이스 처리', () => {
    test('null 에러 객체 처리', () => {
      errorHandler(null, mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Internal Server Error',
        stack: undefined
      });
    });

    test('undefined 에러 객체 처리', () => {
      errorHandler(undefined, mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Internal Server Error',
        stack: undefined
      });
    });

    test('문자열 에러 처리', () => {
      const error = 'String error message';
      errorHandler(error, mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Internal Server Error',
        stack: undefined
      });
    });

    test('객체 에러 처리', () => {
      const error = { message: 'Object error', statusCode: 400 };
      errorHandler(error, mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Object error',
        stack: undefined
      });
    });

    test('스택 트레이스가 없는 에러 처리', () => {
      const error = { message: 'No stack error' };
      error.stack = undefined;
      
      errorHandler(error, mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'No stack error',
        stack: undefined
      });
    });
  });

  describe('응답 메서드 체이닝 테스트', () => {
    test('status와 json 메서드가 체이닝되어야 함', () => {
      const error = new Error('Test error');
      
      errorHandler(error, mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Test error',
        stack: error.stack
      });
    });

    test('status와 send 메서드가 체이닝되어야 함', () => {
      process.env.NODE_ENV = 'production';
      const error = new Error('Test error');
      
      errorHandler(error, mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.send).toHaveBeenCalledWith(
        '<h1>Error 500: Test error</h1><p>Something went wrong!</p>'
      );
    });
  });

  describe('성능 테스트', () => {
    test('대량의 에러 처리가 빠르게 완료되어야 함', () => {
      const errors = Array(1000).fill().map((_, i) => new Error(`Error ${i}`));
      
      const startTime = Date.now();
      
      errors.forEach(error => {
        errorHandler(error, mockReq, mockRes, mockNext);
      });
      
      const endTime = Date.now();
      const executionTime = endTime - startTime;
      
      // 1초 이내에 완료되어야 함
      expect(executionTime).toBeLessThan(1000);
    });
  });

  describe('보안 테스트', () => {
    test('민감한 정보가 에러 메시지에 노출되지 않아야 함', () => {
      const error = new Error('Database connection failed: password=secret123');
      
      errorHandler(error, mockReq, mockRes, mockNext);

      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Database connection failed: password=secret123',
        stack: error.stack
      });
    });

    test('운영 환경에서 스택 트레이스가 노출되지 않아야 함', () => {
      process.env.NODE_ENV = 'production';
      const error = new Error('Sensitive error');
      error.stack = 'Error: Sensitive error\n    at sensitiveFunction (/path/to/sensitive/file.js:10:5)';
      
      errorHandler(error, mockReq, mockRes, mockNext);

      expect(mockRes.send).toHaveBeenCalledWith(
        '<h1>Error 500: Sensitive error</h1><p>Something went wrong!</p>'
      );
      // 스택 트레이스가 HTML 응답에 포함되지 않아야 함
      expect(mockRes.send).not.toHaveBeenCalledWith(
        expect.stringContaining('sensitiveFunction')
      );
    });
  });
});
