// 데이터베이스 모킹 설정
// 향후 MongoDB, PostgreSQL, MySQL 등 다양한 데이터베이스 연동을 대비한 모킹

class MockDatabase {
  constructor() {
    this.uploadedFiles = new Map();
    this.users = new Map();
    this.sessions = new Map();
    this.analytics = new Map();
    this.isConnected = true;
  }

  // 연결 상태 관리
  async connect() {
    this.isConnected = true;
    return { success: true, message: 'Mock database connected' };
  }

  async disconnect() {
    this.isConnected = false;
    return { success: true, message: 'Mock database disconnected' };
  }

  // 파일 업로드 관련 메서드
  async saveUploadedFile(fileData) {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    const fileKey = `${fileData.filename}_${fileData.size}`;
    const fileRecord = {
      id: Date.now().toString(),
      filename: fileData.filename,
      size: fileData.size,
      mimetype: fileData.mimetype,
      uploadedAt: new Date(),
      userId: fileData.userId || null,
      status: 'uploaded'
    };

    this.uploadedFiles.set(fileKey, fileRecord);
    return fileRecord;
  }

  async findUploadedFile(filename, size) {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    const fileKey = `${filename}_${size}`;
    return this.uploadedFiles.get(fileKey) || null;
  }

  async getAllUploadedFiles() {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    return Array.from(this.uploadedFiles.values());
  }

  async deleteUploadedFile(filename, size) {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    const fileKey = `${filename}_${size}`;
    return this.uploadedFiles.delete(fileKey);
  }

  async getUploadedFilesCount() {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    return this.uploadedFiles.size;
  }

  // 사용자 관련 메서드
  async saveUser(userData) {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    const userRecord = {
      id: Date.now().toString(),
      email: userData.email,
      name: userData.name,
      createdAt: new Date(),
      lastLoginAt: null
    };

    this.users.set(userData.email, userRecord);
    return userRecord;
  }

  async findUserByEmail(email) {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    return this.users.get(email) || null;
  }

  // 세션 관련 메서드
  async saveSession(sessionData) {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    const sessionRecord = {
      id: sessionData.id,
      userId: sessionData.userId,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24시간
      isActive: true
    };

    this.sessions.set(sessionData.id, sessionRecord);
    return sessionRecord;
  }

  async findSession(sessionId) {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    return this.sessions.get(sessionId) || null;
  }

  // 분석 데이터 관련 메서드
  async saveAnalytics(analyticsData) {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    const analyticsRecord = {
      id: Date.now().toString(),
      event: analyticsData.event,
      data: analyticsData.data,
      timestamp: new Date(),
      userId: analyticsData.userId || null
    };

    this.analytics.set(analyticsRecord.id, analyticsRecord);
    return analyticsRecord;
  }

  async getAnalyticsByEvent(event) {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    return Array.from(this.analytics.values())
      .filter(record => record.event === event);
  }

  // 트랜잭션 관련 메서드
  async beginTransaction() {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    return {
      id: Date.now().toString(),
      status: 'active'
    };
  }

  async commitTransaction(transactionId) {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    return { success: true, message: 'Transaction committed' };
  }

  async rollbackTransaction(transactionId) {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    return { success: true, message: 'Transaction rolled back' };
  }

  // 데이터베이스 상태 관리
  async clearAllData() {
    this.uploadedFiles.clear();
    this.users.clear();
    this.sessions.clear();
    this.analytics.clear();
    return { success: true, message: 'All data cleared' };
  }

  async getDatabaseStats() {
    if (!this.isConnected) {
      throw new Error('Database not connected');
    }

    return {
      uploadedFiles: this.uploadedFiles.size,
      users: this.users.size,
      sessions: this.sessions.size,
      analytics: this.analytics.size,
      isConnected: this.isConnected
    };
  }

  // 에러 시뮬레이션
  simulateConnectionError() {
    this.isConnected = false;
  }

  simulateQueryError() {
    // 특정 메서드에서 에러를 발생시키기 위한 플래그
    this.shouldThrowError = true;
  }

  clearErrorSimulation() {
    this.shouldThrowError = false;
  }
}

// 싱글톤 인스턴스
const mockDatabase = new MockDatabase();

// Jest 모킹 함수들
const mockDatabaseMethods = {
  // 연결 관련
  connect: jest.fn().mockImplementation(() => mockDatabase.connect()),
  disconnect: jest.fn().mockImplementation(() => mockDatabase.disconnect()),

  // 파일 관련
  saveUploadedFile: jest.fn().mockImplementation((fileData) => mockDatabase.saveUploadedFile(fileData)),
  findUploadedFile: jest.fn().mockImplementation((filename, size) => mockDatabase.findUploadedFile(filename, size)),
  getAllUploadedFiles: jest.fn().mockImplementation(() => mockDatabase.getAllUploadedFiles()),
  deleteUploadedFile: jest.fn().mockImplementation((filename, size) => mockDatabase.deleteUploadedFile(filename, size)),
  getUploadedFilesCount: jest.fn().mockImplementation(() => mockDatabase.getUploadedFilesCount()),

  // 사용자 관련
  saveUser: jest.fn().mockImplementation((userData) => mockDatabase.saveUser(userData)),
  findUserByEmail: jest.fn().mockImplementation((email) => mockDatabase.findUserByEmail(email)),

  // 세션 관련
  saveSession: jest.fn().mockImplementation((sessionData) => mockDatabase.saveSession(sessionData)),
  findSession: jest.fn().mockImplementation((sessionId) => mockDatabase.findSession(sessionId)),

  // 분석 관련
  saveAnalytics: jest.fn().mockImplementation((analyticsData) => mockDatabase.saveAnalytics(analyticsData)),
  getAnalyticsByEvent: jest.fn().mockImplementation((event) => mockDatabase.getAnalyticsByEvent(event)),

  // 트랜잭션 관련
  beginTransaction: jest.fn().mockImplementation(() => mockDatabase.beginTransaction()),
  commitTransaction: jest.fn().mockImplementation((transactionId) => mockDatabase.commitTransaction(transactionId)),
  rollbackTransaction: jest.fn().mockImplementation((transactionId) => mockDatabase.rollbackTransaction(transactionId)),

  // 유틸리티
  clearAllData: jest.fn().mockImplementation(() => mockDatabase.clearAllData()),
  getDatabaseStats: jest.fn().mockImplementation(() => mockDatabase.getDatabaseStats()),

  // 에러 시뮬레이션
  simulateConnectionError: jest.fn().mockImplementation(() => mockDatabase.simulateConnectionError()),
  simulateQueryError: jest.fn().mockImplementation(() => mockDatabase.simulateQueryError()),
  clearErrorSimulation: jest.fn().mockImplementation(() => mockDatabase.clearErrorSimulation())
};

// 모킹된 데이터베이스 모듈
const mockDatabaseModule = {
  ...mockDatabaseMethods,
  // 인스턴스 접근
  getInstance: () => mockDatabase,
  
  // 모킹 리셋
  resetMocks: () => {
    Object.values(mockDatabaseMethods).forEach(mock => {
      if (mock.mockClear) mock.mockClear();
    });
    mockDatabase.clearAllData();
    mockDatabase.isConnected = true;
    mockDatabase.shouldThrowError = false;
  }
};

module.exports = mockDatabaseModule;
