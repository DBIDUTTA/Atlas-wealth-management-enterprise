// routes/document.routes.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const documentCtrl = require('../controllers/document.controller');
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');
const { isAdvisorOrAbove } = require('../middleware/rbac');

// Multer storage
const docsDir = path.join(__dirname, '../../uploads/documents');
if (!fs.existsSync(docsDir)) fs.mkdirSync(docsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, docsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.docx', '.xlsx', '.csv', '.png', '.jpg', '.jpeg'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.includes(ext)) return cb(new Error('File type not allowed'));
    cb(null, true);
  },
});

router.use(protect, enforceTenant);

router.post('/', isAdvisorOrAbove, upload.single('file'), documentCtrl.uploadDocument);
router.get('/', isAdvisorOrAbove, documentCtrl.getDocuments);
router.delete('/:id', isAdvisorOrAbove, documentCtrl.deleteDocument);

module.exports = router;
