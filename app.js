const GRID_WIDTH = 10;
const GRID_HEIGHT = 10;

// Initialize RL components
let env = new RLEnvironment(GRID_WIDTH, GRID_HEIGHT);
let agent = new QLearningAgent(GRID_WIDTH * GRID_HEIGHT, 4, 0.1, 0.9, 0.1);

// Comparison components
let envRandom = new RLEnvironment(GRID_WIDTH, GRID_HEIGHT);
let agentRandom = new QLearningAgent(GRID_WIDTH * GRID_HEIGHT, 4, 0, 0, 1.0); // 100% exploration

// App State
let isTraining = false;
let isTesting = false;
let episodeCount = 0;
let totalSteps = 0;
let episodeReward = 0;
let trainInterval = null;
let currentMode = 'normal'; // normal or compare

// Build Mode State
let isBuilding = false;
let currentBuildTool = 0; // 0=Empty
let buildGrid = [];

// Stats for Charts
let rewardHistory = [];
let successHistory = [];
let chart;

// DOM Elements
const mazeContainer = document.getElementById('maze-container');
const comparisonContainer = document.getElementById('comparison-container');
const statEpisode = document.getElementById('stat-episode');
const statSteps = document.getElementById('stat-steps');
const statReward = document.getElementById('stat-reward');
const sliderCuriosity = document.getElementById('curiosity-slider');
const notificationArea = document.getElementById('notification-area');
const notificationText = document.getElementById('notification-text');
const btnCompare = document.getElementById('btn-compare');
const advancedToggle = document.getElementById('advanced-mode-toggle');
const advancedOverlay = document.getElementById('advanced-overlay');
const qTableVisual = document.getElementById('q-table-visual');
const btnDiary = document.getElementById('btn-diary');
const btnCloseDiary = document.getElementById('btn-close-diary');
const diaryModal = document.getElementById('diary-modal');
const diaryEntriesContainer = document.getElementById('diary-entries');
const personalitySelect = document.getElementById('personality-select');

// Build Mode DOM
const btnBuild = document.getElementById('btn-build');
const buildPalette = document.getElementById('build-palette');
const btnTools = document.querySelectorAll('.btn-tool');
const btnApplyLevel = document.getElementById('btn-apply-level');
const btnSaveLevel = document.getElementById('btn-save-level');
const btnLoadLevel = document.getElementById('btn-load-level');
const inputLevelName = document.getElementById('level-name');
const selectLevel = document.getElementById('level-select');

let currentPersonality = 'curious';

