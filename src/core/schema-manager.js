const fileHandler = require('./file-handler');
const validator = require('./validator');
const keyUtils = require('./key-utils');

function getSchemas() {
  return fileHandler.readJSON(fileHandler.SCHEMAS_FILE);
}

function getSchema(objectType) {
  const schemas = getSchemas();
  return schemas[objectType] || null;
}

function createSchema(objectType, name, fields) {
  const schemas = getSchemas();

  if (schemas[objectType]) {
    return { success: false, error: 'Schema already exists' };
  }

  const schema = { id: objectType, name, fields };
  const validation = validator.validateSchema(schema);

  if (!validation.valid) {
    return { success: false, error: validation.errors.join(', ') };
  }

  schemas[objectType] = schema;
  fileHandler.writeJSON(fileHandler.SCHEMAS_FILE, schemas);

  return { success: true, schema };
}

function updateSchema(objectType, name, fields) {
  const schemas = getSchemas();

  if (!schemas[objectType]) {
    return { success: false, error: 'Schema does not exist' };
  }

  const schema = { id: objectType, name, fields };
  const validation = validator.validateSchema(schema);

  if (!validation.valid) {
    return { success: false, error: validation.errors.join(', ') };
  }

  // Count existing instances
  const enData = fileHandler.readJSON(fileHandler.EN_FILE);
  const frData = fileHandler.readJSON(fileHandler.FR_FILE);
  const instanceIds = keyUtils.getObjectIds(enData, objectType);
  const instanceCount = instanceIds.length;

  schemas[objectType] = schema;
  fileHandler.writeJSON(fileHandler.SCHEMAS_FILE, schemas);

  return {
    success: true,
    schema,
    warning: instanceCount > 0 ? `${instanceCount} instance(s) exist for this schema` : null
  };
}

function getOrphanedKeysCount(objectType) {
  const enData = fileHandler.readJSON(fileHandler.EN_FILE);
  const frData = fileHandler.readJSON(fileHandler.FR_FILE);

  const prefix = `fson.${objectType}.`;
  const enKeys = Object.keys(enData).filter(key => key.startsWith(prefix));
  const frKeys = Object.keys(frData).filter(key => key.startsWith(prefix));

  return {
    enCount: enKeys.length,
    frCount: frKeys.length,
    keys: [...new Set([...enKeys, ...frKeys])]
  };
}

function deleteSchema(objectType) {
  const schemas = getSchemas();

  if (!schemas[objectType]) {
    return { success: false, error: 'Schema does not exist' };
  }

  const orphanedInfo = getOrphanedKeysCount(objectType);

  // Delete the schema
  delete schemas[objectType];
  fileHandler.writeJSON(fileHandler.SCHEMAS_FILE, schemas);

  // Always purge all instances of this schema
  if (orphanedInfo.enCount > 0 || orphanedInfo.frCount > 0) {
    const enData = fileHandler.readJSON(fileHandler.EN_FILE);
    const frData = fileHandler.readJSON(fileHandler.FR_FILE);

    const prefix = `fson.${objectType}.`;
    Object.keys(enData).forEach(key => {
      if (key.startsWith(prefix)) {
        delete enData[key];
      }
    });
    Object.keys(frData).forEach(key => {
      if (key.startsWith(prefix)) {
        delete frData[key];
      }
    });

    fileHandler.writeJSON(fileHandler.EN_FILE, enData);
    fileHandler.writeJSON(fileHandler.FR_FILE, frData);
  }

  return {
    success: true,
    deletedInstances: orphanedInfo.enCount + orphanedInfo.frCount
  };
}

module.exports = {
  getSchemas,
  getSchema,
  createSchema,
  updateSchema,
  deleteSchema,
  getOrphanedKeysCount
};