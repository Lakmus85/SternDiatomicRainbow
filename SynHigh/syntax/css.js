// CSS syntax highlighter module
syntaxHighlighters.css = function(code) {
    const tokens = [];
    let i = 0;
    
    const colorKeywords = {
        'red': '#ff0000',
        'blue': '#0000ff',
        'green': '#008000',
        'yellow': '#ffff00',
        'black': '#000000',
        'white': '#ffffff',
        'gray': '#808080',
        'grey': '#808080',
        'orange': '#ffa500',
        'purple': '#800080',
        'pink': '#ffc0cb',
        'cyan': '#00ffff',
        'magenta': '#ff00ff',
        'lime': '#00ff00',
        'navy': '#000080',
        'teal': '#008080',
        'maroon': '#800000',
        'olive': '#808000',
        'silver': '#c0c0c0'
    };
    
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
    
    function addToken(type, value, color = null) {
        tokens.push({ type, value: value, rawValue: value, color }); // Store both raw and will escape later
    }
    
    function addColorToken(type, value, colorValue) {
        tokens.push({ type, value: escapeHtml(value), color: colorValue });
    }
    
    let inSelector = true;
    let inPropertyValue = false;
    
    while (i < code.length) {
        const char = peek();
        
        // Multi-line comment
        if (char === '/' && peek(1) === '*') {
            let comment = '';
            while (i < code.length && !(peek() === '*' && peek(1) === '/')) {
                comment += advance();
            }
            if (i < code.length) {
                comment += advance() + advance(); // */
            }
            addToken('comment', comment);
            continue;
        }
        
        // String (double quote)
        if (char === '"') {
            let str = advance();
            while (i < code.length && peek() !== '"') {
                if (peek() === '\\' && i + 1 < code.length) {
                    str += advance() + advance();
                } else {
                    str += advance();
                }
            }
            if (i < code.length) {
                str += advance();
            }
            addToken('string', str);
            continue;
        }
        
        // String (single quote)
        if (char === "'") {
            let str = advance();
            while (i < code.length && peek() !== "'") {
                if (peek() === '\\' && i + 1 < code.length) {
                    str += advance() + advance();
                } else {
                    str += advance();
                }
            }
            if (i < code.length) {
                str += advance();
            }
            addToken('string', str);
            continue;
        }
        
        // Opening brace - entering rule block
        if (char === '{') {
            inSelector = false;
            addToken('operator', advance());
            continue;
        }
        
        // Closing brace - back to selector mode
        if (char === '}') {
            inSelector = true;
            inPropertyValue = false;
            addToken('operator', advance());
            continue;
        }
        
        // Semicolon
        if (char === ';') {
            inPropertyValue = false;
            addToken('operator', advance());
            continue;
        }
        
        // Colon - entering property value
        if (char === ':' && !inSelector) {
            inPropertyValue = true;
            addToken('operator', advance());
            continue;
        }
        
        // @ rules (@media, @keyframes, etc.)
        if (char === '@' && /[a-zA-Z]/.test(peek(1))) {
            let atRule = advance();
            while (i < code.length && /[a-zA-Z\-]/.test(peek())) {
                atRule += advance();
            }
            addToken('keyword', atRule);
            continue;
        }
        
        // Selector mode
        if (inSelector && /[a-zA-Z#.\[\]:*>+~]/.test(char)) {
            let selector = '';
            while (i < code.length && peek() !== '{' && peek() !== '/' && peek() !== '\n' && !/\s/.test(peek())) {
                selector += advance();
            }
            addToken('selector', selector);
            continue;
        }
        
        // Property name (in rule block, before colon)
        if (!inSelector && !inPropertyValue && /[a-zA-Z\-]/.test(char)) {
            let prop = '';
            while (i < code.length && /[a-zA-Z\-]/.test(peek())) {
                prop += advance();
            }
            addToken('property', prop);
            continue;
        }
        
        // Property values
        if (inPropertyValue) {
            // !important
            if (char === '!' && code.substr(i, 10) === '!important') {
                addToken('keyword', '!important');
                i += 10;
                continue;
            }
            
            // Hex color
            if (char === '#' && /[0-9a-fA-F]/.test(peek(1))) {
                let hex = advance();
                while (i < code.length && /[0-9a-fA-F]/.test(peek())) {
                    hex += advance();
                }
                addColorToken('number', hex, hex);
                continue;
            }
            
            // Number with unit
            if (/\d/.test(char) || (char === '.' && /\d/.test(peek(1)))) {
                let num = '';
                while (i < code.length && /[\d.]/.test(peek())) {
                    num += advance();
                }
                // Unit
                while (i < code.length && /[a-z%]/.test(peek())) {
                    num += advance();
                }
                addToken('number', num);
                continue;
            }
            
            // Function (rgb, rgba, hsl, hsla, url, etc.)
            if (/[a-zA-Z]/.test(char)) {
                let word = '';
                while (i < code.length && /[a-zA-Z\-]/.test(peek())) {
                    word += advance();
                }
                
                // Check if it's a function
                let j = i;
                while (j < code.length && /\s/.test(code[j])) j++;
                if (code[j] === '(') {
                    const funcName = word.toLowerCase();
                    if (funcName === 'rgb' || funcName === 'rgba' || funcName === 'hsl' || funcName === 'hsla') {
                        // Collect the entire color function
                        let funcContent = word;
                        let parenCount = 0;
                        while (i < code.length) {
                            const ch = advance();
                            funcContent += ch;
                            if (ch === '(') parenCount++;
                            else if (ch === ')') {
                                parenCount--;
                                if (parenCount === 0) break;
                            }
                        }
                        addColorToken('function', funcContent, funcContent);
                    } else {
                        addToken('function', word);
                    }
                } else if (colorKeywords[word.toLowerCase()]) {
                    addColorToken('keyword', word, colorKeywords[word.toLowerCase()]);
                } else {
                    addToken('text', word);
                }
                continue;
            }
        }
        
        // Whitespace and everything else
        addToken('text', advance());
    }
    
    // Render tokens
    return tokens.map(token => {
        if (token.type === 'text') {
            return escapeHtml(token.value);
        }
        
        let displayValue = token.value;
        
        // Check for URLs in strings, values, and comments
        if ((token.type === 'string' || token.type === 'value' || token.type === 'comment') && SyntaxUtils) {
            displayValue = SyntaxUtils.highlightUrls(escapeHtml(token.value));
        } else {
            displayValue = escapeHtml(token.value);
        }
        
        if (token.color) {
            const colorBox = `<span class="color-box" style="background-color: ${token.color};"></span>`;
            return `<span class="${token.type} color-value" data-color="${token.color}">${colorBox}${displayValue}</span>`;
        }
        return `<span class="${token.type}">${displayValue}</span>`;
    }).join('');
};
