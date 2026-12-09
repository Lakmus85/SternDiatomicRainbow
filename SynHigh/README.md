# SynHigh - Syntax Highlighting Editor

A simple, lightweight syntax highlighting text editor built with vanilla HTML, CSS, and JavaScript.

## Features

- ✨ Real-time syntax highlighting
- 🎨 Support for multiple languages:
  - JavaScript
  - Python
  - HTML
  - CSS
- 📝 Line numbers
- 🎯 Tab key support for indentation
- 🧹 Clear button to reset editor
- 🎨 Dark theme inspired by VS Code
- 🔄 Modular syntax highlighter architecture

## Project Structure

```
SynHigh/
├── index.html           # Main HTML structure
├── styles.css          # Editor styling
├── app.js             # Core application logic
├── syntax/            # Syntax highlighting modules
│   ├── javascript.js  # JavaScript highlighter
│   ├── python.js      # Python highlighter
│   ├── html.js        # HTML highlighter
│   └── css.js         # CSS highlighter
└── README.md          # Documentation
```

## How to Use

1. Open `index.html` in your web browser
2. Select a language from the dropdown menu
3. Start typing code in the editor
4. Watch as your code gets highlighted in real-time!

## Adding New Syntax Modules

To add support for a new language:

1. Create a new file in the `syntax/` directory (e.g., `syntax/java.js`)
2. Define a new highlighter function:
   ```javascript
   syntaxHighlighters.java = function(code) {
       // Your highlighting logic here
       return highlightedCode;
   };
   ```
3. Add the script to `index.html`:
   ```html
   <script src="syntax/java.js"></script>
   ```
4. Add the language option to the dropdown in `index.html`:
   ```html
   <option value="java">Java</option>
   ```

## Technical Details

- **No dependencies**: Pure vanilla JavaScript, HTML, and CSS
- **Modular design**: Each language has its own syntax module
- **Pattern matching**: Uses regular expressions for token identification
- **Overlay technique**: Transparent textarea overlays highlighted output

## Browser Compatibility

Works in all modern browsers that support:
- ES6 JavaScript
- CSS Grid/Flexbox
- HTML5

## License

This project is open source and available for educational purposes.
