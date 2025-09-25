## Project Structure

```
aitest_share/
├── origin/                          # 원본 과제 소스코드 (8명 지원자 공통 제공)
│   └── ai_native_challenge/
│       ├── README.md               # 프로젝트 가이드 및 평가 기준
│       ├── dev-setup.sh            # Node.js 환경 구성 스크립트
│       ├── 문제.md                 # 과제 명세: 이력서 업로드 API 성능/안정성 개선
│       └── app/                    # Express.js 기반 웹 애플리케이션
│
├── origin_eval/                     # 테스트 실행 스크립트
│   └── test.sh                     # 8가지 검증 테스트 자동화 스크립트
│                                   #   - 파일 업로드 (정상/대용량/중간크기)
│                                   #   - 서버 안정성, 중복 처리, API 응답 형식
│                                   #   - 트래픽 급증 시뮬레이션, 메모리 누수 검증
│
└── user_results/                    # 지원자 제출물 (익명화: A-H)
    ├── A/
    │   ├── A_채팅.md               # AI 협업 대화 원본 로그 (전체 채팅 내역)
    │   ├── ai-chat-log_A_2025-09-25.png  # AI 대화 내역 시각화 요약본
    │   └── ai_native_challenge/    # 개선된 소스코드
    ├── B/ ~ H/                     # 동일 구조 반복
    └── [D,F는 다중 채팅 파일 보유]   # 여러 세션으로 나누어 진행
```

## Test Overview

**과제:** 채용 플랫폼 '커리어커넥트'의 이력서 업로드 API 성능 저하 문제 해결

**시간:** 30분 제한

**제약:** Node.js/Express 고정, 외부 서비스 도입 불가

**평가 기준:**
- 문제 정의 및 질문 역량
- 검증 및 개선 사고
- 기술적 구현 능력
- 비즈니스 관점 사고
- 학습 및 적응 태도

## 각 지원자 별 코드 환경 설정

```bash
# 환경 설정
cd ./user_results/{i}/ai_native_challenge
chmod +x ./dev-setup.sh
./dev-setup.sh

# 개발 서버 실행
cd app && npm run dev
```

## 테스트

```bash
cd ./origin_eval
chmod +x ./test.sh
./test.sh
```

**Key Files:**
- `origin/ai_native_challenge/문제.md` - 과제 상세 명세
- `origin/ai_native_challenge/README.md` - 환경 설정 가이드
- `origin_eval/test.sh` - 자동 검증 테스트
- `user_results/[A-H]/[이름]_채팅.md` - AI 협업 원본 대화 내역 (전체 로그)
- `user_results/[A-H]/ai-chat-log_[A-H]_2025-09-25.png` - AI 대화 내역 시각화 요약본 (맥락 정리)
