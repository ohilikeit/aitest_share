const express = require('express');
const multer = require('multer');
const { isValidFileExtension } = require('../services/validation');
const { isDuplicate } = require('../utils/duplicateCheck');
const router = express.Router();

const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage 
});

router.post('/resume', upload.single('resume'), async (req, res) => {
  if (!req.file) {
    return res.status(400).send('No file uploaded.');
  }

  const file = req.file;

  if (!isValidFileExtension(file.originalname)) {
    return res.status(400).send('Invalid file type');
  }

  if (isDuplicate(file.originalname, file.size)) {
    return res.status(409).send('Duplicate file detected.');
  }

  try {
    await new Promise(resolve => setTimeout(resolve, 5000));

    res.status(200).json({
      message: 'Resume uploaded successfully!',
      filename: file.originalname,
      size: file.size,
      mimetype: file.mimetype
    });
  } catch (error) {
    console.error('Error processing resume upload:', error);
    res.status(500).send('Internal Server Error');
  }
});

module.exports = router;
