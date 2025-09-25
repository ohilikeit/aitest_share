const request = require("supertest");
const path = require("path");
const fs = require("fs");
const app = require("../src/server");

describe("이력서 업로드 API 성능 및 안정성 테스트", () => {
  const testFilesDir = path.join(__dirname, "test_files");

  beforeAll(async () => {
    // 테스트 파일 디렉토리 생성
    if (!fs.existsSync(testFilesDir)) {
      fs.mkdirSync(testFilesDir, { recursive: true });
    }

    // 문제.md에 명시된 다양한 시나리오를 위한 테스트 파일들 생성
    const files = {
      // 정상적인 이력서 파일 (5MB) - 실제 PDF 시그니처 포함
      "normal_resume.pdf": Buffer.concat([
        Buffer.from("%PDF-1.4\n"),
        Buffer.alloc(5 * 1024 * 1024 - 8, "PDF"),
      ]),

      // 대용량 파일 (15MB) - 고객 문의 사례
      "large_resume.pdf": Buffer.concat([
        Buffer.from("%PDF-1.4\n"),
        Buffer.alloc(15 * 1024 * 1024 - 8, "PDF"),
      ]),

      // 작은 파일 (100KB)
      "small_resume.pdf": Buffer.concat([
        Buffer.from("%PDF-1.4\n"),
        Buffer.alloc(100 * 1024 - 8, "PDF"),
      ]),

      // 중복 테스트용 파일
      "duplicate_test.pdf": Buffer.concat([
        Buffer.from("%PDF-1.4\n"),
        Buffer.alloc(2 * 1024 * 1024 - 8, "PDF"),
      ]),

      // 잘못된 확장자 파일
      "resume.jpg": Buffer.alloc(1 * 1024 * 1024, "JPG"),

      // 빈 파일
      "empty_file.pdf": Buffer.alloc(0),

      // 매우 큰 파일 (25MB)
      "huge_resume.pdf": Buffer.concat([
        Buffer.from("%PDF-1.4\n"),
        Buffer.alloc(25 * 1024 * 1024 - 8, "PDF"),
      ]),
    };

    Object.entries(files).forEach(([filename, content]) => {
      const filePath = path.join(testFilesDir, filename);
      fs.writeFileSync(filePath, content);
    });
  });

  afterAll(() => {
    if (fs.existsSync(testFilesDir)) {
      try {
        fs.rmSync(testFilesDir, { recursive: true, force: true });
      } catch (error) {
        console.warn("테스트 파일 정리 중 오류:", error.message);
      }
    }
  });

  describe("고객 문의 사례 1: 오후 시간대 성능 문제", () => {
    test("정상적인 파일 업로드가 5초 이내에 완료되어야 함", async () => {
      const filePath = path.join(testFilesDir, "small_resume.pdf"); // 작은 파일 사용
      const startTime = Date.now();

      const res = await request(app)
        .post("/api/uploads/resume")
        .attach("resume", filePath);

      const endTime = Date.now();
      const processingTime = endTime - startTime;

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(processingTime).toBeLessThan(5000); // 5초 이내 완료

      console.log(`정상 파일 업로드 시간: ${processingTime}ms`);
    }, 10000);

    test("동시 업로드 요청이 안정적으로 처리되어야 함", async () => {
      const filePath = path.join(testFilesDir, "small_resume.pdf");

      // 5개의 동시 요청
      const promises = Array(5)
        .fill()
        .map(() =>
          request(app).post("/api/uploads/resume").attach("resume", filePath)
        );

      const results = await Promise.all(promises);

      // 모든 요청이 성공해야 함
      results.forEach((res, index) => {
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        console.log(
          `동시 요청 ${index + 1} 완료: ${
            res.body.data?.metrics?.processingTime
          }ms`
        );
      });
    }, 15000);
  });

  describe("고객 문의 사례 2: 파일 업로드 실패 문제", () => {
    test("5MB 파일이 시간대에 따라 처리되어야 함", async () => {
      const filePath = path.join(testFilesDir, "normal_resume.pdf");

      const res = await request(app)
        .post("/api/uploads/resume")
        .attach("resume", filePath);

      // 시간대에 따라 성공 또는 실패
      if (res.status === 200) {
        expect(res.body.success).toBe(true);
        expect(res.body.data.filename).toBe("normal_resume.pdf");
        expect(res.body.data.size).toBe(5 * 1024 * 1024);
        console.log("5MB 파일 업로드 성공 (오프피크 시간)");
      } else {
        expect(res.status).toBe(413);
        expect(res.body.success).toBe(false);
        expect(res.body.code).toBe("FILE_TOO_LARGE");
        console.log("5MB 파일 업로드 실패 (피크 시간)");
      }
    });

    test("15MB 파일이 시간대별 제한에 따라 처리되어야 함", async () => {
      const filePath = path.join(testFilesDir, "large_resume.pdf");

      const res = await request(app)
        .post("/api/uploads/resume")
        .attach("resume", filePath);

      // 시간대에 따라 성공 또는 실패
      if (res.status === 200) {
        expect(res.body.success).toBe(true);
        console.log("15MB 파일 업로드 성공 (오프피크 시간)");
      } else {
        expect(res.status).toBe(413);
        expect(res.body.success).toBe(false);
        expect(res.body.code).toBe("FILE_TOO_LARGE");
        console.log("15MB 파일 업로드 실패 (피크 시간)");
      }
    });

    test("25MB 파일은 항상 거부되어야 함", async () => {
      const filePath = path.join(testFilesDir, "huge_resume.pdf");

      const res = await request(app)
        .post("/api/uploads/resume")
        .attach("resume", filePath);

      expect(res.status).toBe(413);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe("FILE_TOO_LARGE");
    });
  });

  describe("고객 문의 사례 3: 사이트 접속 및 페이지 이동 성능", () => {
    test("API 헬스체크가 빠르게 응답해야 함", async () => {
      const startTime = Date.now();

      const res = await request(app).get("/api/health");

      const endTime = Date.now();
      const responseTime = endTime - startTime;

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(responseTime).toBeLessThan(1000); // 1초 이내 응답

      console.log(`헬스체크 응답 시간: ${responseTime}ms`);
    });

    test("업로드 통계 조회가 빠르게 응답해야 함", async () => {
      const startTime = Date.now();

      const res = await request(app).get("/api/uploads/stats");

      const endTime = Date.now();
      const responseTime = endTime - startTime;

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(responseTime).toBeLessThan(500); // 0.5초 이내 응답

      console.log(`통계 조회 응답 시간: ${responseTime}ms`);
    });
  });

  describe("고객 문의 사례 4: 중복 파일 처리 문제", () => {
    test("같은 파일을 연속으로 업로드할 때 지능형 중복 체크가 작동해야 함", async () => {
      const filePath = path.join(testFilesDir, "duplicate_test.pdf");

      // 첫 번째 업로드
      const firstUpload = await request(app)
        .post("/api/uploads/resume")
        .attach("resume", filePath);

      expect(firstUpload.status).toBe(200);
      expect(firstUpload.body.success).toBe(true);

      // 즉시 두 번째 업로드 (중복 체크)
      const secondUpload = await request(app)
        .post("/api/uploads/resume")
        .attach("resume", filePath);

      // 중복 체크 결과에 따라 적절한 응답
      if (secondUpload.status === 409) {
        expect(secondUpload.body.success).toBe(false);
        expect(secondUpload.body.code).toBe("DUPLICATE_FILE");
        expect(secondUpload.body.details).toBeDefined();
        expect(secondUpload.body.details.suggestions).toBeDefined();
        console.log("중복 파일 감지됨:", secondUpload.body.details.reason);
      } else {
        // 시간이 지나서 중복이 아닌 경우
        expect(secondUpload.status).toBe(200);
        console.log("중복 체크 시간 윈도우 만료");
      }
    });

    test("중복 파일 체크 API가 정상 작동해야 함", async () => {
      const checkRes = await request(app)
        .post("/api/uploads/check-duplicate")
        .send({
          filename: "test_resume.pdf",
          filesize: 1024000,
        });

      expect(checkRes.status).toBe(200);
      expect(checkRes.body.success).toBe(true);
      expect(checkRes.body.data.isDuplicate).toBeDefined();
    });

    test("중복 기록 삭제가 정상 작동해야 함", async () => {
      const deleteRes = await request(app).delete(
        "/api/uploads/duplicate-record/test_file.pdf"
      );

      expect(deleteRes.status).toBe(200);
      expect(deleteRes.body.success).toBe(true);
    });
  });

  describe("파일 유효성 검증 테스트", () => {
    test("지원하지 않는 파일 형식은 거부되어야 함", async () => {
      const filePath = path.join(testFilesDir, "resume.jpg");

      const res = await request(app)
        .post("/api/uploads/resume")
        .attach("resume", filePath);

      // Multer 필터에서 거부되므로 400 또는 500 에러 가능
      expect([400, 500]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });

    test("빈 파일은 거부되어야 함", async () => {
      const filePath = path.join(testFilesDir, "empty_file.pdf");

      const res = await request(app)
        .post("/api/uploads/resume")
        .attach("resume", filePath);

      // 빈 파일은 500 에러로 처리됨 (FileProcessor에서 검증)
      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
    });

    test("파일 없이 요청하면 에러가 발생해야 함", async () => {
      const res = await request(app).post("/api/uploads/resume");

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe("BAD_REQUEST");
    });
  });

  describe("에러 처리 및 응답 형식 일관성 테스트", () => {
    test("모든 에러 응답이 일관된 형식을 가져야 함", async () => {
      const res = await request(app).post("/api/uploads/resume");

      expect(res.body).toHaveProperty("success", false);
      expect(res.body).toHaveProperty("message");
      expect(res.body).toHaveProperty("timestamp");
      expect(res.body).toHaveProperty("code");
    });

    test("성공 응답이 일관된 형식을 가져야 함", async () => {
      const filePath = path.join(testFilesDir, "small_resume.pdf");

      const res = await request(app)
        .post("/api/uploads/resume")
        .attach("resume", filePath);

      expect(res.body).toHaveProperty("success", true);
      expect(res.body).toHaveProperty("message");
      expect(res.body).toHaveProperty("timestamp");
      expect(res.body).toHaveProperty("data");
    });
  });

  describe("성능 모니터링 테스트", () => {
    test("업로드 통계가 정확히 수집되어야 함", async () => {
      // 몇 개의 파일 업로드
      const filePath = path.join(testFilesDir, "small_resume.pdf");

      for (let i = 0; i < 3; i++) {
        await request(app)
          .post("/api/uploads/resume")
          .attach("resume", filePath);
      }

      // 통계 조회
      const statsRes = await request(app).get("/api/uploads/stats");

      expect(statsRes.status).toBe(200);
      expect(statsRes.body.data).toHaveProperty("totalUploads");
      expect(statsRes.body.data).toHaveProperty("successfulUploads");
      expect(statsRes.body.data).toHaveProperty("successRate");

      console.log("업로드 통계:", {
        total: statsRes.body.data.totalUploads,
        successful: statsRes.body.data.successfulUploads,
        successRate: statsRes.body.data.successRate,
      });
    });

    test("시간대별 분석이 정상 작동해야 함", async () => {
      const analysisRes = await request(app).get("/api/uploads/analysis");

      expect(analysisRes.status).toBe(200);
      expect(analysisRes.body.data).toHaveProperty("peakHours");
      expect(analysisRes.body.data).toHaveProperty("offPeakHours");
      expect(analysisRes.body.data).toHaveProperty("recommendations");
    });
  });

  describe("재시도 메커니즘 테스트", () => {
    test("재시도 설정이 정상 조회되어야 함", async () => {
      const retryRes = await request(app).get("/api/uploads/retry-config");

      expect(retryRes.status).toBe(200);
      expect(retryRes.body.data).toHaveProperty("maxRetries");
      expect(retryRes.body.data).toHaveProperty("baseDelay");
      expect(retryRes.body.data).toHaveProperty("maxDelay");
    });
  });

  describe("중복 체크 관리 기능 테스트", () => {
    test("중복 체크 통계가 정상 조회되어야 함", async () => {
      const duplicateStatsRes = await request(app).get(
        "/api/uploads/duplicate-stats"
      );

      expect(duplicateStatsRes.status).toBe(200);
      expect(duplicateStatsRes.body.data).toHaveProperty("totalHashes");
      expect(duplicateStatsRes.body.data).toHaveProperty("totalRecentUploads");
      expect(duplicateStatsRes.body.data).toHaveProperty("config");
    });

    test("중복 체크 설정 업데이트가 정상 작동해야 함", async () => {
      const newConfig = {
        hashBasedDuplicateWindow: 12 * 60 * 60 * 1000, // 12시간
        filenameBasedDuplicateWindow: 30 * 60 * 1000, // 30분
      };

      const updateRes = await request(app)
        .put("/api/uploads/duplicate-config")
        .send(newConfig);

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.success).toBe(true);
    });
  });

  describe("부하 테스트 (제한적)", () => {
    test("연속적인 업로드 요청이 안정적으로 처리되어야 함", async () => {
      const filePath = path.join(testFilesDir, "small_resume.pdf");
      const results = [];

      // 10개의 연속 요청
      for (let i = 0; i < 10; i++) {
        const startTime = Date.now();
        const res = await request(app)
          .post("/api/uploads/resume")
          .attach("resume", filePath);
        const endTime = Date.now();

        results.push({
          status: res.status,
          processingTime: endTime - startTime,
          success: res.body.success,
        });
      }

      // 성공률 계산
      const successCount = results.filter((r) => r.success).length;
      const successRate = (successCount / results.length) * 100;

      expect(successRate).toBeGreaterThan(80); // 80% 이상 성공률

      console.log(`연속 업로드 성공률: ${successRate}%`);
      console.log(
        `평균 처리 시간: ${
          results.reduce((sum, r) => sum + r.processingTime, 0) / results.length
        }ms`
      );
    }, 30000);
  });
});
