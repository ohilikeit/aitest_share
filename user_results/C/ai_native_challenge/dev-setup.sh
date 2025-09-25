#!/bin/bash

# 🚀 AI-Native Challenge - Resume Upload API 전용 개발 환경 구성 스크립트
# 사용법:
#   ./dev-setup.sh           # 전체 환경 구성 (기본)
#   ./dev-setup.sh --check   # 환경 검증만 수행 (평가자용)

set -euo pipefail

# 모드 설정
CHECK_ONLY_MODE=false
if [[ "${1:-}" == "--check" ]] || [[ "${1:-}" == "--check-only" ]]; then
    CHECK_ONLY_MODE=true
fi

# 색상 정의
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

print_step() {
    echo -e "${BLUE}🔧 $1${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

if [ "$CHECK_ONLY_MODE" = true ]; then
    echo "🔍 AI-Native Challenge 환경 검증 도구"
    echo ""
else
    echo "🚀 AI-Native Challenge 환경 구성 시작..."
    echo ""
fi

# 기본 환경 검증
validate_environment() {
    if [ ! -f "app/package.json" ] || [ ! -d "app/src" ] || [ ! -d "docs" ]; then
        print_error "잘못된 디렉토리입니다. AI-Native Challenge 프로젝트 루트에서 실행해주세요."
        exit 1
    fi
    
    if ! grep -q "career-nect-api" app/package.json 2>/dev/null; then
        print_error "프로젝트가 아닙니다."
        exit 1
    fi
    
    print_success "환경 검증 완료"
}

# NVM 기반 Node.js 버전 관리
setup_node_version() {
    local target_version="18.19.0"
    
    # .nvmrc 파일이 있으면 해당 버전 사용
    if [ -f ".nvmrc" ]; then
        target_version=$(cat .nvmrc)
        print_step "프로젝트 권장 Node.js 버전: $target_version"
    fi
    
    # NVM이 설치되어 있는지 확인
    if [ -s "$HOME/.nvm/nvm.sh" ]; then
        # NVM 환경 로드
        export NVM_DIR="$HOME/.nvm"
        [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
        
        local current_version=$(node -v 2>/dev/null || echo "none")
        
        if [[ "$current_version" != "v$target_version" ]]; then
            print_warning "현재 Node.js: $current_version, 권장: v$target_version"
            
            # 필요한 버전이 설치되어 있는지 확인
            if ! nvm list | grep -q "v$target_version"; then
                print_step "Node.js $target_version 설치 중..."
                nvm install "$target_version"
            fi
            
            print_step "Node.js $target_version 버전으로 전환 중..."
            nvm use "$target_version"
            
            print_success "NVM으로 Node.js $target_version 설정 완료"
        else
            print_success "이미 올바른 Node.js 버전($current_version) 사용 중"
        fi
        return 0
    fi
    
    return 1  # NVM 없음
}

# Node.js/NPM 버전 확인
check_runtime() {
    print_step "Node.js/NPM 환경 확인 중..."
    
    # Node.js 설치 확인
    if ! command -v node &> /dev/null; then
        print_error "Node.js가 설치되어 있지 않습니다."
        echo ""
        echo "💡 Node.js 설치 방법:"
        echo "   1. https://nodejs.org 에서 직접 설치"
        echo "   2. NVM 사용: nvm install --lts"
        exit 1
    fi
    
    if ! command -v npm &> /dev/null; then
        print_error "NPM이 설치되어 있지 않습니다."
        exit 1
    fi
    
    # NVM으로 버전 관리 시도
    if setup_node_version; then
        # NVM 설정 성공 시 재확인
        local current_node=$(node -v)
        local current_npm=$(npm -v)
        print_success "Node.js $current_node, NPM $current_npm 사용 중"
    else
        # NVM 없는 경우 기본 확인
        local node_version=$(node -v | sed 's/v//' | cut -d. -f1)
        local target_major=18
        
        if [ -f ".nvmrc" ]; then
            target_major=$(cat .nvmrc | cut -d. -f1)
        fi
        
        if [ "$node_version" -lt 18 ]; then
            print_warning "Node.js $(node -v) 버전입니다. 18+ 권장"
            echo ""
            echo "💡 버전 업그레이드 권장:"
            echo "   - NVM 설치: curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash"
            echo "   - 설치 후: nvm install --lts && nvm use --lts"
        elif [ "$node_version" -ne "$target_major" ]; then
            print_warning "현재 Node.js $(node -v), 권장 버전: $target_major.x"
            echo ""
            echo "💡 NVM을 사용하면 프로젝트별 버전 관리가 가능합니다:"
            echo "   nvm use  # .nvmrc 파일 기반 자동 전환"
        fi
        
        print_success "Node.js $(node -v), NPM $(npm -v) 확인 완료"
    fi
}

# 의존성 설치
install_dependencies() {
    if [ "$CHECK_ONLY_MODE" = true ]; then
        return
    fi
    
    print_step "의존성 설치 중..."
    
    cd app
    
    if [ -d "node_modules" ]; then
        print_warning "기존 node_modules를 정리하고 재설치합니다."
        rm -rf node_modules package-lock.json
    fi
    
    npm install --silent
    cd ..
    print_success "의존성 설치 완료"
}

# 테스트 환경 설정
setup_test_environment() {
    if [ "$CHECK_ONLY_MODE" = true ]; then
        return
    fi
    
    print_step "테스트 환경 구성 중..."
    
    # .env 파일 생성 (app 디렉토리에)
    if [ ! -f "app/.env" ]; then
        cat > app/.env << EOF
NODE_ENV=development
PORT=3000
LOG_LEVEL=debug
EOF
        print_success "app/.env 파일 생성 완료"
    fi
    
    print_success "테스트 환경 구성 완료"
}

# 환경 검증
verify_environment() {
    print_step "환경 검증 중..."
    echo ""
    
    local verification_failed=false
    
    # Node.js 버전 검증
    CURRENT_NODE=$(node -v)
    local node_major=$(echo $CURRENT_NODE | sed 's/v//' | cut -d. -f1)
    if [ "$node_major" -ge 18 ]; then
        echo -e "${GREEN}✅ Node.js 버전: $CURRENT_NODE (18+ 호환)${NC}"
    else
        echo -e "${RED}❌ Node.js 버전: $CURRENT_NODE (18+ 필요)${NC}"
        verification_failed=true
    fi
    
    # NPM 버전 검증
    CURRENT_NPM=$(npm -v)
    echo -e "${GREEN}✅ NPM 버전: $CURRENT_NPM${NC}"
    
    # 필수 의존성 검증 (app 디렉토리에서)
    local required_deps=("express" "multer" "jest" "supertest")
    for dep in "${required_deps[@]}"; do
        if [ -f "app/node_modules/$dep/package.json" ]; then
            local version=$(cd app && node -e "console.log(require('./node_modules/$dep/package.json').version)" 2>/dev/null || echo "unknown")
            echo -e "${GREEN}✅ $dep v$version 설치됨${NC}"
        else
            echo -e "${RED}❌ $dep 미설치${NC}"
            verification_failed=true
        fi
    done
    
    # 테스트 파일 확인
    if [ -f "app/tests/example.spec.js" ]; then
        echo -e "${GREEN}✅ 테스트 파일 준비됨${NC}"
    else
        echo -e "${YELLOW}⚠️  테스트 파일 누락${NC}"
    fi
    
    echo ""
    if [ "$verification_failed" = true ]; then
        echo -e "${RED}❌ 환경 검증 실패! 일부 설정에 문제가 있습니다.${NC}"
        return 1
    else
        echo -e "${GREEN}🎉 환경 검증 완료! AI-Native Challenge 준비 완료입니다.${NC}"
        return 0
    fi
}

# 사용법 안내
show_usage_guide() {
    echo ""
    echo "🎯 AI-Native Challenge 환경이 준비되었습니다!"
    echo ""
    echo "🚀 개발 및 테스트 명령어:"
    echo "   cd app && npm start      # 개발 서버 시작 (포트 3000)"
    echo "   cd app && npm test       # 테스트 케이스 실행 (Jest)"
    echo "   ./tools/curl-test.sh     # 수동 API 테스트"
    echo ""
    echo "🔧 개발 도구:"
    echo "   node tools/create-test-files.js    # 테스트 파일 생성"
    echo "   node -e \"require('./tools/memory-monitor.js').logMemoryUsage()\"  # 메모리 모니터링"
    echo ""
    
    # NVM 사용법 안내 (NVM이 있는 경우만)
    if [ -s "$HOME/.nvm/nvm.sh" ]; then
        echo "🔄 Node.js 버전 관리:"
        echo "   nvm use          # .nvmrc 기반 자동 버전 전환"
        echo "   nvm list         # 설치된 버전 목록"
        echo "   node -v          # 현재 사용 버전 확인"
        echo ""
    fi
    
    echo "📋 과제 진행:"
    echo "   1. docs/문제.md를 읽고 과제 이해"
    echo "   2. cd app && npm test 실행하여 현재 상태 확인"
    echo "   3. AI 어시스턴트와 협업하여 문제 발견 및 해결"
    echo "   4. 모든 테스트 통과 및 AI 협업 과정 기록"
    echo ""
    echo "⏰ 제한 시간: 1시간"
    echo ""
}

# 검증 전용 모드
check_only_mode() {
    validate_environment
    check_runtime
    verify_environment
    
    if [ $? -eq 0 ]; then
        print_success "✅ 환경 검증 완료! AI-Native Challenge 진행 준비가 완료되었습니다. 🎉"
        echo ""
        echo "🚀 다음 단계:"
        echo "   1. cd app && npm start  # 개발 서버 시작"
        echo "   2. cd app && npm test   # 테스트 실행"
        echo "   3. docs/문제.md를 읽고 과제 시작"
        exit 0
    else
        print_error "❌ 환경 설정에 문제가 있습니다."
        echo "💡 해결 방법: ./dev-setup.sh 스크립트를 실행하세요"
        exit 1
    fi
}

# 메인 실행 순서
main() {
    if [ "$CHECK_ONLY_MODE" = true ]; then
        check_only_mode
        return
    fi
    
    validate_environment
    check_runtime
    install_dependencies
    setup_test_environment
    verify_environment
    
    if [ $? -eq 0 ]; then
        show_usage_guide
        print_success "환경 설정이 완료되었습니다. 'cd app && npm start'로 서버를 시작하세요!"
    else
        echo -e "${RED}환경 검증에 실패했습니다.${NC}"
        exit 1
    fi
}

# Ctrl+C 처리
trap 'echo -e "\n${YELLOW}설정을 중단합니다...${NC}"; exit 1' INT

# 스크립트 실행
main