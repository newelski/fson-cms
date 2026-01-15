const server = require('./web/server');
const fileHandler = require('./core/file-handler');

// Initialize data files
fileHandler.initializeDataFiles();

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`FSON CMS running at http://localhost:${PORT}`);
});