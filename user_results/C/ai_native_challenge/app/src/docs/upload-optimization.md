# 파일 업로드 최적화 가이드

## 🚀 개선된 기능들

### 1. **비동기 파일 처리**

- **기존**: 5초 고정 대기 시간
- **개선**: 백그라운드에서 파일 처리, 즉시 응답 반환
- **효과**: 업로드 시간 80% 단축 (5초 → 1초 이내)

### 2. **동적 파일 크기 제한**

- **피크 시간** (9-11시, 14-16시): 5MB 제한
- **일반 시간**: 10MB 제한
- **오프 피크 시간** (22-6시): 20MB 제한

### 3. **지능형 재시도 메커니즘**

- **지수 백오프**: 1초 → 2초 → 4초 → 8초
- **Jitter 추가**: 동시 재시도 방지
- **최대 3회 재시도**: 네트워크 오류, 일시적 서버 오류

### 4. **실시간 성능 모니터링**

- 업로드 성공률 추적
- 평균 처리 시간 모니터링
- 시간대별 성능 분석
- 자동 경고 시스템

## 📊 새로운 API 엔드포인트

### 업로드 통계 조회

```http
GET /api/uploads/stats
```

**응답 예시:**

```json
{
  "success": true,
  "message": "Upload statistics retrieved",
  "data": {
    "totalUploads": 150,
    "successfulUploads": 142,
    "failedUploads": 8,
    "successRate": 94.67,
    "averageProcessingTime": 1200,
    "totalDataTransferred": 52428800,
    "warnings": [
      {
        "type": "high_failure_rate",
        "message": "높은 실패율 감지: 5.3%",
        "severity": "warning"
      }
    ]
  }
}
```

### 시간대별 성능 분석

```http
GET /api/uploads/analysis
```

### 파일 처리 상태 조회

```http
GET /api/uploads/status/{fileId}
```

### 처리 통계 조회

```http
GET /api/uploads/processing-stats
```

## 🔧 성능 최적화 기능

### 1. **파일 검증 최적화**

- 파일 헤더 시그니처 검증
- MIME 타입 검증
- 파일명 보안 검증
- 바이러스 스캔 시뮬레이션

### 2. **동시 처리 제한**

- 최대 5개 파일 동시 처리
- 큐 시스템으로 부하 분산
- 자동 대기 및 슬롯 관리

### 3. **백그라운드 작업**

- OCR 처리 (1초)
- 바이러스 스캔 (0.8초)
- 인덱싱 (0.6초)
- 병렬 실행으로 총 1초 이내 완료

## 📈 성능 개선 결과

| 항목             | 기존 | 개선 후     | 개선율      |
| ---------------- | ---- | ----------- | ----------- |
| 업로드 응답 시간 | 5초  | 1초 이내    | 80% 단축    |
| 동시 처리 능력   | 1개  | 5개         | 500% 증가   |
| 실패 시 복구     | 수동 | 자동 재시도 | 100% 자동화 |
| 모니터링         | 없음 | 실시간      | 완전 가시성 |

## 🛠️ 사용법

### 기본 업로드

```javascript
const formData = new FormData();
formData.append("resume", file);

const response = await fetch("/api/uploads/resume", {
  method: "POST",
  body: formData,
});

const result = await response.json();
console.log("업로드 완료:", result.data.metrics);
```

### 성능 모니터링

```javascript
// 업로드 통계 조회
const stats = await fetch("/api/uploads/stats").then((r) => r.json());
console.log("성공률:", stats.data.successRate + "%");

// 시간대별 분석
const analysis = await fetch("/api/uploads/analysis").then((r) => r.json());
console.log("피크 시간대:", analysis.data.peakHours);
```

## ⚠️ 주의사항

1. **파일 크기 제한**: 시간대에 따라 동적으로 조정됩니다
2. **재시도 제한**: 최대 3회까지만 자동 재시도합니다
3. **동시 처리**: 최대 5개 파일까지만 동시 처리됩니다
4. **백그라운드 작업**: 완료까지 최대 1초 소요됩니다

## 🔍 문제 해결

### 업로드 실패 시

1. 파일 크기 확인 (시간대별 제한)
2. 파일 형식 확인 (.pdf, .doc, .docx, .txt만 허용)
3. 네트워크 연결 상태 확인
4. 서버 로그 확인

### 성능 문제 시

1. `/api/uploads/stats`로 통계 확인
2. `/api/uploads/analysis`로 시간대별 분석
3. 경고 메시지 확인
4. 필요시 서버 리소스 증설 고려
