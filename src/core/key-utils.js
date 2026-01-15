function parseKey(key) {
  const parts = key.split('.');
  if (parts.length !== 4 || parts[0] !== 'fson') {
    return null;
  }
  return {
    prefix: parts[0],
    objectType: parts[1],
    objectId: parts[2],
    fieldKey: parts[3]
  };
}

function buildKey(objectType, objectId, fieldKey) {
  return `fson.${objectType}.${objectId}.${fieldKey}`;
}

function isValidKey(key) {
  return parseKey(key) !== null;
}

function getInstanceKeys(data, objectType, objectId) {
  const prefix = `fson.${objectType}.${objectId}.`;
  return Object.keys(data).filter(key => key.startsWith(prefix));
}

function getObjectIds(data, objectType) {
  const prefix = `fson.${objectType}.`;
  const ids = new Set();

  Object.keys(data).forEach(key => {
    if (key.startsWith(prefix)) {
      const parsed = parseKey(key);
      if (parsed) {
        ids.add(parsed.objectId);
      }
    }
  });

  return Array.from(ids);
}

module.exports = {
  parseKey,
  buildKey,
  isValidKey,
  getInstanceKeys,
  getObjectIds
};