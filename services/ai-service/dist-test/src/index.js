"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app");
const auth_client_1 = require("./auth-client");
const content_client_1 = require("./content-client");
const models_1 = require("./models");
const port = Number(process.env.PORT || 4003);
const accounts = process.env.WORDFRAME_ACCOUNTS === '1';
const localSettings = !accounts && process.env.WORDFRAME_LOCAL_SETTINGS === '1';
const internalToken = process.env.INTERNAL_SERVICE_TOKEN || '';
const contentServiceUrl = process.env.CONTENT_SERVICE_URL || 'http://localhost:4002';
const authServiceUrl = process.env.AUTH_SERVICE_URL || 'http://localhost:4001';
const model = process.env.PLUSVIBE_MODEL || models_1.DEFAULT_MODEL;
const apiKey = process.env.PLUSVIBE_API_KEY;
const contentProvider = new content_client_1.HttpContentProvider({
    baseUrl: contentServiceUrl,
    internalToken
});
const authClient = accounts
    ? new auth_client_1.HttpAuthClient({
        baseUrl: authServiceUrl,
        internalToken
    })
    : undefined;
const app = (0, app_1.createAiApp)({
    apiKey,
    model,
    accounts,
    localSettings,
    contentProvider,
    authClient
});
const server = app.listen(port, '0.0.0.0', () => {
    console.log(`ai-service listening on 0.0.0.0:${port}`);
});
const shutdown = () => {
    server.close(() => {
        process.exit(0);
    });
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
//# sourceMappingURL=index.js.map