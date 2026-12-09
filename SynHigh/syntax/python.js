// Python syntax highlighter module
syntaxHighlighters.python = function(code) {
    const tokens = [];
    let i = 0;
    
    const keywords = new Set([
        'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue',
        'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from',
        'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not',
        'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield',
        'True', 'False', 'None'
    ]);
    
    const builtins = new Set([
        'print', 'input', 'len', 'range', 'str', 'int', 'float', 'list',
        'dict', 'set', 'tuple', 'bool', 'type', 'isinstance', 'open',
        'enumerate', 'zip', 'map', 'filter', 'sorted', 'sum', 'min', 'max',
        'abs', 'round', 'all', 'any', 'super', 'self', 'cls'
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
        
        // Single-line comment
        if (char === '#') {
            let comment = '';
            while (i < code.length && peek() !== '\n') {
                comment += advance();
            }
            addToken('comment', comment);
            continue;
        }
        
        // Triple-quoted strings (""")
        if (char === '"' && peek(1) === '"' && peek(2) === '"') {
            let str = advance() + advance() + advance(); // """
            while (i < code.length && !(peek() === '"' && peek(1) === '"' && peek(2) === '"')) {
                str += advance();
            }
            if (i < code.length) {
                str += advance() + advance() + advance(); // """
            }
            addToken('string', str);
            continue;
        }
        
        // Triple-quoted strings (''')
        if (char === "'" && peek(1) === "'" && peek(2) === "'") {
            let str = advance() + advance() + advance(); // '''
            while (i < code.length && !(peek() === "'" && peek(1) === "'" && peek(2) === "'")) {
                str += advance();
            }
            if (i < code.length) {
                str += advance() + advance() + advance(); // '''
            }
            addToken('string', str);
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
        if (/[a-zA-Z_]/.test(char)) {
            let ident = '';
            while (i < code.length && /[a-zA-Z0-9_]/.test(peek())) {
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
