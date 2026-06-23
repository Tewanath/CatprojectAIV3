function validatePath(grid) {
    const height = grid.length;
    const width = grid[0].length;
    let startX = -1, startY = -1;
    let homeCount = 0;
    
    // Find start and count homes
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (grid[y][x] === 6) { // 6 = Start Mochi
                startX = x;
                startY = y;
            } else if (grid[y][x] === 5) {
                homeCount++;
            }
        }
    }
    
    if (startX === -1 || startY === -1) return { valid: false, error: "Must have exactly 1 Mochi Start point! (🤖)" };
    if (homeCount !== 1) return { valid: false, error: "Must have exactly 1 Home tile! (🏠)" };
    
    // BFS
    let queue = [{x: startX, y: startY}];
    let visited = new Set();
    visited.add(`${startX},${startY}`);
    
    while(queue.length > 0) {
        let curr = queue.shift();
        if (grid[curr.y][curr.x] === 5) return { valid: true };
        
        let dirs = [[0,-1],[1,0],[0,1],[-1,0]];
        for(let d of dirs) {
            let nx = curr.x + d[0];
            let ny = curr.y + d[1];
            
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                let val = grid[ny][nx];
                if (val !== 1 && !visited.has(`${nx},${ny}`)) { // Not a wall
                    visited.add(`${nx},${ny}`);
                    queue.push({x: nx, y: ny});
                }
            }
        }
    }
    return { valid: false, error: "Home is completely blocked! Impossible to reach." };
}

class RLEnvironment {
    constructor(width, height, customGrid = null) {
        this.width = width;
        this.height = height;
        this.startX = 0;
        this.startY = 0;
        
        // 0: empty, 1: wall, 2: trap, 3: cheese, 4: milktea, 5: home, 6: start
        if (customGrid) {
            this.grid = JSON.parse(JSON.stringify(customGrid)); // Deep copy
        } else {
            // Default Map
            this.grid = Array(height).fill().map(() => Array(width).fill(0));
            this.grid[0][0] = 6; // Start
            this.grid[9][9] = 5; // Home
            
            // Walls
            this.grid[2][2] = 1; this.grid[3][2] = 1; this.grid[4][2] = 1;
            this.grid[5][2] = 1; this.grid[6][2] = 1;
            this.grid[6][3] = 1; this.grid[6][4] = 1; this.grid[6][5] = 1;
            
            // Traps
            this.grid[3][3] = 2; this.grid[4][3] = 2; this.grid[5][6] = 2;
            
            // Fish
            this.grid[1][7] = 3; this.grid[7][1] = 3; this.grid[8][8] = 3;
            
            // Milk Tea
            this.grid[0][9] = 4;
        }
        
        // Extract start position
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (this.grid[y][x] === 6) {
                    this.startX = x;
                    this.startY = y;
                    this.grid[y][x] = 0; // Replace with empty for logic
                }
            }
        }
        
        // Rewards mapping
        this.rewards = {
            empty: -0.1,    
            wall: -5,       
            trap: -50,      
            fish: 10,     
            milktea: 30,    
            home: 100       
        };
        
        this.reset();
    }
    
    reset() {
        this.x = this.startX;
        this.y = this.startY;
        this.done = false;
        this.collected = {}; // Track collected items using x_y keys
        return this.getState();
    }
    
    getState() {
        return this.y * this.width + this.x;
    }
    
    step(action) {
        if (this.done) return { state: this.getState(), reward: 0, done: true };
        
        let newX = this.x;
        let newY = this.y;
        
        // 0: Up, 1: Right, 2: Down, 3: Left
        if (action === 0) newY -= 1;
        else if (action === 1) newX += 1;
        else if (action === 2) newY += 1;
        else if (action === 3) newX -= 1;
        
        let reward = 0;
        let cellType = "empty";
        
        // Out of bounds check
        if (newX < 0 || newX >= this.width || newY < 0 || newY >= this.height) {
            reward = this.rewards.wall;
        } else {
            const cellVal = this.grid[newY][newX];
            if (cellVal === 1) {
                // Hit wall
                reward = this.rewards.wall;
            } else {
                // Valid move
                this.x = newX;
                this.y = newY;
                
                if (cellVal === 5) {
                    cellType = "home";
                    reward = this.rewards.home;
                    this.done = true;
                } else if (cellVal === 2) {
                    cellType = "trap";
                    reward = this.rewards.trap;
                    this.done = true;
                } else if (cellVal === 3 || cellVal === 4) {
                    let itemId = `${newX}_${newY}`;
                    if (!this.collected[itemId]) {
                        cellType = cellVal === 3 ? "fish" : "milktea";
                        reward = cellVal === 3 ? this.rewards.fish : this.rewards.milktea;
                        this.collected[itemId] = true;
                    } else {
                        reward = this.rewards.empty;
                    }
                } else {
                    reward = this.rewards.empty;
                }
            }
        }
        
        return {
            state: this.getState(),
            reward: reward,
            done: this.done,
            cellType: cellType
        };
    }
}

class QLearningAgent {
    constructor(numStates, numActions, learningRate=0.1, discountFactor=0.9, explorationRate=0.1) {
        this.qTable = Array(numStates).fill().map(() => Array(numActions).fill(0));
        this.lr = learningRate;
        this.gamma = discountFactor;
        this.epsilon = explorationRate; // Curiosity
        this.numActions = numActions;
    }
    
    chooseAction(state) {
        if (Math.random() < this.epsilon) {
            return Math.floor(Math.random() * this.numActions);
        } else {
            let bestAction = 0;
            let maxQ = this.qTable[state][0];
            for (let a = 1; a < this.numActions; a++) {
                if (this.qTable[state][a] > maxQ) {
                    maxQ = this.qTable[state][a];
                    bestAction = a;
                }
            }
            return bestAction;
        }
    }
    
    learn(state, action, reward, nextState, done) {
        const predict = this.qTable[state][action];
        let target = reward;
        
        if (!done) {
            const maxNextQ = Math.max(...this.qTable[nextState]);
            target += this.gamma * maxNextQ;
        }
        
        this.qTable[state][action] += this.lr * (target - predict);
    }
}
