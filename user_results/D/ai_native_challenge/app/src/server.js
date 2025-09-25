const express = require('express');
const errorHandler = require('./utils/errorHandler');
const app = express();
const port = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

const routes = require('./routes');
app.use('/api', routes);

// 헬스체크 엔드포인트 추가
app.get('/health', (req, res) => {
  const { getMemoryUsage } = require('./utils/duplicateCheck');
  const memory = getMemoryUsage();
  
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    memory: memory,
    uptime: process.uptime()
  });
});

app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    error: 'NOT_FOUND',
    message: 'API endpoint not found',
    timestamp: new Date().toISOString()
  });
});

// 고급 에러 핸들러 적용
app.use(errorHandler);

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

module.exports = app;
