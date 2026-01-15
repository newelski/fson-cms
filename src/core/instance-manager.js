const fileHandler = require('./file-handler');
const validator = require('./validator');
const keyUtils = require('./key-utils');
const schemaManager = require('./schema-manager');

function getInstances(objectType) {
  const enData = fileHandler.readJSON(fileHandler.EN_FILE);
  const frData = fileHandler.readJSON(fileHandler.FR_FILE);

  const allIds = new Set([
    ...keyUtils.getObjectIds(enData, objectType),
    ...keyUtils.getObjectIds(frData, objectType)
  ]);

  const instances = {};

  allIds.forEach(objectId => {
    instances[objectId] = {
      en: {},
      fr: {}
    };

    keyUtils.getInstanceKeys(enData, objectType, objectId).forEach(key => {
      const parsed = keyUtils.parseKey(key);
      instances[objectId].en[parsed.fieldKey] = enData[key];
    });

    keyUtils.getInstanceKeys(frData, objectType, objectId).forEach(key => {
      const parsed = keyUtils.parseKey(key);
      instances[objectId].fr[parsed.fieldKey] = frData[key];
    });
  });

  return instances;
}

function getInstance(objectType, objectId) {
  const instances = getInstances(objectType);
  return instances[objectId] || null;
}

function createInstance(objectType, objectId, values) {
  const schemas = schemaManager.getSchemas();

  if (!validator.objectTypeExists(objectType, schemas)) {
    return { success: false, error: 'Object type does not exist' };
  }

  const idValidation = validator.validateObjectId(objectId);
  if (!idValidation.valid) {
    return { success: false, error: idValidation.error };
  }

  const enData = fileHandler.readJSON(fileHandler.EN_FILE);
  const frData = fileHandler.readJSON(fileHandler.FR_FILE);

  if (validator.objectIdExists(objectType, objectId, enData, frData)) {
    return { success: false, error: 'Object ID already exists for this type' };
  }

  // Only save non-empty values
  let savedCount = 0;

  if (values.en) {
    Object.entries(values.en).forEach(([fieldKey, value]) => {
      if (value && value.trim() !== '') {
        const key = keyUtils.buildKey(objectType, objectId, fieldKey);
        enData[key] = value.trim();
        savedCount++;
      }
    });
  }

  if (values.fr) {
    Object.entries(values.fr).forEach(([fieldKey, value]) => {
      if (value && value.trim() !== '') {
        const key = keyUtils.buildKey(objectType, objectId, fieldKey);
        frData[key] = value.trim();
        savedCount++;
      }
    });
  }

  if (savedCount === 0) {
    return { success: false, error: 'No values provided. Instance not created.' };
  }

  fileHandler.writeJSON(fileHandler.EN_FILE, enData);
  fileHandler.writeJSON(fileHandler.FR_FILE, frData);

  return { success: true, instance: getInstance(objectType, objectId) };
}

function updateInstanceField(objectType, objectId, language, fieldKey, value) {
  const schemas = schemaManager.getSchemas();

  if (!validator.objectTypeExists(objectType, schemas)) {
    return { success: false, error: 'Object type does not exist' };
  }

  if (!validator.fieldExistsInSchema(objectType, fieldKey, schemas)) {
    return { success: false, error: 'Field does not exist in schema' };
  }

  if (language !== 'en' && language !== 'fr') {
    return { success: false, error: 'Language must be "en" or "fr"' };
  }

  const file = language === 'en' ? fileHandler.EN_FILE : fileHandler.FR_FILE;
  const data = fileHandler.readJSON(file);

  const key = keyUtils.buildKey(objectType, objectId, fieldKey);

  if (value && value.trim() !== '') {
    data[key] = value.trim();
  } else {
    delete data[key];
  }

  fileHandler.writeJSON(file, data);

  return { success: true };
}

function deleteInstance(objectType, objectId) {
  const enData = fileHandler.readJSON(fileHandler.EN_FILE);
  const frData = fileHandler.readJSON(fileHandler.FR_FILE);

  if (!validator.objectIdExists(objectType, objectId, enData, frData)) {
    return { success: false, error: 'Instance does not exist' };
  }

  keyUtils.getInstanceKeys(enData, objectType, objectId).forEach(key => {
    delete enData[key];
  });

  keyUtils.getInstanceKeys(frData, objectType, objectId).forEach(key => {
    delete frData[key];
  });

  fileHandler.writeJSON(fileHandler.EN_FILE, enData);
  fileHandler.writeJSON(fileHandler.FR_FILE, frData);

  return { success: true };
}

function getTranslationStatus(objectType, objectId) {
  const schema = schemaManager.getSchema(objectType);
  if (!schema) {
    return null;
  }

  const instance = getInstance(objectType, objectId);
  if (!instance) {
    return null;
  }

  const totalFields = schema.fields.length;
  const enFieldKeys = Object.keys(instance.en);
  const frFieldKeys = Object.keys(instance.fr);

  const missingInEn = schema.fields
    .map(f => f.key)
    .filter(key => !enFieldKeys.includes(key));

  const missingInFr = schema.fields
    .map(f => f.key)
    .filter(key => !frFieldKeys.includes(key));

  return {
    totalFields,
    enFields: enFieldKeys.length,
    frFields: frFieldKeys.length,
    missingInEn,
    missingInFr,
    percentage: Math.round(((enFieldKeys.length + frFieldKeys.length) / (totalFields * 2)) * 100)
  };
}

function getInstancesSummary(objectType) {
  const schema = schemaManager.getSchema(objectType);
  if (!schema) {
    return [];
  }

  const instances = getInstances(objectType);
  const totalFields = schema.fields.length;

  return Object.keys(instances).map(objectId => {
    const enFieldCount = Object.keys(instances[objectId].en).length;
    const frFieldCount = Object.keys(instances[objectId].fr).length;

    let status = 'empty';
    if (enFieldCount === totalFields && frFieldCount === totalFields) {
      status = 'complete';
    } else if (enFieldCount > 0 || frFieldCount > 0) {
      status = 'partial';
    }

    return {
      objectId,
      enFieldCount,
      frFieldCount,
      totalFields,
      status
    };
  });
}

module.exports = {
  getInstances,
  getInstance,
  createInstance,
  updateInstanceField,
  deleteInstance,
  getTranslationStatus,
  getInstancesSummary
};