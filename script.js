// ---- Main Menu Elements ----
const mainMenu = document.getElementById("mainMenu");
const playBtn = document.getElementById("playBtn");
const customizeBtn = document.getElementById("customizeBtn");
const quitBtn = document.getElementById("quitBtn");
let gameRunning = false;

// Hide canvas and game over at start
document.getElementById("gameCanvas").style.display = "none";
document.getElementById("gameOver").classList.add("hidden");

// ---- High Score ----
let highScore = parseInt(localStorage.getItem("highScore")) || 0;
const highScoreSpan = document.createElement("p");
highScoreSpan.textContent = `High Score: ${highScore}`;
mainMenu.appendChild(highScoreSpan);

// Play button starts game
playBtn.addEventListener("click", () => {
  mainMenu.style.display = "none";
  document.getElementById("gameCanvas").style.display = "block";
  gameRunning = true;
  reset();
});

// ---- Customize Bird Button ----
let birdUpload = null;
customizeBtn.addEventListener("click", () => {
  if (!birdUpload) {
    birdUpload = document.createElement('input');
    birdUpload.type = 'file';
    birdUpload.accept = 'image/*';
    birdUpload.style.display = 'block';
    birdUpload.style.margin = '10px auto';
    mainMenu.appendChild(birdUpload);

    birdUpload.addEventListener('change', function(e) {
      const file = e.target.files[0];
      if (file) {
        const img = new Image();
        img.onload = () => {
          birdImage = img;
          alert("Bird customized successfully!");
        };
        img.src = URL.createObjectURL(file);
      }
    });
  }
  birdUpload.click(); // directly open file picker when button pressed
});

// Quit button
quitBtn.addEventListener("click", () => {
  window.close(); // only works in certain contexts
});

// ---- Canvas and Context ----
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const gameOverDiv = document.getElementById('gameOver');
const finalScoreSpan = document.getElementById('finalScore');
const restartBtn = document.getElementById('restartBtn');

// ---- Back to Main Menu Button ----
const backBtn = document.createElement("button");
backBtn.textContent = "Back to Main Menu";
backBtn.style.marginLeft = "10px";
backBtn.addEventListener("click", () => {
  gameOverDiv.classList.add("hidden");
  document.getElementById("gameCanvas").style.display = "none";
  mainMenu.style.display = "block";
});
gameOverDiv.appendChild(backBtn);

// ---- Game Variables ----
const WIDTH = canvas.width;
const HEIGHT = canvas.height;

let bird = {
  x: 80,
  y: HEIGHT / 2,
  width: 34,
  height: 24,
  gravity: 0.6,
  lift: -12,
  velocity: 0,
  color: '#FFD700'
};

let birdImage = null;

let pipes = [];
const PIPE_WIDTH = 52;
const PIPE_GAP = 140;
const PIPE_SPACING = 200;

let frameCount = 0;
let score = 0;
let running = false;

const flapSound = new Audio('flap.wav');
const scoreSound = new Audio('score.wav');
const hitSound = new Audio('hit.wav');

const bgImage = new Image();
bgImage.src = 'bg.png';

let bgX = 0;
const bgParallax = 0.3;

// ---- Reset Function ----
function reset() {
  bird.y = HEIGHT / 2;
  bird.velocity = 0;
  pipes = [];
  frameCount = 0;
  score = 0;
  bgX = 0;
  running = true;
  gameOverDiv.classList.add('hidden');

  if (gameRunning) {
    loop();
  }
}

function createPipe() {
  const topHeight = 50 + Math.random() * (HEIGHT - PIPE_GAP - 100);
  pipes.push({
    x: WIDTH,
    top: topHeight,
    bottom: HEIGHT - (topHeight + PIPE_GAP),
    passed: false,
    baseTop: topHeight
  });
}

function drawBackground() {
  ctx.drawImage(bgImage, bgX, 0, WIDTH, HEIGHT);
  ctx.drawImage(bgImage, bgX + WIDTH, 0, WIDTH, HEIGHT);
}

