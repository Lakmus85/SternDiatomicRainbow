/**
 * Neural Network Minesweeper Solver
 *
 * Architecture overview:
 *  - Input  : 5×5 window of cells centred on the target cell (25 floats, [0,1])
 *  - Output : 5-class softmax — one action per class
 *
 * Action classes:
 *   0  DO_NOTHING  – cell is already open / flagged / not actionable
 *   1  REVEAL      – hidden cell is safe to open
 *   2  FLAG        – hidden cell is a mine, flag it
 *   3  CHORD       – revealed numbered cell whose flag-count == its value;
 *                    chord-click to open remaining neighbours
 *   4  AMBIGUOUS   – not enough local information to decide safely
 *
 * Cell encoding inside the window  (raw → normalised = (raw+2)/11):
 *   -2  Out-of-bounds padding  → 0.000
 *   -1  Hidden ('H')           → 0.091
 *    0  Revealed, 0 mines      → 0.182
 *    1  Revealed, 1 mine       → 0.273
 *   ...
 *    8  Revealed, 8 mines      → 0.909
 *    9  Flagged  ('F')         → 1.000
 *
 * Training data:
 *  – Headless game simulation drives a deterministic solver.
 *  – For every board state reached, every hidden cell and every revealed
 *    numbered cell is labelled by single-constraint logic (same rules the
 *    classic solver uses), then added to the training set.
 *  – Classes are down-sampled to a balanced distribution before training.
 *
 * Orchestrator (solve):
 *  1. Batch-predict over all actionable cells.
 *  2. Separate high-confidence unambiguous predictions from guesses.
 *  3. Execute the single most-confident unambiguous action.
 *  4. Rescan after every action (the game state has changed).
 *  5. Only guess when no unambiguous action remains.
 */

'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// Headless game simulator  (no DOM, used only during training-data generation)
// ─────────────────────────────────────────────────────────────────────────────
class HeadlessGame {
    constructor(rows, cols, mines) {
        this.rows  = rows;
        this.cols  = cols;
        this.mineCount = mines;
        this._init();
    }

    _init() {
        this.board   = Array.from({ length: this.rows }, () => Array(this.cols).fill(0));
        this.revealed= Array.from({ length: this.rows }, () => Array(this.cols).fill(false));
        this.flagged = Array.from({ length: this.rows }, () => Array(this.cols).fill(false));
        this.gameOver = false;
        this.won      = false;
        this.started  = false;
        this.flagCount= 0;
    }

    _placeMines(firstR, firstC) {
        let placed = 0;
        while (placed < this.mineCount) {
            const r = Math.floor(Math.random() * this.rows);
            const c = Math.floor(Math.random() * this.cols);
            // Keep a 3×3 safe zone around the first click
            if (this.board[r][c] === -1) continue;
            if (Math.abs(r - firstR) <= 1 && Math.abs(c - firstC) <= 1) continue;
            this.board[r][c] = -1;
            placed++;
            this._adj(r, c).forEach(([ar, ac]) => {
                if (this.board[ar][ac] !== -1) this.board[ar][ac]++;
            });
        }
    }

    _adj(row, col) {
        const out = [];
        for (let r = row - 1; r <= row + 1; r++)
            for (let c = col - 1; c <= col + 1; c++)
                if (r >= 0 && r < this.rows && c >= 0 && c < this.cols &&
                    !(r === row && c === col))
                    out.push([r, c]);
        return out;
    }

    _reveal(row, col) {
        if (this.gameOver || this.revealed[row][col] || this.flagged[row][col]) return;
        this.revealed[row][col] = true;
        if (this.board[row][col] === 0)
            this._adj(row, col).forEach(([r, c]) => this._reveal(r, c));
    }

    _checkWin() {
        let cnt = 0;
        for (let r = 0; r < this.rows; r++)
            for (let c = 0; c < this.cols; c++)
                if (this.revealed[r][c]) cnt++;
        if (cnt === this.rows * this.cols - this.mineCount) {
            this.gameOver = true;
            this.won = true;
        }
    }

    getVisibleBoard() {
        return Array.from({ length: this.rows }, (_, r) =>
            Array.from({ length: this.cols }, (_, c) =>
                this.flagged[r][c]  ? 'F'
                : this.revealed[r][c] ? this.board[r][c]
                : 'H'));
    }

    clickCell(row, col) {
        if (this.gameOver || this.revealed[row][col] || this.flagged[row][col]) return false;
        if (!this.started) { this._placeMines(row, col); this.started = true; }
        if (this.board[row][col] === -1) {
            this.revealed[row][col] = true;
            this.gameOver = true; this.won = false;
            return false;
        }
        this._reveal(row, col);
        this._checkWin();
        return !this.gameOver;
    }

    setFlag(row, col) {
        if (this.gameOver || this.revealed[row][col] || this.flagged[row][col]) return false;
        this.flagged[row][col] = true;
        this.flagCount++;
        return true;
    }

