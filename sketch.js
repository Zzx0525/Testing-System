// 核心變數
let quizTable; 
let questions = []; // 儲存格式化後的完整題庫陣列 (10 題)
let currentQuizQuestions = []; // 儲存本次測驗隨機抽取的 5 題

// 狀態變數
let currentQuestionIndex = 0; 
let score = 0; 
let quizState = 'QUIZ'; 

// 動畫變數
let particles = []; 
let resultText = ""; 

// 選項互動特效變數
let hoveredOption = -1; 
let selectedOption = -1; 
let selectionTimer = 0; 
let feedbackState = false;      // 是否正在顯示答案回饋
let isAnswerCorrect = false;    // 本題是否答對
let correctAnswerIndex = -1;    // 正確答案的索引 (1-4)

// 按鈕物件
let restartButton; 

// --- Preload 載入 CSV ---
function preload() {
  quizTable = loadTable('questions.csv', 'csv', 'header');
}

// --- Setup 初始化 ---
function setup() {
  createCanvas(windowWidth, windowHeight);
  angleMode(DEGREES); 
  
  for (let r = 0; r < quizTable.getRowCount(); r++) {
    let row = quizTable.getRow(r);
    questions.push({
      question: row.getString('question'),
      options: [
        row.getString('optionA'),
        row.getString('optionB'),
        row.getString('optionC'),
        row.getString('optionD')
      ],
      answer: row.getString('answer')
    });
  }
  
  resetQuiz(); 
}

function selectRandomQuestions(sourceArray, numToSelect) {
    let tempArray = sourceArray.slice();
    let selectedQuestions = [];
    numToSelect = min(numToSelect, tempArray.length);

    for (let i = 0; i < numToSelect; i++) {
        let randomIndex = floor(random(tempArray.length));
        selectedQuestions.push(tempArray[randomIndex]);
        tempArray.splice(randomIndex, 1);
    }
    return selectedQuestions;
}

