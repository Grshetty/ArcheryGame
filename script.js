class ArcheryGame {
    constructor() {
        this.score = 0;
        this.arrows = 20; // 20 arrows requested
        this.gameActive = true;
        this.isDragging = false;
        this.dragStart = { x: 0, y: 0 };
        this.bowCenter = { x: 0, y: 0 };
        this.maxStretch = 150;
        this.shotHistory = [];

        this.elements = {
            bow: document.getElementById('bow'),
            target: document.getElementById('target'),
            scoreDisplay: document.getElementById('score'),
            arrowsDisplay: document.getElementById('arrows'),
            resetBtn: document.getElementById('resetBtn'),
            resetBtnModal: document.getElementById('resetBtnModal'),
            gameOver: document.getElementById('gameOver'),
            finalScore: document.getElementById('finalScore'),
            stretchLine: document.getElementById('stretchLine'),
            historyTrack: document.getElementById('historyTrack')
        };

        this.initializeGame();
    }

    initializeGame() {
        if (this.elements.resetBtn) {
            this.elements.resetBtn.addEventListener('click', () => this.resetGame());
        }
        if (this.elements.resetBtnModal) {
            this.elements.resetBtnModal.addEventListener('click', () => this.resetGame());
        }

        // Mouse events for bow
        this.elements.bow.addEventListener('mousedown', (e) => this.startDrag(e));
        document.addEventListener('mousemove', (e) => this.drag(e));
        document.addEventListener('mouseup', (e) => this.endDrag(e));

        // Touch events for mobile
        this.elements.bow.addEventListener('touchstart', (e) => this.startDrag(e.touches[0]));
        document.addEventListener('touchmove', (e) => this.drag(e.touches[0]));
        document.addEventListener('touchend', (e) => this.endDrag(e));

        // Setup initial centers
        setTimeout(() => {
            this.setBowCenter();
            this.updateDisplay();
        }, 100);

        window.addEventListener('resize', () => this.setBowCenter());
    }

    setBowCenter() {
        const bowRect = this.elements.bow.getBoundingClientRect();
        this.bowCenter.x = bowRect.left + bowRect.width / 2;
        this.bowCenter.y = bowRect.top + bowRect.height / 2;
    }

    startDrag(e) {
        if (!this.gameActive || this.arrows <= 0) return;

        this.isDragging = true;
        this.dragStart.x = e.clientX;
        this.dragStart.y = e.clientY;
        this.setBowCenter();

        this.elements.bow.classList.add('dragging');
        this.elements.stretchLine.classList.add('visible');

        e.preventDefault();
    }

    drag(e) {
        if (!this.isDragging || !this.gameActive) return;

        const deltaX = this.dragStart.x - e.clientX;
        const deltaY = this.dragStart.y - e.clientY;
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        const clampedDistance = Math.min(distance, this.maxStretch);

        // Update stretch line
        const angle = Math.atan2(deltaY, deltaX) * 180 / Math.PI;
        this.elements.stretchLine.style.width = clampedDistance + 'px';
        this.elements.stretchLine.style.transform = `translate(-50%, -50%) rotate(${angle}deg)`;

        // Move bow slightly based on stretch
        const stretchFactor = clampedDistance / this.maxStretch;
        const moveX = deltaX * 0.3 * stretchFactor;
        const moveY = deltaY * 0.3 * stretchFactor;

        this.elements.bow.style.transform = `translate(calc(-50% + ${-moveX}px), calc(-50% + ${-moveY}px)) scale(${1.2 - stretchFactor * 0.2}) rotate(${angle + 45}deg)`;

        // Update power indicator
        this.showPowerIndicator(Math.round((clampedDistance / this.maxStretch) * 100));
    }

    endDrag(e) {
        if (!this.isDragging || !this.gameActive) return;

        const deltaX = this.dragStart.x - (e.clientX || this.dragStart.x);
        const deltaY = this.dragStart.y - (e.clientY || this.dragStart.y);
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        const power = Math.min(distance / this.maxStretch, 1);

        if (power > 0.08) { // Minimum power threshold
            this.shootArrow(deltaX, deltaY, power);
        }

        this.resetBowPosition();
        this.isDragging = false;
    }

    resetBowPosition() {
        this.elements.bow.classList.remove('dragging');
        this.elements.bow.style.transform = 'translate(-50%, -50%)';
        this.elements.stretchLine.classList.remove('visible');
        this.elements.stretchLine.style.width = '0px';
        this.hidePowerIndicator();
    }

    showPowerIndicator(power) {
        let indicator = document.querySelector('.power-indicator');
        if (!indicator) {
            indicator = document.createElement('div');
            indicator.className = 'power-indicator';
            document.querySelector('.bow-area').appendChild(indicator);
        }

        indicator.textContent = `Power: ${power}%`;
        indicator.classList.add('visible');

        // Color gradient matching premium theme
        if (power < 30) indicator.style.color = '#ff6b6b';
        else if (power < 70) indicator.style.color = '#ffd93d';
        else indicator.style.color = '#6bcf7f';
    }

    hidePowerIndicator() {
        const indicator = document.querySelector('.power-indicator');
        if (indicator) {
            indicator.classList.remove('visible');
        }
    }

    shootArrow(deltaX, deltaY, power) {
        this.arrows--;
        this.updateDisplay();

        // Create and animate arrow
        const arrow = document.createElement('div');
        arrow.className = 'flying-arrow';
        arrow.innerHTML = '➳';

        const gameArea = document.querySelector('.game-area');
        gameArea.appendChild(arrow);

        // Calculate trajectory
        const angle = Math.atan2(deltaY, deltaX);
        const startX = this.bowCenter.x - gameArea.getBoundingClientRect().left;
        const startY = this.bowCenter.y - gameArea.getBoundingClientRect().top;

        // Target area center relative to game-area
        const targetRect = this.elements.target.getBoundingClientRect();
        const gameAreaRect = gameArea.getBoundingClientRect();
        const targetCenterX = targetRect.left + targetRect.width / 2 - gameAreaRect.left;
        const targetCenterY = targetRect.top + targetRect.height / 2 - gameAreaRect.top;

        // DYNAMIC RESPONSIVE SCALING: Flight distance is calibrated to target distance!
        const targetDistanceX = targetCenterX - startX;
        const targetDistanceY = targetCenterY - startY;
        const targetDistance = Math.sqrt(targetDistanceX * targetDistanceX + targetDistanceY * targetDistanceY);

        // Arrow flies along the trajectory proportional to power and exact target distance
        const baseDistance = targetDistance * power;
        const landX = startX + Math.cos(angle) * baseDistance;
        const landY = startY + Math.sin(angle) * baseDistance;

        // Set initial position
        arrow.style.left = startX + 'px';
        arrow.style.top = startY + 'px';
        arrow.style.transform = `rotate(${angle * 180 / Math.PI}deg)`;

        // Animate arrow flight
        const duration = 650 + (1 - power) * 350; // Faster with more power
        arrow.style.transition = `all ${duration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94)`;

        setTimeout(() => {
            arrow.style.left = landX + 'px';
            arrow.style.top = landY + 'px';
        }, 50);

        // Check for hit after animation completes
        setTimeout(() => {
            this.checkHit(landX, landY, targetCenterX, targetCenterY);
            arrow.remove();
            this.checkGameEnd();
        }, duration + 50);
    }

    checkHit(arrowX, arrowY, targetCenterX, targetCenterY) {
        const distance = Math.sqrt(
            Math.pow(arrowX - targetCenterX, 2) +
            Math.pow(arrowY - targetCenterY, 2)
        );

        // DYNAMIC RESPONSIVE RADIUS: Read target size dynamically in real-time
        const targetRect = this.elements.target.getBoundingClientRect();
        const targetRadius = targetRect.width / 2;

        // concentric ring percentage thresholds
        const rings = [
            { radius: targetRadius * 0.15, points: 10, element: document.querySelector('.ring-1') }, // Bullseye
            { radius: targetRadius * 0.40, points: 8, element: document.querySelector('.ring-2') },
            { radius: targetRadius * 0.60, points: 6, element: document.querySelector('.ring-3') },
            { radius: targetRadius * 0.80, points: 4, element: document.querySelector('.ring-4') },
            { radius: targetRadius * 1.05, points: 2, element: document.querySelector('.ring-5') }
        ];

        for (let ring of rings) {
            if (distance <= ring.radius) {
                this.hitTarget(ring.element, ring.points, arrowX, arrowY);
                return;
            }
        }

        this.missTarget();
    }

    hitTarget(ringElement, points, arrowX, arrowY) {
        this.score += points;

        // Sparkles and animations on hit
        ringElement.classList.add('hit-effect');
        setTimeout(() => ringElement.classList.remove('hit-effect'), 500);

        this.createSparks(arrowX, arrowY, points === 10);

        // Screen/camera feedback
        this.triggerCameraShake(points === 10);

        // Show points earned
        this.showPointsEarned(points, ringElement);
        this.updateShotHistory(points);
        this.updateDisplay();
    }

    missTarget() {
        this.showMissMessage();
        this.updateShotHistory('MISS');
    }

    createSparks(x, y, isBullseye) {
        const gameArea = document.querySelector('.game-area');
        const count = isBullseye ? 20 : 8;
        for (let i = 0; i < count; i++) {
            const spark = document.createElement('div');
            spark.className = 'sparkle';
            spark.style.left = x + 'px';
            spark.style.top = y + 'px';

            // Random direction vectors
            const angle = Math.random() * Math.PI * 2;
            const distance = (isBullseye ? 30 : 15) + Math.random() * (isBullseye ? 60 : 30);
            const tx = Math.cos(angle) * distance;
            const ty = Math.sin(angle) * distance;

            spark.style.setProperty('--tx', `${tx}px`);
            spark.style.setProperty('--ty', `${ty}px`);

            if (isBullseye) {
                spark.style.background = '#fcf2b6';
                spark.style.boxShadow = '0 0 10px #dfb750';
            }

            gameArea.appendChild(spark);
            setTimeout(() => spark.remove(), 700);
        }
    }

    triggerCameraShake(isBullseye) {
        const container = document.querySelector('.game-container');
        if (!container) return;

        container.style.animation = 'none';
        void container.offsetWidth; // Force Reflow

        const shakeDuration = isBullseye ? 0.45 : 0.25;
        const shakeIntensity = isBullseye ? 'cameraShake 0.45s ease' : 'cameraShake 0.25s ease';

        // Inject cameraShake keyframes if not exists
        if (!document.getElementById('cameraShakeStyle')) {
            const style = document.createElement('style');
            style.id = 'cameraShakeStyle';
            style.textContent = `
                @keyframes cameraShake {
                    0%, 100% { transform: translate(0, 0); }
                    15% { transform: translate(-3px, 2px); }
                    30% { transform: translate(2px, -3px); }
                    45% { transform: translate(-2px, -1px); }
                    60% { transform: translate(3px, 2px); }
                    75% { transform: translate(-1px, 2px); }
                    90% { transform: translate(1px, -1px); }
                }
            `;
            document.head.appendChild(style);
        }

        container.style.animation = shakeIntensity;
    }

    showPointsEarned(points, ring) {
        const pointsDisplay = document.createElement('div');
        pointsDisplay.textContent = `+${points}`;
        pointsDisplay.style.cssText = `
            position: absolute;
            top: -30px;
            left: 50%;
            transform: translateX(-50%);
            color: #d4af37;
            font-size: 2.2rem;
            font-family: 'Cinzel', serif;
            font-weight: 900;
            pointer-events: none;
            z-index: 100;
            animation: fadeUpOut 1.4s ease-out forwards;
            text-shadow: 0 0 15px rgba(212, 175, 55, 0.8), 0 2px 4px rgba(0,0,0,0.9);
        `;

        if (!document.querySelector('#fadeUpOutStyle')) {
            const style = document.createElement('style');
            style.id = 'fadeUpOutStyle';
            style.textContent = `
                @keyframes fadeUpOut {
                    0% { opacity: 1; transform: translateX(-50%) translateY(0) scale(0.8); }
                    30% { opacity: 1; transform: translateX(-50%) translateY(-20px) scale(1.25); }
                    100% { opacity: 0; transform: translateX(-50%) translateY(-65px) scale(0.7); }
                }
            `;
            document.head.appendChild(style);
        }

        ring.appendChild(pointsDisplay);
        setTimeout(() => pointsDisplay.remove(), 1400);
    }

    showMissMessage() {
        const missDisplay = document.createElement('div');
        missDisplay.textContent = 'MISS!';
        missDisplay.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            color: #ff4d4d;
            font-family: 'Cinzel', serif;
            font-size: 3.5rem;
            font-weight: 900;
            pointer-events: none;
            z-index: 1000;
            animation: missAnimation 1.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
            text-shadow: 0 0 25px rgba(255, 77, 77, 0.8), 0 3px 6px rgba(0,0,0,0.9);
        `;

        if (!document.querySelector('#missAnimationStyle')) {
            const style = document.createElement('style');
            style.id = 'missAnimationStyle';
            style.textContent = `
                @keyframes missAnimation {
                    0% { opacity: 0; transform: translate(-50%, -50%) scale(0.4); }
                    25% { opacity: 1; transform: translate(-50%, -50%) scale(1.3); }
                    80% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
                    100% { opacity: 0; transform: translate(-50%, -50%) scale(0.7); }
                }
            `;
            document.head.appendChild(style);
        }

        document.body.appendChild(missDisplay);
        setTimeout(() => missDisplay.remove(), 1400);
    }

    updateShotHistory(result) {
        this.shotHistory.push(result);
        const track = this.elements.historyTrack;

        if (this.shotHistory.length === 1) {
            track.innerHTML = ''; // Clear default prompt
        }

        const badge = document.createElement('span');
        badge.className = 'history-badge';

        if (result === 10) {
            badge.className += ' bullseye';
            badge.textContent = '🎯 10';
        } else if (result === 'MISS') {
            badge.className += ' miss';
            badge.textContent = '❌ MISS';
        } else {
            badge.textContent = `🏹 ${result}`;
        }

        track.appendChild(badge);

        // Cap visible history at last 10 shots
        if (track.children.length > 10) {
            track.removeChild(track.firstChild);
        }
    }

    updateDisplay() {
        this.elements.scoreDisplay.textContent = this.score;
        this.elements.arrowsDisplay.textContent = this.arrows;
    }

    checkGameEnd() {
        if (this.arrows <= 0) {
            // Delay slightly for dramatic complete game over modal display
            setTimeout(() => this.endGame(), 800);
        }
    }

    endGame() {
        this.gameActive = false;
        if (this.elements.resetBtn) {
            this.elements.resetBtn.style.display = 'inline-block';
        }
        this.elements.gameOver.style.display = 'flex';
        this.elements.finalScore.textContent = this.score;

        // Dynamically customize end game comments based on performance
        const statusMsg = document.querySelector('.final-status-msg');
        if (statusMsg) {
            const accuracy = this.score / 200; // max score of 200 possible
            if (accuracy >= 0.8) {
                statusMsg.textContent = "Spectacular round! Legendary archer of the Grand Arena.";
            } else if (accuracy >= 0.5) {
                statusMsg.textContent = "Splendid round! You possess fine marksmanship skills.";
            } else {
                statusMsg.textContent = "Match complete. Practice will sharpen your focus!";
            }
        }

        this.resetBowPosition();
    }

    resetGame() {
        this.score = 0;
        this.arrows = 20; // 20 arrows on reset
        this.gameActive = true;
        this.isDragging = false;
        this.shotHistory = [];

        if (this.elements.resetBtn) {
            this.elements.resetBtn.style.display = 'none';
        }
        this.elements.gameOver.style.display = 'none';

        const track = this.elements.historyTrack;
        if (track) {
            track.innerHTML = '<span class="empty-history">Ready for your first shot...</span>';
        }

        this.resetBowPosition();
        this.updateDisplay();
    }
}

// Start the game when page loads
document.addEventListener('DOMContentLoaded', () => {
    new ArcheryGame();
});
