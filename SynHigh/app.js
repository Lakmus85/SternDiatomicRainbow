// Main application logic
const codeInput = document.getElementById('code-input');
const codeOutput = document.getElementById('code-output');
const languageSelect = document.getElementById('language-select');
const clearBtn = document.getElementById('clear-btn');
const lineNumbers = document.getElementById('line-numbers');
const fileInput = document.getElementById('file-input');
const openFileBtn = document.getElementById('open-file-btn');

// Current language
let currentLanguage = 'javascript';

// Syntax highlighters object (populated by module files)
const syntaxHighlighters = {};

// Info bar plugin manager
let infoBarManager;

// Update line numbers
function updateLineNumbers() {
    const lines = codeInput.value.split('\n').length;
    let lineNumbersHTML = '';
    for (let i = 1; i <= lines; i++) {
        lineNumbersHTML += i + '\n';
    }
    lineNumbers.textContent = lineNumbersHTML;
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Apply syntax highlighting
function highlightCode() {
    const code = codeInput.value;
    
    if (!code) {
        codeOutput.innerHTML = '';
        return;
    }
    
    // Get the appropriate highlighter for the current language
    const highlighter = syntaxHighlighters[currentLanguage];
    
    if (highlighter) {
        codeOutput.innerHTML = highlighter(code);
    } else {
        // Fallback: just escape HTML
        codeOutput.textContent = code;
    }
    
    // Update color previews for CSS
    if (currentLanguage === 'css') {
        updateColorPreviews();
    }
}

// Sync scroll positions
function syncScroll() {
    codeOutput.scrollTop = codeInput.scrollTop;
    codeOutput.scrollLeft = codeInput.scrollLeft;
    lineNumbers.scrollTop = codeInput.scrollTop;
}

// Improved scroll sync with requestAnimationFrame
let scrollSyncScheduled = false;
function scheduleScrollSync() {
    if (!scrollSyncScheduled) {
        scrollSyncScheduled = true;
        requestAnimationFrame(() => {
            syncScroll();
            scrollSyncScheduled = false;
        });
    }
}

// Handle tab key
function handleTab(e) {
    if (e.key === 'Tab') {
        e.preventDefault();
        const start = codeInput.selectionStart;
        const end = codeInput.selectionEnd;
        const value = codeInput.value;
        
        codeInput.value = value.substring(0, start) + '    ' + value.substring(end);
        codeInput.selectionStart = codeInput.selectionEnd = start + 4;
        
        highlightCode();
        updateLineNumbers();
    }
}

// Change language
function changeLanguage() {
    currentLanguage = languageSelect.value;
    highlightCode();
}

// Clear editor
function clearEditor() {
    codeInput.value = '';
    codeOutput.innerHTML = '';
    updateLineNumbers();
    // Trigger input event for info bar update
    codeInput.dispatchEvent(new Event('input'));
}

// Detect language from file extension
function detectLanguage(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    const langMap = {
        'js': 'javascript',
        'py': 'python',
        'html': 'html',
        'htm': 'html',
        'css': 'css'
    };
    return langMap[ext] || 'javascript';
}

// Open file
function openFile() {
    fileInput.click();
}

// Handle file selection
function handleFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        codeInput.value = e.target.result;
        
        // Auto-detect and set language
        const detectedLang = detectLanguage(file.name);
        currentLanguage = detectedLang;
        languageSelect.value = detectedLang;
        
        highlightCode();
        updateLineNumbers();
        // Trigger input event for info bar update
        codeInput.dispatchEvent(new Event('input'));
    };
    reader.readAsText(file);
    
    // Reset file input so the same file can be opened again
    fileInput.value = '';
}

// Color preview tooltip functionality
let colorTooltip = null;

function createColorTooltip() {
    if (!colorTooltip) {
        colorTooltip = document.createElement('div');
        colorTooltip.className = 'color-tooltip';
        colorTooltip.innerHTML = `
            <div class="color-tooltip-swatch"></div>
            <div class="color-tooltip-info">
                <div><span class="label">HEX:</span><span class="value hex-value"></span></div>
                <div><span class="label">RGB:</span><span class="value rgb-value"></span></div>
                <div><span class="label">HSL:</span><span class="value hsl-value"></span></div>
            </div>
        `;
        document.body.appendChild(colorTooltip);
    }
    return colorTooltip;
}

