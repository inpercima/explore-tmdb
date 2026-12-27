module.exports = {
  '/api/rest/**': {
    target: `http://127.0.0.1:${process.env.APACHE_PORT || '80'}`,
    // The Apache document root is api/, so the backend routes start at /rest/.
    pathRewrite: { '^/api/': '/' },
  },
};
