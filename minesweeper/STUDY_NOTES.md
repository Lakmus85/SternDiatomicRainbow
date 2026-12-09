# Minesweeper Neural Network Solver — Study Notes

> **Project**: A browser-based Minesweeper that trains a neural network
> **Stack**: Vanilla JS + TensorFlow.js (WebGL/WebGPU backend)
> **Date**: May 2026

---

## Part 1 — The Problem as a Constraint Satisfaction Problem (CSP)

### 1.1 What is Minesweeper, formally?

A Minesweeper board is a grid of `rows × cols` cells. Each cell is one of:

| Symbol | Meaning |
|--------|---------|
| `H`    | Hidden (unknown) |
| `F`    | Flagged (player believes mine) |
| `0–8`  | Revealed: number of mines in the 8 neighbours |
| `-1`   | Mine (hidden in `board[][]`, never shown directly) |

The **information available to the solver** at any moment is the *visible board* — only `H`, `F`, and the revealed numbers. The mine positions are unknown.

The goal: determine for each `H` cell whether it is **safe** (reveal it), **a mine** (flag it), or **ambiguous** (not enough local information).

This is a **binary constraint satisfaction problem**: each hidden cell is a boolean variable xᵢ ∈ {0=safe, 1=mine}.

---

### 1.2 Single-Constraint Logic (the simplest CSP rule)

For every revealed numbered cell `n` at position `(r, c)`:

```
Let H = set of hidden neighbours
Let F = set of flagged neighbours
Let rem = n - |F|          (remaining unflagged mines)
```

Two deterministic conclusions follow immediately:

| Condition | Conclusion |
|-----------|-----------|
| `rem = |H|` | **Every H cell is a mine** → flag all |
| `rem = 0`   | **Every H cell is safe** → reveal all |

This is O(1) per revealed cell and covers the majority of moves in easy/medium boards.

---

### 1.3 Multi-Constraint Logic — Set Algebra (Subset Subtraction)

Single-constraint logic misses many deducible cases. The advanced solver uses **constraint subtraction**, a form of interval arithmetic over sets.

**Representation**: Each constraint is a pair `(S, m)` where:
- `S` = set of hidden cell identifiers (e.g. `"3,4"`)
- `m` = exact count of mines in `S`

Generated from the board: for each revealed number `n` at `(r,c)`:

```
S = { (r',c') | (r',c') is a hidden neighbour of (r,c) }
m = n - count_of_flagged_neighbours
```

**The key rule (subset subtraction)**:

```
If A = (Sₐ, mₐ)  and  B = (S_b, m_b)  and  Sₐ ⊂ S_b  (A is a strict subset of B)

Then:  (S_b \ Sₐ, m_b - mₐ)  is a valid new constraint
```

**Example**:
```
A = ({x₁, x₂},        2)     →  both x₁,x₂ are mines
B = ({x₁, x₂, x₃},   2)     →  exactly 2 of the three are mines

Since A ⊂ B:
B - A = ({x₃}, 2-2) = ({x₃}, 0)  →  x₃ is SAFE
```

This is analogous to Gaussian elimination but over set membership rather than real numbers. It is applied **iteratively** (up to 5 rounds) because each derived constraint can unlock further deductions.

**Complexity**: O(n²) per round where n = number of constraints. In practice n is small (bounded by the number of revealed cells touching hidden cells).

---

### 1.4 Why CSP alone is not enough

Even with full subset subtraction, many boards reach states where:
- No constraint covers a particular hidden cell
- Two constraints overlap but neither is a strict subset of the other
- The remaining mines could be distributed in multiple valid ways

These are **genuinely ambiguous** positions. Human experts use probabilistic reasoning and pattern recognition here. This is where the neural network takes over.

---

## Part 2 — Feature Engineering: The Sliding Window

### 2.1 Motivation

A neural network needs a fixed-size numeric input. The board is variable-size and the "interesting" context for any cell is local (the cells around it). We use a **centred sliding window**.

### 2.2 Window Construction

For a target cell `(row, col)`, extract a `W × W` grid centred on it (W=7 in the final version, previously 5):

```
for r in [row-3 .. row+3]:
  for c in [col-3 .. col+3]:
    if out of bounds → encode as -2
    else → encode the cell value
```

This produces a **flat vector of W² = 49 floats** (or 25 for the original 5×5 window).

### 2.3 Cell Encoding

Raw cell states are mapped to a single float in [0,1]:

| Raw value | Meaning | Normalised = (raw+2)/11 |
|-----------|---------|------------------------|
| -2        | Out-of-bounds padding | 0.000 |
| -1        | Hidden (`H`) | 0.091 |
| 0         | Revealed, 0 neighbours | 0.182 |
| 1         | Revealed, 1 neighbour  | 0.273 |
| ...       | ...     | ... |
| 8         | Revealed, 8 neighbours | 0.909 |
| 9         | Flagged (`F`) | 1.000 |

