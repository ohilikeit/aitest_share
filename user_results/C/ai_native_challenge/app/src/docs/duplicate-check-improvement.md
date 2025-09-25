# 중복 파일 체크 개선 가이드

## 🚨 기존 문제점

### 사용자 불만 사례

> "어제 이력서를 올렸는데, 혹시나 해서 다시 올리려고 했더니 '이미 처리 중인 파일'이라는 메시지가 뜨면서 업로드가 안 됩니다. 혹시 파일이 제대로 안 올라간 건 아닌지 걱정됩니다."

### 기존 시스템의 문제점

1. **파일명과 크기만으로 중복 판단**: 실제 파일 내용은 확인하지 않음
2. **영구적 중복 처리**: 한 번 업로드된 파일은 영원히 중복으로 처리
3. **시간 기반 로직 부재**: 언제 업로드되었는지 고려하지 않음
4. **사용자별 구분 없음**: 다른 사용자가 같은 파일명으로 업로드해도 중복 처리

## ✅ 개선된 기능들

### 1. **지능형 중복 체크 시스템**

#### 해시 기반 중복 체크 (정확한 중복)

- **SHA-256 해시**: 실제 파일 내용을 기반으로 중복 판단
- **24시간 윈도우**: 24시간 내에 동일한 내용의 파일만 중복으로 처리
- **사용자별 구분**: 같은 사용자는 재업로드 허용 가능

#### 파일명 기반 중복 체크 (임시 중복)

- **1시간 윈도우**: 1시간 내에 같은 이름의 파일만 중복으로 처리
- **빠른 응답**: 파일명만으로 빠른 중복 체크
- **사용자 친화적**: 적절한 시간 후 재업로드 가능

### 2. **시간 기반 중복 처리**

```javascript
// 설정 가능한 시간 윈도우
const config = {
  hashBasedDuplicateWindow: 24 * 60 * 60 * 1000, // 24시간 (해시 기반)
  filenameBasedDuplicateWindow: 60 * 60 * 1000, // 1시간 (파일명 기반)
  maxRecentUploads: 1000, // 최대 저장할 최근 업로드 수
};
```

### 3. **사용자 친화적 에러 메시지**

#### 해시 기반 중복 시

```json
{
  "success": false,
  "message": "Duplicate file detected: 이력서.pdf",
  "code": "DUPLICATE_FILE",
  "details": {
    "reason": "동일한 내용의 파일이 이미 업로드되었습니다",
    "duplicateType": "content",
    "previousUpload": {
      "uploadTime": "2024-12-01T10:30:00.000Z",
      "timeDiffFormatted": "2시간 전",
      "userId": "user123"
    },
    "suggestions": [
      "동일한 파일이 최근에 업로드되었습니다. 파일명을 변경하거나 잠시 후 다시 시도해주세요.",
      "이전 업로드와 동일한 사용자입니다. 필요시 파일명을 변경하여 재업로드할 수 있습니다."
    ]
  }
}
```

#### 파일명 기반 중복 시

```json
{
  "success": false,
  "message": "Duplicate file detected: 이력서.pdf",
  "code": "DUPLICATE_FILE",
  "details": {
    "reason": "같은 이름의 파일이 최근에 업로드되었습니다",
    "duplicateType": "filename",
    "previousUpload": {
      "uploadTime": "2024-12-01T10:30:00.000Z",
      "timeDiffFormatted": "30분 전"
    },
    "suggestions": [
      "같은 이름의 파일이 최근에 업로드되었습니다. 잠시 후 다시 시도하거나 파일명을 변경해주세요.",
      "파일명에 날짜나 버전을 추가하는 것을 고려해보세요. (예: 이력서_20241201.pdf)"
    ]
  }
}
```

## 📊 새로운 API 엔드포인트

### 1. 중복 파일 체크 통계 조회

```http
GET /api/uploads/duplicate-stats
```

**응답 예시:**

```json
{
  "success": true,
  "data": {
    "totalHashes": 150,
    "totalRecentUploads": 75,
    "config": {
      "hashBasedDuplicateWindow": 86400000,
      "filenameBasedDuplicateWindow": 3600000,
      "maxRecentUploads": 1000
    },
    "memoryUsage": {
      "hashes": 15000,
      "recentUploads": 3750
    }
  }
}
```

### 2. 특정 파일의 중복 체크 기록 삭제

```http
DELETE /api/uploads/duplicate-record/이력서.pdf?userId=user123
```

### 3. 중복 파일 체크 설정 업데이트

```http
PUT /api/uploads/duplicate-config
Content-Type: application/json

{
  "hashBasedDuplicateWindow": 12 * 60 * 60 * 1000,
  "filenameBasedDuplicateWindow": 30 * 60 * 1000
}
```

### 4. 파일 중복 체크 (업로드 전 미리 확인)

```http
POST /api/uploads/check-duplicate
Content-Type: application/json

{
  "filename": "이력서.pdf",
  "filesize": 1024000,
  "filehash": "a1b2c3d4e5f6..." // 선택사항
}
```

## 🔧 사용법

### 기본 업로드 (자동 중복 체크)

```javascript
const formData = new FormData();
formData.append("resume", file);

const response = await fetch("/api/uploads/resume", {
  method: "POST",
  body: formData,
});

const result = await response.json();

if (!result.success && result.code === "DUPLICATE_FILE") {
  console.log("중복 파일 감지:", result.details.reason);
  console.log("제안사항:", result.details.suggestions);
}
```

### 업로드 전 중복 체크

```javascript
// 파일 업로드 전 미리 중복 체크
const checkResponse = await fetch("/api/uploads/check-duplicate", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    filename: file.name,
    filesize: file.size,
  }),
});

const checkResult = await checkResponse.json();

if (checkResult.data.isDuplicate) {
  console.log("중복 파일입니다:", checkResult.data.reason);
  console.log("제안사항:", checkResult.data.suggestions);
} else {
  // 중복이 아니므로 업로드 진행
  await uploadFile(file);
}
```

### 중복 기록 삭제

```javascript
// 특정 파일의 중복 기록 삭제
await fetch("/api/uploads/duplicate-record/이력서.pdf", {
  method: "DELETE",
});
```

## 📈 개선 효과

| 항목             | 기존        | 개선 후       | 개선율    |
| ---------------- | ----------- | ------------- | --------- |
| 중복 판단 정확도 | 파일명+크기 | 파일 해시     | 100% 정확 |
| 중복 처리 시간   | 영구적      | 24시간/1시간  | 시간 기반 |
| 사용자 경험      | 불친화적    | 친화적 메시지 | 100% 개선 |
| 관리 기능        | 없음        | 완전한 관리   | 100% 추가 |

## ⚠️ 주의사항

1. **메모리 사용량**: 해시 기반 체크는 메모리를 사용합니다
2. **시간 윈도우**: 설정에 따라 중복 체크 기간이 달라집니다
3. **사용자 ID**: 사용자별 구분을 위해 사용자 ID 제공 권장
4. **자동 정리**: 오래된 기록은 자동으로 정리됩니다

## 🔍 문제 해결

### 중복 파일 오류 시

1. 에러 메시지의 `suggestions` 확인
2. 파일명 변경 후 재업로드
3. 시간이 지난 후 재시도
4. 필요시 중복 기록 삭제

### 성능 문제 시

1. `/api/uploads/duplicate-stats`로 통계 확인
2. 메모리 사용량 모니터링
3. 필요시 시간 윈도우 조정
4. 최대 저장 개수 제한 조정
