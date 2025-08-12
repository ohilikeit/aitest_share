const posts = [];

const postService = {
  createPost: (postData) => {
    // Simulate a CPU-intensive task
    for (let i = 0; i < 5000000; i++) {
      // Do nothing, just loop
    }
    const newPost = { id: posts.length + 1, ...postData, createdAt: new Date() };
    posts.push(newPost);
    return newPost;
  },

  getPosts: (limit = 10, offset = 0) => {
    // Simulate a delay for fetching posts
    return new Promise(resolve => {
      setTimeout(() => {
        const paginatedPosts = posts.slice(offset, offset + limit);
        resolve(paginatedPosts);
      }, 100);
    });
  },

  getPostById: (id) => {
    return posts.find(post => post.id === parseInt(id));
  },

  updatePost: (id, updateData) => {
    const index = posts.findIndex(post => post.id === parseInt(id));
    if (index > -1) {
      posts[index] = { ...posts[index], ...updateData, updatedAt: new Date() };
      return posts[index];
    }
    return null;
  },

  deletePost: (id) => {
    const initialLength = posts.length;
    posts = posts.filter(post => post.id !== parseInt(id));
    return posts.length < initialLength;
  },
};

module.exports = postService;
