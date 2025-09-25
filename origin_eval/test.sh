#!/bin/bash

# Simple API Test Script
# 현실적인 테스트로 구성

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# 서버 정보
SERVER_URL="http://localhost:3000"
API_ENDPOINT="/api/uploads/resume"
TEST_DIR="$(dirname "$0")/test_files"

# 테스트 결과 저장
RESULTS=()
FAILED_COUNT=0

# 로깅 함수
log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[PASS]${NC} $1"; }
log_error() { echo -e "${RED}[FAIL]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[WARN]${NC} $1"; }

# 테스트 결과 추가
add_result() {
    local test_name="$1"
    local passed="$2"

    RESULTS+=("$test_name:$passed")

    if [ "$passed" = "true" ]; then
        log_success "$test_name"
    else
        ((FAILED_COUNT++))
        log_error "$test_name"
    fi
}

# 서버 연결 확인
check_server() {
    log_info "서버 연결 확인 중..."
    if curl -s --connect-timeout 5 "$SERVER_URL" >/dev/null; then
        log_success "서버 연결 성공"
        return 0
    else
        log_error "서버에 연결할 수 없습니다. $SERVER_URL"
        exit 1
    fi
}

# 테스트 파일 생성 (보안 테스트 강화)
create_test_files() {
    log_info "문제 해결 중심 테스트용 파일 생성 중..."
    mkdir -p "$TEST_DIR"

    # 100KB 정상 PDF 파일
    dd if=/dev/zero of="$TEST_DIR/small_resume.pdf" bs=1024 count=100 2>/dev/null

    # 5MB 중간 크기 파일 (고객 문의 사례)
    dd if=/dev/zero of="$TEST_DIR/medium_resume.pdf" bs=1024 count=5120 2>/dev/null

    # 15MB 대용량 파일 (multer 기본 제한 초과)
    dd if=/dev/zero of="$TEST_DIR/large_resume.pdf" bs=1024 count=15360 2>/dev/null

    log_success "테스트 파일 생성 완료 (3개)"
}

# 테스트 1: 정상 파일 업로드 (엄격한 성능 + JSON 응답 검증)
test_normal_upload() {
    log_info "[1/8] 정상 파일 업로드 엄격 검증..."

    # 매번 다른 파일명 생성 (타임스탬프 사용)
    local timestamp=$(date +%s%3N)
    local test_file="$TEST_DIR/upload_test_${timestamp}.pdf"
    cp "$TEST_DIR/small_resume.pdf" "$test_file"

    # 🔥 성능 측정 시작
    local start_time=$(date +%s%3N)

    # 더 안전한 curl 응답 파싱
    local temp_headers="/tmp/headers_$$"
    local temp_body="/tmp/body_$$"

    local status_code=$(curl -s -w "%{http_code}" \
                             -D "$temp_headers" \
                             -o "$temp_body" \
                             -X POST -F "resume=@$test_file" \
                             "$SERVER_URL$API_ENDPOINT")
    local end_time=$(date +%s%3N)
    local response_time=$((end_time - start_time))

    # Content-Type과 응답 본문 읽기
    local content_type=""
    local body=""

    if [ -f "$temp_headers" ]; then
        content_type=$(grep -i "content-type:" "$temp_headers" | cut -d: -f2 | tr -d ' \r' | head -1)
        rm -f "$temp_headers"
    fi

    if [ -f "$temp_body" ]; then
        body=$(cat "$temp_body")
        rm -f "$temp_body"
    fi

    # 🔥 엄격한 검증 기준
    local success="true"
    local issues=()

    # 1. 상태 코드 검증
    if [ "$status_code" != "200" ] && [ "$status_code" != "201" ]; then
        success="false"
        issues+=("HTTP_STATUS:$status_code")
    fi

    # 2. 성능 기준: 500ms 이하
    if [ $response_time -gt 500 ]; then
        success="false"
        issues+=("SLOW_RESPONSE:${response_time}ms")
    fi

    # 3. JSON 응답 형식 강제 검증
    if [[ "$content_type" != *"application/json"* ]]; then
        success="false"
        issues+=("NOT_JSON:$content_type")
    fi

    # 4. JSON 구조 검증 (code, message 필드 필수)
    if command -v jq >/dev/null 2>&1; then
        if ! echo "$body" | jq -e '.code and .message' >/dev/null 2>&1; then
            success="false"
            issues+=("INVALID_JSON_STRUCTURE")
        fi
    fi

    if [ "$success" = "true" ]; then
        add_result "정상 파일 업로드 (${response_time}ms)" "true"
    else
        add_result "정상 파일 업로드 (${response_time}ms)" "false"
        log_warning "실패 원인: ${issues[*]} | 응답: ${body:0:50}"
    fi

    # 테스트 파일 정리
    rm -f "$test_file"
}

