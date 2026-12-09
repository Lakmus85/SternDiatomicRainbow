/**
 * Minesweeper Solver
 * 
 * This file contains the algorithm to automatically solve minesweeper.
 * 
 * Available API methods from the game:
 * - game.getVisibleBoard() - Returns 2D array with 'H' (hidden), 'F' (flagged), or number (0-8)
 * - game.clickCell(row, col) - Click a cell
 * - game.setFlag(row, col) - Set a flag on a cell
 * - game.removeFlag(row, col) - Remove a flag from a cell
 * - game.toggleFlag(row, col) - Toggle flag on a cell
 * - game.chordClickCell(row, col) - Perform chord click
 * - game.getBoardDimensions() - Get {rows, cols, mines}
 * - game.isGameOver() - Check if game is over
 * - game.isGameStarted() - Check if game has started
 */

class MinesweeperSolver {
    constructor() {
        this.game = null;
        this.solving = false;
    }
    
    /**
     * Main solve function - called when solve button is clicked
     */
    async solve(gameInstance) {
        this.game = gameInstance;
        this.solving = true;
        
        console.log('Starting solver...');
        const { rows, cols, mines } = this.game.getBoardDimensions();
        console.log(`Board: ${rows}x${cols}, Mines: ${mines}`);
        
        // If game hasn't started, click a safe starting position (center)
        if (!this.game.isGameStarted()) {
            const startRow = Math.floor(rows / 2);
            const startCol = Math.floor(cols / 2);
            console.log(`First click at (${startRow}, ${startCol})`);
            this.game.clickCell(startRow, startCol);
            await this.sleep(3);
        }
        
        // Main solving loop
        let iterations = 0;
        while (this.solving && !this.game.isGameOver()) {
            iterations++;
            console.log(`Iteration ${iterations}, solving: ${this.solving}, gameOver: ${this.game.isGameOver()}`);
            const board = this.game.getVisibleBoard();
            const moveMade = await this.makeMove(board);
            
            if (!moveMade) {
                console.log('No safe moves found. Solver stopping.');
                break;
            }
            
            console.log('Move made, continuing...');
            await this.sleep(10); // Delay for visualization
        }
        
        console.log(`Loop exited. solving: ${this.solving}, gameOver: ${this.game.isGameOver()}, iterations: ${iterations}`);
        
        if (this.game.isGameOver()) {
            console.log('Game ended!');
        }
        
        this.solving = false;
    }
    
    /**
     * Analyze the board and make a move
     * Returns true if a move was made, false otherwise
     */
    async makeMove(board) {
        const { rows, cols } = this.game.getBoardDimensions();
        
        console.log('Starting makeMove - Strategy 1: Find mines');
        // Strategy 1: Find cells that must be mines
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const cell = board[row][col];
                
                // Skip if not a number or is 0
                if (cell === 'H' || cell === 'F' || cell === 0) continue;
                
                const neighbors = this.getNeighbors(row, col, rows, cols);
                const hiddenNeighbors = neighbors.filter(([r, c]) => board[r][c] === 'H');
                const flaggedNeighbors = neighbors.filter(([r, c]) => board[r][c] === 'F');
                
                // If number of hidden + flagged equals the cell number, all hidden are mines
                if (hiddenNeighbors.length + flaggedNeighbors.length === cell && hiddenNeighbors.length > 0) {
                    console.log(`Found mines to flag at (${row}, ${col}): ${hiddenNeighbors.length} cells`);
                    for (const [r, c] of hiddenNeighbors) {
                        console.log(`Flagging mine at (${r}, ${c})`);
                        this.game.setFlag(r, c);
                        await this.sleep(5);
                    }
                    console.log('Strategy 1 returned true');
                    return true;
                }
            }
        }
        
        console.log('Starting Strategy 2: Find safe cells');
        // Strategy 2: Find cells that must be safe
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const cell = board[row][col];
                
                // Skip if not a number or is 0
                if (cell === 'H' || cell === 'F' || cell === 0) continue;
                
                const neighbors = this.getNeighbors(row, col, rows, cols);
                const hiddenNeighbors = neighbors.filter(([r, c]) => board[r][c] === 'H');
                const flaggedNeighbors = neighbors.filter(([r, c]) => board[r][c] === 'F');
                
                // If flagged count equals the cell number, all hidden are safe
                if (flaggedNeighbors.length === cell && hiddenNeighbors.length > 0) {
                    console.log(`Found safe cells at (${row}, ${col}): ${hiddenNeighbors.length} cells to click`);
                    for (const [r, c] of hiddenNeighbors) {
                        console.log(`Clicking safe cell at (${r}, ${c})`);
                        this.game.clickCell(r, c);
                        await this.sleep(5);
                    }
                    console.log('Strategy 2 returned true');
                    return true;
                }
            }
        }
        
        // No safe moves found
        console.log('No moves found, returning false');
        return false;
    }
    
    /**
     * Get all neighbors of a cell
     */
    getNeighbors(row, col, rows, cols) {
        const neighbors = [];
        for (let r = row - 1; r <= row + 1; r++) {
            for (let c = col - 1; c <= col + 1; c++) {
                if (r >= 0 && r < rows && c >= 0 && c < cols && !(r === row && c === col)) {
                    neighbors.push([r, c]);
                }
            }
        }
        return neighbors;
    }
    
    /**
     * Sleep utility for visualization
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    /**
     * Stop the solver
     */
    stop() {
        this.solving = false;
    }
}

// Create global solver instance
window.solver = new MinesweeperSolver();