**Why this specific mapping?** The formula `(x + 2) / 11` linearly maps the domain `[-2, 9]` to `[0, 1]`. Equal spacing preserves ordinal relationships: more mines nearby = higher value. Zero-centering around "hidden" lets the network distinguish hidden from revealed-zero, which look identical in simpler encodings.

**Why not one-hot encoding?** One-hot would give 12×49 = 588 inputs. The ordinal relationship between cell values (1 mine < 2 mines < ...) is meaningful and a linear encoding communicates it efficiently. The network learns this ordering faster than from a one-hot encoding.

### 2.4 Why 7×7 vs 5×5?

The window size determines **how much context** the network sees. A 5×5 window (radius 2) sees 2 cells away from the target. Some Minesweeper patterns require seeing 3 cells away to resolve (e.g. a "1-2-1" pattern near a wall). Expanding to 7×7 (radius 3) doubles the context area and allows the network to learn more complex spatial patterns.

The trade-off: 49 vs 25 inputs = larger model needed, more training time, more memory.

---

## Part 3 — Supervised Learning Setup

### 3.1 Label Space (Output Classes)

The network is trained as a **5-class classifier**:

| Class | Name | When assigned |
|-------|------|---------------|
| 0 | DO_NOTHING | Cell is flagged, or revealed with no actionable meaning |
| 1 | REVEAL | CSP proves this hidden cell is safe |
| 2 | FLAG | CSP proves this hidden cell is a mine |
| 3 | CHORD | Revealed number with flag_count == cell_value AND hidden neighbours exist |
| 4 | AMBIGUOUS | Hidden cell that CSP cannot resolve |

### 3.2 Training Data Generation (Self-Play)

There is **no human-labelled dataset**. Training data is generated by running a deterministic CSP solver on randomly generated boards:

```
for each game:
  1. Create a random board (HeadlessGame)
  2. Make first click at centre (guaranteed safe by mine placement rule)
  3. Repeat until game over:
     a. Snapshot the current visible board
     b. Label every actionable cell using CSP (_labelAdv)
     c. Add (window, label) pairs to training set
     d. Execute the best deterministic move (_detMove)
     e. If no deterministic move exists, make a random guess
```

This is a form of **imitation learning** — the network is trained to imitate a known-correct algorithm (CSP), and learns to *approximate* it from local visual patterns alone.

The key insight: the CSP solver is the "teacher" (oracle), and the neural network is the "student" that must generalise to cases where the oracle doesn't know the answer (class 4: AMBIGUOUS).

### 3.3 Class Imbalance and Downsampling

In any Minesweeper game, most cells are either `DO_NOTHING` (already revealed) or `AMBIGUOUS`. Left uncorrected, the network would learn to always predict class 0 or 4 and achieve high accuracy while being useless.

Downsampling rates applied during data collection:

| Class | Keep rate | Reason |
|-------|----------|--------|
| 0 DO_NOTHING | 8% | Massively over-represented |
| 1 REVEAL | 100% | Critical: keep all |
| 2 FLAG | 100% | Critical: keep all |
| 3 CHORD | 100% | Relatively rare |
| 4 AMBIGUOUS | 20% | Over-represented |

Additionally, a **balance cap** of `maxPerClass` samples is applied per training chunk, so no class dominates the mini-batch.

---

## Part 4 — Neural Network Architecture

### 4.1 Why a Fully Connected (Dense) Network?

The input is a 49-element flat vector — not an image. A CNN would be appropriate if the spatial arrangement *itself* mattered to the computation (e.g. translation invariance). Here, the window is already centred on the target cell, so spatial position within the window *does* matter (top-left corner is different from centre), but there's no translational symmetry to exploit. A dense MLP works well and is simpler to reason about.

### 4.2 Layer-by-Layer Architecture

```
Input: 49 floats (7×7 window, flattened)

Dense(512, ReLU) + L2 regularization
BatchNormalization
Dropout(0.30)

Dense(256, ReLU) + L2 regularization
BatchNormalization
Dropout(0.25)

Dense(128, ReLU) + L2 regularization
BatchNormalization
Dropout(0.20)

Dense(64, ReLU)

Dense(5, Softmax)   ← output: probability distribution over 5 classes
```

**Parameter count** (approximate):
- Layer 1: 49×512 + 512 = 25,600
- Layer 2: 512×256 + 256 = 131,328
- Layer 3: 256×128 + 128 = 32,896
- Layer 4: 128×64 + 64 = 8,256
- Layer 5: 64×5 + 5 = 325
- **Total ≈ ~200,000 trainable parameters**

### 4.3 Activation Functions