    chordClick(row, col) {
        if (this.gameOver || !this.revealed[row][col]) return false;
        const val = this.board[row][col];
        if (val <= 0) return false;
        const adj = this._adj(row, col);
        if (adj.filter(([r, c]) => this.flagged[r][c]).length !== val) return false;
        let hitMine = false;
        adj.filter(([r, c]) => !this.revealed[r][c] && !this.flagged[r][c])
           .forEach(([r, c]) => {
               if (this.board[r][c] === -1) {
                   this.revealed[r][c] = true;
                   this.gameOver = true; this.won = false; hitMine = true;
               } else if (!hitMine) {
                   this._reveal(r, c);
               }
           });
        if (!hitMine) this._checkWin();
        return true;
    }

    getBoardDimensions() { return { rows: this.rows, cols: this.cols, mines: this.mineCount }; }
    isGameOver()         { return this.gameOver; }
}

// ─────────────────────────────────────────────────────────────────────────────
// Neural-network solver
// ─────────────────────────────────────────────────────────────────────────────
class NeuralNetworkSolver {

    constructor() {
        this.model   = null;
        this.trained = false;
        this.solving = false;
        this.game    = null;

        this.WINDOW              = 7;
        this.HALF                = 3;          // 7×7 = 49 inputs
        this.N_CLASSES           = 5;
        this.CONF_THRESHOLD      = 0.65;
        this.CONF_THRESHOLD_HIGH = 0.85;
        this.MODEL_KEY           = 'indexeddb://minesweeper-nn-7x7';
        this.heatMapActive       = false;
    }

    // ── Persistence ──────────────────────────────────────────────────────────

    async saveModel() {
        if (!this.model) return false;
        try {
            await this.model.save(this.MODEL_KEY);
            console.log('[NNSolver] Model saved to IndexedDB.');
            return true;
        } catch (e) {
            console.error('[NNSolver] Save failed:', e);
            return false;
        }
    }

    async loadModel(onProgress) {
        try {
            this.model = await tf.loadLayersModel(this.MODEL_KEY);
            // Re-compile so the model is ready for both inference and further training
            this.model.compile({
                optimizer: tf.train.adam(0.0005),
                loss: 'categoricalCrossentropy',
                metrics: ['accuracy']
            });
            this.trained = true;
            if (onProgress) onProgress('✅ Saved model loaded from browser storage — ready to play or fine-tune.');
            console.log('[NNSolver] Model loaded from IndexedDB.');
            return true;
        } catch (e) {
            // No saved model — normal on first run
            console.log('[NNSolver] No saved model found:', e.message);
            return false;
        }
    }

    async deleteModel() {
        try {
            await tf.io.removeModel(this.MODEL_KEY);
            console.log('[NNSolver] Saved model deleted.');
        } catch (_) { /* nothing to delete */ }
        this.model   = null;
        this.trained = false;
    }

    // ── Encoding ────────────────────────────────────────────────────────────

    _enc(raw) { return (raw + 2) / 11; }   // maps [-2…9] → [0…1]

    _window(board, row, col, rows, cols) {
        const w = [];
        for (let r = row - this.HALF; r <= row + this.HALF; r++)
            for (let c = col - this.HALF; c <= col + this.HALF; c++) {
                if (r < 0 || r >= rows || c < 0 || c >= cols) { w.push(this._enc(-2)); continue; }
                const v = board[r][c];
                w.push(this._enc(v === 'H' ? -1 : v === 'F' ? 9 : v));
            }
        return w;   // length 25
    }

    // ── Neighbours (8-connected, in-bounds) ─────────────────────────────────

    _nbrs(row, col, rows, cols) {
        const out = [];
        for (let r = row - 1; r <= row + 1; r++)
            for (let c = col - 1; c <= col + 1; c++)
                if (r >= 0 && r < rows && c >= 0 && c < cols &&
                    !(r === row && c === col))
                    out.push([r, c]);
        return out;
    }

    // ── Ground-truth label (single-constraint CSP) ──────────────────────────
    // Used as a fast fallback; _buildConstraints + _labelFromConstraints is preferred.

    _label(board, row, col, rows, cols) {
        const cell = board[row][col];
        if (cell === 'F') return 0;
        if (cell !== 'H') {
            if (cell === 0) return 0;
            const nbrs = this._nbrs(row, col, rows, cols);
            const nFlag   = nbrs.filter(([r, c]) => board[r][c] === 'F').length;
            const nHidden = nbrs.filter(([r, c]) => board[r][c] === 'H').length;
            return (nFlag === cell && nHidden > 0) ? 3 : 0;
        }
        const nbrs = this._nbrs(row, col, rows, cols);
        let mustMine = false, mustSafe = false;
        for (const [nr, nc] of nbrs) {
            const nv = board[nr][nc];
            if (typeof nv !== 'number' || nv <= 0) continue;
            const nnbrs   = this._nbrs(nr, nc, rows, cols);
            const nHidden = nnbrs.filter(([r, c]) => board[r][c] === 'H').length;
            const nFlag   = nnbrs.filter(([r, c]) => board[r][c] === 'F').length;
            const rem     = nv - nFlag;
            if (rem > 0 && rem === nHidden) mustMine = true;
            if (rem === 0 && nHidden > 0)   mustSafe = true;
        }
        if (mustMine && !mustSafe) return 2;
        if (mustSafe && !mustMine) return 1;
        return 4;
    }

