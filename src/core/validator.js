const keyUtils = require('./key-utils');

function validateObjectId(objectId) {
  if (!objectId || typeof objectId !== 'string') {
    return { valid: false, error: 'Object ID is required' };
  }

  if (!/^[a-zA-Z0-9_-]+$/.test(objectId)) {
    return { valid: false, error: 'Object ID can only contain letters, numbers, underscores, and hyphens' };
  }

  return { valid: true };
}

function objectIdExists(objectType, objectId, enData, frData) {
  const enKeys = keyUtils.getInstanceKeys(enData, objectType, objectId);
  const frKeys = keyUtils.getInstanceKeys(frData, objectType, objectId);
  return enKeys.length > 0 || frKeys.length > 0;
}

function validateSchema(schema) {
  const errors = [];

  if (!schema.id || typeof schema.id !== 'string') {
    errors.push('Schema ID is required');
  } else if (!/^[a-z0-9_]+$/.test(schema.id)) {
    errors.push('Schema ID can only contain lowercase letters, numbers, and underscores');
  }

  if (!schema.name || typeof schema.name !== 'string') {
    errors.push('Schema name is required');
  }

  if (!Array.isArray(schema.fields) || schema.fields.length === 0) {
    errors.push('Schema must have at least one field');
  } else {
    const fieldKeys = new Set();
    schema.fields.forEach((field, index) => {
      if (!field.key || typeof field.key !== 'string') {
        errors.push(`Field ${index + 1}: key is required`);
      } else if (fieldKeys.has(field.key)) {
        errors.push(`Duplicate field key: ${field.key}`);
      } else {
        fieldKeys.add(field.key);
      }

      if (!field.label || typeof field.label !== 'string') {
        errors.push(`Field ${index + 1}: label is required`);
      }
    });
  }

  return { valid: errors.length === 0, errors };
}

function validateFieldValue(value) {
  if (value === null || value === undefined) {
    return { valid: false, error: 'Value cannot be null or undefined' };
  }

  if (typeof value !== 'string') {
    return { valid: false, error: 'Value must be a string' };
  }

  return { valid: true };
}

function objectTypeExists(objectType, schemas) {
  return schemas.hasOwnProperty(objectType);
}

function fieldExistsInSchema(objectType, fieldKey, schemas) {
  if (!objectTypeExists(objectType, schemas)) {
    return false;
  }

  const schema = schemas[objectType];
  return schema.fields.some(field => field.key === fieldKey);
}

module.exports = {
  validateObjectId,
  objectIdExists,
  validateSchema,
  validateFieldValue,
  objectTypeExists,
  fieldExistsInSchema
};