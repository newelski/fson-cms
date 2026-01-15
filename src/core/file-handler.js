const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../../data');
const SCHEMAS_FILE = path.join(DATA_DIR, 'schemas.json');
const EN_FILE = path.join(DATA_DIR, 'en.json');
const FR_FILE = path.join(DATA_DIR, 'fr.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJSON(filepath) {
  try {
    const content = fs.readFileSync(filepath, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return {};
    }
    throw error;
  }
}

function sortObjectKeys(obj) {
  return Object.keys(obj)
    .sort()
    .reduce((sorted, key) => {
      sorted[key] = obj[key];
      return sorted;
    }, {});
}

function writeJSON(filepath, data) {
  const sorted = sortObjectKeys(data);
  const json = JSON.stringify(sorted, null, 2);
  const temp = filepath + '.tmp';

  fs.writeFileSync(temp, json, 'utf8');
  fs.renameSync(temp, filepath);
}

function initializeDataFiles() {
  ensureDataDir();

  if (!fs.existsSync(SCHEMAS_FILE)) {
    writeJSON(SCHEMAS_FILE, {});
  }
  if (!fs.existsSync(EN_FILE)) {
    writeJSON(EN_FILE, {});
  }
  if (!fs.existsSync(FR_FILE)) {
    writeJSON(FR_FILE, {});
  }
}

module.exports = {
  readJSON,
  writeJSON,
  initializeDataFiles,
  SCHEMAS_FILE,
  EN_FILE,
  FR_FILE
};