    // ── Multi-constraint solver (constraint subtraction) ─────────────────────
    // Builds a complete constraint set by iteratively subtracting subsets.
    // Returns an array of {mines, cells} where cells is a Set of "row,col" keys.
    // Example: {x1,x2}=2 and {x1,x2,x3}=2  →  derived {x3}=0  →  x3 is SAFE.

    _buildConstraints(board, rows, cols) {
        const constraints = [];

        // Seed from every revealed numbered cell
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const v = board[r][c];
                if (typeof v !== 'number' || v <= 0) continue;
                const nbrs    = this._nbrs(r, c, rows, cols);
                const hidden  = nbrs.filter(([nr, nc]) => board[nr][nc] === 'H')
                                    .map(([nr, nc]) => `${nr},${nc}`);
                const flagged = nbrs.filter(([nr, nc]) => board[nr][nc] === 'F').length;
                const rem     = v - flagged;
                if (rem >= 0 && hidden.length > 0)
                    constraints.push({ mines: rem, cells: new Set(hidden) });
            }
        }

        // Iterative subset subtraction (up to 5 rounds — catches almost all real patterns)
        for (let round = 0; round < 5; round++) {
            const n       = constraints.length;
            let   changed = false;

            for (let i = 0; i < n; i++) {
                for (let j = 0; j < n; j++) {
                    if (i === j) continue;
                    const A = constraints[i];
                    const B = constraints[j];
                    if (A.cells.size >= B.cells.size) continue;

                    // Check A ⊆ B
                    let isSubset = true;
                    for (const k of A.cells) { if (!B.cells.has(k)) { isSubset = false; break; } }
                    if (!isSubset) continue;

                    const newMines = B.mines - A.mines;
                    const newCells = new Set([...B.cells].filter(k => !A.cells.has(k)));
                    if (newMines < 0 || newMines > newCells.size || newCells.size === 0) continue;

                    // Skip if already known
                    const dup = constraints.some(c => {
                        if (c.mines !== newMines || c.cells.size !== newCells.size) return false;
                        for (const k of c.cells) if (!newCells.has(k)) return false;
                        return true;
                    });
                    if (!dup) { constraints.push({ mines: newMines, cells: newCells }); changed = true; }
                }
            }
            if (!changed) break;
        }

        return constraints;
    }

    // Resolve a single hidden cell against a pre-built constraint set.
    // Returns 1 (REVEAL), 2 (FLAG), or 4 (AMBIGUOUS).
    _labelFromConstraints(row, col, constraints) {
        const key = `${row},${col}`;
        let mustMine = false, mustSafe = false;
        for (const { mines, cells } of constraints) {
            if (!cells.has(key)) continue;
            if (mines === cells.size) mustMine = true;
            if (mines === 0)         mustSafe = true;
        }
        if (mustMine && !mustSafe) return 2;
        if (mustSafe && !mustMine) return 1;
        return 4;
    }

    // Full label using constraint subtraction (drops in as a replacement for _label).
    // Pass a pre-built constraint set as the optional last arg to avoid recomputing.
    _labelAdv(board, row, col, rows, cols, cst) {
        const cell = board[row][col];
        if (cell === 'F') return 0;
        // Revealed cells: chord check unchanged
        if (cell !== 'H') {
            if (cell === 0) return 0;
            const nbrs    = this._nbrs(row, col, rows, cols);
            const nFlag   = nbrs.filter(([r, c]) => board[r][c] === 'F').length;
            const nHidden = nbrs.filter(([r, c]) => board[r][c] === 'H').length;
            return (nFlag === cell && nHidden > 0) ? 3 : 0;
        }
        // Hidden cell: use constraint subtraction
        const constraints = cst || this._buildConstraints(board, rows, cols);
        return this._labelFromConstraints(row, col, constraints);
    }

    // ── Model architecture ───────────────────────────────────────────────────

    _buildModel() {
        const m  = tf.sequential({ name: 'minesweeper-nn' });
        const l2 = tf.regularizers.l2({ l2: 0.0005 });

        m.add(tf.layers.dense({ inputShape: [49], units: 512, activation: 'relu',
                                kernelInitializer: 'glorotUniform', kernelRegularizer: l2 }));
        m.add(tf.layers.batchNormalization());
        m.add(tf.layers.dropout({ rate: 0.3 }));

        m.add(tf.layers.dense({ units: 256, activation: 'relu', kernelRegularizer: l2 }));
        m.add(tf.layers.batchNormalization());
        m.add(tf.layers.dropout({ rate: 0.25 }));

        m.add(tf.layers.dense({ units: 128, activation: 'relu', kernelRegularizer: l2 }));
        m.add(tf.layers.batchNormalization());
        m.add(tf.layers.dropout({ rate: 0.2 }));

        m.add(tf.layers.dense({ units: 64, activation: 'relu' }));

        m.add(tf.layers.dense({ units: this.N_CLASSES, activation: 'softmax' }));

        m.compile({
            optimizer: tf.train.adam(0.0005),   // lower LR for stable convergence
            loss: 'categoricalCrossentropy',
            metrics: ['accuracy']
        });
        return m;
    }

    // ── Deterministic solver (drives headless games to collect data) ─────────

    _detMove(game) {
        const board          = game.getVisibleBoard();
        const { rows, cols } = game.getBoardDimensions();
        const cst            = this._buildConstraints(board, rows, cols);

        // Pass 1: flag definite mines
        for (let r = 0; r < rows; r++)
            for (let c = 0; c < cols; c++) {
                if (board[r][c] !== 'H') continue;
                if (this._labelFromConstraints(r, c, cst) === 2) {
                    game.setFlag(r, c);
                    return true;
                }
            }

        // Pass 2: reveal definite safe cells
        for (let r = 0; r < rows; r++)
            for (let c = 0; c < cols; c++) {
                if (board[r][c] !== 'H') continue;
                if (this._labelFromConstraints(r, c, cst) === 1) {
                    game.clickCell(r, c);
                    return true;
                }
            }

        // Pass 3: chord clicks where flags are satisfied
        for (let r = 0; r < rows; r++)
            for (let c = 0; c < cols; c++) {
                const v = board[r][c];
                if (typeof v !== 'number' || v <= 0) continue;
                const nbrs    = this._nbrs(r, c, rows, cols);
                const nFlag   = nbrs.filter(([nr, nc]) => board[nr][nc] === 'F').length;
                const nHidden = nbrs.filter(([nr, nc]) => board[nr][nc] === 'H').length;
                if (nFlag === v && nHidden > 0) {
                    nbrs.filter(([nr, nc]) => board[nr][nc] === 'H')
                        .forEach(([nr, nc]) => game.clickCell(nr, nc));
                    return true;
                }
            }

        return false;
    }

    // ── Training-data generation ─────────────────────────────────────────────

    async _genData(numGames, onProgress) {
        const inputs = [], labels = [];
        const counts = Array(this.N_CLASSES).fill(0);

        // Mix of difficulties so the network generalises
        const CFGS = [
            { rows: 9,  cols: 9,  mines: 10 },
            { rows: 16, cols: 16, mines: 40 },
            { rows: 16, cols: 30, mines: 99 },
        ];

        // Down-sample rates for over-represented classes (keep training fast)
        const KEEP = [0.08, 1.0, 1.0, 1.0, 0.20];  // [DO_NOTHING, REVEAL, FLAG, CHORD, AMBIGUOUS]

        for (let g = 0; g < numGames; g++) {
            if (g % 20 === 0) {
                if (onProgress) onProgress(`Simulating game ${g + 1} / ${numGames} …`);
                await this._sleep(0);   // yield to browser
            }

            const cfg  = CFGS[g % CFGS.length];
            const game = new HeadlessGame(cfg.rows, cfg.cols, cfg.mines);

            // First safe click at board centre
            game.clickCell(Math.floor(cfg.rows / 2), Math.floor(cfg.cols / 2));

            let stall = 0;
            while (!game.isGameOver() && stall < 600) {
                stall++;
                const board       = game.getVisibleBoard();
                const { rows, cols } = game.getBoardDimensions();

                // Build constraint set ONCE per board state (shared across all cells)
                const cst = this._buildConstraints(board, rows, cols);

                for (let r = 0; r < rows; r++)
                    for (let c = 0; c < cols; c++) {
                        const v = board[r][c];
                        if (v !== 'H' && !(typeof v === 'number' && v > 0)) continue;
                        const lbl = this._labelAdv(board, r, c, rows, cols, cst);
                        if (Math.random() > KEEP[lbl]) continue;
                        inputs.push(this._window(board, r, c, rows, cols));
                        labels.push(lbl);
                        counts[lbl]++;
                    }

                if (!this._detMove(game)) {
                    // No certain move — random guess to keep the simulation going
                    const board2  = game.getVisibleBoard();
                    const hidden  = [];
                    for (let r = 0; r < cfg.rows; r++)
                        for (let c = 0; c < cfg.cols; c++)
                            if (board2[r][c] === 'H') hidden.push([r, c]);
                    if (!hidden.length) break;
                    const [gr, gc] = hidden[Math.floor(Math.random() * hidden.length)];
                    game.clickCell(gr, gc);
                }
            }
        }

        console.log('[NNSolver] Raw counts:', counts, '  total:', inputs.length);
        return { inputs, labels, counts };
    }

    // Cap each class at maxPerClass and shuffle
    _balance(inputs, labels, maxPerClass = 20000) {
        const MAX = maxPerClass;
        const byClass = Array.from({ length: this.N_CLASSES }, () => []);
        for (let i = 0; i < inputs.length; i++) byClass[labels[i]].push(inputs[i]);

        const out = { inputs: [], labels: [] };
        for (let cls = 0; cls < this.N_CLASSES; cls++) {
            const pool = byClass[cls].sort(() => Math.random() - 0.5).slice(0, MAX);
            pool.forEach(w => { out.inputs.push(w); out.labels.push(cls); });
        }
        // Shuffle combined dataset
        const idx = Array.from({ length: out.inputs.length }, (_, i) => i)
                        .sort(() => Math.random() - 0.5);
        return { inputs: idx.map(i => out.inputs[i]), labels: idx.map(i => out.labels[i]) };
    }

    // ── Public: train (streaming / chunked to avoid OOM) ────────────────────

    async train(numGames = 2000, onProgress) {
        const status = msg => { if (onProgress) onProgress(msg); };

        if (this.model) {
            status('Fine-tuning existing model — re-compiling optimizer …');
            this.model.compile({
                optimizer: tf.train.adam(0.0005),
                loss: 'categoricalCrossentropy',
                metrics: ['accuracy']
            });
        } else {
            status('Building neural network architecture …');
            this.model = this._buildModel();
            this.model.summary();
        }

        // ── Streaming hyper-parameters ───────────────────────────────────────
        const CHUNK          = 20;    // games per mini-batch  (tune down if still OOM)
        const EPOCHS_PER_CHK = 3;     // training passes per mini-batch
        const MAX_PER_CLASS  = 3000;  // balance cap per class per chunk
        // ────────────────────────────────────────────────────────────────────

        let processed = 0;

        while (processed < numGames) {
            const chunkGames = Math.min(CHUNK, numGames - processed);
            const pct = Math.round(processed / numGames * 100);

            status(`[${pct}%] Simulating games ${processed + 1}–${processed + chunkGames} / ${numGames} …`);
            await this._sleep(0);   // yield to browser so status updates

            // Generate data for this chunk only (no per-game progress callback)
            const { inputs, labels } = await this._genData(chunkGames, null);

            if (inputs.length === 0) { processed += chunkGames; continue; }

            // Balance within chunk
            const bal = this._balance(inputs, labels, MAX_PER_CLASS);

            // Build tensors, train, then IMMEDIATELY free them
            const xs = tf.tensor2d(bal.inputs);
            const ys = tf.oneHot(tf.tensor1d(bal.labels, 'int32'), this.N_CLASSES);

            const history = await this.model.fit(xs, ys, {
                epochs:          EPOCHS_PER_CHK,
                batchSize:       64,
                validationSplit: 0.1,
                shuffle:         true,
                classWeight:     { 0: 1.0, 1: 4.0, 2: 4.0, 3: 2.0, 4: 0.5 },
            });

            xs.dispose();   // ← free GPU/CPU memory immediately
            ys.dispose();

            processed += chunkGames;

            // Report last epoch metrics
            const h      = history.history;
            const acc    = ((h.acc    ?? h.accuracy    ?? [0]).at(-1) * 100).toFixed(1);
            const valAcc = ((h.val_acc ?? h.val_accuracy ?? [0]).at(-1) * 100).toFixed(1);
            status(`[${Math.round(processed/numGames*100)}%] Games ${processed}/${numGames} — acc: ${acc}%, val_acc: ${valAcc}%`);
            await this._sleep(0);
        }

        this.trained = true;

        status('Saving model to browser storage …');
        const saved = await this.saveModel();
        status(saved
            ? '✅ Training complete!  Model saved — ready to play.'
            : '✅ Training complete!  (Model could not be saved to storage.)');
    }

    // ── Inference: batch-predict over all actionable cells ───────────────────

    async _predict(board, rows, cols) {
        const windows = [], coords = [];
        for (let r = 0; r < rows; r++)
            for (let c = 0; c < cols; c++) {
                const v = board[r][c];
                if (v === 'H' || (typeof v === 'number' && v > 0)) {
                    windows.push(this._window(board, r, c, rows, cols));
                    coords.push([r, c]);
                }
            }
        if (!windows.length) return [];

        const inT  = tf.tensor2d(windows);
        const outT = this.model.predict(inT);
        const probs = await outT.array();
        inT.dispose(); outT.dispose();

        return coords.map(([r, c], i) => ({
            row: r, col: c,
            probs: probs[i],
            action: probs[i].indexOf(Math.max(...probs[i])),
            confidence: Math.max(...probs[i])
        }));
    }

    // ── Orchestrator: one move per call ──────────────────────────────────────

    async _makeMove(board, rows, cols) {
        const predictions = await this._predict(board, rows, cols);
        const certain = [];
        const guesses = [];

        // Build constraint set once for the whole move decision
        const cst = this._buildConstraints(board, rows, cols);

        for (const { row, col, action, confidence, probs } of predictions) {
            if (action === 0) continue;   // DO_NOTHING

            const cell     = board[row][col];
            const isHidden = cell === 'H';
            const isNum    = typeof cell === 'number' && cell > 0;

            // Validate the predicted action is applicable to this cell type
            if ((action === 1 || action === 2) && !isHidden) continue;
            if (action === 3 && !isNum)                       continue;

            // Validate CHORD: flagCount must equal cell value AND hidden neighbours must exist.
            // If the condition isn't met the game ignores the click → infinite loop.
            if (action === 3) {
                const nbrs    = this._nbrs(row, col, rows, cols);
                const nFlag   = nbrs.filter(([nr, nc]) => board[nr][nc] === 'F').length;
                const nHidden = nbrs.filter(([nr, nc]) => board[nr][nc] === 'H').length;
                if (nFlag !== cell || nHidden === 0) continue;  // chord would be a no-op
            }

            if (action === 4 || confidence < this.CONF_THRESHOLD) {
                // Treat as ambiguous — only queue hidden cells for guessing
                if (isHidden)
                    guesses.push({ row, col, revealScore: probs[1] });
                continue;
            }

            // ── CSP safety guard ───────────────────────────────────────────
            // Run single-constraint logic on the live board before acting.
            // This catches cases where the model's prediction contradicts
            // what is mathematically provable — preventing catastrophic moves.
            if (isHidden) {
                const cspLbl = this._labelAdv(board, row, col, rows, cols, cst);
                if (action === 1 && cspLbl === 2) {
                    certain.push({ row, col, action: 2, confidence: 0.99 });
                    continue;
                }
                if (action === 2 && cspLbl === 1) {
                    certain.push({ row, col, action: 1, confidence: 0.99 });
                    continue;
                }
                if (action === 1 && cspLbl === 4 && confidence < this.CONF_THRESHOLD_HIGH) {
                    guesses.push({ row, col, revealScore: probs[1] });
                    continue;
                }
            }
            // ── end CSP safety guard ───────────────────────────────────────

            certain.push({ row, col, action, confidence });
        }

        // Prefer the single most-confident unambiguous action
        certain.sort((a, b) => b.confidence - a.confidence);
        if (certain.length > 0) {
            const { row, col, action, confidence } = certain[0];
            const labels = ['DO_NOTHING', 'REVEAL', 'FLAG', 'CHORD', 'AMBIGUOUS'];
            console.log(`[NNSolver] ${labels[action]}  (${row},${col})  conf=${confidence.toFixed(3)}`);
            if (action === 1) this.game.clickCell(row, col);
            else if (action === 2) this.game.setFlag(row, col);
            else if (action === 3) this.game.chordClickCell(row, col);
            return true;
        }

        // No certain move — fall back to the hidden cell with highest REVEAL probability
        if (guesses.length > 0) {
            guesses.sort((a, b) => b.revealScore - a.revealScore);
            const { row, col, revealScore } = guesses[0];
            console.log(`[NNSolver] GUESS REVEAL  (${row},${col})  revealProb=${revealScore.toFixed(3)}`);
            this.game.clickCell(row, col);
            return true;
        }

        return false;
    }

    // ── Public: solve (orchestrator loop) ───────────────────────────────────

    async solve(gameInstance) {
        if (!this.trained) {
            alert('Train the neural network first — click "🧠 Train NN".');
            return;
        }

        this.game    = gameInstance;
        this.solving = true;

        const { rows, cols } = this.game.getBoardDimensions();

        // Ensure the first click is made so mines are placed
        if (!this.game.isGameStarted()) {
            this.game.clickCell(Math.floor(rows / 2), Math.floor(cols / 2));
            await this._sleep(20);
        }

        let iter = 0;
        while (this.solving && !this.game.isGameOver() && iter < 2000) {
            iter++;
            const board = this.game.getVisibleBoard();
            const moved = await this._makeMove(board, rows, cols);
            if (!moved) {
                console.log('[NNSolver] No moves left — stopping.');
                break;
            }
            await this._sleep(40);   // pacing for visualisation
        }

        this.solving = false;
        console.log(`[NNSolver] Done after ${iter} iterations.`);
    }

    // ── Heat map ─────────────────────────────────────────────────────────────

    async updateHeatMap() {
        if (!this.trained || !this.heatMapActive || !window.game) return;

        const board        = window.game.getVisibleBoard();
        const { rows, cols } = window.game.getBoardDimensions();
        const predictions  = await this._predict(board, rows, cols);

        // Build constraint set once — shared for all cells in the heat map
        const cst = this._buildConstraints(board, rows, cols);

        // Build a lookup keyed by "row,col"
        const probMap = {};
        for (const p of predictions) probMap[`${p.row},${p.col}`] = p;

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const el = document.querySelector(`[data-row="${r}"][data-col="${c}"]`);
                if (!el) continue;

                const cell = board[r][c];

                // Clear any previous overlay
                el.style.backgroundColor = '';
                el.style.outline = '';
                el.removeAttribute('data-heat-title');

                if (cell === 'F' || cell !== 'H') continue;   // skip flagged / revealed

                // CSP check first — overrides NN for certain cells
                const cspLbl = this._labelAdv(board, r, c, rows, cols, cst);

                if (cspLbl === 1) {
                    // Provably safe
                    el.style.backgroundColor = 'rgba(0, 220, 80, 0.55)';
                    el.setAttribute('data-heat-title', '✅ SAFE — CSP certain');
                } else if (cspLbl === 2) {
                    // Provably a mine
                    el.style.backgroundColor = 'rgba(220, 30, 30, 0.65)';
                    el.setAttribute('data-heat-title', '💣 MINE — CSP certain');
                } else {
                    // Ambiguous — use NN probability, but only color if signal is meaningful
                    const pred = probMap[`${r},${c}`];
                    if (!pred) continue;

                    const mineProb = pred.probs[2];   // FLAG class
                    const safeProb = pred.probs[1];   // REVEAL class
                    const MIN_SIGNAL = 0.30;           // below this on both → no useful signal

                    if (safeProb < MIN_SIGNAL && mineProb < MIN_SIGNAL) {
                        // Model is mostly saying AMBIGUOUS — leave cell default gray
                        el.setAttribute('data-heat-title',
                            `Uncertain · Mine ${(mineProb*100).toFixed(0)}% · Safe ${(safeProb*100).toFixed(0)}%`);
                        continue;
                    }

                    if (safeProb >= mineProb) {
                        // Leaning safe — green, opacity driven by safe confidence
                        const alpha = (0.15 + safeProb * 0.55).toFixed(2);
                        el.style.backgroundColor = `rgba(0, 180, 80, ${alpha})`;
                        el.setAttribute('data-heat-title',
                            `Probably safe · Safe ${(safeProb*100).toFixed(0)}% · Mine ${(mineProb*100).toFixed(0)}%`);
                    } else {
                        // Leaning mine — red, opacity driven by mine confidence
                        const alpha = (0.15 + mineProb * 0.55).toFixed(2);
                        el.style.backgroundColor = `rgba(210, 40, 40, ${alpha})`;
                        el.setAttribute('data-heat-title',
                            `Probably mine · Mine ${(mineProb*100).toFixed(0)}% · Safe ${(safeProb*100).toFixed(0)}%`);
                    }
                }
            }
        }
    }

    clearHeatMap() {
        document.querySelectorAll('.cell').forEach(el => {
            el.style.backgroundColor = '';
            el.style.outline         = '';
            el.removeAttribute('data-heat-title');
        });
    }

    toggleHeatMap() {
        this.heatMapActive = !this.heatMapActive;
        if (this.heatMapActive) this.updateHeatMap();
        else                    this.clearHeatMap();
        return this.heatMapActive;
    }

    _sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
}