const diaries = {
    curious: {
        1: "นี่มันที่ไหนเนี่ย มีซอกมีมุมเต็มไปหมด ขอเดินดมดูหน่อยเหมียว!",
        50: "ทางตันเยอะจัง แต่การได้ลองเดินไปมั่วๆ ก็สนุกดีนะเหมียว!",
        100: "เริ่มชินกับกลิ่นแถวนี้แล้ว แต่ยังมีอีกหลายมุมที่ยังไม่ได้ดม เหมียว~",
        150: "เจอแต่ของเดิมๆ เริ่มเบื่อแล้วสิ ขอไปเดินอ้อมเล่นๆ ละกันเหมียว!",
        200: "เริ่มจำทางได้แล้ว แต่บางทีก็อยากลองเดินอ้อมดูบ้าง เผื่อเจออะไรแปลกๆ เหมียว",
        250: "โอ๊ะ! ตรงนั้นมีอะไรแปลกๆ ขอแวะไปดูหน่อยนะเหมียว...",
        300: "เดินจนขาแข็งแล้ว แต่ความอยากรู้อยากเห็นมันหยุดไม่ได้จริงๆ เหมียว!",
        400: "แผนที่ในหัวเริ่มชัดเจนแล้ว แต่อาจจะมีทางลับซ่อนอยู่ก็ได้นะเหมียว!",
        500: "รู้จักทุกซอกทุกมุมของที่นี่แล้วล่ะ แต่ก็ยังอยากสำรวจอยู่ดีเหมียว!"
    },
    lazy: {
        1: "โอ๊ยยย ให้เดินหาทางกลับบ้านเหรอ ขอนอนตรงนี้ไม่ได้เหรอเหมียว...",
        50: "เดินแต่ละก้าวเหนื่อยจะตาย ขอแวะกินปลาประทังชีวิตก่อนละกันเหมียว",
        100: "ขี้เกียจเดินชะมัด ทำไมบ้านมันอยู่ไกลขนาดนี้เนี่ย เหมียว!",
        150: "เจอทางตันอีกแล้ว... หมดแรงเดิน ขอนอนแป๊บนะเหมียว zZZ",
        200: "เจอชานมแล้ว! ค่อยมีแรงเดินต่อหน่อย แต่ก็ยังขี้เกียจอยู่ดีเหมียว",
        250: "ถ้าย้ายบ้านมาอยู่ตรงนี้เลยได้ไหม จะได้ไม่ต้องเดินกลับ เหมียว...",
        300: "หาทางลัดได้สักที จะได้ลดจำนวนก้าวลงบ้าง ปวดขาจะแย่แล้วเหมียว",
        400: "เริ่มรู้แล้วว่าเดินตรงไหนถึงจะเปลืองแรงน้อยที่สุด ดีจังเหมียว~",
        500: "ในที่สุดก็รู้ทางที่สั้นที่สุด จะได้ไม่ต้องเดินให้เมื่อยตุ้มอีก เหมียว!"
    },
    greedy: {
        1: "ได้กลิ่นของอร่อย! บ้านเบิ้ลอะไรไม่สน ขอหาของกินก่อนเหมียว!",
        50: "ปลาตัวนั้นต้องเป็นของชั้น! ใครหน้าไหนก็ห้ามแย่งเหมียว",
        100: "ของกินอยู่ไหนนน ขอเหมาหมดเลยได้ไหม เหมียว!",
        150: "แค่ได้กลิ่นชานมไข่มุก พลังงานก็เต็มเปี่ยม พร้อมพุ่งชนเหมียว!",
        200: "ชานมไข่มุกนี่มันของสวรรค์ชัดๆ บ้านเหรอ? ไว้ทีหลังละกันเหมียว!",
        250: "คะแนนของรางวัลพุ่งกระฉูด อาชีพหลักคือนักล่าของอร่อยเหมียว!",
        300: "บ้านมีไว้แค่กลับไปนอน แต่ของอร่อยมีไว้ให้กิน! ลุยเหมียว!",
        400: "เก็บเรียบไม่เหลือแม้แต่ก้างปลา! ปรมาจารย์ด้านการกินมาเองเหมียว!",
        500: "กวาดของกินเรียบทั้งเขาวงกตแล้ว อิ่มพุงกาง ค่อยกลับบ้านละกันเหมียว!"
    },
    speedrunner: {
        1: "เวลาเป็นเงินเป็นทอง! ต้องหาทางกลับให้เร็วที่สุดเหมียว!",
        50: "ชักช้าไม่ได้แล้ว ทางนี้มันตัน เสียเวลาไปตั้งหลายวิ เหมียว!",
        100: "ต้องลดเวลาลงอีก! เส้นทางนี้ยังไม่เพอร์เฟค เหมียว!",
        150: "คำนวณเส้นทางใหม่... ทางนั้นน่าจะเร็วกว่า 0.5 วินาที เหมียว!",
        200: "ชานมหรอ? ไม่สนหรอก! เป้าหมายคือเตียงนอนที่บ้านเท่านั้นเหมียว!",
        250: "หลบซ้าย โยกขวา เข้าเส้นชัยแบบดิจิทัลสปีดรันเนอร์ เหมียว!",
        300: "ไม่มีการแวะพัก ไม่มีการเหลียวหลัง พุ่งตรงสู่เป้าหมาย เหมียว!",
        400: "เส้นทางเกือบจะออพติไมซ์ 100% แล้ว อีกแค่นิดเดียว เหมียว!",
        500: "นี่แหละสถิติโลกใหม่! ทางกลับบ้านที่ไวที่สุดในสามโลก เหมียว!!!"
    }
};

function applyPersonality(type) {
    currentPersonality = type;
    env.rewards.empty = -0.1;
    env.rewards.fish = 10;
    env.rewards.milktea = 30;
    env.rewards.home = 100;
    agent.gamma = 0.9;
    
    if (type === 'curious') {
        agent.epsilon = 0.5;
        sliderCuriosity.value = 50;
    } else if (type === 'lazy') {
        agent.gamma = 0.5;
        env.rewards.empty = -1.0;
    } else if (type === 'greedy') {
        env.rewards.fish = 150;
        env.rewards.milktea = 300;
    } else if (type === 'speedrunner') {
        env.rewards.empty = -5.0;
        agent.epsilon = 0.05;
        sliderCuriosity.value = 5;
    }
}


// Init Chart
function initChart() {
    const ctx = document.getElementById('rewardChart').getContext('2d');
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Total Reward',
                data: [],
                borderColor: '#3b82f6',
                tension: 0.1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: false },
                x: { display: false }
            },
            animation: false
        }
    });
}