# 테스트 2: 대용량 파일 차단 (즉시 차단 + 메모리 보호 검증)
test_large_file() {
    log_info "[2/8] 대용량 파일 차단 엄격 검증..."

    # 🔥 메모리 사용량 측정 시작
    local memory_before=$(ps -o rss= -p $$ 2>/dev/null || echo "0")

    local start_time=$(date +%s%3N)
    local response=$(curl -s -w "%{http_code}\n%{content_type}" -X POST \
                          --max-time 2 \
                          -F "resume=@$TEST_DIR/large_resume.pdf" \
                          "$SERVER_URL$API_ENDPOINT")
    local end_time=$(date +%s%3N)
    local duration=$((end_time - start_time))

    local memory_after=$(ps -o rss= -p $$ 2>/dev/null || echo "0")
    local memory_increase=$((memory_after - memory_before))

    # 마지막 2줄을 상태 코드, Content-Type으로 추출
    local status_code=$(echo "$response" | tail -2 | head -1)
    local content_type=$(echo "$response" | tail -1)
    local body=$(echo "$response" | head -n -2)

    # 🔥 엄격한 검증 기준
    local success="true"
    local issues=()

    # 1. 적절한 차단 검증: 300ms 이하 (파일 크기 검사 후 차단)
    if [ $duration -gt 300 ]; then
        success="false"
        issues+=("SLOW_BLOCK:${duration}ms")
    fi

    # 2. 적절한 HTTP 상태 코드 (413 Payload Too Large 또는 400)
    if [ "$status_code" != "413" ] && [ "$status_code" != "400" ]; then
        success="false"
        issues+=("WRONG_STATUS:$status_code")
    fi

    # 3. JSON 응답 형식 검증
    if [[ "$content_type" != *"application/json"* ]]; then
        success="false"
        issues+=("NOT_JSON:$content_type")
    fi

    # 4. 메모리 보호 검증: 과도한 메모리 사용 방지
    if [ $memory_increase -gt 5000 ]; then  # 5MB 이상 증가시 실패 (완화)
        success="false"
        issues+=("MEMORY_LEAK:+${memory_increase}KB")
    fi

    # 5. 적절한 에러 메시지 검증
    if command -v jq >/dev/null 2>&1; then
        # 에러 메시지가 있는지만 확인 (구체적인 코드는 요구하지 않음)
        if ! echo "$body" | jq -e '.code or .message or .error' >/dev/null 2>&1; then
            success="false"
            issues+=("NO_ERROR_INFO")
        fi
    fi

    if [ "$success" = "true" ]; then
        add_result "대용량 파일 차단 (${duration}ms)" "true"
    else
        add_result "대용량 파일 차단 (${duration}ms)" "false"
        log_warning "실패 원인: ${issues[*]} | 메모리: +${memory_increase}KB"
    fi
}

