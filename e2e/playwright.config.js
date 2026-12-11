const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  use: { baseURL: process.env.E2E_BASE_URL || 'http://localhost:8080' },
});
