// Color schemas for syntax highlighting
const colorSchemas = {
    dark: {
        name: 'Dark',
        background: '#1e1e1e',
        lineNumbersBg: '#252526',
        lineNumbersColor: '#858585',
        lineNumbersBorder: '#3e3e42',
        text: '#d4d4d4',
        caretColor: 'white',
        selectionBg: '#264f78',
        linkColor: '#4fc3f7',
        linkHover: '#81d4fa',
        linkVisited: '#84959d',
        keyword: '#569cd6',
        string: '#ce9178',
        comment: '#6a9955',
        function: '#dcdcaa',
        number: '#b5cea8',
        operator: '#d4d4d4',
        tag: '#569cd6',
        attribute: '#9cdcfe',
        value: '#ce9178',
        selector: '#d7ba7d',
        property: '#9cdcfe',
        builtin: '#4ec9b0',
    },
    light: {
        name: 'Light',
        background: '#ffffff',
        lineNumbersBg: '#f3f3f3',
        lineNumbersColor: '#6e7781',
        lineNumbersBorder: '#d0d7de',
        text: '#24292f',
        caretColor: '#24292f',
        selectionBg: '#b3d7ff',
        linkColor: '#0969da',
        linkHover: '#0550ae',
        linkVisited: '#94a7be',
        keyword: '#cf222e',
        string: '#0a3069',
        comment: '#6e7781',
        function: '#8250df',
        number: '#0550ae',
        operator: '#24292f',
        tag: '#116329',
        attribute: '#0550ae',
        value: '#0a3069',
        selector: '#953800',
        property: '#0550ae',
        builtin: '#953800',
    },
    monokai: {
        name: 'Monokai',
        background: '#272822',
        lineNumbersBg: '#3e3d32',
        lineNumbersColor: '#90908a',
        lineNumbersBorder: '#49483e',
        text: '#f8f8f2',
        caretColor: '#f8f8f0',
        selectionBg: '#49483e',
        linkColor: '#66d9ef',
        linkHover: '#a1efe4',
        linkVisited: '#a2b8bd',
        keyword: '#f92672',
        string: '#e6db74',
        comment: '#75715e',
        function: '#a6e22e',
        number: '#ae81ff',
        operator: '#f8f8f2',
        tag: '#f92672',
        attribute: '#a6e22e',
        value: '#e6db74',
        selector: '#a6e22e',
        property: '#66d9ef',
        builtin: '#66d9ef',
    },
    dracula: {
        name: 'Dracula',
        background: '#282a36',
        lineNumbersBg: '#21222c',
        lineNumbersColor: '#6272a4',
        lineNumbersBorder: '#44475a',
        text: '#f8f8f2',
        caretColor: '#f8f8f2',
        selectionBg: '#44475a',
        linkColor: '#8be9fd',
        linkHover: '#50fa7b',
        linkVisited: '#a9bdc2ff',
        keyword: '#ff79c6',
        string: '#f1fa8c',
        comment: '#6272a4',
        function: '#50fa7b',
        number: '#bd93f9',
        operator: '#f8f8f2',
        tag: '#ff79c6',
        attribute: '#50fa7b',
        value: '#f1fa8c',
        selector: '#50fa7b',
        property: '#8be9fd',
        builtin: '#8be9fd',
    }
};

let currentSchema = 'dark';

// Apply color schema to the editor
function applyColorSchema(schemaName) {
    const schema = colorSchemas[schemaName];
    if (!schema) return;
    
    currentSchema = schemaName;
    
    // Update CSS custom properties
    const root = document.documentElement;
    root.style.setProperty('--editor-bg', schema.background);
    root.style.setProperty('--line-numbers-bg', schema.lineNumbersBg);
    root.style.setProperty('--line-numbers-color', schema.lineNumbersColor);
    root.style.setProperty('--line-numbers-border', schema.lineNumbersBorder);
    root.style.setProperty('--text-color', schema.text);
    root.style.setProperty('--caret-color', schema.caretColor);
    root.style.setProperty('--selection-bg', schema.selectionBg);
    root.style.setProperty('--link-color', schema.linkColor);
    root.style.setProperty('--link-hover', schema.linkHover);
    root.style.setProperty('--link-visited', schema.linkVisited);
    root.style.setProperty('--keyword-color', schema.keyword);
    root.style.setProperty('--string-color', schema.string);
    root.style.setProperty('--comment-color', schema.comment);
    root.style.setProperty('--function-color', schema.function);
    root.style.setProperty('--number-color', schema.number);
    root.style.setProperty('--operator-color', schema.operator);
    root.style.setProperty('--tag-color', schema.tag);
    root.style.setProperty('--attribute-color', schema.attribute);
    root.style.setProperty('--value-color', schema.value);
    root.style.setProperty('--selector-color', schema.selector);
    root.style.setProperty('--property-color', schema.property);
    root.style.setProperty('--builtin-color', schema.builtin);
    
    // Re-highlight to apply new colors
    if (typeof highlightCode === 'function') {
        highlightCode();
    }
}

// Initialize color schema dropdown
function initializeSchemaSelector() {
    const schemaSelect = document.getElementById('schema-select');
    if (!schemaSelect) return;
    
    // Populate dropdown
    schemaSelect.innerHTML = '';
    for (const key in colorSchemas) {
        const option = document.createElement('option');
        option.value = key;
        option.textContent = colorSchemas[key].name;
        schemaSelect.appendChild(option);
    }
    
    // Set default
    schemaSelect.value = currentSchema;
    
    // Apply initial schema
    applyColorSchema(currentSchema);
    
    // Add event listener
    schemaSelect.addEventListener('change', function() {
        applyColorSchema(this.value);
    });
}