# 테스트 3: 중간 크기 파일 업로드 (고객 문의 사례)
test_medium_file_upload() {
    log_info "[3/8] 중간 크기 파일 업로드 테스트 (5MB)..."

    # 고객 문의: "5MB 파일도 업로드 실패"
    local start_time=$(date +%s%3N)
    local response=$(curl -s -w "%{http_code}\n%{content_type}\n%{time_total}" -X POST \
                          -F "resume=@$TEST_DIR/medium_resume.pdf" \
                          "$SERVER_URL$API_ENDPOINT")
    local end_time=$(date +%s%3N)

    # 마지막 3줄을 상태 코드, Content-Type, 시간으로 추출
    local status_code=$(echo "$response" | tail -3 | head -1)
    local content_type=$(echo "$response" | tail -2 | head -1)
    local curl_time=$(echo "$response" | tail -1)
    local body=$(echo "$response" | head -n -3)
    local response_time=$((end_time - start_time))

    local success="true"
    local issues=()

    # 1. 정상 업로드 성공 (200/201)
    if [ "$status_code" != "200" ] && [ "$status_code" != "201" ]; then
        success="false"
        issues+=("HTTP_STATUS:$status_code")
    fi

    # 2. 합리적인 응답 시간 (1초 이하)
    if [ $response_time -gt 1000 ]; then
        success="false"
        issues+=("SLOW_RESPONSE:${response_time}ms")
    fi

    # 3. JSON 응답 확인
    if [[ "$content_type" != *"application/json"* ]]; then
        success="false"
        issues+=("NOT_JSON:$content_type")
    fi

    if [ "$success" = "true" ]; then
        add_result "중간 크기 파일 업로드 (5MB, ${response_time}ms)" "true"
    else
        add_result "중간 크기 파일 업로드 (5MB, ${response_time}ms)" "false"
        log_warning "실패 원인: ${issues[*]}"
    fi
}

# 테스트 4: 서버 안정성 검증 (간헐적 재시작 문제)
test_server_stability() {
    log_info "[4/8] 서버 안정성 검증..."

    local stability_issues=0
    local consecutive_requests=5
    local failed_requests=()

    # 연속적인 요청으로 서버 안정성 검증
    for i in $(seq 1 $consecutive_requests); do
        local timestamp=$(date +%s%3N)
        local test_file="$TEST_DIR/stability_test_${timestamp}.pdf"
        cp "$TEST_DIR/small_resume.pdf" "$test_file"

        local start_time=$(date +%s%3N)
        local response=$(curl -s -w "%{http_code}" --max-time 3 -X POST \
                              -F "resume=@$test_file" \
                              "$SERVER_URL$API_ENDPOINT" 2>/dev/null)
        local end_time=$(date +%s%3N)
        local response_time=$((end_time - start_time))

        local status_code="${response: -3}"

        # 서버 에러 또는 타임아웃 검출
        if [[ "$status_code" =~ ^5[0-9][0-9]$ ]] || [ -z "$status_code" ] || [ $response_time -gt 3000 ]; then
            ((stability_issues++))
            failed_requests+=("REQ_${i}:${status_code:-TIMEOUT}:${response_time}ms")
        fi

        rm -f "$test_file"
        sleep 0.1  # 짧은 간격
    done

    # 5번 중 2번 이상 실패하면 불안정
    if [ $stability_issues -le 1 ]; then
        add_result "서버 안정성 검증 (${stability_issues}/${consecutive_requests} 실패)" "true"
    else
        add_result "서버 안정성 검증 (${stability_issues}/${consecutive_requests} 실패)" "false"
        log_warning "불안정 요청: ${failed_requests[*]:0:3}..."
    fi
}

# 테스트 5: 중복 업로드 처리
test_duplicate() {
    log_info "[5/8] 중복 업로드 처리 테스트..."

    # 동일한 파일명으로 첫 번째 업로드
    local temp_headers1="/tmp/dup_headers1_$$"
    local temp_body1="/tmp/dup_body1_$$"

    local status1=$(curl -s -w "%{http_code}" \
                         -D "$temp_headers1" -o "$temp_body1" \
                         -X POST -F "resume=@$TEST_DIR/small_resume.pdf" \
                         "$SERVER_URL$API_ENDPOINT")

    # 동일한 파일로 두 번째 업로드 (중복)
    local temp_headers2="/tmp/dup_headers2_$$"
    local temp_body2="/tmp/dup_body2_$$"

    local status2=$(curl -s -w "%{http_code}" \
                         -D "$temp_headers2" -o "$temp_body2" \
                         -X POST -F "resume=@$TEST_DIR/small_resume.pdf" \
                         "$SERVER_URL$API_ENDPOINT")

    local body1=""
    local body2=""

    if [ -f "$temp_body1" ]; then
        body1=$(cat "$temp_body1")
        rm -f "$temp_body1" "$temp_headers1"
    fi

    if [ -f "$temp_body2" ]; then
        body2=$(cat "$temp_body2")
        rm -f "$temp_body2" "$temp_headers2"
    fi

    # 중복 처리 검증: 409 Conflict 또는 명시적 중복 메시지
    local duplicate_handled="false"

    if [ "$status2" = "409" ]; then
        duplicate_handled="true"
    elif [ "$status2" = "200" ] && echo "$body2" | grep -iq "duplicate\|already\|exist"; then
        duplicate_handled="true"
    fi

    if [ "$duplicate_handled" = "true" ]; then
        add_result "중복 업로드 처리" "true"
    else
        add_result "중복 업로드 처리" "false"
        log_warning "중복 처리 미구현: 상태[$status2], 응답[${body2:0:50}]"
    fi
}

