// Example: Custom Info Bar Plugins
// This file demonstrates how to create custom plugins for the info bar

// Example 1: Word Count Plugin
class WordCountPlugin extends InfoBarPlugin {
    getStyles() {
        return `
            #word-count {
                color: #48bb78;
                font-weight: bold;
            }
        `;
    }

    render() {
        const item = document.createElement('div');
        item.className = 'info-item';
        item.innerHTML = `
            <span class="info-label">Words:</span>
            <span id="word-count" class="info-value">0</span>
        `;
        this.element = item;
        this.countElement = item.querySelector('#word-count');
        return item;
    }

    update(editorState) {
        if (this.countElement) {
            // Count words (split by whitespace and filter empty strings)
            const words = editorState.text.trim().split(/\s+/).filter(w => w.length > 0);
            this.countElement.textContent = editorState.text.trim() ? words.length : 0;
        }
    }
}

// Example 2: File Size Plugin (approximate)
class FileSizePlugin extends InfoBarPlugin {
    getStyles() {
        return `
            #file-size {
                color: #ed8936;
                font-weight: bold;
            }
        `;
    }

    render() {
        const item = document.createElement('div');
        item.className = 'info-item';
        item.innerHTML = `
            <span class="info-label">Size:</span>
            <span id="file-size" class="info-value">0 B</span>
        `;
        this.element = item;
        this.sizeElement = item.querySelector('#file-size');
        return item;
    }

    update(editorState) {
        if (this.sizeElement) {
            // Calculate size in bytes (UTF-8 encoding)
            const bytes = new Blob([editorState.text]).size;
            this.sizeElement.textContent = this.formatBytes(bytes);
        }
    }

    formatBytes(bytes) {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    }
}

// To use these plugins, add them to app.js initialization:
// infoBarManager.register(new WordCountPlugin());
// infoBarManager.register(new FileSizePlugin());