function resetQuiz() {
  currentQuestionIndex = 0; 
  score = 0; 
  quizState = 'QUIZ'; 
  particles = []; 
  
  currentQuizQuestions = selectRandomQuestions(questions, 5);

  feedbackState = false;
  isAnswerCorrect = false;
  correctAnswerIndex = -1;
  selectedOption = -1;
  hoveredOption = -1;

  if (restartButton) {
    restartButton.hide();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  
  if (restartButton && quizState === 'RESULT') {
    restartButton.position(width / 2 - 100, height * 0.75);
  }
}

function draw() {
  background(240);
  
  drawMouseTrail();

  if (quizState === 'QUIZ') {
    drawQuizScreen();
    if (restartButton && restartButton.elt.style.display !== 'none') {
      restartButton.hide();
    }
  } else if (quizState === 'RESULT') {
    drawResultScreen();
  }
  
  if (selectionTimer > 0) {
    selectionTimer--;
  }
}

// --- 核心響應式佈局計算函式 (題目和選項水平置中) ---
function calculateLayout() {
  let layout = {};
  
  // X 軸和寬度設置
  layout.contentWidth = width * 0.8;          
  
  // *** 修正點 1: 內容的水平中心點，設為畫布寬度的 1/2 處 (中央) ***
  layout.contentCenterX = width / 2;          
  
  // *** 修正點 2: 內容的起始 X 座標 (讓元素與 contentCenterX 水平對齊) ***
  layout.x = layout.contentCenterX - layout.contentWidth / 2;
  
  // Y 軸相對尺寸 (保持不變)
  layout.questionAreaHeight = height * 0.15;  
  layout.optionHeight = height * 0.08;        
  layout.margin = height * 0.03;              

  // Y 軸位置 (保持題目在上 1/3，選項在下 2/3 的垂直佈局)
  layout.questionYCenter = height / 4; 
  layout.quizBlockYStart = layout.questionYCenter - layout.questionAreaHeight / 2;
  let totalOptionsHeight = 4 * layout.optionHeight + 3 * layout.margin;
  let optionsBlockCenterY = height * 0.66; 
  layout.optionYStart = optionsBlockCenterY - totalOptionsHeight / 2;
  
  layout.totalOptionsHeight = totalOptionsHeight;

  return layout;
}

// --- 測驗畫面繪圖 (水平置中) ---
function drawQuizScreen() {
  if (currentQuizQuestions.length === 0 || currentQuestionIndex >= currentQuizQuestions.length) {
    quizState = 'RESULT';
    calculateResultAnimation();
    return;
  }

  let q = currentQuizQuestions[currentQuestionIndex];
  let layout = calculateLayout(); 
  
  // 1. 繪製題號 (保持在頂部中央)
  textSize(width * 0.03); 
  textAlign(CENTER, TOP);
  fill(50);
  text(`第 ${currentQuestionIndex + 1} 題 / 共 ${currentQuizQuestions.length} 題`, width / 2, height * 0.05);

  // 2. 繪製問題文字 (水平中心點在 width/2)
  textSize(width * 0.04);
  textAlign(layout.contentCenterX, layout.questionYCenter); 
  fill(50); 
  text(q.question, layout.contentCenterX, layout.questionYCenter, layout.contentWidth, layout.questionAreaHeight);  

  // 3. 繪製選項
  let optionLabels = ['A', 'B', 'C', 'D'];
  
  for (let i = 0; i < q.options.length; i++) {
    let y = layout.optionYStart + i * (layout.optionHeight + layout.margin);
    let h = layout.optionHeight;
    let optionIndex = i + 1;

    // 選項框體
    noStroke();
    let fillColor = color(255);
    
    // START 回饋邏輯
    if (feedbackState) {
        if (optionIndex === selectedOption) {
            fillColor = isAnswerCorrect ? color(100, 255, 100) : color(255, 100, 100); 
        } else if (optionIndex === correctAnswerIndex) {
            fillColor = color(100, 255, 100); 
        } else {
            fillColor = color(220); 
        }
    } else {
        // 正常狀態下的懸停特效
        if (optionIndex === selectedOption && selectionTimer > 0) {
            let pulse = sin(selectionTimer * 10) * 100; 
            fillColor = color(100, 200, 255, 200 + pulse);
        } else if (optionIndex === hoveredOption) {
            fillColor = color(200, 220, 255);
        }
    }
    // END 回饋邏輯
    
    fill(fillColor);
    // X 軸從 layout.x 開始，確保與題目對齊
    rect(layout.x, y, layout.contentWidth, h, 10); 

    // 繪製選項文字
    textSize(width * 0.025); 
    fill(50);
    textAlign(LEFT, CENTER);
    text(`${optionLabels[i]}. ${q.options[i]}`, layout.x + layout.contentWidth * 0.05, y + h / 2);
    
    // 顯示回饋文字 (只在回饋狀態下)
    if (feedbackState && optionIndex === selectedOption) {
        textSize(width * 0.035);
        textAlign(CENTER, CENTER);
        let feedbackSymbol = isAnswerCorrect ? "✅ 答對了!" : "❌ 答錯了!";
        fill(50);
        // 繪製在選項區塊下方中央，使用 contentCenterX 保持水平置中
        text(feedbackSymbol, layout.contentCenterX, layout.optionYStart + layout.totalOptionsHeight + layout.margin * 3);
    }
  }
  
  // 根據狀態控制游標
  if (!feedbackState) {
     checkOptionHover(q.options.length);
  } else {
     cursor(ARROW); 
     hoveredOption = -1;
  }
}

// --- 滑鼠點擊事件 ---
function mousePressed() {
  if (quizState === 'QUIZ' && selectionTimer === 0 && !feedbackState) {
    let q = currentQuizQuestions[currentQuestionIndex];
    if (!q) return; 
    
    let layout = calculateLayout(); 

    for (let i = 0; i < q.options.length; i++) {
      let x = layout.x; 
      let y = layout.optionYStart + i * (layout.optionHeight + layout.margin);
      let w = layout.contentWidth; 
      let h = layout.optionHeight;
      let optionIndex = i + 1;
      let optionLabel = ['A', 'B', 'C', 'D'][i];

      if (mouseX > x && mouseX < x + w && mouseY > y && mouseY < y + h) {
        selectedOption = optionIndex;
        selectionTimer = 30; 
        
        if (optionLabel === q.answer) {
          score++;
          isAnswerCorrect = true;
        } else {
          isAnswerCorrect = false;
        }
        
        correctAnswerIndex = ['A', 'B', 'C', 'D'].findIndex(label => label === q.answer) + 1;
        feedbackState = true; 
        
        setTimeout(() => {
          currentQuestionIndex++;
          selectedOption = -1; 
          hoveredOption = -1; 
          feedbackState = false; 
          isAnswerCorrect = false;
          correctAnswerIndex = -1;
        }, 1500); 
        
        break;
      }
    }
  }
}

// --- 檢查滑鼠懸停 ---
function checkOptionHover(numOptions) {
  let isHovering = false;
  hoveredOption = -1;
  
  let layout = calculateLayout(); 

  for (let i = 0; i < numOptions; i++) {
    let x = layout.x;
    let y = layout.optionYStart + i * (layout.optionHeight + layout.margin);
    let w = layout.contentWidth;
    let h = layout.optionHeight;
    
    if (mouseX > x && mouseX < x + w && mouseY > y && mouseY < y + h) {
      hoveredOption = i + 1;
      isHovering = true;
      break;
    }
  }
  
  if (isHovering) {
    cursor(HAND);
  } else {
    cursor(ARROW);
  }
}

// --- 輔助函式與類別 (不變) ---

function drawMouseTrail() {
  let p = new Particle(mouseX, mouseY);
  particles.push(p);

  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update();
    particles[i].show();
    if (particles[i].isFinished()) {
      particles.splice(i, 1);
    }
  }
}

