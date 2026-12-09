// JavaScript syntax highlighter module
syntaxHighlighters.javascript = function(code) {
    const tokens = [];
    let i = 0;
    
    const keywords = new Set([
        'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while',
        'do', 'switch', 'case', 'break', 'continue', 'class', 'extends', 'import',
        'export', 'from', 'default', 'new', 'this', 'typeof', 'instanceof', 'async',
        'await', 'try', 'catch', 'finally', 'throw', 'in', 'of', 'static', 'super'
    ]);
    
    const builtins = new Set([
        'console', 'document', 'window', 'Array', 'Object', 'String', 'Number',
        'Boolean', 'Date', 'Math', 'JSON', 'Promise', 'Set', 'Map', 'Symbol'
    ]);
    
    function escapeHtml(text) {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }
    
    function peek(offset = 0) {
        return code[i + offset] || '';
    }
    
    function advance() {
        return code[i++];
    }
    
    function addToken(type, value) {
        tokens.push({ type, value: value }); // Store raw value, escape during rendering
    }
    
    while (i < code.length) {
        const char = peek();
        
        // Multi-line comment
        if (char === '/' && peek(1) === '*') {
            let comment = '';
            while (i < code.length && !(peek() === '*' && peek(1) === '/')) {
                comment += advance();
            }
            comment += advance(); // *
            comment += advance(); // /
            addToken('comment', comment);
            continue;
        }
        
        // Single-line comment
        if (char === '/' && peek(1) === '/') {
            let comment = '';
            while (i < code.length && peek() !== '\n') {
                comment += advance();
            }
            addToken('comment', comment);
            continue;
        }
        
        // String (double quote)
        if (char === '"') {
            let str = advance(); // opening "
            while (i < code.length && peek() !== '"') {
                if (peek() === '\\' && i + 1 < code.length) {
                    str += advance(); // \
                    str += advance(); // escaped char
                } else {
                    str += advance();
                }
            }
            if (i < code.length) {
                str += advance(); // closing "
            }
            addToken('string', str);
            continue;
        }
        
        // String (single quote)
        if (char === "'") {
            let str = advance(); // opening '
            while (i < code.length && peek() !== "'") {
                if (peek() === '\\' && i + 1 < code.length) {
                    str += advance(); // \
                    str += advance(); // escaped char
                } else {
                    str += advance();
                }
            }
            if (i < code.length) {
                str += advance(); // closing '
            }
            addToken('string', str);
            continue;
        }
        
        // Template literal
        if (char === '`') {
            let str = advance(); // opening `
            while (i < code.length && peek() !== '`') {
                if (peek() === '\\' && i + 1 < code.length) {
                    str += advance(); // \
                    str += advance(); // escaped char
                } else {
                    str += advance();
                }
            }
            if (i < code.length) {
                str += advance(); // closing `
            }
            addToken('string', str);
            continue;
        }
        
        // Number
        if (/\d/.test(char)) {
            let num = '';
            while (i < code.length && /[\d.]/.test(peek())) {
                num += advance();
            }
            addToken('number', num);
            continue;
        }
        
        // Identifier or keyword
        if (/[a-zA-Z_$]/.test(char)) {
            let ident = '';
            while (i < code.length && /[a-zA-Z0-9_$]/.test(peek())) {
                ident += advance();
            }
            
            // Check if followed by (
            let j = i;
            while (j < code.length && /\s/.test(code[j])) j++;
            const isFunction = code[j] === '(';
            
            if (keywords.has(ident)) {
                addToken('keyword', ident);
            } else if (builtins.has(ident)) {
                addToken('builtin', ident);
            } else if (isFunction) {
                addToken('function', ident);
            } else {
                addToken('text', ident);
            }
            continue;
        }
        
        // Everything else (whitespace, operators, etc.)
        addToken('text', advance());
    }
    
    // Render tokens
    return tokens.map(token => {
        if (token.type === 'text') {
            return escapeHtml(token.value);
        }
        
        let displayValue;
        // Check for URLs in strings and comments
        if ((token.type === 'string' || token.type === 'comment') && SyntaxUtils) {
            displayValue = SyntaxUtils.highlightUrls(escapeHtml(token.value));
        } else {
            displayValue = escapeHtml(token.value);
        }
        
        return `<span class="${token.type}">${displayValue}</span>`;
    }).join('');
};
