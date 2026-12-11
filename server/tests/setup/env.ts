// Test settings, loaded before any app code (see jest.config.js). All values are fake:
// tests replace WhatsApp, Sarvam, Claude and the database with jest mocks.
process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://localhost:27017/mehfil-test';
process.env.WHATSAPP_TOKEN = 'test-whatsapp-token';
process.env.PHONE_NUMBER_ID = '1234567890';
process.env.VERIFY_TOKEN = 'test-verify-token';
process.env.APP_SECRET = 'test-app-secret';
process.env.SKIP_SIGNATURE_CHECK = 'false';
process.env.LLM_API_KEY = 'test-llm-key';
process.env.CLAUDE_MODEL = 'claude-opus-5-5';
process.env.SARVAM_API_KEY = 'test-sarvam-key';
process.env.DEFAULT_LANGUAGE = 'mr';
process.env.CRON_SECRET = 'test-cron-secret-0123456789';