function updateChart() {
    chart.data.labels.push(episodeCount);
    chart.data.datasets[0].data.push(episodeReward);
    if(chart.data.labels.length > 50) {
        chart.data.labels.shift();
        chart.data.datasets[0].data.shift();
    }
    chart.update();
}

function showNotification(msg) {
    notificationText.innerText = msg;
    notificationArea.classList.remove('hidden');
    setTimeout(() => {
        notificationArea.classList.add('hidden');
    }, 3000);
}

// Render Grid
function renderGrid(containerId, envRef, x, y) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';
    container.className = 'grid';
    container.style.gridTemplateColumns = `repeat(${GRID_WIDTH}, 40px)`;
    
    // Prevent dragging from selecting text
    container.onmousedown = () => false;
    
    for (let i = 0; i < GRID_HEIGHT; i++) {
        for (let j = 0; j < GRID_WIDTH; j++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            
            const val = envRef.grid[i][j];
            if (val === 1) cell.classList.add('wall');
            else if (val === 2) { cell.classList.add('trap'); cell.innerText = '🕳'; }
            else if (val === 3) { 
                cell.classList.add('fish'); 
                let fishId = `${j}_${i}`;
                if(!envRef.collected || !envRef.collected[fishId]) cell.innerText = '🐟'; 
            }
            else if (val === 4) { 
                cell.classList.add('milktea'); 
                let milkId = `${j}_${i}`;
                if(!envRef.collected || !envRef.collected[milkId]) cell.innerText = '🧋';
            }
            else if (val === 5) { cell.classList.add('home'); cell.innerText = '🏠'; }
            else if (val === 6) { cell.classList.add('mochistart'); cell.innerText = '🤖'; } // Used in Build Mode
            
            if (i === y && j === x) {
                const mochi = document.createElement('div');
                mochi.className = 'mochi';
                mochi.innerText = '🐱';
                cell.appendChild(mochi);
            }
            
            if (isBuilding && containerId === 'maze-container') {
                cell.classList.add('buildable');
                cell.addEventListener('mousedown', () => { handleGridClick(j, i); });
                cell.addEventListener('mouseenter', (e) => { 
                    if(e.buttons === 1) handleGridClick(j, i); 
                });
            }
            
            container.appendChild(cell);
        }
    }
}

function updateStats() {
    statEpisode.innerText = episodeCount;
    statSteps.innerText = totalSteps;
    statReward.innerText = episodeReward.toFixed(1);
    
    agent.epsilon = parseInt(sliderCuriosity.value) / 100;
}

// Single step of the RL loop
function runStep() {
    const state = env.getState();
    const action = agent.chooseAction(state);
    const result = env.step(action);
    
    agent.learn(state, action, result.reward, result.state, result.done);
    
    episodeReward += result.reward;
    totalSteps++;
    
    if (result.cellType === 'milktea') {
        showNotification("Mochi found its favorite Thai Milk Tea! (+30)");
    }
    
    if (result.done) {
        if(result.cellType === 'home') {
            successHistory.push(1);
        } else {
            successHistory.push(0);
        }
        
        let successRate = 0;
        if(successHistory.length > 0) {
            const recent = successHistory.slice(-20);
            successRate = (recent.reduce((a,b)=>a+b,0) / recent.length) * 100;
            document.getElementById('stat-success').innerText = `${successRate.toFixed(0)}%`;
        }
        
        // Diary Entry
        let logEp = episodeCount + 1; 
        if (diaries[currentPersonality][logEp]) {
            const entry = document.createElement('div');
            entry.style.background = 'rgba(255,255,255,0.1)';
            entry.style.padding = '10px';
            entry.style.borderRadius = '8px';
            entry.innerHTML = `<strong style="color:var(--primary);">Episode ${logEp}:</strong> ${diaries[currentPersonality][logEp]}`;
            diaryEntriesContainer.prepend(entry);
            btnDiary.style.animation = 'pulse 1s 3';
            setTimeout(() => btnDiary.style.animation = '', 3000);
        }
        
        updateChart();
        episodeCount++;
        env.reset();
        episodeReward = 0;
        totalSteps = 0;
    }
    
    renderGrid('maze-container', env, env.x, env.y);
    updateStats();
}

function toggleTrain() {
    if (isTraining) {
        clearInterval(trainInterval);
        isTraining = false;
        document.getElementById('btn-train').innerText = 'Train';
    } else {
        isTraining = true;
        document.getElementById('btn-train').innerText = 'Stop Training';
        trainInterval = setInterval(() => {
            for(let i=0; i<5; i++) runStep();
        }, 50);
    }
}

