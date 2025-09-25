const express = require('express');
const errorHandler = require('./utils/errorHandler');
const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const routes = require('./routes');
app.use('/api', routes);

app.use((req, res, next) => {
  res.status(404).send('Not Found');
});

// 전역 에러 핸들러 (기존 형식 유지)
app.use(errorHandler);

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

module.exports = app;