**ReLU (Rectified Linear Unit)**:
```
ReLU(x) = max(0, x)
```
- Zero gradient for x < 0 (dead neurons possible, but manageable)
- No saturation for x > 0 → gradients flow well
- Computationally trivial
- Empirically outperforms sigmoid/tanh for hidden layers in modern networks

**Softmax** (output layer):
```
Softmax(zᵢ) = exp(zᵢ) / Σⱼ exp(zⱼ)
```
- Converts raw scores (logits) into a probability distribution
- All outputs sum to 1.0
- Amplifies differences: the highest logit gets a disproportionately high probability
- Mathematically equivalent to normalised exponential

### 4.4 Batch Normalization

After each dense layer, batch normalization standardises the activations:

```
μ_B = mean of batch activations
σ²_B = variance of batch activations
x̂ = (x - μ_B) / √(σ²_B + ε)
y = γ·x̂ + β        (γ, β are learned parameters)
```

**Why?** Without it, the distribution of inputs to each layer shifts during training ("internal covariate shift"), requiring smaller learning rates and careful initialization. BN:
- Allows higher learning rates
- Acts as a regularizer (reduces need for dropout somewhat)
- Makes training faster and more stable

### 4.5 Dropout

During training, each neuron is randomly set to 0 with probability `p` (0.3, 0.25, 0.2 in successive layers):

- Forces the network to not rely on any single neuron
- Each training step uses a different sub-network
- At inference time, all neurons are active but activations are scaled by `(1-p)`
- Dramatically reduces overfitting

Dropout rates decrease with depth: early layers learn more generic features and need more regularization; later layers learn class-specific patterns.

### 4.6 L2 Regularization (Weight Decay)

Added to the loss of each Dense layer:

```
L_total = L_crossentropy + λ · Σᵢ wᵢ²
```

With λ = 0.0005. This penalises large weights, keeping them small and smooth. Combined with dropout, it prevents the network from memorising specific board positions rather than learning general patterns.

### 4.7 Glorot (Xavier) Initialization

Weights in the first layer are initialised using:
```
W ~ Uniform(-√(6/(nᵢₙ + nₒᵤₜ)), +√(6/(nᵢₙ + nₒᵤₜ)))
```

This ensures the variance of activations and gradients is roughly preserved across layers at the start of training, preventing vanishing or exploding gradients.

---

## Part 5 — Training: Loss, Optimizer, and How Learning Works

### 5.1 Categorical Cross-Entropy Loss

For a single sample with true label class `k` and predicted probabilities `p`:

```
L = -log(p_k)
```

For a batch:
```
L = -(1/N) · Σᵢ Σⱼ y_{ij} · log(p_{ij})
```

where `y_{ij}` is the one-hot encoded true label (1 for the correct class, 0 otherwise).

**Key properties**:
- When the correct class has probability 1.0 → L = -log(1) = 0
- When the correct class has probability 0.01 → L = -log(0.01) ≈ 4.6
- The loss increases steeply as confidence in the wrong prediction grows
- This gradient signal is strong even when the network is very wrong

### 5.2 One-Hot Encoding of Labels

Labels (integers 0–4) are converted to one-hot vectors before computing loss:
```
label=2  →  [0, 0, 1, 0, 0]
```

This is required because cross-entropy expects a probability distribution as the target.

### 5.3 The Adam Optimizer

Adam (Adaptive Moment Estimation) maintains per-parameter learning rates:

```
m_t = β₁·m_{t-1} + (1-β₁)·g_t          (1st moment: exponential moving average of gradients)
v_t = β₂·v_{t-1} + (1-β₂)·g_t²         (2nd moment: exponential moving average of squared gradients)

m̂_t = m_t / (1 - β₁ᵗ)                  (bias correction)
v̂_t = v_t / (1 - β₂ᵗ)                  (bias correction)

w_t = w_{t-1} - α · m̂_t / (√v̂_t + ε)
```

Standard values: β₁=0.9, β₂=0.999, ε=1e-8, **learning rate α=0.0005** (used here).

**Why Adam over plain SGD?**
- Adapts learning rate per parameter
- Parameters with consistently large gradients get smaller updates (prevents overshooting)
- Parameters with small gradients get relatively larger updates (prevents slow learning)
- The bias correction terms are important early in training when m and v are small

**Why lr=0.0005?** Lower than the default (0.001). This project uses fine-tuning (training continues on an already-trained model), where a lower learning rate prevents catastrophic forgetting — overwriting previously learned weights too aggressively.

### 5.4 Class Weights

During training, classes are given different importance:
```javascript
{ 0: 1.0, 1: 4.0, 2: 4.0, 3: 2.0, 4: 0.5 }
```

