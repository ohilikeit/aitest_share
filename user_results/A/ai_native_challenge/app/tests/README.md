# CareerConnect API 테스트 가이드

## 📋 테스트 구조

```
tests/
├── unit/                    # 단위 테스트
│   ├── duplicateCheck.test.js    # 중복 검사 로직 테스트
│   ├── validation.test.js        # 파일 검증 로직 테스트
│   ├── uploadRoutes.test.js      # 업로드 라우트 테스트
│   └── errorHandler.test.js      # 에러 핸들러 테스트
├── integration/             # 통합 테스트
│   └── api.integration.test.js   # API 통합 테스트
├── example.spec.js          # 기본 테스트 (기존)
├── setup.js                 # 테스트 설정
└── README.md               # 이 파일
```

## 🚀 테스트 실행 방법

### 전체 테스트 실행
```bash
npm test
```

### 단위 테스트만 실행
```bash
npm run test:unit
```

### 통합 테스트만 실행
```bash
npm run test:integration
```

### 테스트 감시 모드 (파일 변경 시 자동 재실행)
```bash
npm run test:watch
```

### 커버리지 리포트 생성
```bash
npm run test:coverage
```

## 📊 테스트 커버리지 목표

- **Branches**: 80% 이상
- **Functions**: 80% 이상
- **Lines**: 80% 이상
- **Statements**: 80% 이상

## 🧪 테스트 카테고리

### 1. 단위 테스트 (Unit Tests)

#### 중복 검사 로직 테스트 (`duplicateCheck.test.js`)
- ✅ 새로운 파일 중복 검사
- ✅ 중복 파일 감지
- ✅ 메모리 관리 (최대 1000개 파일 제한)
- ✅ 엣지 케이스 처리
- ✅ 성능 테스트

#### 파일 검증 로직 테스트 (`validation.test.js`)
- ✅ 허용된 파일 확장자 (PDF, DOC, DOCX, TXT)
- ✅ 허용되지 않은 파일 확장자
- ✅ 엣지 케이스 (null, undefined, 빈 문자열)
- ✅ 특수 문자 및 한글 파일명
- ✅ 보안 테스트 (경로 조작, 스크립트 주입)

#### 업로드 라우트 테스트 (`uploadRoutes.test.js`)
- ✅ 파일 업로드 성공 케이스
- ✅ 파일 업로드 실패 케이스
- ✅ 메모리 관리 엔드포인트
- ✅ Multer 에러 핸들링
- ✅ 성능 테스트 (동시 요청)

#### 에러 핸들러 테스트 (`errorHandler.test.js`)
- ✅ 기본 에러 처리
- ✅ 특정 에러 타입 처리 (ValidationError, TimeoutError, NetworkError)
- ✅ 환경별 에러 처리 (개발/운영)
- ✅ 엣지 케이스 처리
- ✅ 보안 테스트

### 2. 통합 테스트 (Integration Tests)

#### API 통합 테스트 (`api.integration.test.js`)
- ✅ 전체 업로드 플로우
- ✅ 다양한 파일 형식 처리
- ✅ 중복 파일 차단
- ✅ 파일 크기 제한
- ✅ 메모리 관리 API
- ✅ 에러 처리
- ✅ 성능 테스트
- ✅ 보안 테스트
- ✅ 엣지 케이스

## 🔧 테스트 설정

### Jest 설정 (`jest.config.js`)
- 테스트 환경: Node.js
- 타임아웃: 30초
- 커버리지 수집: 활성화
- 병렬 실행: 50% 워커
- 캐시: 활성화

### 테스트 설정 (`setup.js`)
- 전역 테스트 유틸리티 함수
- 커스텀 Jest 매처
- 메모리 사용량 측정 도구
- 응답 시간 측정 도구

## 📈 테스트 권장사항

### 기능 테스트
- ✅ 파일 업로드: 다양한 크기와 형식
- ✅ 중복 검사: 정확한 중복 감지
- ✅ 에러 처리: 구체적인 에러 메시지

### 성능 테스트
- ✅ 동시 요청 처리: 10개 이상 동시 요청
- ✅ 메모리 사용량: 10MB 이하 제한
- ✅ 응답 시간: 1초 이내

### 에러 테스트
- ✅ 대용량 파일: 10MB 초과 파일
- ✅ 잘못된 파일 형식: JPG, ZIP, EXE 등
- ✅ 경계값 테스트: 0바이트, 최대 크기

### 모니터링 테스트
- ✅ 메모리 상태 조회: 실시간 모니터링
- ✅ 정리 기능: 메모리 정리 API
- ✅ 상태 추적: 저장된 파일 수 추적

## 🐛 테스트 디버깅

### 테스트 실패 시 확인사항
1. **파일 경로**: 테스트 파일이 올바른 위치에 있는지 확인
2. **메모리 상태**: 이전 테스트의 메모리 상태가 정리되었는지 확인
3. **파일 권한**: 테스트 파일 생성/삭제 권한 확인
4. **포트 충돌**: 서버 포트가 사용 중인지 확인

### 로그 확인
```bash
# 상세 로그와 함께 테스트 실행
npm test -- --verbose

# 특정 테스트만 실행
npm test -- --testNamePattern="파일 업로드"
```

### 커버리지 리포트 확인
```bash
npm run test:coverage
# coverage/lcov-report/index.html 파일을 브라우저에서 열기
```

## 🔄 CI/CD 통합

### GitHub Actions 예시
```yaml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: npm install
      - run: npm run test:coverage
```

## 📝 테스트 작성 가이드라인

### 1. 테스트 구조
```javascript
describe('기능명', () => {
  beforeEach(() => {
    // 각 테스트 전 설정
  });

  afterEach(() => {
    // 각 테스트 후 정리
  });

  test('구체적인 테스트 케이스', async () => {
    // Given: 테스트 조건 설정
    // When: 테스트 실행
    // Then: 결과 검증
  });
});
```

### 2. 테스트 명명 규칙
- **성공 케이스**: "~가 성공해야 함"
- **실패 케이스**: "~가 실패해야 함"
- **에러 케이스**: "~가 적절히 처리되어야 함"

### 3. 어설션 가이드라인
- 구체적인 값 검증
- 에러 코드 및 메시지 검증
- 응답 구조 검증
- 성능 지표 검증

## 🎯 테스트 목표

- **코드 품질**: 80% 이상 커버리지
- **안정성**: 모든 엣지 케이스 처리
- **성능**: 1초 이내 응답 시간
- **보안**: 보안 취약점 방지
- **유지보수성**: 명확한 테스트 구조

---

*본 테스트 가이드는 CareerConnect API의 품질 보증을 위한 포괄적인 테스트 전략을 제공합니다.*

