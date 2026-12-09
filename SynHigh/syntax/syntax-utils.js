// Shared syntax highlighting utilities
// Common patterns that work across all languages

const SyntaxUtils = {
    // Escape HTML to prevent XSS
    escapeHtml(text) {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    },

    // Detect and highlight URLs/hyperlinks
    highlightUrls(text) {
        // URL pattern - matches http://, https://, ftp://, www., etc.
        const urlPattern = /(https?:\/\/[^\s<>"{}|\\^`[\]]+|www\.[^\s<>"{}|\\^`[\]]+)/g;
        
        return text.replace(urlPattern, (match) => {
            const escapedUrl = this.escapeHtml(match);
            const href = match.startsWith('www.') ? 'http://' + match : match;
            return `<a href="${href}" class="syntax-link" target="_blank" title="${escapedUrl}">${escapedUrl}</a>`;
        });
    },

    // Process common patterns in code
    // This can be called by language highlighters to add common features
    processCommonPatterns(code, options = {}) {
        const { skipUrls = false } = options;
        
        let processed = code;
        
        // Apply URL highlighting if not skipped
        if (!skipUrls) {
            processed = this.highlightUrls(processed);
        }
        
        return processed;
    },

    // Helper to create a highlighted span
    createSpan(type, value, additionalClasses = '') {
        const classes = additionalClasses ? `${type} ${additionalClasses}` : type;
        return `<span class="${classes}">${this.escapeHtml(value)}</span>`;
    },

    // Helper to create a clickable link span
    createLinkSpan(type, value, url) {
        return `<a href="${url}" class="${type} syntax-link" target="_blank" title="${this.escapeHtml(value)}">${this.escapeHtml(value)}</a>`;
    }
};

// Add styles for common syntax elements
if (typeof document !== 'undefined') {
    const style = document.createElement('style');
    style.id = 'syntax-utils-styles';
    style.textContent = `
        .syntax-link {
            color: var(--link-color, #4fc3f7) !important;
            text-decoration: underline;
            cursor: text;
            pointer-events: none;
            transition: color 0.2s ease;
        }
        
        .syntax-link:hover {
            color: var(--link-hover, #81d4fa) !important;
        }
        
        .syntax-link:visited {
            color: var(--link-visited, #7a8c99) !important;
        }
        
        /* Enable pointer events and show pointer cursor when Ctrl is held */
        .syntax-link.ctrl-active {
            cursor: pointer;
            pointer-events: auto;
        }
    `;
    document.head.appendChild(style);
    
    // Track Ctrl key state
    let ctrlPressed = false;
    
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && !ctrlPressed) {
            ctrlPressed = true;
            document.querySelectorAll('.syntax-link').forEach(link => {
                link.classList.add('ctrl-active');
            });
        }
    });
    
    document.addEventListener('keyup', (e) => {
        if (!e.ctrlKey && ctrlPressed) {
            ctrlPressed = false;
            document.querySelectorAll('.syntax-link').forEach(link => {
                link.classList.remove('ctrl-active');
            });
        }
    });
    
}
