# FSON CMS

Flat JSON Content Management System for managing translation files.

## Features

- **Schema Management** - Define object types with custom fields
- **Instance Management** - Create and manage instances of each schema type
- **Bilingual Support** - Side-by-side English and French translation editor
- **Auto-Save** - Fields save automatically as you type
- **Translation Status** - Visual progress tracking for each instance
- **Cascade Delete** - Deleting a schema automatically removes all its instances
- **Flat JSON Output** - Simple key-value format for easy consumption
- **Zero Dependencies** - Uses only Node.js built-in modules

## Usage

Start the server:

```bash
npm start
```

Open your browser to `http://localhost:3000`

## Web Interface

### Schemas

The home screen displays all defined schemas. From here you can:

- **Create Schema** - Click "Create Schema" to define a new object type
- **View Instances** - Click on a schema name to see its instances
- **Edit Schema** - Click "Edit" to modify schema fields or delete the schema

When editing a schema:
- Modify the display name
- Add, remove, or rename fields
- Delete the schema (this will also delete all instances)

### Instances

After selecting a schema, you can manage its instances:

- **Create Instance** - Click "Create Instance" to add a new object
- **Edit Instance** - Click on any instance to edit its translations
- **Translation Status** - Progress bars show completion percentage
  - Green: Complete (all fields filled in both languages)
  - Orange: Partial (some fields filled)
  - Red: Empty (no fields filled)

### Translation Editor

The editor displays all schema fields with side-by-side inputs for English and French:

- Fields auto-save when you move to another field
- Status indicators show which fields are saved vs empty
- Object ID is locked after the first field is saved

## Data Files

All data is stored as JSON in the `data/` directory:

| File | Description |
|------|-------------|
| `schemas.json` | Schema definitions (object types and their fields) |
| `en.json` | English translations (flat key-value pairs) |
| `fr.json` | French translations (flat key-value pairs) |

## Key Format

All translation keys follow the pattern:

```
fson.{objectType}.{objectId}.{fieldKey}
```

Example `en.json`:
```json
{
  "fson.button.submit.label": "Submit",
  "fson.button.submit.tooltip": "Click to submit the form",
  "fson.page.homepage.title": "Welcome to our site",
  "fson.page.homepage.description": "The best site ever"
}
```

## API Reference

### Schemas

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/schemas` | List all schemas |
| POST | `/api/schemas` | Create a new schema |
| GET | `/api/schemas/:type` | Get a specific schema |
| PUT | `/api/schemas/:type` | Update a schema |
| DELETE | `/api/schemas/:type` | Delete schema and all its instances |

#### Create/Update Schema Body

```json
{
  "objectType": "button",
  "name": "Button",
  "fields": [
    { "key": "label", "label": "Label" },
    { "key": "tooltip", "label": "Tooltip" }
  ]
}
```

### Instances

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/instances/:type` | List all instances with status summary |
| POST | `/api/instances/:type` | Create a new instance |
| GET | `/api/instances/:type/:id` | Get a specific instance |
| PUT | `/api/instances/:type/:id` | Update a single field |
| DELETE | `/api/instances/:type/:id` | Delete an instance |

#### Create Instance Body

```json
{
  "objectId": "submit",
  "values": {
    "en": { "label": "Submit", "tooltip": "Click to submit" },
    "fr": { "label": "Soumettre", "tooltip": "Cliquez pour soumettre" }
  }
}
```

#### Update Field Body

```json
{
  "language": "en",
  "fieldKey": "label",
  "value": "Submit Form"
}
```

### Status

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/status/:type/:id` | Get translation completion status |

#### Status Response

```json
{
  "totalFields": 2,
  "enFields": 2,
  "frFields": 1,
  "missingInEn": [],
  "missingInFr": ["tooltip"],
  "percentage": 75
}
```

## Project Structure

```
fson-cms/
├── package.json
├── src/
│   ├── index.js              # Entry point
│   ├── core/
│   │   ├── file-handler.js   # JSON file read/write utilities
│   │   ├── key-utils.js      # Translation key parsing/building
│   │   ├── validator.js      # Input validation
│   │   ├── schema-manager.js # Schema CRUD operations
│   │   └── instance-manager.js # Instance CRUD operations
│   └── web/
│       ├── server.js         # HTTP server
│       ├── routes.js         # API route handlers
│       └── static/
│           ├── index.html    # Single-page app
│           ├── styles.css    # Styling
│           └── app.js        # Frontend JavaScript
└── data/                     # Auto-created on first run
    ├── schemas.json
    ├── en.json
    └── fr.json
```

## License

MIT