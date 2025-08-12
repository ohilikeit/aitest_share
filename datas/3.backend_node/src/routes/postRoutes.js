const express = require('express');
const router = express.Router();
const postController = require('../controllers/postController');
const rateLimiter = require('../services/rateLimiterService');

// 게시물 생성 (요청 제한 적용)
router.post('/', rateLimiter.limitRequests, postController.createPost);

// 모든 게시물 조회
router.get('/', postController.getAllPosts);

// 특정 게시물 조회
router.get('/:id', postController.getPostById);

// 게시물 업데이트 (요청 제한 적용)
router.put('/:id', rateLimiter.limitRequests, postController.updatePost);

// 게시물 삭제 (요청 제한 적용)
router.delete('/:id', rateLimiter.limitRequests, postController.deletePost);

module.exports = router;
