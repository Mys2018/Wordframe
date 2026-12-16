"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveGlosses = resolveGlosses;
const tokenPattern = /[\p{L}]+(?:'[\p{L}]+)*/gu;
const commonGlosses = {
    a: 'артикль', an: 'артикль', the: 'артикль',
    i: 'я', you: 'ты / вы', he: 'он', she: 'она', it: 'это / он / она', we: 'мы', they: 'они',
    me: 'мне / меня', him: 'ему / его', her: 'её / ей', us: 'нам / нас', them: 'им / их',
    my: 'мой', your: 'твой / ваш', his: 'его', its: 'его / её', our: 'наш', their: 'их',
    this: 'этот', that: 'тот / что', these: 'эти', those: 'те',
    is: 'быть', am: 'быть', are: 'быть', was: 'был / была', were: 'были', be: 'быть', been: 'был', being: 'будучи',
    have: 'иметь', has: 'имеет', had: 'имел', do: 'делать', does: 'делает', did: 'делал',
    will: 'будет', would: 'бы', can: 'мочь', could: 'мог бы', should: 'стоит', may: 'может', might: 'может', must: 'должен',
    not: 'не', no: 'нет / никакой', and: 'и', or: 'или', but: 'но', so: 'поэтому / так', if: 'если',
    because: 'потому что', although: 'хотя', though: 'хотя', when: 'когда', while: 'пока',
    after: 'после', before: 'перед / до', until: 'пока не', since: 'с тех пор / так как', as: 'как / поскольку', than: 'чем',
    in: 'в', on: 'на', at: 'в / у', to: 'к / чтобы', for: 'для / за', of: 'из / о', with: 'с', from: 'из / от',
    by: 'у / с помощью', into: 'внутрь / в', over: 'над / через', under: 'под', about: 'о / около',
    through: 'через', between: 'между', during: 'во время', without: 'без', despite: 'несмотря на',
    there: 'там', here: 'здесь', very: 'очень', too: 'слишком / тоже', also: 'также', just: 'просто / только что',
    only: 'только', still: 'всё ещё', even: 'даже', all: 'все / всё', some: 'несколько / немного',
    any: 'любой', every: 'каждый', each: 'каждый', more: 'более / больше', most: 'наиболее / большинство',
    which: 'который', who: 'кто / который', where: 'где', what: 'что / какой'
};
function resolveGlosses(sentenceWithoutTarget, rawGlosses, russianValidator) {
    const tokens = sentenceWithoutTarget.match(tokenPattern) ?? [];
    if (Array.isArray(rawGlosses)) {
        if (rawGlosses.length === tokens.length && rawGlosses.every(g => russianValidator(g, 110))) {
            return rawGlosses;
        }
        if (rawGlosses.every(item => Array.isArray(item) && item.length === 2 && typeof item[0] === 'string')) {
            const map = new Map();
            for (const [k, v] of rawGlosses) {
                if (russianValidator(v, 110))
                    map.set(k.toLowerCase().trim(), v.trim());
            }
            const resolved = [];
            for (const token of tokens) {
                const key = token.toLowerCase();
                const g = map.get(key) ?? commonGlosses[key];
                if (!g || !russianValidator(g, 110))
                    return;
                resolved.push(g);
            }
            return resolved;
        }
        return;
    }
    if (rawGlosses && typeof rawGlosses === 'object') {
        const map = new Map();
        for (const [rawKey, rawVal] of Object.entries(rawGlosses)) {
            if (typeof rawVal !== 'string' || !russianValidator(rawVal, 110))
                continue;
            const val = rawVal.trim();
            const cleaned = rawKey.toLowerCase().replace(/^[^\p{L}']+|[^\p{L}']+$/gu, '');
            if (cleaned)
                map.set(cleaned, val);
            for (const part of rawKey.toLowerCase().match(tokenPattern) ?? []) {
                if (!map.has(part))
                    map.set(part, val);
            }
        }
        const resolved = [];
        for (const token of tokens) {
            const key = token.toLowerCase();
            const g = map.get(key) ?? commonGlosses[key];
            if (!g || !russianValidator(g, 110))
                return;
            resolved.push(g);
        }
        return resolved;
    }
    return;
}
//# sourceMappingURL=glosses.js.map