function testPolicy() {
    if (isTraining) toggleTrain();
    env.reset();
    episodeReward = 0;
    totalSteps = 0;
    
    const oldEpsilon = agent.epsilon;
    agent.epsilon = 0;
    
    const testInterval = setInterval(() => {
        const state = env.getState();
        const action = agent.chooseAction(state);
        const result = env.step(action);
        
        episodeReward += result.reward;
        totalSteps++;
        
        renderGrid('maze-container', env, env.x, env.y);
        updateStats();
        
        if (result.done) {
            clearInterval(testInterval);
            agent.epsilon = oldEpsilon;
            if(result.cellType === 'home') {
                showNotification("Test Complete! Mochi made it home!");
            } else {
                showNotification("Test Complete! Mochi failed.");
            }
            setTimeout(()=>env.reset(), 2000);
        }
    }, 200);
}

function toggleCompareMode() {
    if (currentMode === 'normal') {
        currentMode = 'compare';
        btnCompare.innerText = 'Exit Compare Mode';
        if (isTraining) toggleTrain();
        if (isBuilding) toggleBuildMode();
        
        mazeContainer.classList.add('hidden');
        comparisonContainer.classList.remove('hidden');
        
        env.reset();
        envRandom.reset();
        
        const oldEps = agent.epsilon;
        agent.epsilon = 0;
        
        renderGrid('maze-container-left', envRandom, envRandom.x, envRandom.y);
        renderGrid('maze-container-right', env, env.x, env.y);
        
        trainInterval = setInterval(() => {
            const stateR = envRandom.getState();
            const actionR = agentRandom.chooseAction(stateR);
            const resR = envRandom.step(actionR);
            if(resR.done) setTimeout(() => envRandom.reset(), 500);
            renderGrid('maze-container-left', envRandom, envRandom.x, envRandom.y);
            
            const stateT = env.getState();
            const actionT = agent.chooseAction(stateT);
            const resT = env.step(actionT);
            if(resT.done) setTimeout(() => env.reset(), 500);
            renderGrid('maze-container-right', env, env.x, env.y);
            
        }, 300);
        
        agent._oldEps = oldEps;
        
    } else {
        currentMode = 'normal';
        btnCompare.innerText = 'Compare Mode';
        clearInterval(trainInterval);
        
        mazeContainer.classList.remove('hidden');
        comparisonContainer.classList.add('hidden');
        
        agent.epsilon = agent._oldEps;
        env.reset();
        renderGrid('maze-container', env, env.x, env.y);
    }
}

// Build Mode Logic
function toggleBuildMode() {
    if (isTraining) toggleTrain();
    if (currentMode === 'compare') toggleCompareMode();
    
    isBuilding = !isBuilding;
    if (isBuilding) {
        btnBuild.innerText = 'Exit Build Mode';
        btnBuild.classList.add('warning');
        buildPalette.classList.remove('hidden');
        
        // Initialize buildGrid from current env grid
        buildGrid = JSON.parse(JSON.stringify(env.grid));
        buildGrid[env.startY][env.startX] = 6; // Mark start explicitly
        
        renderGrid('maze-container', {grid: buildGrid, collected:{}}, -1, -1);
    } else {
        btnBuild.innerText = '🛠 Build Mode';
        btnBuild.classList.remove('warning');
        buildPalette.classList.add('hidden');
        renderGrid('maze-container', env, env.x, env.y);
    }
}

function handleGridClick(x, y) {
    if (!isBuilding) return;
    buildGrid[y][x] = currentBuildTool;
    renderGrid('maze-container', {grid: buildGrid, collected:{}}, -1, -1);
}

btnTools.forEach(btn => {
    btn.addEventListener('click', (e) => {
        btnTools.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        currentBuildTool = parseInt(e.target.getAttribute('data-type'));
    });
});

btnApplyLevel.addEventListener('click', () => {
    let check = validatePath(buildGrid);
    if (!check.valid) {
        alert("Invalid Map: " + check.error);
        return;
    }
    
    // Apply changes
    env = new RLEnvironment(GRID_WIDTH, GRID_HEIGHT, buildGrid);
    envRandom = new RLEnvironment(GRID_WIDTH, GRID_HEIGHT, buildGrid);
    
    agent = new QLearningAgent(GRID_WIDTH * GRID_HEIGHT, 4, 0.1, 0.9, 0.1);
    agentRandom = new QLearningAgent(GRID_WIDTH * GRID_HEIGHT, 4, 0, 0, 1.0);
    applyPersonality(currentPersonality);
    
    // Reset stats
    episodeCount = 0;
    episodeReward = 0;
    totalSteps = 0;
    chart.data.labels = [];
    chart.data.datasets[0].data = [];
    chart.update();
    successHistory = [];
    document.getElementById('stat-success').innerText = '0%';
    
    diaryEntriesContainer.innerHTML = '';
    
    toggleBuildMode(); // Exit build mode
    showNotification("Level Applied Successfully! AI memory wiped.");
});

