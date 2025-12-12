// 全域元素
const cells = Array.from(document.querySelectorAll('.cell'));
const btnReset = document.getElementById('reset');
const btnResetAll = document.getElementById('reset-all');
const turnEl = document.getElementById('turn');
const stateEl = document.getElementById('state');
const scoreXEl = document.getElementById('score-x');
const scoreOEl = document.getElementById('score-o');
const scoreDrawEl = document.getElementById('score-draw');

// 遊戲狀態變數
let board;        
let current;      
let active;       
let isComputerThinking = false; // 新增狀態：電腦是否正在思考

// 計分用變數
let scoreX = 0;  
let scoreO = 0;  
let scoreDraw = 0;

// 三格成直線狀態 (8種線條組合)
const WIN_LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
];

// ------------------------------
// AI 核心：Minimax with Alpha-Beta Pruning (進階智慧)
// ------------------------------

// 檢查特定盤面 (tempBoard) 是否有贏家
function checkWinner(tempBoard) {
    for (const [a, b, c] of WIN_LINES) {
        if (tempBoard[a] && tempBoard[a] === tempBoard[b] && tempBoard[a] === tempBoard[c]) {
            return tempBoard[a];
        }
    }
    return null;
}

// Minimax 演算法，加入 Alpha (α) 和 Beta (β) 剪枝
function minimaxWithPruning(tempBoard, depth, isMaximizing, alpha, beta) {
    const winner = checkWinner(tempBoard);
    const availableSpots = tempBoard.filter(v => v === '').length;

    // 基礎案例
    if (winner === 'O') return 1;    
    if (winner === 'X') return -1;   
    if (availableSpots === 0) return 0;

    if (isMaximizing) { // AI 的回合 (Maximizer: 'O')
        let bestScore = -Infinity;
        for (let i = 0; i < 9; i++) {
            if (tempBoard[i] === '') {
                tempBoard[i] = 'O';
                let score = minimaxWithPruning(tempBoard, depth + 1, false, alpha, beta);
                tempBoard[i] = ''; 
                bestScore = Math.max(bestScore, score);
                alpha = Math.max(alpha, bestScore);
                if (beta <= alpha) { // Beta 剪枝
                    break;
                }
            }
        }
        return bestScore;
    } else { // 玩家的回合 (Minimizer: 'X')
        let bestScore = Infinity;
        for (let i = 0; i < 9; i++) {
            if (tempBoard[i] === '') {
                tempBoard[i] = 'X';
                let score = minimaxWithPruning(tempBoard, depth + 1, true, alpha, beta);
                tempBoard[i] = ''; 
                bestScore = Math.min(bestScore, score);
                beta = Math.min(beta, bestScore);
                if (beta <= alpha) { // Alpha 剪枝
                    break;
                }
            }
        }
        return bestScore;
    }
}

// 找出 AI 最佳移動
function findBestMove(tempBoard) {
    let bestScore = -Infinity;
    let bestMove = -1;

    for (let i = 0; i < 9; i++) {
        if (tempBoard[i] === '') {
            tempBoard[i] = 'O';
            // 呼叫帶有 Alpha-Beta 剪枝的 Minimax
            let score = minimaxWithPruning(tempBoard, 0, false, -Infinity, Infinity);
            tempBoard[i] = ''; 
            
            if (score > bestScore) {
                bestScore = score;
                bestMove = i;
            }
        }
    }
    return bestMove;
}

// ------------------------------
// 遊戲邏輯與流程 (UI/UX 改善)
// ------------------------------

// 下棋並更新棋盤
function place(idx) {
    // UX 改善: 阻止在遊戲結束、格子已滿或電腦思考時點擊
    if (!active || board[idx] || current === 'O' || isComputerThinking) {
        // 輕微視覺提示 (可選，需在 CSS 中定義 .invalid-click)
        stateEl.textContent = '❌ 請選擇空位 ❌';
        setTimeout(() => stateEl.textContent = '', 400); 
        return;
    }

    board[idx] = current; 
    const cell = cells[idx]; 
    cell.textContent = current;
    cell.classList.add(current.toLowerCase());

    const result = evaluate(); 
    if (result.finished) {
        endGame(result); 
        return;
    }

    switchTurn(); 
    
    // 電腦回合
    if (active && current === 'O') {
        isComputerThinking = true; // 設置電腦思考狀態
        stateEl.textContent = '電腦思考中...';
        cells.forEach(c => c.disabled = true); 
        setTimeout(computerMove, 500);
    }
}

// 電腦回合
function computerMove() {
    const idx = findBestMove(board);
    
    if (idx !== -1) {
        board[idx] = current;
        const cell = cells[idx];
        cell.textContent = current;
        cell.classList.add(current.toLowerCase());

        const result = evaluate();
        if (result.finished) {
            endGame(result);
        } else {
            switchTurn();
        }
    } else {
        endGame({ finished: true, winner: null }); // 平手
    }
    
    isComputerThinking = false; // 解除電腦思考狀態
    cells.forEach(c => c.disabled = false); // 重新啟用玩家輸入
}

// 換手函式
function switchTurn() {
    current = current === 'X' ? 'O' : 'X';
    turnEl.textContent = current;
    stateEl.textContent = '';
}

// 下手後計算是否成一線結束遊戲的函式
function evaluate() {
    for (const line of WIN_LINES) {
        const [a, b, c] = line;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            return { finished: true, winner: board[a], line };
        }
    }
    if (board.every(v => v)) return { finished: true, winner: null };

    return { finished: false };
}

// 確認是否結束遊戲
function endGame({ winner, line }) {
    active = false;
    isComputerThinking = false; // 確保結束時解除鎖定

    if (winner) {
        stateEl.textContent = `${winner}勝利!`;
        line.forEach(i => cells[i].classList.add('win'));
        if (winner === 'X') scoreX++; else scoreO++;
    } else {
        stateEl.textContent = '平手';
        scoreDraw++;
    }
    
    updateScoreboard();
    cells.forEach(c => c.disabled = true);
}

/**
 * 更新計分板數字
 */
function updateScoreboard() {
    scoreXEl.textContent = scoreX;
    scoreOEl.textContent = scoreO;
    scoreDrawEl.textContent = scoreDraw;
}

// 起始函式
function init() {
    board = Array(9).fill('');
    current = 'X';
    active = true;
    isComputerThinking = false;
    
    cells.forEach(c => {
        c.textContent = '';
        c.className = 'cell';
        c.disabled = false;
    });
    
    turnEl.textContent = current;
    stateEl.textContent = '';
}

// ------------------------------
// 事件綁定
// ------------------------------

cells.forEach(cell => {
    cell.addEventListener('click', () => {
        const idx = +cell.getAttribute('data-idx');
        place(idx);
    });
});

btnReset.addEventListener('click', init);

btnResetAll.addEventListener('click', () => {
    scoreX = scoreO = scoreDraw = 0;
    updateScoreboard();
    init();
});

// 初始化
init();
updateScoreboard();