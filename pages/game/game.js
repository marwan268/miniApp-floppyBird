const app = getApp()

Page({
    data: {
        score: 0,
        gameOver: false
    },

    onLoad() {
        console.log("Game Page Loaded");
    },

    onReady() {
        console.log("Game Page Ready - Initializing Canvas");
        this.initGame();
    },

    onUnload() {
        this.cancelGameLoop();
    },

    initGame() {
        const query = wx.createSelectorQuery()
        query.select('#gameCanvas')
            .fields({ node: true, size: true })
            .exec((res) => {
                console.log("Exec callback received", res);
                if (!res || !res[0] || !res[0].node) {
                    console.error("Canvas Not Found! Ensure id matches and type is 2d");
                    return;
                }
                const canvas = res[0].node
                const ctx = canvas.getContext('2d')
                console.log("Canvas Context Created", ctx);

                const dpr = wx.getSystemInfoSync().pixelRatio
                console.log("Pixel Ratio:", dpr);

                canvas.width = res[0].width * dpr
                canvas.height = res[0].height * dpr
                ctx.scale(dpr, dpr)

                this.canvas = canvas;
                this.ctx = ctx;
                this.width = res[0].width;
                this.height = res[0].height;
                console.log("Canvas Dimensions Set:", this.width, this.height);

                this.restartGame();
            })
    },

    restartGame() {
        this.setData({ score: 0, gameOver: false });

        // Game Physics Constants
        this.gravity = 0.25;
        this.jumpStrength = -6; // Velocity when jumping
        this.pipeSpeed = 2; // Speed of pipes moving left
        this.pipeSpawnRate = 120; // Frames between pipe spawns
        this.pipeGap = 150; // Vertical gap between pipes

        // Bird Object
        this.bird = {
            x: 50,
            y: this.height / 2,
            radius: 15,
            velocity: 0,
            color: '#FFD700' // Gold
        };

        // Pipes Array
        this.pipes = [];
        this.frameCount = 0;

        this.isPlaying = true;
        this.gameLoop();
    },

    cancelGameLoop() {
        if (this.animationId) {
            this.canvas.cancelAnimationFrame(this.animationId);
        }
        this.isPlaying = false;
    },

    gameLoop() {
        if (!this.isPlaying) return;

        this.update();
        this.draw();

        this.animationId = this.canvas.requestAnimationFrame(() => {
            this.gameLoop();
        });
    },

    onTouchStart() {
        if (this.data.gameOver) {
            this.restartGame();
        } else {
            this.bird.velocity = this.jumpStrength;
        }
    },

    update() {
        if (this.data.gameOver) return;

        this.frameCount++;

        // Bird Physics
        this.bird.velocity += this.gravity;
        this.bird.y += this.bird.velocity;

        // Ground Collision
        if (this.bird.y + this.bird.radius >= this.height) {
            this.endGame();
        }
        // Ceiling Collision
        if (this.bird.y - this.bird.radius <= 0) {
            this.bird.y = this.bird.radius;
            this.bird.velocity = 0;
        }

        // Pipe Spawning
        if (this.frameCount % this.pipeSpawnRate === 0) {
            this.spawnPipe();
        }

        // Pipe Management
        for (let i = this.pipes.length - 1; i >= 0; i--) {
            let pipe = this.pipes[i];
            pipe.x -= this.pipeSpeed;

            // Remove off-screen pipes
            if (pipe.x + pipe.width < 0) {
                this.pipes.splice(i, 1);
                continue;
            }

            // Score counting (when bird passes pipe)
            if (!pipe.passed && pipe.x + pipe.width < this.bird.x) {
                pipe.passed = true;
                this.setData({ score: this.data.score + 1 });
            }

            // Collision Detection
            if (this.checkCollision(this.bird, pipe)) {
                this.endGame();
            }
        }
    },

    spawnPipe() {
        const minHeight = 50;
        const maxPipeHeight = this.height - this.pipeGap - minHeight;
        const topHeight = Math.floor(Math.random() * (maxPipeHeight - minHeight + 1)) + minHeight;

        this.pipes.push({
            x: this.width,
            y: 0,
            width: 50,
            height: topHeight,
            type: 'top',
            passed: false
        });

        this.pipes.push({
            x: this.width,
            y: topHeight + this.pipeGap,
            width: 50,
            height: this.height - (topHeight + this.pipeGap),
            type: 'bottom',
            passed: false
        });
    },

    checkCollision(bird, pipe) {
        if (
            bird.x + bird.radius > pipe.x &&
            bird.x - bird.radius < pipe.x + pipe.width &&
            bird.y + bird.radius > pipe.y &&
            bird.y - bird.radius < pipe.y + pipe.height
        ) {
            return true;
        }
        return false;
    },

    endGame() {
        this.setData({ gameOver: true });
        this.isPlaying = false; // Stop loop updates but not drawing(optional) or stop everything
        // We stop the loop for now to be simple
        // Or we keep drawing "Game Over" text
        this.draw(); // Draw final state
    },

    draw() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.width, this.height);

        // Draw Bird
        ctx.fillStyle = this.bird.color;
        ctx.beginPath();
        ctx.arc(this.bird.x, this.bird.y, this.bird.radius, 0, 2 * Math.PI);
        ctx.fill();

        // Draw Pipes
        ctx.fillStyle = '#228B22'; // Forest Green
        this.pipes.forEach(pipe => {
            ctx.fillRect(pipe.x, pipe.y, pipe.width, pipe.height);

            // Pipe Border
            ctx.strokeStyle = '#006400';
            ctx.lineWidth = 2;
            ctx.strokeRect(pipe.x, pipe.y, pipe.width, pipe.height);
        });

        // Draw Score
        ctx.fillStyle = 'white';
        ctx.font = 'bold 30px Arial';
        ctx.fillText(`${this.data.score}`, this.width / 2 - 10, 50);

        if (this.data.gameOver) {
            ctx.fillStyle = 'white';
            ctx.font = 'bold 40px Arial';
            ctx.shadowColor = "black";
            ctx.shadowBlur = 10;
            ctx.fillText("GAME OVER", this.width / 2 - 120, this.height / 2);
            ctx.font = '20px Arial';
            ctx.fillText("Tap to Restart", this.width / 2 - 70, this.height / 2 + 40);
            ctx.shadowBlur = 0;
        }
    }
})
