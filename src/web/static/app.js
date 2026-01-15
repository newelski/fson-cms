const app = {
  currentView: 'schemaList',
  currentSchema: null,
  currentInstance: null,
  schemas: {},

  init() {
    this.loadSchemas();
    this.updateBreadcrumbs();
  },

  async loadSchemas() {
    try {
      const response = await fetch('/api/schemas');
      this.schemas = await response.json();
      this.renderSchemaList();
    } catch (error) {
      console.error('Error loading schemas:', error);
    }
  },

  showView(viewId) {
    document.querySelectorAll('.view').forEach(view => {
      view.style.display = 'none';
    });
    document.getElementById(viewId).style.display = 'block';
    this.currentView = viewId;
    this.updateBreadcrumbs();
  },

  updateBreadcrumbs() {
    const breadcrumbs = document.getElementById('breadcrumbs');
    let html = '<span onclick="app.showSchemaList()">Schemas</span>';

    if (this.currentSchema) {
      html += ` > <span onclick="app.showInstanceList('${this.currentSchema}')">${this.schemas[this.currentSchema]?.name || this.currentSchema}</span>`;
    }

    if (this.currentInstance) {
      html += ` > ${this.currentInstance}`;
    }

    breadcrumbs.innerHTML = html;
  },

  renderSchemaList() {
    const list = document.getElementById('schemaList');
    const schemaArray = Object.values(this.schemas);

    if (schemaArray.length === 0) {
      list.innerHTML = '<div class="empty-state"><p>No schemas yet. Create your first schema to get started.</p></div>';
      return;
    }

    list.innerHTML = schemaArray.map(schema => `
      <div class="schema-item">
        <div class="schema-item-content" onclick="app.showInstanceList('${schema.id}')">
          <h3>${schema.name}</h3>
          <p>Type: ${schema.id} • ${schema.fields.length} field(s)</p>
        </div>
        <button class="btn btn-secondary btn-small" onclick="event.stopPropagation(); app.showEditSchema('${schema.id}')">Edit</button>
      </div>
    `).join('');
  },

  showSchemaList() {
    this.currentSchema = null;
    this.currentInstance = null;
    this.loadSchemas();
    this.showView('schemaListView');
  },

  showCreateSchema() {
    document.getElementById('schemaFormTitle').textContent = 'Create Schema';
    document.getElementById('schemaForm').reset();
    document.getElementById('schemaObjectType').disabled = false;
    document.getElementById('deleteSchemaBtn').style.display = 'none';
    document.getElementById('schemaFields').innerHTML = '';
    this.addSchemaField();
    this.showView('schemaFormView');
  },

  async showEditSchema(objectType) {
    try {
      const response = await fetch(`/api/schemas/${objectType}`);
      const schema = await response.json();

      document.getElementById('schemaFormTitle').textContent = 'Edit Schema';
      document.getElementById('schemaObjectType').value = schema.id;
      document.getElementById('schemaObjectType').disabled = true;
      document.getElementById('schemaName').value = schema.name;
      document.getElementById('deleteSchemaBtn').style.display = 'inline-block';

      const fieldsContainer = document.getElementById('schemaFields');
      fieldsContainer.innerHTML = '';
      schema.fields.forEach(field => {
        this.addSchemaField(field.key, field.label);
      });

      this.showView('schemaFormView');
    } catch (error) {
      alert('Error loading schema: ' + error.message);
    }
  },

  addSchemaField(key = '', label = '') {
    const container = document.getElementById('schemaFields');
    const fieldDiv = document.createElement('div');
    fieldDiv.className = 'schema-field';
    fieldDiv.innerHTML = `
      <input type="text" placeholder="Field Key (e.g., title)" value="${key}" required>
      <input type="text" placeholder="Field Label (e.g., Title)" value="${label}" required>
      <button type="button" onclick="this.parentElement.remove()">Remove</button>
    `;
    container.appendChild(fieldDiv);
  },

  async saveSchema(event) {
    event.preventDefault();

    const objectType = document.getElementById('schemaObjectType').value;
    const name = document.getElementById('schemaName').value;
    const fieldElements = document.querySelectorAll('.schema-field');
    const fields = [];

    fieldElements.forEach(fieldEl => {
      const inputs = fieldEl.querySelectorAll('input');
      fields.push({
        key: inputs[0].value,
        label: inputs[1].value
      });
    });

    const isEdit = document.getElementById('schemaObjectType').disabled;
    const url = isEdit ? `/api/schemas/${objectType}` : '/api/schemas';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ objectType, name, fields })
      });

      const result = await response.json();

      if (result.success) {
        if (result.warning) {
          alert(result.warning);
        }
        this.showSchemaList();
      } else {
        alert('Error: ' + result.error);
      }
    } catch (error) {
      alert('Error saving schema: ' + error.message);
    }
  },

  async deleteSchema() {
    const objectType = document.getElementById('schemaObjectType').value;

    if (!confirm(`Delete schema "${objectType}"? This will permanently remove the schema and all its instances.`)) {
      return;
    }

    try {
      const response = await fetch(`/api/schemas/${objectType}`, {
        method: 'DELETE'
      });

      const result = await response.json();

      if (result.success) {
        this.showSchemaList();
      } else {
        alert('Error: ' + result.error);
      }
    } catch (error) {
      alert('Error deleting schema: ' + error.message);
    }
  },

  async showInstanceList(objectType) {
    this.currentSchema = objectType;
    this.currentInstance = null;

    try {
      const response = await fetch(`/api/instances/${objectType}`);
      const instances = await response.json();

      const schema = this.schemas[objectType];
      document.getElementById('instanceListTitle').textContent = `${schema.name} Instances`;

      const list = document.getElementById('instanceList');

      if (instances.length === 0) {
        list.innerHTML = '<div class="empty-state"><p>No instances yet. Create your first instance.</p></div>';
      } else {
        list.innerHTML = instances.map(instance => {
          const percentage = Math.round(((instance.enFieldCount + instance.frFieldCount) / (instance.totalFields * 2)) * 100);
          return `
            <div class="instance-item status-${instance.status}" onclick="app.showInstanceEditor('${objectType}', '${instance.objectId}')">
              <h3>${instance.objectId}</h3>
              <div class="status-indicator">
                <div class="status-bar">
                  <div class="status-fill" style="width: ${percentage}%"></div>
                </div>
                <div class="status-text">
                  EN: ${instance.enFieldCount}/${instance.totalFields} •
                  FR: ${instance.frFieldCount}/${instance.totalFields}
                </div>
              </div>
            </div>
          `;
        }).join('');
      }

      this.showView('instanceListView');
    } catch (error) {
      alert('Error loading instances: ' + error.message);
    }
  },

  showCreateInstance() {
    this.currentInstance = null;
    document.getElementById('instanceEditorTitle').textContent = 'Create Instance';
    document.getElementById('instanceObjectId').value = '';
    document.getElementById('instanceObjectId').disabled = false;
    document.getElementById('deleteInstanceBtn').style.display = 'none';

    this.renderInstanceFields({});
    this.showView('instanceEditorView');
  },

  async showInstanceEditor(objectType, objectId) {
    this.currentInstance = objectId;

    try {
      const response = await fetch(`/api/instances/${objectType}/${objectId}`);
      const instance = await response.json();

      document.getElementById('instanceEditorTitle').textContent = 'Edit Instance';
      document.getElementById('instanceObjectId').value = objectId;
      document.getElementById('instanceObjectId').disabled = true;
      document.getElementById('deleteInstanceBtn').style.display = 'inline-block';

      this.renderInstanceFields(instance);
      this.showView('instanceEditorView');
    } catch (error) {
      alert('Error loading instance: ' + error.message);
    }
  },

  renderInstanceFields(instance) {
    const schema = this.schemas[this.currentSchema];
    const container = document.getElementById('instanceFields');

    container.innerHTML = schema.fields.map(field => {
      const enValue = instance.en?.[field.key] || '';
      const frValue = instance.fr?.[field.key] || '';

      return `
        <div class="field-editor">
          <h4>${field.label}</h4>
          <div class="field-languages">
            <div class="language-input">
              <label>
                English
                <span class="field-status ${enValue ? 'saved' : 'empty'}">${enValue ? '✓ Saved' : '✗ Empty'}</span>
              </label>
              <textarea
                data-language="en"
                data-field="${field.key}"
                onchange="app.saveField(this)"
              >${enValue}</textarea>
            </div>
            <div class="language-input">
              <label>
                French
                <span class="field-status ${frValue ? 'saved' : 'empty'}">${frValue ? '✓ Saved' : '✗ Empty'}</span>
              </label>
              <textarea
                data-language="fr"
                data-field="${field.key}"
                onchange="app.saveField(this)"
              >${frValue}</textarea>
            </div>
          </div>
        </div>
      `;
    }).join('');
  },

  async saveField(textarea) {
    const objectId = document.getElementById('instanceObjectId').value;

    if (!objectId) {
      alert('Please enter an Object ID first');
      return;
    }

    const language = textarea.dataset.language;
    const fieldKey = textarea.dataset.field;
    const value = textarea.value;

    const isNewInstance = !this.currentInstance;

    if (isNewInstance) {
      // For new instances, we need to create it first
      await this.createInstanceIfNeeded(objectId);
    }

    try {
      const response = await fetch(`/api/instances/${this.currentSchema}/${objectId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language, fieldKey, value })
      });

      const result = await response.json();

      if (result.success) {
        // Update status indicator
        const statusSpan = textarea.parentElement.querySelector('.field-status');
        if (value.trim()) {
          statusSpan.className = 'field-status saved';
          statusSpan.textContent = '✓ Saved';
        } else {
          statusSpan.className = 'field-status empty';
          statusSpan.textContent = '✗ Empty';
        }

        if (isNewInstance) {
          this.currentInstance = objectId;
          document.getElementById('instanceObjectId').disabled = true;
          document.getElementById('deleteInstanceBtn').style.display = 'inline-block';
        }
      } else {
        alert('Error: ' + result.error);
      }
    } catch (error) {
      alert('Error saving field: ' + error.message);
    }
  },

  async createInstanceIfNeeded(objectId) {
    if (this.currentInstance) return;

    try {
      const response = await fetch(`/api/instances/${this.currentSchema}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          objectId,
          values: { en: {}, fr: {} }
        })
      });

      const result = await response.json();

      if (!result.success && !result.error.includes('No values provided')) {
        throw new Error(result.error);
      }
    } catch (error) {
      // Ignore "No values provided" error as we're creating fields one by one
      if (!error.message.includes('No values provided')) {
        throw error;
      }
    }
  },

  async deleteInstance() {
    const objectId = document.getElementById('instanceObjectId').value;

    if (!confirm(`Delete instance "${objectId}"? This will remove all translation data for this instance.`)) {
      return;
    }

    try {
      const response = await fetch(`/api/instances/${this.currentSchema}/${objectId}`, {
        method: 'DELETE'
      });

      const result = await response.json();

      if (result.success) {
        this.showInstanceList(this.currentSchema);
      } else {
        alert('Error: ' + result.error);
      }
    } catch (error) {
      alert('Error deleting instance: ' + error.message);
    }
  },

  backToInstanceList() {
    this.showInstanceList(this.currentSchema);
  }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  app.init();
});