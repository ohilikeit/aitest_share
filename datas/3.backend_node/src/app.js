const express = require('express');
const dotenv = require('dotenv');
const postRoutes = require('./routes/postRoutes');

dotenv.config();

const app = express();

app.use(express.json());

app.use('/api/posts', postRoutes);

app.get('/', (req, res) => {
  res.send('FeedPal API is running!');
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
