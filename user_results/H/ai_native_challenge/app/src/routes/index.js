const express = require('express');
const router = express.Router();

const uploadRoutes = require('./uploads');
const { getCacheStatus } = require('../utils/duplicateCheck');

// 기본 라우트 - 서버 상태 확인
router.get('/', (req, res) => {
  res.json({
    message: 'CareerNect API is running!',
    version: '1.0.0',
    endpoints: {
      'POST /api/uploads/resume': 'Resume upload endpoint',
      'GET /api/health': 'Health check endpoint'
    },
    uploadLimits: {
      maxFileSize: '15MB',
      recommendedSize: '10MB',
      allowedTypes: ['.pdf', '.doc', '.docx', '.txt'],
      maxConcurrentUploads: 10
    },
    features: {
      duplicateDetection: 'TTL-based (30 minutes)',
      forceUpload: 'Add ?force=true to bypass duplicate check',
      memoryManagement: 'Automatic cleanup and monitoring'
    }
  });
});

// Health Check 엔드포인트 (서버 상태 모니터링)
router.get('/health', (req, res) => {
  const memoryUsage = process.memoryUsage();
  const uptime = process.uptime();
  const cacheStatus = getCacheStatus();
  
  const healthStatus = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(uptime / 60)} minutes`,
    memory: {
      used: Math.round(memoryUsage.heapUsed / 1024 / 1024) + 'MB',
      total: Math.round(memoryUsage.heapTotal / 1024 / 1024) + 'MB',
      usage: Math.round((memoryUsage.heapUsed / memoryUsage.heapTotal) * 100) + '%'
    },
    duplicateCache: {
      totalItems: cacheStatus.totalItems,
      maxSize: cacheStatus.maxSize,
      usage: `${Math.round((cacheStatus.totalItems / cacheStatus.maxSize) * 100)}%`,
      ttlMinutes: cacheStatus.ttlMinutes
    },
    system: {
      nodeVersion: process.version,
      platform: process.platform
    }
  };
  
  // 메모리 사용률이 80% 초과 시 경고 상태
  if (memoryUsage.heapUsed / memoryUsage.heapTotal > 0.8) {
    healthStatus.status = 'warning';
    healthStatus.warning = 'High memory usage detected';
  }
  
  // 캐시 사용률이 90% 초과 시 경고
  if (cacheStatus.totalItems / cacheStatus.maxSize > 0.9) {
    healthStatus.status = 'warning';
    healthStatus.warning = (healthStatus.warning || '') + ' High cache usage detected';
  }
  
  const statusCode = healthStatus.status === 'healthy' ? 200 : 503;
  res.status(statusCode).json(healthStatus);
});

router.use('/uploads', uploadRoutes);

module.exports = router;
