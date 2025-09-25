const UploadOptimizer = require("../src/utils/UploadOptimizer");

describe("UploadOptimizer 단위 테스트", () => {
  describe("createFileFilter", () => {
    let fileFilter;

    beforeEach(() => {
      const upload = UploadOptimizer.createOptimizedUpload();
      fileFilter = upload._multer._fileFilter;
    });

    test("유효한 PDF 파일을 허용해야 함", (done) => {
      const mockFile = {
        originalname: "resume.pdf",
        mimetype: "application/pdf",
      };

      fileFilter(null, mockFile, (error, accept) => {
        expect(error).toBeNull();
        expect(accept).toBe(true);
        done();
      });
    });

    test("유효한 DOC 파일을 허용해야 함", (done) => {
      const mockFile = {
        originalname: "resume.doc",
        mimetype: "application/msword",
      };

      fileFilter(null, mockFile, (error, accept) => {
        expect(error).toBeNull();
        expect(accept).toBe(true);
        done();
      });
    });

    test("유효한 DOCX 파일을 허용해야 함", (done) => {
      const mockFile = {
        originalname: "resume.docx",
        mimetype:
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      };

      fileFilter(null, mockFile, (error, accept) => {
        expect(error).toBeNull();
        expect(accept).toBe(true);
        done();
      });
    });

    test("유효한 TXT 파일을 허용해야 함", (done) => {
      const mockFile = {
        originalname: "resume.txt",
        mimetype: "text/plain",
      };

      fileFilter(null, mockFile, (error, accept) => {
        expect(error).toBeNull();
        expect(accept).toBe(true);
        done();
      });
    });

    test("유효하지 않은 MIME 타입을 거부해야 함", (done) => {
      const mockFile = {
        originalname: "resume.jpg",
        mimetype: "image/jpeg",
      };

      fileFilter(null, mockFile, (error, accept) => {
        expect(error).toBeInstanceOf(Error);
        expect(error.message).toContain("Invalid file type");
        expect(error.message).toContain("image/jpeg");
        expect(accept).toBe(false);
        done();
      });
    });

    test("유효하지 않은 파일 확장자를 거부해야 함", (done) => {
      const mockFile = {
        originalname: "resume.exe",
        mimetype: "application/pdf", // MIME은 맞지만 확장자가 틀림
      };

      fileFilter(null, mockFile, (error, accept) => {
        expect(error).toBeInstanceOf(Error);
        expect(error.message).toContain("Invalid file extension");
        expect(error.message).toContain(".exe");
        expect(accept).toBe(false);
        done();
      });
    });

    test("유효하지 않은 파일명을 거부해야 함", (done) => {
      const mockFile = {
        originalname: "CON.pdf", // Windows 예약어
        mimetype: "application/pdf",
      };

      fileFilter(null, mockFile, (error, accept) => {
        expect(error).toBeInstanceOf(Error);
        expect(error.message).toContain("Invalid filename");
        expect(accept).toBe(false);
        done();
      });
    });

    test("위험한 문자가 포함된 파일명을 거부해야 함", (done) => {
      const mockFile = {
        originalname: "resume<>.pdf",
        mimetype: "application/pdf",
      };

      fileFilter(null, mockFile, (error, accept) => {
        expect(error).toBeInstanceOf(Error);
        expect(error.message).toContain("Invalid filename");
        expect(accept).toBe(false);
        done();
      });
    });
  });

  describe("isValidFilename", () => {
    test("유효한 파일명을 허용해야 함", () => {
      expect(UploadOptimizer.isValidFilename("resume.pdf")).toBe(true);
      expect(UploadOptimizer.isValidFilename("my-document.docx")).toBe(true);
      expect(UploadOptimizer.isValidFilename("file_with_underscores.txt")).toBe(
        true
      );
    });

    test("빈 파일명을 거부해야 함", () => {
      expect(UploadOptimizer.isValidFilename("")).toBe(false);
      expect(UploadOptimizer.isValidFilename(null)).toBe(false);
    });

    test("너무 긴 파일명을 거부해야 함", () => {
      const longFilename = "a".repeat(256) + ".pdf";
      expect(UploadOptimizer.isValidFilename(longFilename)).toBe(false);
    });

    test("Windows 예약어를 거부해야 함", () => {
      expect(UploadOptimizer.isValidFilename("CON.pdf")).toBe(false);
      expect(UploadOptimizer.isValidFilename("PRN.docx")).toBe(false);
      expect(UploadOptimizer.isValidFilename("AUX.txt")).toBe(false);
      expect(UploadOptimizer.isValidFilename("NUL.doc")).toBe(false);
    });

    test("위험한 문자를 거부해야 함", () => {
      expect(UploadOptimizer.isValidFilename("resume<>.pdf")).toBe(false);
      expect(UploadOptimizer.isValidFilename('resume".pdf')).toBe(false);
      expect(UploadOptimizer.isValidFilename("resume|.pdf")).toBe(false);
      expect(UploadOptimizer.isValidFilename("resume?.pdf")).toBe(false);
      expect(UploadOptimizer.isValidFilename("resume*.pdf")).toBe(false);
    });
  });

  describe("createOptimizedStorage", () => {
    test("항상 메모리 스토리지를 반환해야 함", () => {
      const storage = UploadOptimizer.createOptimizedStorage();
      expect(storage).toBeDefined();
      // 메모리 스토리지는 _handleFile 메서드를 가짐
      expect(typeof storage._handleFile).toBe("function");
    });
  });

  describe("getCurrentTimeSlot", () => {
    test("현재 시간대를 올바르게 반환해야 함", () => {
      const timeSlot = UploadOptimizer.getCurrentTimeSlot();
      expect(["peak", "normal", "off-peak"]).toContain(timeSlot);
    });
  });

  describe("getDynamicFileSizeLimit", () => {
    test("피크 시간대 파일 크기 제한을 반환해야 함", () => {
      const limit = UploadOptimizer.getDynamicFileSizeLimit("peak");
      expect(limit).toBe(5 * 1024 * 1024); // 5MB
    });

    test("일반 시간대 파일 크기 제한을 반환해야 함", () => {
      const limit = UploadOptimizer.getDynamicFileSizeLimit("normal");
      expect(limit).toBe(10 * 1024 * 1024); // 10MB
    });

    test("오프 피크 시간대 파일 크기 제한을 반환해야 함", () => {
      const limit = UploadOptimizer.getDynamicFileSizeLimit("off-peak");
      expect(limit).toBe(20 * 1024 * 1024); // 20MB
    });
  });
});