// ─────────────────────────────────────────────────────────────────────────────
// Instantiate global solver
// ─────────────────────────────────────────────────────────────────────────────
window.nnSolver = new NeuralNetworkSolver();

// ─────────────────────────────────────────────────────────────────────────────
// UI wiring (runs after DOM is ready)
// ─────────────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {

    // ── Wait for TF.js to initialise and report backend ─────────────────────
    await tf.ready();
    const backend = tf.getBackend();
    console.log(`[TF.js] Backend: ${backend}`);
    const backendLabel = { webgpu: '⚡ WebGPU', webgl: '🎮 WebGL', wasm: '⚙️ WASM', cpu: '🐌 CPU' };
    const backendInfo = backendLabel[backend] ?? backend;

    // ── Inject buttons ──────────────────────────────────────────────────────
    const selector = document.querySelector('.difficulty-selector');

    const trainBtn = document.createElement('button');
    trainBtn.id          = 'nn-train-btn';
    trainBtn.className   = 'solve-btn nn-btn';
    trainBtn.title       = 'Simulate games and train (or fine-tune) the neural network';
    trainBtn.textContent = '🧠 Train NN';
    selector.appendChild(trainBtn);

    const nnSolveBtn = document.createElement('button');
    nnSolveBtn.id          = 'nn-solve-btn';
    nnSolveBtn.className   = 'solve-btn nn-btn';
    nnSolveBtn.title       = 'Let the neural network play the current board';
    nnSolveBtn.textContent = '🤖 NN Solve';
    nnSolveBtn.disabled    = true;
    selector.appendChild(nnSolveBtn);

    const heatMapBtn = document.createElement('button');
    heatMapBtn.id          = 'nn-heatmap-btn';
    heatMapBtn.className   = 'solve-btn nn-btn';
    heatMapBtn.title       = 'Overlay mine-probability heat map (helps human play)';
    heatMapBtn.textContent = '🌡 Heat Map';
    heatMapBtn.disabled    = true;
    selector.appendChild(heatMapBtn);

    const resetModelBtn = document.createElement('button');
    resetModelBtn.id          = 'nn-reset-model-btn';
    resetModelBtn.className   = 'solve-btn nn-btn nn-btn-danger';
    resetModelBtn.title       = 'Delete saved model and start fresh';
    resetModelBtn.textContent = '🗑 Reset Model';
    resetModelBtn.disabled    = true;
    selector.appendChild(resetModelBtn);

    // ── Inject status bar ────────────────────────────────────────────────────
    const statusBar = document.createElement('div');
    statusBar.id = 'nn-status-bar';
    const container = document.querySelector('.container');
    container.insertBefore(statusBar, document.getElementById('game-board'));

    const setStatus = msg => { statusBar.textContent = msg; };

    // ── Add tooltip support for heat map cells ───────────────────────────────
    const tooltip = document.createElement('div');
    tooltip.id = 'nn-heat-tooltip';
    document.body.appendChild(tooltip);

    document.getElementById('game-board').addEventListener('mouseover', e => {
        const cell = e.target.closest('.cell');
        if (!cell) return;
        const title = cell.getAttribute('data-heat-title');
        if (!title) { tooltip.style.display = 'none'; return; }
        tooltip.textContent = title;
        tooltip.style.display = 'block';
    });
    document.getElementById('game-board').addEventListener('mousemove', e => {
        tooltip.style.left = (e.clientX + 14) + 'px';
        tooltip.style.top  = (e.clientY - 28) + 'px';
    });
    document.getElementById('game-board').addEventListener('mouseleave', () => {
        tooltip.style.display = 'none';
    });

    // Helper: sync button labels to current solver state
    const syncUI = () => {
        const hasTrained = window.nnSolver.trained;
        nnSolveBtn.disabled    = !hasTrained;
        heatMapBtn.disabled    = !hasTrained;
        resetModelBtn.disabled = !hasTrained;
        trainBtn.textContent   = hasTrained ? '🧠 Fine-tune NN' : '🧠 Train NN';
    };

    // ── MutationObserver: refresh heat map when board changes ────────────────
    let heatDebounce = null;
    const boardObserver = new MutationObserver(() => {
        if (!window.nnSolver.heatMapActive) return;
        clearTimeout(heatDebounce);
        heatDebounce = setTimeout(() => window.nnSolver.updateHeatMap(), 80);
    });
    boardObserver.observe(document.getElementById('game-board'), {
        subtree: true, attributes: true, attributeFilter: ['class'], childList: true
    });

    // ── Auto-load saved model on startup ────────────────────────────────────
    setStatus(`Checking browser storage for a saved model … (${backendInfo})`);
    const loaded = await window.nnSolver.loadModel(setStatus);
    syncUI();
    if (!loaded) setStatus(`TF.js ready — ${backendInfo}`);

    // ── Train / Fine-tune button ─────────────────────────────────────────────
    trainBtn.addEventListener('click', async () => {
        trainBtn.disabled      = true;
        nnSolveBtn.disabled    = true;
        heatMapBtn.disabled    = true;
        resetModelBtn.disabled = true;

        try {
            await window.nnSolver.train(2000, setStatus);
        } catch (err) {
            setStatus(`⚠ Training error: ${err.message}`);
            console.error(err);
        } finally {
            syncUI();
            trainBtn.disabled = false;
            // Refresh heat map if it was already active
            if (window.nnSolver.heatMapActive) window.nnSolver.updateHeatMap();
        }
    });

    // ── NN Solve / Stop button ───────────────────────────────────────────────
    nnSolveBtn.addEventListener('click', () => {
        const solver = window.nnSolver;
        if (solver.solving) {
            solver.solving = false;
            nnSolveBtn.textContent = '🤖 NN Solve';
            setStatus('Solver paused.');
            return;
        }
        nnSolveBtn.textContent = '⏹ Stop NN';
        setStatus('Neural network is playing …');
        solver.solve(window.game).then(() => {
            nnSolveBtn.textContent = '🤖 NN Solve';
            if (!window.game.isGameOver())
                setStatus('Solver finished (no more confident moves).');
        });
    });

    // ── Heat Map toggle button ───────────────────────────────────────────────
    heatMapBtn.addEventListener('click', () => {
        const active = window.nnSolver.toggleHeatMap();
        heatMapBtn.textContent = active ? '🌡 Hide Map' : '🌡 Heat Map';
        heatMapBtn.classList.toggle('nn-btn-active', active);
        if (active) setStatus('Heat map active — green = safe, red = mine, yellow = uncertain');
        else        setStatus('Heat map hidden.');
    });

    // ── Reset Model button ───────────────────────────────────────────────────
    resetModelBtn.addEventListener('click', async () => {
        if (!confirm('Delete the saved model and start fresh?')) return;
        await window.nnSolver.deleteModel();
        window.nnSolver.clearHeatMap();
        heatMapBtn.textContent = '🌡 Heat Map';
        heatMapBtn.classList.remove('nn-btn-active');
        syncUI();
        setStatus('Model cleared.  Click "🧠 Train NN" to train a new one.');
    });
});

