const postService = require('../services/postService');
const logger = require('../utils/logger');

const postController = {
  createPost: (req, res, next) => {
    try {
      const newPost = postService.createPost(req.body);
      logger.info(`Post created: ${newPost.id}`);
      res.status(201).json(newPost);
    } catch (error) {
      next(error);
    }
  },

  getPosts: async (req, res, next) => {
    try {
      const { limit, offset } = req.query;
      const posts = await postService.getPosts(parseInt(limit), parseInt(offset));
      logger.info(`Fetched ${posts.length} posts.`);
      res.status(200).json(posts);
    } catch (error) {
      next(error);
    }
  },

  getPostById: (req, res, next) => {
    try {
      const post = postService.getPostById(req.params.id);
      if (post) {
        logger.info(`Fetched post: ${post.id}`);
        res.status(200).json(post);
      } else {
        res.status(404).json({ message: 'Post not found' });
      }
    } catch (error) {
      next(error);
    }
  },

  updatePost: (req, res, next) => {
    try {
      const updatedPost = postService.updatePost(req.params.id, req.body);
      if (updatedPost) {
        logger.info(`Post updated: ${updatedPost.id}`);
        res.status(200).json(updatedPost);
      } else {
        res.status(404).json({ message: 'Post not found' });
      }
    } catch (error) {
      next(error);
    }
  },

  deletePost: (req, res, next) => {
    try {
      const success = postService.deletePost(req.params.id);
      if (success) {
        logger.info(`Post deleted: ${req.params.id}`);
        res.status(204).send();
      } else {
        res.status(404).json({ message: 'Post not found' });
      }
    } catch (error) {
      next(error);
    }
  },
};

module.exports = postController;
