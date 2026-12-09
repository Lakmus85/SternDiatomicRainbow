// HTML syntax highlighter module
syntaxHighlighters.html = function(code) {
    const tokens = [];
    let i = 0;
    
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
        
        // HTML Comment
        if (char === '<' && peek(1) === '!' && peek(2) === '-' && peek(3) === '-') {
            let comment = '';
            while (i < code.length && !(peek() === '-' && peek(1) === '-' && peek(2) === '>')) {
                comment += advance();
            }
            if (i < code.length) {
                comment += advance() + advance() + advance(); // -->
            }
            addToken('comment', comment);
            continue;
        }
        
        // DOCTYPE
        if (char === '<' && peek(1) === '!' && code.substr(i, 9).toUpperCase() === '<!DOCTYPE') {
            let doctype = '';
            while (i < code.length && peek() !== '>') {
                doctype += advance();
            }
            if (i < code.length) {
                doctype += advance(); // >
            }
            addToken('keyword', doctype);
            continue;
        }
        
        // HTML Tag
        if (char === '<') {
            let tag = advance(); // <
            
            // Tag name (with optional /)
            let tagName = '';
            let isClosing = false;
            if (peek() === '/') {
                isClosing = true;
                tagName += advance();
            }
            while (i < code.length && /[a-zA-Z0-9]/.test(peek())) {
                tagName += advance();
            }
            
            const tagNameLower = tagName.toLowerCase().replace('/', '');
            
            addToken('operator', tag);
            if (tagName) {
                addToken('tag', tagName);
            }
            
            // Attributes
            while (i < code.length && peek() !== '>' && !(peek() === '/' && peek(1) === '>')) {
                // Whitespace
                if (/\s/.test(peek())) {
                    let ws = '';
                    while (i < code.length && /\s/.test(peek())) {
                        ws += advance();
                    }
                    addToken('text', ws);
                    continue;
                }
                
                // Attribute name
                if (/[a-zA-Z0-9\-:]/.test(peek())) {
                    let attrName = '';
                    while (i < code.length && /[a-zA-Z0-9\-:]/.test(peek())) {
                        attrName += advance();
                    }
                    if (attrName) {
                        addToken('attribute', attrName);
                    }
                    
                    // Check for = (skip whitespace first but preserve it)
                    let savedPos = i;
                    let ws = '';
                    while (i < code.length && /\s/.test(peek())) {
                        ws += advance();
                    }
                    
                    // =
                    if (peek() === '=') {
                        if (ws) addToken('text', ws);
                        addToken('operator', advance());
                        
                        // Skip whitespace after =
                        ws = '';
                        while (i < code.length && /\s/.test(peek())) {
                            ws += advance();
                        }
                        if (ws) addToken('text', ws);
                        
                        // Attribute value
                        if (peek() === '"') {
                            let value = advance(); // "
                            while (i < code.length && peek() !== '"') {
                                if (peek() === '\\' && i + 1 < code.length) {
                                    value += advance() + advance();
                                } else {
                                    value += advance();
                                }
                            }
                            if (i < code.length) {
                                value += advance(); // "
                            }
                            addToken('value', value);
                        } else if (peek() === "'") {
                            let value = advance(); // '
                            while (i < code.length && peek() !== "'") {
                                if (peek() === '\\' && i + 1 < code.length) {
                                    value += advance() + advance();
                                } else {
                                    value += advance();
                                }
                            }
                            if (i < code.length) {
                                value += advance(); // '
                            }
                            addToken('value', value);
                        } else {
                            // Unquoted attribute value
                            let value = '';
                            while (i < code.length && /[^\s>]/.test(peek())) {
                                value += advance();
                            }
                            if (value) {
                                addToken('value', value);
                            }
                        }
                    } else {
                        // No = means it's a boolean attribute, restore position to keep whitespace
                        i = savedPos;
                    }
                    continue;
                }
                
                // Unknown character - skip to avoid infinite loop
                addToken('text', advance());
            }
            
            // Self-closing /
            if (peek() === '/' && peek(1) === '>') {
                addToken('operator', advance() + advance());
            } else if (peek() === '>') {
                addToken('operator', advance());
            }
            
            // Handle <script> and <style> content
            if (!isClosing && (tagNameLower === 'script' || tagNameLower === 'style')) {
                const closingTag = '</' + tagNameLower;
                let content = '';
                
                // Collect content until closing tag
                while (i < code.length) {
                    if (peek() === '<' && peek(1) === '/' && 
                        code.substr(i, closingTag.length).toLowerCase() === closingTag) {
                        break;
                    }
                    content += advance();
                }
                
                // Highlight content using appropriate syntax highlighter
                if (content) {
                    let highlighted = '';
                    if (tagNameLower === 'script' && syntaxHighlighters.javascript) {
                        highlighted = syntaxHighlighters.javascript(content);
                    } else if (tagNameLower === 'style' && syntaxHighlighters.css) {
                        highlighted = syntaxHighlighters.css(content);
                    } else {
                        highlighted = escapeHtml(content);
                    }
                    // Add the highlighted content directly (already escaped and wrapped)
                    tokens.push({ type: 'raw', value: highlighted });
                }
            }
            
            continue;
        }
        
        // Regular text
        addToken('text', advance());
    }
    
    // Render tokens
    return tokens.map(token => {
        if (token.type === 'text') {
            return escapeHtml(token.value);
        }
        if (token.type === 'raw') {
            return token.value; // Already highlighted, don't wrap again
        }
        
        let displayValue;
        // Check for URLs in values and comments
        if ((token.type === 'value' || token.type === 'comment') && SyntaxUtils) {
            displayValue = SyntaxUtils.highlightUrls(escapeHtml(token.value));
        } else {
            displayValue = escapeHtml(token.value);
        }
        
        return `<span class="${token.type}">${displayValue}</span>`;
    }).join('');
};