function parseColor(colorStr) {
    // Create a temporary element to parse the color
    const temp = document.createElement('div');
    temp.style.color = colorStr;
    document.body.appendChild(temp);
    const computed = window.getComputedStyle(temp).color;
    document.body.removeChild(temp);
    
    // Parse rgb/rgba
    const match = computed.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (match) {
        const r = parseInt(match[1]);
        const g = parseInt(match[2]);
        const b = parseInt(match[3]);
        const a = match[4] ? parseFloat(match[4]) : 1;
        
        return { r, g, b, a };
    }
    return null;
}

function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(x => {
        const hex = x.toString(16);
        return hex.length === 1 ? '0' + hex : hex;
    }).join('');
}

function rgbToHsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;
    
    if (max === min) {
        h = s = 0;
    } else {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        
        switch (max) {
            case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
            case g: h = ((b - r) / d + 2) / 6; break;
            case b: h = ((r - g) / d + 4) / 6; break;
        }
    }
    
    return {
        h: Math.round(h * 360),
        s: Math.round(s * 100),
        l: Math.round(l * 100)
    };
}

function showColorTooltip(element, colorStr) {
    const tooltip = createColorTooltip();
    const color = parseColor(colorStr);
    
    if (!color) {
        console.warn('Could not parse color:', colorStr);
        return;
    }
    
    const hex = rgbToHex(color.r, color.g, color.b);
    const hsl = rgbToHsl(color.r, color.g, color.b);
    const rgb = color.a < 1 
        ? `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a})`
        : `rgb(${color.r}, ${color.g}, ${color.b})`;
    
    // Update tooltip content
    tooltip.querySelector('.hex-value').textContent = hex.toUpperCase();
    tooltip.querySelector('.rgb-value').textContent = rgb;
    tooltip.querySelector('.hsl-value').textContent = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
    
    // Set swatch color directly
    const swatch = tooltip.querySelector('.color-tooltip-swatch');
    swatch.style.backgroundColor = colorStr;
    
    // Position tooltip
    const rect = element.getBoundingClientRect();
    tooltip.style.left = rect.left + window.scrollX + 'px';
    tooltip.style.top = (rect.bottom + window.scrollY + 5) + 'px';
    
    tooltip.classList.add('visible');
}

function hideColorTooltip() {
    if (colorTooltip) {
        colorTooltip.classList.remove('visible');
    }
}

// Add color preview styling
function updateColorPreviews() {
    const colorElements = codeOutput.querySelectorAll('.color-value');
    colorElements.forEach(el => {
        const color = el.getAttribute('data-color');
        if (color) {
            // Color box is already in the HTML, just add hover listeners
            el.onmouseenter = () => showColorTooltip(el, color);
            el.onmouseleave = hideColorTooltip;
        }
    });
}

// Event listeners
codeInput.addEventListener('input', () => {
    highlightCode();
    updateLineNumbers();
});

codeInput.addEventListener('scroll', scheduleScrollSync);
codeInput.addEventListener('wheel', scheduleScrollSync, { passive: true });
codeInput.addEventListener('keydown', handleTab);

languageSelect.addEventListener('change', changeLanguage);
clearBtn.addEventListener('click', clearEditor);
openFileBtn.addEventListener('click', openFile);
fileInput.addEventListener('change', handleFileSelect);

// Initialize
updateLineNumbers();
highlightCode();

// Initialize info bar plugin system
if (typeof InfoBarPluginManager !== 'undefined') {
    infoBarManager = new InfoBarPluginManager(codeInput);
    
    // Register built-in plugins
    infoBarManager.register(new CursorPositionPlugin());
    infoBarManager.register(new SeparatorPlugin());
    infoBarManager.register(new CharacterCountPlugin());
    infoBarManager.register(new LineCountPlugin());
    infoBarManager.register(new SelectionInfoPlugin());
    
    // Initial refresh
    infoBarManager.refresh();
}

// Initialize color schema selector (defined in color-schemas.js)
if (typeof initializeSchemaSelector === 'function') {
    initializeSchemaSelector();
}
