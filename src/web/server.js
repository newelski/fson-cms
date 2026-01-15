const http = require('http');
const fs = require('fs');
const path = require('path');
const routes = require('./routes');

function serveStatic(res, filepath, contentType) {
  fs.readFile(filepath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  // Parse URL
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  // API routes
  if (pathname.startsWith('/api/')) {
    routes.handleRequest(req, res);
    return;
  }

  // Static files
  if (pathname === '/' || pathname === '/index.html') {
    serveStatic(res, path.join(__dirname, 'static/index.html'), 'text/html');
  } else if (pathname === '/styles.css') {
    serveStatic(res, path.join(__dirname, 'static/styles.css'), 'text/css');
  } else if (pathname === '/app.js') {
    serveStatic(res, path.join(__dirname, 'static/app.js'), 'application/javascript');
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

module.exports = server;