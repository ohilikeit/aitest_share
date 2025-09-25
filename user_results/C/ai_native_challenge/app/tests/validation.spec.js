const {
  isValidFileExtension,
  validateFileExtension,
} = require("../src/services/validation");
const ApiError = require("../src/utils/ApiError");

describe("파일 검증 단위 테스트", () => {
  describe("isValidFileExtension", () => {
    test("유효한 PDF 파일 확장자를 허용해야 함", () => {
      expect(isValidFileExtension("resume.pdf")).toBe(true);
      expect(isValidFileExtension("document.PDF")).toBe(true);
      expect(isValidFileExtension("file.Pdf")).toBe(true);
    });

    test("유효한 DOC 파일 확장자를 허용해야 함", () => {
      expect(isValidFileExtension("resume.doc")).toBe(true);
      expect(isValidFileExtension("document.DOC")).toBe(true);
    });

    test("유효한 DOCX 파일 확장자를 허용해야 함", () => {
      expect(isValidFileExtension("resume.docx")).toBe(true);
      expect(isValidFileExtension("document.DOCX")).toBe(true);
    });

    test("유효한 TXT 파일 확장자를 허용해야 함", () => {
      expect(isValidFileExtension("resume.txt")).toBe(true);
      expect(isValidFileExtension("document.TXT")).toBe(true);
    });

    test("유효하지 않은 파일 확장자를 거부해야 함", () => {
      expect(isValidFileExtension("resume.jpg")).toBe(false);
      expect(isValidFileExtension("resume.png")).toBe(false);
      expect(isValidFileExtension("resume.gif")).toBe(false);
      expect(isValidFileExtension("resume.exe")).toBe(false);
      expect(isValidFileExtension("resume.zip")).toBe(false);
    });

    test("확장자가 없는 파일을 거부해야 함", () => {
      expect(isValidFileExtension("resume")).toBe(false);
      expect(isValidFileExtension("document")).toBe(false);
    });

    test("빈 문자열이나 null을 거부해야 함", () => {
      expect(isValidFileExtension("")).toBe(false);
      expect(isValidFileExtension(null)).toBe(false);
      expect(isValidFileExtension(undefined)).toBe(false);
    });

    test("문자열이 아닌 값을 거부해야 함", () => {
      expect(isValidFileExtension(123)).toBe(false);
      expect(isValidFileExtension({})).toBe(false);
      expect(isValidFileExtension([])).toBe(false);
    });
  });

  describe("validateFileExtension", () => {
    test("유효한 파일 확장자는 에러를 던지지 않아야 함", () => {
      expect(() => validateFileExtension("resume.pdf")).not.toThrow();
      expect(() => validateFileExtension("document.docx")).not.toThrow();
      expect(() => validateFileExtension("file.txt")).not.toThrow();
    });

    test("유효하지 않은 파일 확장자는 ApiError를 던져야 함", () => {
      expect(() => validateFileExtension("resume.jpg")).toThrow(ApiError);
      expect(() => validateFileExtension("resume.png")).toThrow(ApiError);
      expect(() => validateFileExtension("resume.exe")).toThrow(ApiError);
    });

    test("에러 메시지가 올바른 형식이어야 함", () => {
      try {
        validateFileExtension("resume.jpg");
        fail("ApiError가 던져져야 함");
      } catch (error) {
        expect(error).toBeInstanceOf(ApiError);
        expect(error.statusCode).toBe(400);
        expect(error.code).toBe("INVALID_FILE_TYPE");
        expect(error.message).toContain("resume.jpg");
        expect(error.details.allowedTypes).toContain(".pdf");
        expect(error.details.allowedTypes).toContain(".doc");
        expect(error.details.allowedTypes).toContain(".docx");
        expect(error.details.allowedTypes).toContain(".txt");
      }
    });

    test("확장자가 없는 파일은 에러를 던져야 함", () => {
      expect(() => validateFileExtension("resume")).toThrow(ApiError);
    });

    test("빈 문자열은 에러를 던져야 함", () => {
      expect(() => validateFileExtension("")).toThrow(ApiError);
    });
  });
});