function loadSavedLevels() {
    let saved = JSON.parse(localStorage.getItem('catbot_levels') || '{}');
    selectLevel.innerHTML = '<option value="">-- Load Level --</option>';
    for (let name in saved) {
        let opt = document.createElement('option');
        opt.value = name;
        opt.innerText = name;
        selectLevel.appendChild(opt);
    }
}

btnSaveLevel.addEventListener('click', () => {
    let name = inputLevelName.value.trim();
    if (!name) return alert("Please enter a level name.");
    let check = validatePath(buildGrid);
    if (!check.valid) return alert("Invalid Map: " + check.error);
    
    let saved = JSON.parse(localStorage.getItem('catbot_levels') || '{}');
    saved[name] = buildGrid;
    localStorage.setItem('catbot_levels', JSON.stringify(saved));
    loadSavedLevels();
    showNotification("Level Saved!");
});

btnLoadLevel.addEventListener('click', () => {
    let name = selectLevel.value;
    if (!name) return;
    let saved = JSON.parse(localStorage.getItem('catbot_levels') || '{}');
    if (saved[name]) {
        buildGrid = JSON.parse(JSON.stringify(saved[name]));
        renderGrid('maze-container', {grid: buildGrid, collected:{}}, -1, -1);
        showNotification("Level Loaded in Editor!");
    }
});


function updateAdvancedVisuals() {
    if (!advancedToggle.checked) return;
    
    const state = env.getState();
    const qs = agent.qTable[state];
    
    qTableVisual.innerHTML = `
        <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap: 5px; text-align: center; margin-top:10px;">
            <div></div>
            <div style="background: rgba(255,255,255,0.1); padding: 5px; border-radius:4px;">Up<br>${qs[0].toFixed(1)}</div>
            <div></div>
            <div style="background: rgba(255,255,255,0.1); padding: 5px; border-radius:4px;">Left<br>${qs[3].toFixed(1)}</div>
            <div style="font-size: 2rem;">🐱</div>
            <div style="background: rgba(255,255,255,0.1); padding: 5px; border-radius:4px;">Right<br>${qs[1].toFixed(1)}</div>
            <div></div>
            <div style="background: rgba(255,255,255,0.1); padding: 5px; border-radius:4px;">Down<br>${qs[2].toFixed(1)}</div>
            <div></div>
        </div>
    `;
}

// Event Listeners
document.getElementById('btn-train').addEventListener('click', () => { if(currentMode==='normal') toggleTrain(); });
document.getElementById('btn-pause').addEventListener('click', () => {
    if(isTraining && currentMode==='normal') toggleTrain();
});
document.getElementById('btn-test').addEventListener('click', () => { if(currentMode==='normal') testPolicy(); });
document.getElementById('btn-reset').addEventListener('click', () => {
    if(currentMode==='compare') toggleCompareMode();
    if(isBuilding) toggleBuildMode();
    if(isTraining) toggleTrain();
    env.reset();
    episodeCount = 0;
    agent.qTable = Array(GRID_WIDTH * GRID_HEIGHT).fill().map(() => Array(4).fill(0));
    chart.data.labels = [];
    chart.data.datasets[0].data = [];
    chart.update();
    successHistory = [];
    document.getElementById('stat-success').innerText = '0%';
    renderGrid('maze-container', env, env.x, env.y);
});
btnCompare.addEventListener('click', toggleCompareMode);
btnBuild.addEventListener('click', toggleBuildMode);

personalitySelect.addEventListener('change', (e) => applyPersonality(e.target.value));
btnDiary.addEventListener('click', () => diaryModal.classList.remove('hidden'));
btnCloseDiary.addEventListener('click', () => diaryModal.classList.add('hidden'));

advancedToggle.addEventListener('change', (e) => {
    if (e.target.checked) {
        advancedOverlay.classList.remove('hidden');
        updateAdvancedVisuals();
    } else {
        advancedOverlay.classList.add('hidden');
    }
});

// Intercept runStep to update advanced visuals
const oldRunStep = runStep;
runStep = function() {
    oldRunStep();
    updateAdvancedVisuals();
};

// Initialization
loadSavedLevels();
initChart();
applyPersonality('curious');
env.reset();
renderGrid('maze-container', env, env.x, env.y);
