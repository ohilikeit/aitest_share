const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const routes = require('./routes');
app.use('/api', routes);

// 에러 핸들러 적용 (기존 구조 유지)
const errorHandler = require('./utils/errorHandler');
app.use(errorHandler);

app.use((req, res, next) => {
  res.status(404).send('Not Found');
});

// 기존 에러 핸들러는 errorHandler.js로 대체됨
// app.use((err, req, res, next) => {
//   console.error(err.stack);
//   res.status(500).send('Something broke!');
// });

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

module.exports = app;
