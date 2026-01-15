const url = require('url');
const schemaManager = require('../core/schema-manager');
const instanceManager = require('../core/instance-manager');

function parseBody(req, callback) {
  let body = '';
  req.on('data', chunk => {
    body += chunk.toString();
  });
  req.on('end', () => {
    try {
      const data = body ? JSON.parse(body) : {};
      callback(null, data);
    } catch (error) {
      callback(error);
    }
  });
}

function sendJSON(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function handleRequest(req, res) {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // Schema routes
  if (pathname === '/api/schemas' && method === 'GET') {
    const schemas = schemaManager.getSchemas();
    sendJSON(res, 200, schemas);
    return;
  }

  if (pathname === '/api/schemas' && method === 'POST') {
    parseBody(req, (err, data) => {
      if (err) {
        sendJSON(res, 400, { error: 'Invalid JSON' });
        return;
      }
      const result = schemaManager.createSchema(data.objectType, data.name, data.fields);
      sendJSON(res, result.success ? 201 : 400, result);
    });
    return;
  }

  const schemaMatch = pathname.match(/^\/api\/schemas\/([^/]+)$/);
  if (schemaMatch) {
    const objectType = schemaMatch[1];

    if (method === 'GET') {
      const schema = schemaManager.getSchema(objectType);
      if (schema) {
        sendJSON(res, 200, schema);
      } else {
        sendJSON(res, 404, { error: 'Schema not found' });
      }
      return;
    }

    if (method === 'PUT') {
      parseBody(req, (err, data) => {
        if (err) {
          sendJSON(res, 400, { error: 'Invalid JSON' });
          return;
        }
        const result = schemaManager.updateSchema(objectType, data.name, data.fields);
        sendJSON(res, result.success ? 200 : 400, result);
      });
      return;
    }

    if (method === 'DELETE') {
      const result = schemaManager.deleteSchema(objectType);
      sendJSON(res, result.success ? 200 : 400, result);
      return;
    }
  }

  // Instance routes
  const instancesListMatch = pathname.match(/^\/api\/instances\/([^/]+)$/);
  if (instancesListMatch && method === 'GET') {
    const objectType = instancesListMatch[1];
    const summary = instanceManager.getInstancesSummary(objectType);
    sendJSON(res, 200, summary);
    return;
  }

  if (instancesListMatch && method === 'POST') {
    const objectType = instancesListMatch[1];
    parseBody(req, (err, data) => {
      if (err) {
        sendJSON(res, 400, { error: 'Invalid JSON' });
        return;
      }
      const result = instanceManager.createInstance(objectType, data.objectId, data.values || {});
      sendJSON(res, result.success ? 201 : 400, result);
    });
    return;
  }

  const instanceMatch = pathname.match(/^\/api\/instances\/([^/]+)\/([^/]+)$/);
  if (instanceMatch) {
    const objectType = instanceMatch[1];
    const objectId = instanceMatch[2];

    if (method === 'GET') {
      const instance = instanceManager.getInstance(objectType, objectId);
      if (instance) {
        sendJSON(res, 200, instance);
      } else {
        sendJSON(res, 404, { error: 'Instance not found' });
      }
      return;
    }

    if (method === 'PUT') {
      parseBody(req, (err, data) => {
        if (err) {
          sendJSON(res, 400, { error: 'Invalid JSON' });
          return;
        }
        const result = instanceManager.updateInstanceField(
          objectType,
          objectId,
          data.language,
          data.fieldKey,
          data.value
        );
        sendJSON(res, result.success ? 200 : 400, result);
      });
      return;
    }

    if (method === 'DELETE') {
      const result = instanceManager.deleteInstance(objectType, objectId);
      sendJSON(res, result.success ? 200 : 400, result);
      return;
    }
  }

  // Status route
  const statusMatch = pathname.match(/^\/api\/status\/([^/]+)\/([^/]+)$/);
  if (statusMatch && method === 'GET') {
    const objectType = statusMatch[1];
    const objectId = statusMatch[2];
    const status = instanceManager.getTranslationStatus(objectType, objectId);
    if (status) {
      sendJSON(res, 200, status);
    } else {
      sendJSON(res, 404, { error: 'Not found' });
    }
    return;
  }

  sendJSON(res, 404, { error: 'Not found' });
}

module.exports = { handleRequest };