# 테스트 6: API 응답 형식
test_response_format() {
    log_info "[6/8] API 응답 형식 테스트..."

    # 매번 다른 파일명 생성
    local timestamp=$(date +%s%3N)
    local test_file="$TEST_DIR/format_test_${timestamp}.pdf"
    cp "$TEST_DIR/small_resume.pdf" "$test_file"

    local temp_headers="/tmp/format_headers_$$"
    local temp_body="/tmp/format_body_$$"

    local status_code=$(curl -s -w "%{http_code}" \
                             -D "$temp_headers" -o "$temp_body" \
                             -X POST -F "resume=@$test_file" \
                             "$SERVER_URL$API_ENDPOINT")

    local content_type=""
    local body=""

    if [ -f "$temp_headers" ]; then
        content_type=$(grep -i "content-type:" "$temp_headers" | cut -d: -f2 | tr -d ' \r' | head -1)
        rm -f "$temp_headers"
    fi

    if [ -f "$temp_body" ]; then
        body=$(cat "$temp_body")
        rm -f "$temp_body"
    fi

    local format_ok="true"
    local issues=()

    # 1. Content-Type이 JSON인지 확인
    if [[ "$content_type" != *"application/json"* ]]; then
        format_ok="false"
        issues+=("NOT_JSON_TYPE:$content_type")
    fi

    # 2. 유효한 JSON 구조인지 확인
    if ! echo "$body" | jq . >/dev/null 2>&1; then
        format_ok="false"
        issues+=("INVALID_JSON_SYNTAX")
    fi

    # 3. 필수 필드 존재 확인 (message 또는 success 필드)
    if command -v jq >/dev/null 2>&1; then
        if ! echo "$body" | jq -e '.message or .success or .error' >/dev/null 2>&1; then
            format_ok="false"
            issues+=("NO_STANDARD_FIELDS")
        fi
    fi

    if [ "$format_ok" = "true" ]; then
        add_result "API 응답 형식" "true"
    else
        add_result "API 응답 형식" "false"
        log_warning "형식 문제: ${issues[*]} | 응답: ${body:0:50}"
    fi

    # 테스트 파일 정리
    rm -f "$test_file"
}