class Particle {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = random(-1, 1); 
    this.vy = random(-1, 1); 
    this.alpha = 255; 
    this.size = random(3, 8); 
    this.color = color(random(100, 255), 200, random(150, 255), this.alpha); 
  }

  update() {
    this.x += this.vx * 0.5;
    this.y += this.vy * 0.5;
    this.alpha -= 5; 
    this.size *= 0.98; 
    this.color = color(red(this.color), green(this.color), blue(this.color), this.alpha);
  }

  show() {
    noStroke();
    fill(this.color);
    ellipse(this.x, this.y, this.size);
  }

  isFinished() {
    return this.alpha < 0;
  }
}

function calculateResultAnimation() {
  let totalQuestions = currentQuizQuestions.length;
  let percentage = (score / totalQuestions) * 100;

  if (percentage === 100) {
    resultText = "💯 完美! 你是p5.js大師！ 🌟";
    for (let i = 0; i < 100; i++) {
      particles.push(new ResultParticle(width / 2, height / 2, 'gold'));
    }
  } else if (percentage >= 80) {
    resultText = "👍 非常棒！表現優異！ ✨";
    for (let i = 0; i < 50; i++) {
      particles.push(new ResultParticle(width / 2, height / 2, 'blue'));
    }
  } else if (percentage >= 60) {
    resultText = "💪 還不錯，繼續加油！ 🚀";
    for (let i = 0; i < 30; i++) {
      particles.push(new ResultParticle(width / 2, height / 2, 'green'));
    }
  } else {
    resultText = "😅 加把勁！下次會更好的！ 🐢";
    for (let i = 0; i < 20; i++) {
      particles.push(new ResultParticle(width / 2, height / 2, 'gray', 0.1));
    }
  }
}

function drawResultScreen() {
  textSize(width * 0.05); 
  textAlign(CENTER, CENTER);
  
  let pulse = map(sin(frameCount * 5), -1, 1, 0, 10);
  let resultFill = color(50);
  if (resultText.includes("完美")) {
    resultFill = color(255, 215, 0); 
  }
  
  fill(resultFill);
  text(resultText, width / 2, height * 0.4 - pulse);
  
  textSize(width * 0.07);
  fill(0, 150, 255);
  text(`得分: ${score} / ${currentQuizQuestions.length}`, width / 2, height * 0.6);

  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update();
    particles[i].show();
    if (particles[i].isFinished()) {
      particles.splice(i, 1);
    }
  }
  
  if (!restartButton) {
    restartButton = createButton('重新開始測驗 🔄');
    restartButton.size(200, 50); 
    restartButton.style('font-size', '24px');
    restartButton.style('background-color', '#4CAF50'); 
    restartButton.style('color', 'white');
    restartButton.style('border', 'none');
    restartButton.style('border-radius', '10px');
    restartButton.style('cursor', 'pointer');
    restartButton.mousePressed(resetQuiz);
  }
  
  restartButton.show();
  restartButton.position(width / 2 - 100, height * 0.75);
}

class ResultParticle extends Particle {
  constructor(x, y, colorType, speedFactor = 1) {
    super(x, y);
    this.x = x;
    this.y = y;
    this.size = random(5, 15);
    this.alpha = 255;
    this.vx = random(-3, 3) * speedFactor;
    this.vy = random(-3, 3) * speedFactor;
    
    if (colorType === 'gold') {
      this.color = color(255, 215, 0, this.alpha);
    } else if (colorType === 'blue') {
      this.color = color(0, 191, 255, this.alpha);
    } else if (colorType === 'green') {
      this.color = color(50, 205, 50, this.alpha);
    } else { 
      this.color = color(150, this.alpha);
    }
  }
  
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.1; 
    this.alpha -= 3;
    this.size *= 0.99;
    this.color = color(red(this.color), green(this.color), blue(this.color), this.alpha);
  }
}