const fs = require("fs").promises;
const path = require("path");
const crypto = require("crypto");

/**
 * 파일 처리 서비스 클래스
 * Single Responsibility Principle: 파일 처리만 담당
 */
class FileProcessor {
  constructor() {
    this.processingQueue = new Map();
    this.maxConcurrentProcessing = 5;
    this.currentProcessing = 0;
  }

  /**
   * 파일을 비동기로 처리합니다
   * @param {Object} file - Multer 파일 객체
   * @param {Object} options - 처리 옵션
   * @returns {Promise<Object>} 처리 결과
   */
  async processFile(file, options = {}) {
    const startTime = Date.now();
    const fileId = this.generateFileId(file);

    try {
      // 동시 처리 수 제한
      if (this.currentProcessing >= this.maxConcurrentProcessing) {
        await this.waitForSlot();
      }

      this.currentProcessing++;
      this.processingQueue.set(fileId, { status: "processing", startTime });

      // 파일 검증
      await this.validateFile(file);

      // 파일 메타데이터 추출
      const metadata = await this.extractMetadata(file);

      // 파일 저장 (실제 환경에서는 클라우드 스토리지 사용)
      const savedPath = await this.saveFile(file, fileId);

      // 백그라운드 처리 작업 (실제로는 OCR, 바이러스 스캔 등)
      this.scheduleBackgroundProcessing(fileId, savedPath, metadata);

      const processingTime = Date.now() - startTime;

      return {
        fileId,
        filename: file.originalname,
        size: file.size,
        mimetype: file.mimetype,
        savedPath,
        metadata,
        processingTime,
        status: "completed",
      };
    } catch (error) {
      this.processingQueue.delete(fileId);
      throw error;
    } finally {
      this.currentProcessing--;
    }
  }

  /**
   * 파일 검증
   * @param {Object} file - 파일 객체
   */
  async validateFile(file) {
    // 파일 크기 검증 (10MB 제한)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      throw new Error(`File too large: ${file.size} bytes (max: ${maxSize})`);
    }

    // 파일 내용 검증 (간단한 바이러스 스캔 시뮬레이션)
    if (file.buffer.length === 0) {
      throw new Error("Empty file detected");
    }

    // 파일 헤더 검증
    await this.validateFileHeader(file);
  }

  /**
   * 파일 헤더 검증
   * @param {Object} file - 파일 객체
   */
  async validateFileHeader(file) {
    const buffer = file.buffer.slice(0, 10);
    const header = buffer.toString("hex");

    // PDF, DOC, DOCX, TXT 파일 시그니처 검증
    const validSignatures = {
      pdf: "25504446", // %PDF
      doc: "d0cf11e0a1b11ae1", // Microsoft Office
      docx: "504b0304", // ZIP (DOCX는 ZIP 기반)
      txt: "efbbbf", // UTF-8 BOM (선택적)
    };

    const isValid = Object.values(validSignatures).some((signature) =>
      header.startsWith(signature)
    );

    if (!isValid && file.mimetype !== "text/plain") {
      throw new Error("Invalid file signature detected");
    }
  }

  /**
   * 파일 메타데이터 추출
   * @param {Object} file - 파일 객체
   * @returns {Object} 메타데이터
   */
  async extractMetadata(file) {
    const hash = crypto.createHash("sha256").update(file.buffer).digest("hex");

    return {
      hash,
      uploadTime: new Date().toISOString(),
      fileType: path.extname(file.originalname),
      encoding: file.encoding || "binary",
    };
  }

  /**
   * 파일 저장
   * @param {Object} file - 파일 객체
   * @param {string} fileId - 파일 ID
   * @returns {string} 저장된 파일 경로
   */
  async saveFile(file, fileId) {
    // 실제 환경에서는 AWS S3, Google Cloud Storage 등 사용
    const uploadDir = path.join(__dirname, "../../uploads");

    try {
      await fs.mkdir(uploadDir, { recursive: true });
    } catch (error) {
      // 디렉토리가 이미 존재하는 경우 무시
    }

    const filename = `${fileId}_${file.originalname}`;
    const filePath = path.join(uploadDir, filename);

    await fs.writeFile(filePath, file.buffer);

    return filePath;
  }

  /**
   * 백그라운드 처리 작업 스케줄링
   * @param {string} fileId - 파일 ID
   * @param {string} filePath - 파일 경로
   * @param {Object} metadata - 파일 메타데이터
   */
  scheduleBackgroundProcessing(fileId, filePath, metadata) {
    // 실제로는 큐 시스템 (Redis, RabbitMQ 등) 사용
    setImmediate(async () => {
      try {
        // OCR 처리, 바이러스 스캔, 인덱싱 등
        await this.performBackgroundTasks(fileId, filePath, metadata);

        this.processingQueue.set(fileId, {
          status: "background_completed",
          completedAt: new Date().toISOString(),
        });
      } catch (error) {
        console.error(`Background processing failed for ${fileId}:`, error);
        this.processingQueue.set(fileId, {
          status: "background_failed",
          error: error.message,
        });
      }
    });
  }

  /**
   * 백그라운드 작업 수행
   * @param {string} fileId - 파일 ID
   * @param {string} filePath - 파일 경로
   * @param {Object} metadata - 파일 메타데이터
   */
  async performBackgroundTasks(fileId, filePath, metadata) {
    // 시뮬레이션된 백그라운드 작업들
    const tasks = [
      () => this.simulateOCR(fileId),
      () => this.simulateVirusScan(fileId),
      () => this.simulateIndexing(fileId),
    ];

    // 병렬로 실행
    await Promise.all(tasks.map((task) => task()));
  }

  /**
   * OCR 처리 시뮬레이션
   */
  async simulateOCR(fileId) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    if (process.env.NODE_ENV !== "test") {
      console.log(`OCR completed for ${fileId}`);
    }
  }

  /**
   * 바이러스 스캔 시뮬레이션
   */
  async simulateVirusScan(fileId) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    if (process.env.NODE_ENV !== "test") {
      console.log(`Virus scan completed for ${fileId}`);
    }
  }

  /**
   * 인덱싱 시뮬레이션
   */
  async simulateIndexing(fileId) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    if (process.env.NODE_ENV !== "test") {
      console.log(`Indexing completed for ${fileId}`);
    }
  }

  /**
   * 파일 ID 생성
   * @param {Object} file - 파일 객체
   * @returns {string} 파일 ID
   */
  generateFileId(file) {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2);
    return `${timestamp}_${random}`;
  }

  /**
   * 처리 슬롯 대기
   */
  async waitForSlot() {
    return new Promise((resolve) => {
      const checkSlot = () => {
        if (this.currentProcessing < this.maxConcurrentProcessing) {
          resolve();
        } else {
          setTimeout(checkSlot, 100);
        }
      };
      checkSlot();
    });
  }

  /**
   * 처리 상태 조회
   * @param {string} fileId - 파일 ID
   * @returns {Object} 처리 상태
   */
  getProcessingStatus(fileId) {
    return this.processingQueue.get(fileId) || { status: "not_found" };
  }

  /**
   * 처리 통계 조회
   * @returns {Object} 처리 통계
   */
  getProcessingStats() {
    return {
      currentProcessing: this.currentProcessing,
      maxConcurrentProcessing: this.maxConcurrentProcessing,
      queueSize: this.processingQueue.size,
      completed: Array.from(this.processingQueue.values()).filter(
        (item) => item.status === "background_completed"
      ).length,
    };
  }
}

module.exports = new FileProcessor();
