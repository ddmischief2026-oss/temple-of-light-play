// Isolated registry for the repository's trusted Web Mobile scripts. Does not start Cocos.
function createCreatorRegistry(cc = {}) {
    const basename = path => path.slice(path.lastIndexOf('/') + 1);
    const modules = new Map();
    const instances = new Map([['cc', { ...cc, cclegacy: { _RF: { push() {}, pop() {} } } }]]);

    const system = {
        register(name, dependencies, declare) {
            if (Array.isArray(name)) {
                // Creator wraps the shared Babel helpers in an anonymous registration.
                dependencies(() => {}, {}).execute();
            } else {
                modules.set(basename(name), { dependencies, declare });
            }
        },
    };
    function instantiate(name) {
        if (instances.has(name)) return instances.get(name);
        const entry = modules.get(name);
        if (!entry) throw new Error('Missing Creator module ' + name);
        const exports = {};
        instances.set(name, exports);
        const module = entry.declare((key, value) => {
            if (typeof key === 'object') Object.assign(exports, key);
            else exports[key] = value;
            return value;
        }, { id: name });
        entry.dependencies.forEach((dep, i) => module.setters[i](instantiate(basename(dep))));
        module.execute();
        return exports;
    }
    return { ...system, load: path => instantiate(basename(path).replace(/\.[jt]s$/, '') + '.ts') };
}

if (typeof module === 'object' && module.exports) module.exports = { createCreatorRegistry };
else window.System = createCreatorRegistry();
