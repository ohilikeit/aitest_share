const express = require('express');
const { errorHandler } = require('./utils/errorHandler');
const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 헬스체크 (기본)
app.get('/health', (req, res) => {
  res.status(200).json({ success: true, status: 'ok' });
});

const routes = require('./routes');
app.use('/api', routes);

// 404 JSON 응답
app.use((req, res, next) => {
  res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'Not Found' });
});

// 공통 에러 핸들러(JSON 통일)
app.use(errorHandler);

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

module.exports = app;
