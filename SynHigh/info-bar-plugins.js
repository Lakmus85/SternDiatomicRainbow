// Info Bar Plugin System
// Plugins can access editor state and display custom information

class InfoBarPluginManager {
    constructor(codeInput) {
        this.codeInput = codeInput;
        this.editorState = null;
        this.plugins = [];
        this.container = document.querySelector('.info-bar');
        this.styleElement = null;
        
        // Attach event listeners
        this.attachEventListeners();
    }

    // Attach event listeners to the code input
    attachEventListeners() {
        if (!this.codeInput) return;
        
        // Update on input changes
        this.codeInput.addEventListener('input', () => this.refresh());
        
        // Update on selection/cursor changes
        this.codeInput.addEventListener('click', () => this.refresh());
        this.codeInput.addEventListener('mouseup', () => this.refresh());
        this.codeInput.addEventListener('keyup', () => this.refresh());
        this.codeInput.addEventListener('select', () => this.refresh());
        
        // Listen for selection changes (most reliable for selection updates)
        document.addEventListener('selectionchange', () => {
            // Only update if the selection is within our textarea
            if (document.activeElement === this.codeInput) {
                this.refresh();
            }
        });
    }

    // Refresh all plugins with current editor state
    refresh() {
        this.editorState = getEditorState(this.codeInput);
        this.update(this.editorState);
    }

    // Register a new plugin
    register(plugin) {
        this.plugins.push(plugin);
        
        // Inject plugin styles if defined
        if (plugin.getStyles && typeof plugin.getStyles === 'function') {
            this.injectStyles(plugin.getStyles());
        }
        
        // Render the plugin once and add to container
        if (!this.container) return;
        
        const element = plugin.render();
        if (element) {
            this.container.appendChild(element);
        }
    }

    // Inject CSS styles into the document
    injectStyles(css) {
        if (!css) return;
        
        // Create or get the style element for plugins
        if (!this.styleElement) {
            this.styleElement = document.createElement('style');
            this.styleElement.id = 'info-bar-plugin-styles';
            document.head.appendChild(this.styleElement);
        }
        
        // Append the new styles
        this.styleElement.textContent += '\n' + css;
    }

    // Update all plugins with current editor state
    update(editorState) {
        if (editorState) {
            this.editorState = editorState;
        }
        this.plugins.forEach(plugin => {
            if (plugin.update) {
                plugin.update(this.editorState);
            }
        });
    }
}

// Base plugin interface
class InfoBarPlugin {
    constructor() {
        this.element = null;
    }

    // Optional: Return CSS styles for this plugin
    getStyles() {
        return null; // Override to provide custom styles
    }

    // Called when plugin is registered - should return DOM element
    render() {
        throw new Error('Plugin must implement render()');
    }

    // Called when editor state changes
    update(editorState) {
        throw new Error('Plugin must implement update()');
    }
}

// Built-in plugin: Character Count
class CharacterCountPlugin extends InfoBarPlugin {
    render() {
        const item = document.createElement('div');
        item.className = 'info-item';
        item.innerHTML = `
            <span class="info-label">Characters:</span>
            <span id="char-count" class="info-value">0</span>
        `;
        this.element = item;
        this.countElement = item.querySelector('#char-count');
        return item;
    }

    update(editorState) {
        if (this.countElement) {
            this.countElement.textContent = editorState.text.length;
        }
    }
}

// Built-in plugin: Line Count
class LineCountPlugin extends InfoBarPlugin {
    render() {
        const item = document.createElement('div');
        item.className = 'info-item';
        item.innerHTML = `
            <span class="info-label">Lines:</span>
            <span id="line-count" class="info-value">0</span>
        `;
        this.element = item;
        this.countElement = item.querySelector('#line-count');
        return item;
    }

    update(editorState) {
        if (this.countElement) {
            this.countElement.textContent = editorState.lineCount;
        }
    }
}

// Built-in plugin: Selection Info
class SelectionInfoPlugin extends InfoBarPlugin {
    render() {
        const item = document.createElement('div');
        item.className = 'info-item';
        item.id = 'selection-info';
        item.style.display = 'none';
        item.innerHTML = `
            <span class="info-label">Selected:</span>
            <span id="selection-count" class="info-value">0</span>
        `;
        this.element = item;
        this.countElement = item.querySelector('#selection-count');
        return item;
    }

    update(editorState) {
        if (this.countElement && this.element) {
            const selectionLength = editorState.selectionEnd - editorState.selectionStart;
            if (selectionLength > 0) {
                this.countElement.textContent = selectionLength;
                this.element.style.display = 'flex';
            } else {
                this.element.style.display = 'none';
            }
        }
    }
}

// Built-in plugin: Cursor Position
class CursorPositionPlugin extends InfoBarPlugin {
    render() {
        const item = document.createElement('div');
        item.className = 'info-item';
        item.innerHTML = `
            <span class="info-label">Ln:</span>
            <span id="cursor-line" class="info-value">1</span>
            <span class="info-label">, Col:</span>
            <span id="cursor-col" class="info-value">1</span>
        `;
        this.element = item;
        this.lineElement = item.querySelector('#cursor-line');
        this.colElement = item.querySelector('#cursor-col');
        return item;
    }

    update(editorState) {
        if (this.lineElement && this.colElement) {
            const textBeforeCursor = editorState.text.substring(0, editorState.selectionStart);
            const lines = textBeforeCursor.split('\n');
            const currentLine = lines.length;
            const currentCol = lines[lines.length - 1].length + 1;
            
            this.lineElement.textContent = currentLine;
            this.colElement.textContent = currentCol;
        }
    }
}

// Built-in plugin: Separator
class SeparatorPlugin extends InfoBarPlugin {
    getStyles() {
        return `
            .info-separator {
                color: #cbd5e0;
                margin: 0 5px;
                user-select: none;
            }
        `;
    }

    render() {
        const separator = document.createElement('div');
        separator.className = 'info-separator';
        separator.textContent = '|';
        this.element = separator;
        return separator;
    }

    update(editorState) {
        // Separator doesn't need to update
    }
}

// Editor State Interface
// This object will be passed to all plugins
function getEditorState(codeInput) {
    return {
        text: codeInput.value,
        selectionStart: codeInput.selectionStart,
        selectionEnd: codeInput.selectionEnd,
        selectedText: codeInput.value.substring(codeInput.selectionStart, codeInput.selectionEnd),
        lineCount: codeInput.value.split('\n').length,
        caretPosition: codeInput.selectionStart,
    };
}
