"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MODELS = exports.DEFAULT_MODEL = void 0;
exports.allowedModel = allowedModel;
exports.DEFAULT_MODEL = 'deepseek-v4.1-flash-1017';
exports.MODELS = [
    { id: exports.DEFAULT_MODEL, label: 'DeepSeek V4.1 Flash', speed: 'fast' },
    { id: 'deepseek-v4.1-flash-1017-fast', label: 'DeepSeek V4.1 Flash Fast', speed: 'fast' },
    { id: 'gpt-6-luna', label: 'GPT-6 Luna', speed: 'fast' },
    { id: 'gpt-6.1-terra', label: 'GPT-6.1 Terra', speed: 'balanced' }
];
function allowedModel(id) {
    return typeof id === 'string' && exports.MODELS.some(model => model.id === id);
}
//# sourceMappingURL=models.js.map