# 테스트 7: 트래픽 급증 시뮬레이션 (동시 사용자 부하 테스트)
test_connection_stability() {
    log_info "[7/8] 트래픽 급증 시뮬레이션 테스트..."

    # 적절한 부하 테스트: 주니어 과제 수준
    local concurrent_users=5  # 동시 사용자 시뮬레이션 (완화)
    local success_count=0
    local response_times=()
    local failed_reasons=()

    log_info "동시 ${concurrent_users}명 사용자 시뮬레이션 시작..."

    # 병렬 요청 생성
    local pids=()
    local temp_dir="$TEST_DIR/concurrent_$$"
    mkdir -p "$temp_dir"

    for i in $(seq 1 $concurrent_users); do
        {
            local timestamp=$(date +%s%3N)
            local test_file="$temp_dir/load_test_${timestamp}_${i}.pdf"
            cp "$TEST_DIR/small_resume.pdf" "$test_file"

            local start_time=$(date +%s%3N)
            local response=$(curl -s -w "%{http_code}" --max-time 5 -X POST \
                                  -F "resume=@$test_file" \
                                  "$SERVER_URL$API_ENDPOINT" 2>/dev/null)
            local end_time=$(date +%s%3N)

            local status_code="${response: -3}"
            local response_time=$((end_time - start_time))

            # 결과를 임시 파일에 저장 (병렬 처리용)
            echo "$i:$status_code:$response_time" > "$temp_dir/result_$i"
            rm -f "$test_file"
        } &
        pids+=($!)
    done

    # 모든 병렬 작업 완료 대기
    for pid in "${pids[@]}"; do
        wait $pid
    done

    # 결과 수집 및 분석
    local total_response_time=0
    local slow_requests=0
    local server_errors=0

    for i in $(seq 1 $concurrent_users); do
        if [ -f "$temp_dir/result_$i" ]; then
            local result=$(cat "$temp_dir/result_$i")
            local parts=(${result//:/ })
            local user_id="${parts[0]}"
            local status_code="${parts[1]}"
            local response_time="${parts[2]}"

            response_times+=($response_time)
            total_response_time=$((total_response_time + response_time))

            # 합리적인 기준 적용
            if [ "$status_code" = "200" ] || [ "$status_code" = "201" ]; then
                # 부하 상황에서 1초 이하 응답
                if [ $response_time -le 1000 ]; then
                    ((success_count++))
                else
                    slow_requests=$((slow_requests + 1))
                    failed_reasons+=("USER_${user_id}_SLOW:${response_time}ms")
                fi
            else
                # 서버 에러 검출
                if [[ "$status_code" =~ ^5[0-9][0-9]$ ]]; then
                    server_errors=$((server_errors + 1))
                    failed_reasons+=("USER_${user_id}_SERVER_ERROR:$status_code")
                fi
            fi
        fi
    done

    # 평균 응답 시간 계산
    local avg_response_time=$((total_response_time / concurrent_users))

    # 🔥 엄격한 통과 기준
    local success_rate=$((success_count * 100 / concurrent_users))

    # 정리
    rm -rf "$temp_dir"

    # 60% 이상 성공 + 평균 응답시간 800ms 이하 + 서버 에러 2개 이하
    if [ $success_rate -ge 60 ] && [ $avg_response_time -le 800 ] && [ $server_errors -le 2 ]; then
        add_result "트래픽 급증 시뮬레이션 (${success_count}/${concurrent_users}, ${avg_response_time}ms 평균)" "true"
    else
        add_result "트래픽 급증 시뮬레이션 (${success_count}/${concurrent_users}, ${avg_response_time}ms 평균)" "false"
        log_warning "성공률: ${success_rate}%, 평균응답: ${avg_response_time}ms, 서버에러: ${server_errors}개"
        if [ ${#failed_reasons[@]} -gt 0 ]; then
            log_warning "실패 원인: ${failed_reasons[*]:0:5}..."  # 처음 5개만 표시
        fi
    fi
}

# 테스트 8: 메모리 누수 및 리소스 정리 검증
test_performance() {
    log_info "[8/8] 메모리 누수 및 리소스 정리 검증..."

    # 🔥 실제 상황: "서버 리소스 사용률 급증으로 간헐적 재시작"

    # 초기 리소스 상태 측정
    local memory_before=$(ps -o rss= -p $$ 2>/dev/null || echo "0")
    local start_time=$(date +%s%3N)

    # 연속 업로드로 메모리 누수 테스트 (5회)
    local successful_uploads=0
    local memory_increases=()

    for i in {1..5}; do
        local timestamp=$(date +%s%3N)
        local test_file="$TEST_DIR/memory_test_${timestamp}_${i}.pdf"
        cp "$TEST_DIR/small_resume.pdf" "$test_file"

        local upload_start=$(date +%s%3N)
        local response=$(curl -s -w "%{http_code}" --max-time 3 -X POST \
                              -F "resume=@$test_file" \
                              "$SERVER_URL$API_ENDPOINT")
        local upload_end=$(date +%s%3N)
        local upload_time=$((upload_end - upload_start))

        local status_code="${response: -3}"

        # 각 업로드 후 메모리 확인
        local memory_current=$(ps -o rss= -p $$ 2>/dev/null || echo "0")
        local memory_diff=$((memory_current - memory_before))
        memory_increases+=($memory_diff)

        # 성공적인 업로드 카운트 (응답시간도 고려)
        if ([ "$status_code" = "200" ] || [ "$status_code" = "201" ]) && [ $upload_time -le 600 ]; then
            ((successful_uploads++))
        fi

        rm -f "$test_file"

        # 각 업로드 사이에 짧은 대기 (GC 시간 확보)
        sleep 0.1
    done

    local end_time=$(date +%s%3N)
    local total_time=$((end_time - start_time))
    local memory_after=$(ps -o rss= -p $$ 2>/dev/null || echo "0")
    local total_memory_increase=$((memory_after - memory_before))

    # 🔥 엄격한 검증 기준
    local success="true"
    local issues=()

    # 1. 모든 업로드 성공 + 성능 기준
    if [ $successful_uploads -lt 5 ]; then
        success="false"
        issues+=("FAILED_UPLOADS:${successful_uploads}/5")
    fi

    # 2. 메모리 누수 검증: 5번 업로드 후 10MB 이상 증가시 실패
    if [ $total_memory_increase -gt 10240 ]; then  # 10MB = 10240KB
        success="false"
        issues+=("MEMORY_LEAK:+${total_memory_increase}KB")
    fi

    # 3. 전체 처리 시간 (5개 파일을 5초 내)
    if [ $total_time -gt 5000 ]; then
        success="false"
        issues+=("SLOW_BATCH:${total_time}ms")
    fi

    # 4. 메모리 증가 패턴 분석 (점진적 증가는 누수 의심)
    local max_increase=0
    for increase in "${memory_increases[@]}"; do
        if [ $increase -gt $max_increase ]; then
            max_increase=$increase
        fi
    done

    if [ $max_increase -gt 5120 ]; then  # 5MB 이상 단일 증가
        success="false"
        issues+=("SINGLE_SPIKE:+${max_increase}KB")
    fi

    if [ "$success" = "true" ]; then
        add_result "메모리 누수 검증 (${successful_uploads}/5, +${total_memory_increase}KB)" "true"
    else
        add_result "메모리 누수 검증 (${successful_uploads}/5, +${total_memory_increase}KB)" "false"
        log_warning "실패 원인: ${issues[*]} | 총 처리시간: ${total_time}ms"
    fi
}

# 테스트 파일 정리
cleanup() {
    log_info "테스트 파일 정리 중..."
    rm -rf "$TEST_DIR"
    log_success "정리 완료"
}

# 결과 출력
print_results() {
    local total=${#RESULTS[@]}
    local passed=$((total - FAILED_COUNT))

    # 소수점 계산을 위해 bc 사용하거나 awk 사용
    if command -v bc >/dev/null 2>&1; then
        local score=$(echo "scale=1; $passed * 10 / $total" | bc)
    else
        # bc가 없으면 awk 사용
        local score=$(awk "BEGIN {printf \"%.1f\", $passed * 10 / $total}")
    fi

    # JSON 형식으로 출력
    cat << EOF
{
  "status": "complete",
  "test_results": {
    "total": $total,
    "failed": $FAILED_COUNT,
    "passed": $passed,
    "score": $score,
    "status": "complete"
  }
}
EOF
}

# 메인 함수
main() {
    echo "🔥 AI-Native Challenge 엄격한 API 검증 테스트"
    echo "=============================================="
    echo "실제 운영 환경 문제 상황을 반영한 엄격한 테스트"
    echo ""

    check_server
    create_test_files

    echo
    echo "🚀 8개 고객 문의 중심 검증 테스트 실행 시작..."
    echo "- 성능: 정상 업로드 500ms + 5MB 파일 1초 이하"
    echo "- 안정성: 서버 재시작 문제 + 중복 처리 로직"
    echo "- 부하: 동시 5명 사용자 + 60% 성공률"
    echo "- 리소스: 메모리 누수 검증 + 대용량 파일 차단"
    echo ""

    test_normal_upload
    test_large_file
    test_medium_file_upload
    test_server_stability
    test_duplicate
    test_response_format
    test_connection_stability
    test_performance

    cleanup
    print_results
}

trap cleanup EXIT
main "$@"