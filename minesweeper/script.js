class Minesweeper {
    constructor() {
        this.difficulties = {
            easy: { rows: 9, cols: 9, mines: 10 },
            medium: { rows: 16, cols: 16, mines: 40 },
            hard: { rows: 16, cols: 30, mines: 99 }
        };
        
        this.currentDifficulty = 'easy';
        this.board = [];
        this.revealed = [];
        this.flagged = [];
        this.gameOver = false;
        this.gameStarted = false;
        this.timer = 0;
        this.timerInterval = null;
        this.mouseButtons = { left: false, right: false };
        this.editMode = false;
        this.gameWon  = null;   // true=won, false=lost, null=in-progress

        // ── Undo / Redo history ──────────────────────────────────────────────
        this.history       = [];   // array of board snapshots
        this.historyIndex  = -1;   // pointer into history
        this._inHistoryOp  = false; // guard: don't save history during restore
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.createBoard();
    }
    
    setupEventListeners() {
        document.getElementById('reset-btn').addEventListener('click', () => this.reset());
        document.getElementById('solve-btn').addEventListener('click', () => this.startSolver());
        document.getElementById('edit-btn').addEventListener('click', () => this.toggleEditMode());
        document.getElementById('undo-btn').addEventListener('click', () => this.undo());
        document.getElementById('redo-btn').addEventListener('click', () => this.redo());

        // Keyboard shortcuts: Ctrl+Z = undo, Ctrl+Y / Ctrl+Shift+Z = redo
        document.addEventListener('keydown', e => {
            if (e.ctrlKey && e.key === 'z' && !e.shiftKey) { e.preventDefault(); this.undo(); }
            if (e.ctrlKey && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); this.redo(); }
        });
        
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentDifficulty = e.target.dataset.difficulty;
                this.reset();
            });
        });
        
        // Track mouse button state for chord clicking
        document.addEventListener('mouseup', () => {
            this.mouseButtons.left = false;
            this.mouseButtons.right = false;
            this.clearPressedCells();
        });
    }
    
    createBoard() {
        const config = this.difficulties[this.currentDifficulty];
        this.rows = config.rows;
        this.cols = config.cols;
        this.mineCount = config.mines;
        this.flagCount = 0;
        
        // Initialize arrays
        this.board = Array(this.rows).fill(null).map(() => Array(this.cols).fill(0));
        this.revealed = Array(this.rows).fill(null).map(() => Array(this.cols).fill(false));
        this.flagged = Array(this.rows).fill(null).map(() => Array(this.cols).fill(false));
        
        // Update UI
        document.getElementById('mine-count').textContent = this.mineCount;
        document.getElementById('timer').textContent = '000';
        // board wrapper with axis labels
        const gameBoard = document.getElementById('game-board');
        gameBoard.innerHTML = '';
        
        // Create wrapper for board with labels
        const wrapper = document.createElement('div');
        wrapper.className = 'game-board-wrapper';
        
        // Create column labels
        const colLabels = document.createElement('div');
        colLabels.className = 'axis-labels col-labels';
        for (let col = 0; col < this.cols; col++) {
            const label = document.createElement('div');
            label.className = 'axis-label col-label';
            label.textContent = col;
            colLabels.appendChild(label);
        }
        
        // Create row labels
        const rowLabels = document.createElement('div');
        rowLabels.className = 'axis-labels row-labels';
        for (let row = 0; row < this.rows; row++) {
            const label = document.createElement('div');
            label.className = 'axis-label row-label';
            label.textContent = row;
            rowLabels.appendChild(label);
        }
        
        // Create grid
        const grid = document.createElement('div');
        grid.className = 'game-board-grid';
        grid.style.gridTemplateColumns = `repeat(${this.cols}, 30px)`;
        
        gameBoard.appendChild(colLabels);
        gameBoard.appendChild(rowLabels);
        gameBoard.appendChild(grid);
        
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.row = row;
                cell.dataset.col = col;
                
                cell.addEventListener('click', () => this.handleLeftClick(row, col));
                cell.addEventListener('contextmenu', (e) => {
                    e.preventDefault();
                    this.handleRightClick(row, col);
                });
                cell.addEventListener('mousedown', (e) => this.handleMouseDown(e, row, col));
                cell.addEventListener('auxclick', (e) => {
                    if (e.button === 1) { // Middle mouse button
                        e.preventDefault();
                        this.handleChordClick(row, col);
                    }
                });
                
                grid.appendChild(cell);
            }
        }
    }
    
    placeMines(firstRow, firstCol) {
        let minesPlaced = 0;
        
        while (minesPlaced < this.mineCount) {
            const row = Math.floor(Math.random() * this.rows);
            const col = Math.floor(Math.random() * this.cols);
            
            // Don't place mine on first click or adjacent cells
            const isFirstClick = row === firstRow && col === firstCol;
            const isAdjacent = Math.abs(row - firstRow) <= 1 && Math.abs(col - firstCol) <= 1;
            
            if (this.board[row][col] !== -1 && !isFirstClick && !isAdjacent) {
                this.board[row][col] = -1;
                minesPlaced++;
                
                // Update adjacent cells
                this.getAdjacentCells(row, col).forEach(([r, c]) => {
                    if (this.board[r][c] !== -1) {
                        this.board[r][c]++;
                    }
                });
            }
        }
    }
    
    getAdjacentCells(row, col) {
        const adjacent = [];
        
        for (let r = row - 1; r <= row + 1; r++) {
            for (let c = col - 1; c <= col + 1; c++) {
                if (r >= 0 && r < this.rows && c >= 0 && c < this.cols && !(r === row && c === col)) {
                    adjacent.push([r, c]);
                }
            }
        }
        
        return adjacent;
    }
    
    handleLeftClick(row, col) {
        if (this.editMode) {
            this._editToggleMine(row, col);
            return;
        }
        if (this.gameOver || this.revealed[row][col] || this.flagged[row][col]) {
            return;
        }
        
        // First click - place mines
        if (!this.gameStarted) {
            this.gameStarted = true;
            this.placeMines(row, col);
            this.startTimer();
        }
        
        // Hit a mine
        if (this.board[row][col] === -1) {
            this.revealCell(row, col);
            this.gameOver = true;
            this.endGame(false);
            this._saveHistory();
            return;
        }

        // Reveal cell
        this.revealCell(row, col);

        // If empty cell, reveal adjacent cells
        if (this.board[row][col] === 0) {
            this.revealAdjacentCells(row, col);
        }

        // Check win condition
        this.checkWin();
        this._saveHistory();
    }
    
    handleRightClick(row, col) {
        if (this.editMode) return;
        if (this.gameOver || this.revealed[row][col]) {
            return;
        }
        
        const cell = this.getCell(row, col);
        
        if (this.flagged[row][col]) {
            this.flagged[row][col] = false;
            cell.classList.remove('flagged');
            this.flagCount--;
        } else {
            this.flagged[row][col] = true;
            cell.classList.add('flagged');
            this.flagCount++;
        }

        document.getElementById('mine-count').textContent = this.mineCount - this.flagCount;
        this._saveHistory();
    }
    
    handleMouseDown(e, row, col) {
        if (e.button === 0) {
            this.mouseButtons.left = true;
        } else if (e.button === 2) {
            this.mouseButtons.right = true;
        }
        
        // Check if both buttons are pressed (chord preview/click)
        setTimeout(() => {
            if (this.mouseButtons.left && this.mouseButtons.right) {
                this.handleChordClick(row, col);
            }
        }, 10);
    }
    
    handleChordClick(row, col) {
        if (this.editMode) return;
        if (this.gameOver || !this.revealed[row][col]) {
            return;
        }
        
        const cellValue = this.board[row][col];
        
        // Only chord on numbered cells
        if (cellValue <= 0) {
            return;
        }
        
        // Count adjacent flags
        const adjacent = this.getAdjacentCells(row, col);
        const flagCount = adjacent.filter(([r, c]) => this.flagged[r][c]).length;
        
        // Get all unrevealed, unflagged adjacent cells
        const unrevealedCells = adjacent.filter(([r, c]) => !this.revealed[r][c] && !this.flagged[r][c]);
        
        // If flag count matches the number, reveal unflagged adjacent cells
        if (flagCount === cellValue) {
            unrevealedCells.forEach(([r, c]) => {
                // Check if it's a mine - if so, game over
                if (this.board[r][c] === -1) {
                    this.revealCell(r, c);
                    this.gameOver = true;
                    this.endGame(false);
                } else {
                    this.revealCell(r, c);
                    if (this.board[r][c] === 0) {
                        this.revealAdjacentCells(r, c);
                    }
                }
            });

            if (!this.gameOver) {
                this.checkWin();
            }
            this._saveHistory();
        } else if (unrevealedCells.length === cellValue - flagCount && unrevealedCells.length > 0) {
            // If unrevealed cells equals remaining mines, flag them all
            unrevealedCells.forEach(([r, c]) => {
                if (!this.flagged[r][c]) {
                    this.flagged[r][c] = true;
                    const cell = this.getCell(r, c);
                    cell.classList.add('flagged');
                    this.flagCount++;
                }
            });
            document.getElementById('mine-count').textContent = this.mineCount - this.flagCount;
            this._saveHistory();
        } else {
            // Show pressed state on unrevealed cells as preview
            unrevealedCells.forEach(([r, c]) => {
                const cell = this.getCell(r, c);
                cell.classList.add('pressed');
            });
        }
    }
    
    clearPressedCells() {
        document.querySelectorAll('.cell.pressed').forEach(cell => {
            cell.classList.remove('pressed');
        });
    }
    
    revealCell(row, col) {
        if (this.revealed[row][col]) {
            return;
        }
        
        this.revealed[row][col] = true;
        const cell = this.getCell(row, col);
        cell.classList.add('revealed');
        
        const value = this.board[row][col];
        
        if (value === -1) {
            cell.classList.add('mine');
        } else if (value > 0) {
            cell.textContent = value;
            cell.classList.add(`number-${value}`);
        }
    }
    
    revealAdjacentCells(row, col) {
        this.getAdjacentCells(row, col).forEach(([r, c]) => {
            if (!this.revealed[r][c] && !this.flagged[r][c]) {
                this.revealCell(r, c);
                if (this.board[r][c] === 0) {
                    this.revealAdjacentCells(r, c);
                }
            }
        });
    }
    
    getCell(row, col) {
        return document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
    }
    
    checkWin() {
        let revealedCount = 0;
        
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (this.revealed[row][col]) {
                    revealedCount++;
                }
            }
        }
        
        const totalCells = this.rows * this.cols;
        if (revealedCount === totalCells - this.mineCount) {
            this.gameOver = true;
            this.endGame(true);
        }
    }
    
    endGame(won) {
        this.stopTimer();
        this.gameWon = won;
        const resetBtn = document.getElementById('reset-btn');
        const message = document.getElementById('message');
        
        if (won) {
            resetBtn.textContent = '😎';
            message.textContent = `You won in ${this.timer} seconds!`;
            message.className = 'message win';
        } else {
            resetBtn.textContent = '😵';
            message.textContent = 'Game Over!';
            message.className = 'message lose';
            this.revealAllMines();
        }
        
        message.classList.remove('hidden');
    }
    
    revealAllMines() {
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (this.board[row][col] === -1) {
                    this.revealCell(row, col);
                }
            }
        }
    }
    
    startTimer() {
        this.timer = 0;
        this._resumeTimer();
    }

    _resumeTimer() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.timerInterval = setInterval(() => {
            this.timer++;
            document.getElementById('timer').textContent = String(this.timer).padStart(3, '0');
        }, 1000);
    }
    
    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }
    
    reset() {
        this.gameOver = false;
        this.gameStarted = false;
        this.gameWon  = null;
        this.history  = [];
        this.historyIndex = -1;
        this.stopTimer();
        this.timer = 0;

        document.getElementById('reset-btn').textContent = '🙂';
        document.getElementById('message').classList.add('hidden');

        this.createBoard();
        this._saveHistory();   // snapshot initial empty state
        this._updateUndoRedoUI();
    }
    
    // ============================================
    // UNDO / REDO HISTORY
    // ============================================

    _snapshot() {
        return {
            board:       this.board.map(r => [...r]),
            revealed:    this.revealed.map(r => [...r]),
            flagged:     this.flagged.map(r => [...r]),
            flagCount:   this.flagCount,
            mineCount:   this.mineCount,
            gameOver:    this.gameOver,
            gameStarted: this.gameStarted,
            gameWon:     this.gameWon,
            timer:       this.timer
        };
    }

    _saveHistory() {
        if (this._inHistoryOp) return;
        // Erase any forward history (browser-history behaviour)
        this.history = this.history.slice(0, this.historyIndex + 1);
        this.history.push(this._snapshot());
        this.historyIndex = this.history.length - 1;
        // Cap at 300 states to avoid unbounded memory growth
        if (this.history.length > 300) {
            this.history.shift();
            this.historyIndex--;
        }
        this._updateUndoRedoUI();
    }

    _restoreSnapshot(snap) {
        this._inHistoryOp = true;
        this.board       = snap.board.map(r => [...r]);
        this.revealed    = snap.revealed.map(r => [...r]);
        this.flagged     = snap.flagged.map(r => [...r]);
        this.flagCount   = snap.flagCount;
        this.mineCount   = snap.mineCount;
        this.gameOver    = snap.gameOver;
        this.gameStarted = snap.gameStarted;
        this.gameWon     = snap.gameWon;
        this.timer       = snap.timer;

        this.stopTimer();
        if (this.gameStarted && !this.gameOver) this._resumeTimer();

        this._renderFromState();
        this._inHistoryOp = false;
    }

    /** Re-render the full board DOM from the current state arrays. */
    _renderFromState() {
        // Header
        document.getElementById('mine-count').textContent = this.mineCount - this.flagCount;
        document.getElementById('timer').textContent = String(this.timer).padStart(3, '0');

        if (this.gameOver) {
            document.getElementById('reset-btn').textContent = this.gameWon ? '😎' : '😵';
            const msg = document.getElementById('message');
            msg.textContent  = this.gameWon ? `You won in ${this.timer} seconds!` : 'Game Over!';
            msg.className    = `message ${this.gameWon ? 'win' : 'lose'}`;
            msg.classList.remove('hidden');
        } else {
            document.getElementById('reset-btn').textContent = '🙂';
            document.getElementById('message').classList.add('hidden');
        }

        // Cells
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const el  = this.getCell(r, c);
                if (!el) continue;
                el.className   = 'cell';
                el.textContent = '';

                if (this.flagged[r][c]) {
                    el.classList.add('flagged');
                } else if (this.revealed[r][c]) {
                    el.classList.add('revealed');
                    const val = this.board[r][c];
                    if (val === -1)  { el.classList.add('mine'); }
                    else if (val > 0){ el.textContent = val; el.classList.add(`number-${val}`); }
                }
            }
        }
    }

    undo() {
        if (this.historyIndex <= 0) return false;
        this.historyIndex--;
        this._restoreSnapshot(this.history[this.historyIndex]);
        this._updateUndoRedoUI();
        if (window.nnSolver?.heatMapActive) window.nnSolver.updateHeatMap();
        return true;
    }

    redo() {
        if (this.historyIndex >= this.history.length - 1) return false;
        this.historyIndex++;
        this._restoreSnapshot(this.history[this.historyIndex]);
        this._updateUndoRedoUI();
        if (window.nnSolver?.heatMapActive) window.nnSolver.updateHeatMap();
        return true;
    }

    _updateUndoRedoUI() {
        const u = document.getElementById('undo-btn');
        const r = document.getElementById('redo-btn');
        if (u) u.disabled = this.historyIndex <= 0;
        if (r) r.disabled = this.historyIndex >= this.history.length - 1;
    }

    // ============================================
    // EDIT MODE
    // ============================================

    toggleEditMode() {
        this.editMode = !this.editMode;
        const editBtn = document.getElementById('edit-btn');

        if (this.editMode) {
            // ── Entering edit mode ──────────────────────────────────────────
            this.stopTimer();
            this.gameOver    = false;
            this.gameStarted = true;   // prevent mine re-placement on next click
            document.getElementById('message').classList.add('hidden');
            document.getElementById('reset-btn').textContent = '🙂';
            this._editRender();
            editBtn.textContent = '✅ Done';
            editBtn.classList.add('active');
        } else {
            // ── Exiting edit mode — hide everything, keep mine layout ───────
            this.revealed  = Array(this.rows).fill(null).map(() => Array(this.cols).fill(false));
            this.flagged   = Array(this.rows).fill(null).map(() => Array(this.cols).fill(false));
            this.gameOver  = false;
            this.flagCount = 0;
            // Recount mines (user may have added/removed some)
            this.mineCount = 0;
            for (let r = 0; r < this.rows; r++)
                for (let c = 0; c < this.cols; c++)
                    if (this.board[r][c] === -1) this.mineCount++;
            document.getElementById('mine-count').textContent = this.mineCount;
            this._editHide();
            editBtn.textContent = '✏️ Edit';
            editBtn.classList.remove('active');
        }
    }

    /** Toggle a cell between mine / safe in edit mode, live-recalculate numbers. */
    _editToggleMine(row, col) {
        if (this.board[row][col] === -1) {
            this.board[row][col] = 0;  // remove mine
        } else {
            this.board[row][col] = -1; // add mine
        }
        this._editRecalc();
        this._editRender();
        // Update mine counter in header
        let cnt = 0;
        for (let r = 0; r < this.rows; r++)
            for (let c = 0; c < this.cols; c++)
                if (this.board[r][c] === -1) cnt++;
        document.getElementById('mine-count').textContent = cnt;
    }

    /** Recompute all adjacency numbers from current mine positions. */
    _editRecalc() {
        // Reset all non-mine cells to 0
        for (let r = 0; r < this.rows; r++)
            for (let c = 0; c < this.cols; c++)
                if (this.board[r][c] !== -1) this.board[r][c] = 0;
        // Increment neighbours of each mine
        for (let r = 0; r < this.rows; r++)
            for (let c = 0; c < this.cols; c++)
                if (this.board[r][c] === -1)
                    this.getAdjacentCells(r, c).forEach(([ar, ac]) => {
                        if (this.board[ar][ac] !== -1) this.board[ar][ac]++;
                    });
    }

    /** Render all cells to show their true values (edit view). */
    _editRender() {
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const el  = this.getCell(r, c);
                const val = this.board[r][c];
                el.className    = 'cell revealed edit-mode';
                el.textContent  = '';
                if (val === -1) {
                    el.classList.add('edit-mine');
                } else if (val > 0) {
                    el.textContent = val;
                    el.classList.add(`number-${val}`);
                }
            }
        }
    }

    /** Hide all cells (exit edit mode view). */
    _editHide() {
        for (let r = 0; r < this.rows; r++)
            for (let c = 0; c < this.cols; c++) {
                const el = this.getCell(r, c);
                el.className   = 'cell';
                el.textContent = '';
            }
    }

    // ============================================
    // SOLVER API - Public methods for solver
    // ============================================
    
    /**
     * Get the visible state of the board as a 2D array
     * Returns: 'H' (hidden), 'F' (flagged), or number (0-8) for revealed cells
     */
    getVisibleBoard() {
        const visible = [];
        for (let row = 0; row < this.rows; row++) {
            visible[row] = [];
            for (let col = 0; col < this.cols; col++) {
                if (this.flagged[row][col]) {
                    visible[row][col] = 'F';
                } else if (this.revealed[row][col]) {
                    visible[row][col] = this.board[row][col];
                } else {
                    visible[row][col] = 'H';
                }
            }
        }
        return visible;
    }
    
    /**
     * Click a cell at the given coordinates
     */
    clickCell(row, col) {
        if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
            console.error(`Invalid coordinates: (${row}, ${col})`);
            return false;
        }
        this.handleLeftClick(row, col);
        return true;
    }
    
    /**
     * Toggle flag on a cell at the given coordinates
     */
    toggleFlag(row, col) {
        if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
            console.error(`Invalid coordinates: (${row}, ${col})`);
            return false;
        }
        if (!this.revealed[row][col]) {
            this.handleRightClick(row, col);
            return true;
        }
        return false;
    }
    
    /**
     * Set a flag on a cell (only if not already flagged)
     */
    setFlag(row, col) {
        if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
            console.error(`Invalid coordinates: (${row}, ${col})`);
            return false;
        }
        if (!this.revealed[row][col] && !this.flagged[row][col]) {
            this.handleRightClick(row, col);
            return true;
        }
        return false;
    }
    
    /**
     * Remove a flag from a cell (only if flagged)
     */
    removeFlag(row, col) {
        if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
            console.error(`Invalid coordinates: (${row}, ${col})`);
            return false;
        }
        if (this.flagged[row][col]) {
            this.handleRightClick(row, col);
            return true;
        }
        return false;
    }
    
    /**
     * Perform a chord click on a cell
     */
    chordClickCell(row, col) {
        if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
            console.error(`Invalid coordinates: (${row}, ${col})`);
            return false;
        }
        this.handleChordClick(row, col);
        return true;
    }
    
    /**
     * Get board dimensions
     */
    getBoardDimensions() {
        return {
            rows: this.rows,
            cols: this.cols,
            mines: this.mineCount
        };
    }
    
    /**
     * Check if game is over
     */
    isGameOver() {
        return this.gameOver;
    }
    
    /**
     * Check if game has started
     */
    isGameStarted() {
        return this.gameStarted;
    }
    
    /**
     * Start the solver
     */
    startSolver() {
        if (typeof window.solver !== 'undefined' && typeof window.solver.solve === 'function') {
            window.solver.solve(this);
        } else {
            console.error('Solver not found. Make sure solver.js is loaded.');
        }
    }
}

// Initialize game when page loads
let gameInstance;
document.addEventListener('DOMContentLoaded', () => {
    gameInstance = new Minesweeper();
    // Make it globally accessible for the solver
    window.game = gameInstance;
});