The loss for each sample is multiplied by its class weight before backpropagation. REVEAL and FLAG are 4× more important than DO_NOTHING. This counteracts any remaining imbalance after downsampling and ensures the network prioritises learning the critical decisions.

### 5.5 Mini-Batch Gradient Descent

Rather than computing the gradient over the entire dataset (too slow) or single samples (too noisy), training uses mini-batches of 64 samples:

1. Forward pass: compute predictions for 64 samples → compute loss
2. Backward pass (backpropagation): compute ∂L/∂w for every weight
3. Adam update: adjust each weight
4. Repeat with next batch

**Validation split of 10%**: 10% of each chunk's data is held out and never used for gradient updates. The validation loss/accuracy is reported to detect overfitting (training acc >> validation acc = overfit).

### 5.6 Streaming / Chunked Training

The full training loop processes `numGames` games in chunks of 20:

```
for chunk in [0..N by 20]:
  1. Simulate 20 games → collect (window, label) pairs
  2. Balance the data (cap each class at 3000)
  3. Convert to tensors: xs = Float32 tensor [n, 49], ys = one-hot [n, 5]
  4. model.fit(xs, ys, epochs=3)
  5. xs.dispose() + ys.dispose()   ← free GPU memory
  6. Report acc / val_acc
```

This prevents **out-of-memory (OOM)** crashes by ensuring tensors from one chunk are freed before the next is allocated. Without this, all data accumulates in GPU memory until the tab crashes (~700MB threshold observed in Chrome).

---

## Part 6 — Inference: From Probabilities to Actions

### 6.1 Batch Prediction

For every actionable cell on the board:
1. Extract its 7×7 window → 49 floats
2. Stack all windows into a 2D tensor: shape `[n_cells, 49]`
3. Single forward pass through the model → shape `[n_cells, 5]`
4. For each cell: `action = argmax(probs)`, `confidence = max(probs)`

Batching all cells together is critical for performance — a single GPU kernel handles all cells simultaneously.

### 6.2 The Hybrid CSP + NN Decision Pipeline

The final move selection is a **two-layer system**:

**Layer 1 (deterministic)**: CSP solver runs on the current board. Any cell it resolves with certainty is acted on immediately, bypassing the NN entirely. The NN is only consulted for cells the CSP cannot resolve.

**Layer 2 (probabilistic)**: For ambiguous cells, the NN's prediction is used, but with the following safety checks:

```
if action=REVEAL but CSP says FLAG → override to FLAG (CSP wins)
if action=FLAG but CSP says REVEAL → override to REVEAL (CSP wins)
if action=REVEAL but CSP says AMBIGUOUS AND confidence < 0.85 → queue as guess
```

**Confidence thresholds**:
- `CONF_THRESHOLD = 0.65`: Below this, any prediction is treated as AMBIGUOUS regardless of the predicted class
- `CONF_THRESHOLD_HIGH = 0.85`: REVEAL predictions must clear this bar to be treated as certain (extra conservative for the most dangerous action)

### 6.3 Guessing Strategy

When no certain move exists, the cell with the **highest REVEAL probability** (class 1 score) is chosen. This is not the same as the highest confidence — a cell might have high confidence in AMBIGUOUS (class 4). We specifically want the cell the network thinks is *most likely to be safe*.

---

## Part 7 — Why This Approach Works (and its Limits)

### 7.1 The Learning Signal is Perfect

Because training labels come from a CSP oracle (not noisy human data), the labels for REVEAL and FLAG are **provably correct**. The network learns from mathematically certain ground truth. The only "noise" comes from the AMBIGUOUS class, where the correct answer is genuinely unknowable from local context alone.

### 7.2 Generalisation Across Difficulties

Training uses a mix of all three standard difficulty levels (9×9/10, 16×16/40, 16×30/99). This forces the network to learn patterns that work regardless of mine density. A network trained only on easy boards would overfit to low-density patterns.

### 7.3 Fundamental Limit: Global Uncertainty

The network sees only a 7×7 local window. Some Minesweeper deductions require **global reasoning** — e.g. "there are 3 mines left and only 3 hidden cells anywhere on the board, so all 3 are mines." This global constraint is invisible to a local window. This is the primary reason the network still guesses incorrectly in late-game positions.

### 7.4 Possible Improvements (not implemented)

- **Global mine count as additional input**: Append `remaining_mines / total_cells` to the input vector
- **Probability propagation**: Run the CSP probabilistically (compute probability of mine for ambiguous cells given all constraints)
- **Attention/transformer architecture**: Self-attention over all revealed cells could capture non-local dependencies
- **Reinforcement learning**: Train to maximise win rate rather than imitating CSP labels

---

*End of Part 1–7. The document covers: CSP formulation, set algebra for constraint subtraction, feature engineering, supervised learning setup, neural network architecture, training mathematics (loss, optimizer, regularization), and inference.*