function drawBird() {
  const { x, y, width, height } = bird;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, width / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (birdImage) {
    ctx.drawImage(birdImage, x, y, width, height);
  } else {
    ctx.fillStyle = bird.color;
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = '#B8860B';
    ctx.fillRect(x + width / 3, y + height / 3, width / 3, height / 3);
    ctx.fillStyle = 'white';
    ctx.fillRect(x + width * 0.75, y + height * 0.25, width * 0.15, height * 0.15);
    ctx.fillStyle = 'black';
    ctx.fillRect(x + width * 0.8, y + height * 0.3, width * 0.05, height * 0.05);
  }
  ctx.restore();
}

function drawPipes() {
  pipes.forEach(pipe => {
    let gradTop = ctx.createLinearGradient(pipe.x, 0, pipe.x + PIPE_WIDTH, pipe.top);
    gradTop.addColorStop(0, '#006400');
    gradTop.addColorStop(1, '#228B22');
    ctx.fillStyle = gradTop;
    ctx.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.top);

    let gradBottom = ctx.createLinearGradient(pipe.x, HEIGHT - pipe.bottom, pipe.x + PIPE_WIDTH, HEIGHT);
    gradBottom.addColorStop(0, '#006400');
    gradBottom.addColorStop(1, '#228B22');
    ctx.fillStyle = gradBottom;
    ctx.fillRect(pipe.x, HEIGHT - pipe.bottom, PIPE_WIDTH, pipe.bottom);

    ctx.strokeStyle = '#004d00';
    ctx.lineWidth = 3;
    ctx.strokeRect(pipe.x, 0, PIPE_WIDTH, pipe.top);
    ctx.strokeRect(pipe.x, HEIGHT - pipe.bottom, PIPE_WIDTH, pipe.bottom);
  });
}

function drawScore() {
  ctx.fillStyle = '#fff';
  ctx.font = '24px Arial';
  ctx.fillText(`Score: ${score}`, 10, 30);
  ctx.fillText(`High: ${highScore}`, 10, 60);
}

function loop() {
  if (!running) return;

  bgX -= 3 * bgParallax;
  if (bgX <= -WIDTH) bgX = 0;
  drawBackground();

  bird.velocity += bird.gravity;
  bird.y += bird.velocity;

  if (bird.y + bird.height > HEIGHT) {
    bird.y = HEIGHT - bird.height;
    running = false;
    hitSound.play();
    gameOver();
  }
  if (bird.y < 0) {
    bird.y = 0;
    bird.velocity = 0;
  }

  if (frameCount % PIPE_SPACING === 0) createPipe();

  pipes.forEach(pipe => {
    pipe.x -= 3;
    if (score >= 10) {
      const difficulty = Math.floor(score / 10);
      pipe.top = pipe.baseTop + Math.sin(frameCount / (50 - difficulty * 5)) * 20 * difficulty;
      pipe.bottom = HEIGHT - (pipe.top + PIPE_GAP);
    }

    if (!pipe.passed && pipe.x + PIPE_WIDTH < bird.x) {
      pipe.passed = true;
      score++;
      scoreSound.play();
    }

    if (
      bird.x < pipe.x + PIPE_WIDTH &&
      bird.x + bird.width > pipe.x &&
      (bird.y < pipe.top || bird.y + bird.height > HEIGHT - pipe.bottom)
    ) {
      running = false;
      hitSound.play();
      gameOver();
    }
  });

  pipes = pipes.filter(pipe => pipe.x + PIPE_WIDTH > 0);

  drawBird();
  drawPipes();
  drawScore();

  frameCount++;
  if (running) requestAnimationFrame(loop);
}

function gameOver() {
  finalScoreSpan.textContent = score;
  if (score > highScore) {
    highScore = score;
    localStorage.setItem("highScore", highScore);
  }
  gameOverDiv.classList.remove('hidden');
}

function flap() {
  if (!running) return;
  bird.velocity = bird.lift;
  flapSound.play();
}

canvas.addEventListener('click', flap);
canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  flap();
}, { passive: false });

document.addEventListener('keydown', e => {
  const activeTag = document.activeElement.tagName.toLowerCase();
  if ((e.code === 'Space' || e.key === ' ') && activeTag !== 'input' && activeTag !== 'textarea' && activeTag !== 'button') {
    e.preventDefault();
    flap();
  }
});

restartBtn.addEventListener('click', reset);
