class BezierSineFitter {
    constructor() {
        this.canvas = document.getElementById('canvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Display precision constants
        this.PRECISION_AREA = 6;
        this.PRECISION_PARAMS = 6;
        
        // Canvas dimensions
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        this.padding = 40;
        
        // Drawing area
        this.plotWidth = this.width - 2 * this.padding;
        this.plotHeight = this.height - 2 * this.padding;
        
        // Parameters (normalized 0-1 for x, 0-2 for y)
        this.controlX = 0.5;
        this.controlY = 1.0;
        
        this.setupEventListeners();
        this.draw();
    }
    
    setupEventListeners() {
        const controlXSlider = document.getElementById('controlX');
        const controlYSlider = document.getElementById('controlY');
        
        controlXSlider.addEventListener('input', (e) => {
            this.controlX = parseFloat(e.target.value);
            document.getElementById('xValue').textContent = this.controlX.toFixed(this.PRECISION_PARAMS);
            document.getElementById('currentX').textContent = this.controlX.toFixed(this.PRECISION_PARAMS);
            this.draw();
        });
        
        controlYSlider.addEventListener('input', (e) => {
            this.controlY = parseFloat(e.target.value);
            document.getElementById('yValue').textContent = this.controlY.toFixed(this.PRECISION_PARAMS);
            document.getElementById('currentY').textContent = this.controlY.toFixed(this.PRECISION_PARAMS);
            this.draw();
        });
        
        document.getElementById('optimizeBtn').addEventListener('click', () => {
            this.optimize();
        });
        
        document.getElementById('resetBtn').addEventListener('click', () => {
            this.reset();
        });
    }
    
    // Convert math coordinates to canvas coordinates
    mathToCanvas(x, y) {
        const canvasX = this.padding + (x / (2 * Math.PI)) * this.plotWidth;
        const canvasY = this.padding + this.plotHeight / 2 - y * (this.plotHeight / 3);
        return { x: canvasX, y: canvasY };
    }
    
    // Cubic bezier function
    cubicBezier(t, p0, p1, p2, p3) {
        const t2 = t * t;
        const t3 = t2 * t;
        const mt = 1 - t;
        const mt2 = mt * mt;
        const mt3 = mt2 * mt;
        
        return {
            x: mt3 * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t3 * p3.x,
            y: mt3 * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t3 * p3.y
        };
    }
    
    // Get bezier Y value at specific X
    getBezierY(x, isSecondHalf) {
        const samples = 100;
        let closestT = 0;
        let closestDist = Infinity;
        
        // Define control points based on which half
        let p0, p1, p2, p3;
        
        if (!isSecondHalf) {
            // First half (0 to π)
            p0 = { x: 0, y: 0 };
            p1 = { x: this.controlX * Math.PI, y: this.controlY };
            p2 = { x: Math.PI - this.controlX * Math.PI, y: this.controlY };
            p3 = { x: Math.PI, y: 0 };
        } else {
            // Second half (π to 2π)
            p0 = { x: Math.PI, y: 0 };
            p1 = { x: Math.PI + this.controlX * Math.PI, y: -this.controlY };
            p2 = { x: 2 * Math.PI - this.controlX * Math.PI, y: -this.controlY };
            p3 = { x: 2 * Math.PI, y: 0 };
        }
        
        // Find t that gives closest x
        for (let i = 0; i <= samples; i++) {
            const t = i / samples;
            const point = this.cubicBezier(t, p0, p1, p2, p3);
            const dist = Math.abs(point.x - x);
            
            if (dist < closestDist) {
                closestDist = dist;
                closestT = t;
            }
        }
        
        return this.cubicBezier(closestT, p0, p1, p2, p3).y;
    }
    
    // Calculate area difference between sine and bezier
    calculateAreaDifference() {
        const samples = 1000;
        let totalArea = 0;
        
        for (let i = 0; i < samples; i++) {
            const x1 = (i / samples) * 2 * Math.PI;
            const x2 = ((i + 1) / samples) * 2 * Math.PI;
            
            const sineY1 = Math.sin(x1);
            const sineY2 = Math.sin(x2);
            
            const isSecondHalf1 = x1 >= Math.PI;
            const isSecondHalf2 = x2 >= Math.PI;
            
            const bezierY1 = this.getBezierY(x1, isSecondHalf1);
            const bezierY2 = this.getBezierY(x2, isSecondHalf2);
            
            // Trapezoidal rule
            const dx = x2 - x1;
            const avgDiff = (Math.abs(sineY1 - bezierY1) + Math.abs(sineY2 - bezierY2)) / 2;
            totalArea += avgDiff * dx;
        }
        
        return totalArea;
    }
    
    draw() {
        const ctx = this.ctx;
        
        // Clear canvas
        ctx.clearRect(0, 0, this.width, this.height);
        
        // Draw grid
        this.drawGrid();
        
        // Draw filled area between curves
        this.drawAreaDifference();
        
        // Draw sine curve
        this.drawSine();
        
        // Draw bezier curves
        this.drawBezier();
        
        // Draw control points
        this.drawControlPoints();
        
        // Update area difference display
        const area = this.calculateAreaDifference();
        document.getElementById('areaDiff').textContent = area.toFixed(this.PRECISION_AREA);
    }
    
    drawGrid() {
        const ctx = this.ctx;
        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        
        // Vertical lines
        for (let i = 0; i <= 4; i++) {
            const x = (i / 4) * 2 * Math.PI;
            const pos = this.mathToCanvas(x, 0);
            
            ctx.beginPath();
            ctx.moveTo(pos.x, this.padding);
            ctx.lineTo(pos.x, this.height - this.padding);
            ctx.stroke();
            
            // Labels
            ctx.fillStyle = '#666';
            ctx.font = '12px monospace';
            ctx.textAlign = 'center';
            const label = i === 0 ? '0' : i === 2 ? 'π' : i === 4 ? '2π' : `${i}π/2`;
            ctx.fillText(label, pos.x, this.height - this.padding + 20);
        }
        
        // Horizontal lines
        for (let i = -1; i <= 1; i++) {
            const pos = this.mathToCanvas(0, i);
            
            ctx.beginPath();
            ctx.moveTo(this.padding, pos.y);
            ctx.lineTo(this.width - this.padding, pos.y);
            ctx.stroke();
            
            // Labels
            ctx.fillStyle = '#666';
            ctx.font = '12px monospace';
            ctx.textAlign = 'right';
            ctx.fillText(i.toString(), this.padding - 10, pos.y + 4);
        }
        
        // Axes
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        const origin = this.mathToCanvas(0, 0);
        
        // X axis
        ctx.beginPath();
        ctx.moveTo(this.padding, origin.y);
        ctx.lineTo(this.width - this.padding, origin.y);
        ctx.stroke();
        
        // Y axis
        ctx.beginPath();
        ctx.moveTo(this.padding, this.padding);
        ctx.lineTo(this.padding, this.height - this.padding);
        ctx.stroke();
    }
    
    drawAreaDifference() {
        const ctx = this.ctx;
        const samples = 200;
        
        ctx.fillStyle = 'rgba(255, 100, 100, 0.2)';
        
        for (let i = 0; i < samples; i++) {
            const x1 = (i / samples) * 2 * Math.PI;
            const x2 = ((i + 1) / samples) * 2 * Math.PI;
            
            const sineY1 = Math.sin(x1);
            const sineY2 = Math.sin(x2);
            
            const isSecondHalf1 = x1 >= Math.PI;
            const isSecondHalf2 = x2 >= Math.PI;
            
            const bezierY1 = this.getBezierY(x1, isSecondHalf1);
            const bezierY2 = this.getBezierY(x2, isSecondHalf2);
            
            const pos1Sine = this.mathToCanvas(x1, sineY1);
            const pos2Sine = this.mathToCanvas(x2, sineY2);
            const pos1Bezier = this.mathToCanvas(x1, bezierY1);
            const pos2Bezier = this.mathToCanvas(x2, bezierY2);
            
            ctx.beginPath();
            ctx.moveTo(pos1Sine.x, pos1Sine.y);
            ctx.lineTo(pos2Sine.x, pos2Sine.y);
            ctx.lineTo(pos2Bezier.x, pos2Bezier.y);
            ctx.lineTo(pos1Bezier.x, pos1Bezier.y);
            ctx.closePath();
            ctx.fill();
        }
    }
    
    drawSine() {
        const ctx = this.ctx;
        const samples = 200;
        
        ctx.strokeStyle = '#2196F3';
        ctx.lineWidth = 3;
        ctx.beginPath();
        
        for (let i = 0; i <= samples; i++) {
            const x = (i / samples) * 2 * Math.PI;
            const y = Math.sin(x);
            const pos = this.mathToCanvas(x, y);
            
            if (i === 0) {
                ctx.moveTo(pos.x, pos.y);
            } else {
                ctx.lineTo(pos.x, pos.y);
            }
        }
        
        ctx.stroke();
    }
    
    drawBezier() {
        const ctx = this.ctx;
        const samples = 100;
        
        ctx.strokeStyle = '#4CAF50';
        ctx.lineWidth = 3;
        
        // First half (0 to π)
        const p0_1 = { x: 0, y: 0 };
        const p1_1 = { x: this.controlX * Math.PI, y: this.controlY };
        const p2_1 = { x: Math.PI - this.controlX * Math.PI, y: this.controlY };
        const p3_1 = { x: Math.PI, y: 0 };
        
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
            const t = i / samples;
            const point = this.cubicBezier(t, p0_1, p1_1, p2_1, p3_1);
            const pos = this.mathToCanvas(point.x, point.y);
            
            if (i === 0) {
                ctx.moveTo(pos.x, pos.y);
            } else {
                ctx.lineTo(pos.x, pos.y);
            }
        }
        ctx.stroke();
        
        // Second half (π to 2π)
        const p0_2 = { x: Math.PI, y: 0 };
        const p1_2 = { x: Math.PI + this.controlX * Math.PI, y: -this.controlY };
        const p2_2 = { x: 2 * Math.PI - this.controlX * Math.PI, y: -this.controlY };
        const p3_2 = { x: 2 * Math.PI, y: 0 };
        
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
            const t = i / samples;
            const point = this.cubicBezier(t, p0_2, p1_2, p2_2, p3_2);
            const pos = this.mathToCanvas(point.x, point.y);
            
            if (i === 0) {
                ctx.moveTo(pos.x, pos.y);
            } else {
                ctx.lineTo(pos.x, pos.y);
            }
        }
        ctx.stroke();
    }
    
    drawControlPoints() {
        const ctx = this.ctx;
        
        // First bezier control points
        const cp1_1 = this.mathToCanvas(this.controlX * Math.PI, this.controlY);
        const cp2_1 = this.mathToCanvas(Math.PI - this.controlX * Math.PI, this.controlY);
        
        // Second bezier control points
        const cp1_2 = this.mathToCanvas(Math.PI + this.controlX * Math.PI, -this.controlY);
        const cp2_2 = this.mathToCanvas(2 * Math.PI - this.controlX * Math.PI, -this.controlY);
        
        // Draw control point lines
        ctx.strokeStyle = 'rgba(76, 175, 80, 0.3)';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        
        // First half
        const start1 = this.mathToCanvas(0, 0);
        const end1 = this.mathToCanvas(Math.PI, 0);
        
        ctx.beginPath();
        ctx.moveTo(start1.x, start1.y);
        ctx.lineTo(cp1_1.x, cp1_1.y);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(end1.x, end1.y);
        ctx.lineTo(cp2_1.x, cp2_1.y);
        ctx.stroke();
        
        // Second half
        const start2 = this.mathToCanvas(Math.PI, 0);
        const end2 = this.mathToCanvas(2 * Math.PI, 0);
        
        ctx.beginPath();
        ctx.moveTo(start2.x, start2.y);
        ctx.lineTo(cp1_2.x, cp1_2.y);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(end2.x, end2.y);
        ctx.lineTo(cp2_2.x, cp2_2.y);
        ctx.stroke();
        
        ctx.setLineDash([]);
        
        // Draw control points
        ctx.fillStyle = '#4CAF50';
        
        [cp1_1, cp2_1, cp1_2, cp2_2].forEach(cp => {
            ctx.beginPath();
            ctx.arc(cp.x, cp.y, 6, 0, 2 * Math.PI);
            ctx.fill();
            
            ctx.strokeStyle = 'white';
            ctx.lineWidth = 2;
            ctx.stroke();
        });
    }
    
    optimize() {
        // Simple grid search optimization with visualization
        let bestX = this.controlX;
        let bestY = this.controlY;
        let bestArea = this.calculateAreaDifference();
        
        const stepSize = 0.000001;
        
        // Generate all combinations to test
        const combinations = [];
        // best values: 0.407064, 1.333689
        for (let x = 0.40706; x <= 0.40708; x += stepSize) {
            for (let y = 1.33368; y <= 1.33370; y += stepSize) {
                combinations.push({ x, y });
            }
        }
        
        let currentIndex = 0;
        
        // Process one iteration at a time
        const processIteration = () => {
            if (currentIndex >= combinations.length) {
                // Optimization complete - set best values
                this.controlX = bestX;
                this.controlY = bestY;
                
                // Update UI
                document.getElementById('controlX').value = bestX;
                document.getElementById('controlY').value = bestY;
                document.getElementById('xValue').textContent = bestX.toFixed(this.PRECISION_PARAMS);
                document.getElementById('yValue').textContent = bestY.toFixed(this.PRECISION_PARAMS);
                document.getElementById('currentX').textContent = bestX.toFixed(this.PRECISION_PARAMS);
                document.getElementById('currentY').textContent = bestY.toFixed(this.PRECISION_PARAMS);
                
                this.draw();
                return;
            }
            
            // Test current combination
            const combo = combinations[currentIndex];
            this.controlX = combo.x;
            this.controlY = combo.y;
            
            const area = this.calculateAreaDifference();
            
            if (area < bestArea) {
                bestArea = area;
                bestX = combo.x;
                bestY = combo.y;
            }
            
            // Update UI to show current values
            document.getElementById('currentX').textContent = combo.x.toFixed(this.PRECISION_PARAMS);
            document.getElementById('currentY').textContent = combo.y.toFixed(this.PRECISION_PARAMS);
            
            // Redraw with current parameters
            this.draw();
            
            currentIndex++;
            
            // Continue to next iteration
            requestAnimationFrame(processIteration);
        };
        
        // Start the visualization
        processIteration();
    }
    
    reset() {
        this.controlX = 0.5;
        this.controlY = 1.0;
        
        document.getElementById('controlX').value = 0.5;
        document.getElementById('controlY').value = 1.0;
        document.getElementById('xValue').textContent = '0.50';
        document.getElementById('yValue').textContent = '1.00';
        document.getElementById('currentX').textContent = '0.50';
        document.getElementById('currentY').textContent = '1.00';
        
        this.draw();
    }
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    new BezierSineFitter();
});
