module.exports = {
  // 테스트 환경
  testEnvironment: 'node',
  
  // 테스트 파일 패턴
  testMatch: [
    '**/tests/**/*.test.js',
    '**/tests/**/*.spec.js'
  ],
  
  // 테스트 제외 패턴
  testPathIgnorePatterns: [
    '/node_modules/',
    '/test_files/'
  ],
  
  // 커버리지 설정
  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  
  // 커버리지 수집 대상
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/server.js', // 서버 시작 파일은 제외
    '!**/node_modules/**'
  ],
  
  // 커버리지 임계값
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    }
  },
  
  // 테스트 타임아웃 (30초)
  testTimeout: 30000,
  
  // 설정 파일 위치
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  
  // 모듈 해석
  moduleFileExtensions: ['js', 'json'],
  
  // 변환 설정
  transform: {
    '^.+\\.js$': 'babel-jest'
  },
  
  // 모듈 이름 매핑
  moduleNameMapping: {
    '^@/(.*)$': '<rootDir>/src/$1'
  },
  
  // 테스트 결과 보고서
  verbose: true,
  
  // 병렬 실행
  maxWorkers: '50%',
  
  // 캐시 설정
  cache: true,
  cacheDirectory: '<rootDir>/.jest-cache'
};
