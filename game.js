const startScreen = document.querySelector('#start-screen')
const startBtn = document.querySelector('#start-btn')
const canvas = document.querySelector('#game')
const game = canvas.getContext('2d')
const btnUp = document.querySelector('#up')
const btnLeft = document.querySelector('#left')
const btnRight = document.querySelector('#right')
const btnDown = document.querySelector('#down')
const spanLives = document.querySelector('#lives')
const spanTime = document.querySelector('#time')
const spanRecord = document.querySelector('#record')
const result = document.querySelector('#result')
let canvasSize
let elementsSize
let level = 0
let lives = 3
let enemiesPositions = []
let particles = []
let gameOver = false
let timeStart
let timePlayer
let timeInterval
let pausedTime = 0
let elapsedTime = 0
let gameFinished = false
const playerPosition = {
    x: undefined,
    y: undefined
}
const giftPosition = {
    x: undefined,
    y: undefined
}

window.addEventListener('load', setCanvasSize)
window.addEventListener('resize', () => {
    setCanvasSize()
    drawCurrentState()
})
document.addEventListener('keydown', moveByKeys)
btnUp.addEventListener('click', moveUp)
btnLeft.addEventListener('click', moveLeft)
btnRight.addEventListener('click', moveRight)
btnDown.addEventListener('click', moveDown)
startBtn.addEventListener('click', () => {
    startScreen.classList.add('hidden')

    setTimeout(() => {
        startScreen.style.display = 'none'
        setCanvasSize()
        startGame()
        canvas.style.transform = "scale(1)"
    }, 600)
})

function setCanvasSize() {
    canvasSize = Math.min(window.innerWidth, window.innerHeight) * 0.7
    elementsSize = (canvasSize - 1 * 9) / 10

    canvas.setAttribute('width', canvasSize)
    canvas.setAttribute('height', canvasSize)
}

function drawCurrentState() {
    game.font = `${elementsSize}px Verdana`

    const mapString = maps[level]
    const map = mapString.match(/[IXO\-]+/g).map(row => row.split(""))

    if (!mapString) {
        gameWin()
        return
    }

    if (!map) {
        gameWin()
        return
    }

    game.clearRect(0, 0, canvasSize, canvasSize)

    map.forEach((row, rowI) => {
        row.forEach((col, colI) => {
            const emoji = emojis[col]

            if (col === 'O') {
                if (playerPosition.x === undefined && playerPosition.y === undefined) {
                    playerPosition.x = colI
                    playerPosition.y = rowI
                }
            } else if (col === 'I') {
                giftPosition.x = colI
                giftPosition.y = rowI
            } else if (col === 'X') {
                enemiesPositions.push({
                    x: colI,
                    y: rowI
                })
            }

            const isPlayerCollision = col === 'X' && playerPosition.x === colI && playerPosition.y === rowI

            if(!isPlayerCollision) {
                game.fillText(
                    emoji,
                    elementsSize * colI,
                    elementsSize * rowI + elementsSize
                )
            }
        })
    })

    movePlayer()
}

function startGame() {
    if (!timeStart) {
        timeStart = Date.now()
        timeInterval = setInterval(showTime, 100)
        showRecord()
    }

    showLives()

    enemiesPositions = []

    drawCurrentState()
}

function movePlayer() {
    const giftCollision = playerPosition.x === giftPosition.x && playerPosition.y === giftPosition.y
    const bombCollision = enemiesPositions.find(enemy => enemy.x === playerPosition.x && enemy.y === playerPosition.y)

    if (bombCollision) {
        game.fillText(
            emojis['BOMB_COLLISION'],
            playerPosition.x * elementsSize,
            playerPosition.y * elementsSize + elementsSize
        )

        setTimeout(() => {
            levelFail()
        }, 200)

        return
    }

    game.fillText(
        emojis['PLAYER'],
        playerPosition.x * elementsSize,
        playerPosition.y * elementsSize + elementsSize
    )

    if (giftCollision) {
        setTimeout(() => {
            levelWin()
        }, 100)
        return
    }

    if (bombCollision) {
        setTimeout(() => {
            levelFail()
        }, 300)

        return
    }
}

function createPortalParticles() {
    particles = []

    const centerX = canvasSize / 2
    const centerY = canvasSize / 2

    for (let i = 0; i < 80; i++) {
        particles.push({
            x: centerX,
            y: centerY,
            size: Math.random() * 4 + 2,
            speedX: (Math.random() - 0.5) * 8,
            speedY: (Math.random() - 0.5) * 8,
            life: 60,
            color: `hsl(${Math.random() * 360}, 100%, 60%)`
        })
    }
}

function drawParticles() {
    particles.forEach((p, index) => {
        game.fillStyle = p.color

        game.beginPath()
        game.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        game.fill()

        p.x += p.speedX
        p.y += p.speedY
        p.life--
        p.size *= 0.96

        if (p.life <= 0) {
            particles.splice(index, 1)
        }
    })
}

function resetGame() {
    lives = 3
    gameOver = false

    resetPlayer()

    giftPosition.x = undefined
    giftPosition.y = undefined

    enemiesPositions = []
    particles = []
}

function portalEffect(callback) {
    createPortalParticles()

    let frame = 0

    function animate() {
        game.clearRect(0, 0, canvasSize, canvasSize)

        drawParticles()

        frame++

        if (frame < 60) {
            requestAnimationFrame(animate)
        } else {
            callback()
        }
    }

    animate()
}

function levelWin() {
    const isLastLevel = !maps[level + 1]

    if (isLastLevel) {
        clearInterval(timeInterval)
        timePlayer = Date.now() - timeStart - pausedTime

        setTimeout(() => {
            gameWin()
        }, 1000)

        return
    }

    clearInterval(timeInterval)

    const pauseStart = Date.now()

    showLevelMessage('🎉 ¡Subiste de nivel!')

    portalEffect(() => {
        pausedTime += Date.now() - pauseStart
        level++
        resetGame()
        timeInterval = setInterval(showTime, 100)
        startGame()
    })
}

function levelFail() {
    if (gameOver) return

    lives--

    showLives()

    if (lives <= 0) {
        gameOver = true

        clearInterval(timeInterval)

        setTimeout(() => {
            showGameOver()
        }, 1000)

        return
    }

    resetPlayer()
    startGame()
}

function gameWin() {
    if (gameFinished) return
    gameFinished = true

    clearInterval(timeInterval)

    const playerTime = Date.now() - timeStart - pausedTime
    const recordTime = localStorage.getItem('record_time')
    let isNewRecord = false

    if (!recordTime) {
        isNewRecord = true
        localStorage.setItem('record_time', playerTime)
    } else if (playerTime < recordTime) {
        isNewRecord = true
        localStorage.setItem('record_time', playerTime)
        showRecord()
    }

    showWinScreen(playerTime, isNewRecord)
}

function showLevelMessage(text) {
    const msg = document.createElement('div')
    msg.classList.add('level-message')
    msg.textContent = text

    document.body.appendChild(msg)

    setTimeout(() => {
        msg.classList.add('hide')
    }, 800)

    setTimeout(() => {
        msg.remove()
    }, 1200)
}

function showWinScreen(playerTime, isNewRecord) {
    const overlay = document.createElement('div')
    overlay.classList.add('win-screen')

    const title = document.createElement('h1')
    title.textContent = `${emojis['WIN']} ¡VICTORIA!`

    const subtitle = document.createElement('p')

    if (isNewRecord) {
        subtitle.textContent = `🔥 NUEVO RÉCORD: ${(playerTime / 1000).toFixed(1)}s`
    } else {
        const record = localStorage.getItem('record_time')
        subtitle.textContent = `Tu tiempo: ${(playerTime / 1000).toFixed(1)}s | Récord: ${(record / 1000).toFixed(1)}s`
    }

    const btnRestart = document.createElement("button")
    btnRestart.textContent = 'Jugar de nuevo'

    const btnExit = document.createElement("button")
    btnExit.textContent = 'Salir'

    const container = document.createElement('div')
    container.classList.add('win-buttons')

    container.appendChild(btnRestart)
    container.appendChild(btnExit)

    overlay.appendChild(title)
    overlay.appendChild(subtitle)
    overlay.appendChild(container)

    document.body.appendChild(overlay)

    btnRestart.addEventListener('click', () => {
        level = 0
        lives = 3
        resetTime()
        resetGame()
        gameFinished = false
        overlay.remove()
        startGame()
    })

    btnExit.addEventListener('click', () => {
        location.reload()
    })
}

function showGameOver() {
    const overlay = document.createElement('div')
    overlay.classList.add('game-over')

    const title = document.createElement('h1')
    title.textContent = `${emojis['GAME_OVER']} ¡PERDISTE!`

    const btnContinue = document.createElement('button')
    btnContinue.textContent = 'Continuar'

    const btnExit = document.createElement('button')
    btnExit.textContent = 'Salir'

    const buttons = document.createElement('div')
    buttons.classList.add('game-over-buttons')

    buttons.appendChild(btnContinue)
    buttons.appendChild(btnExit)

    overlay.appendChild(title)
    overlay.appendChild(buttons)

    document.body.appendChild(overlay)

    btnContinue.addEventListener('click', () => {
        lives = 3
        level = 0
        gameOver = false
        resetPlayer()
        resetTime()
        overlay.remove()
        startGame()
    })

    btnExit.addEventListener('click', () => {
        location.reload()
    })
}

function resetPlayer() {
    playerPosition.x = undefined
    playerPosition.y = undefined
}

function resetTime() {
    clearInterval(timeInterval)
    timeStart = undefined
    timePlayer = undefined
    pausedTime = 0
}

function showLives() {
    const safeLives = Math.max(0, lives)
    spanLives.innerHTML = emojis['HEART'].repeat(safeLives)
}

function showTime() {
    elapsedTime = Date.now() - timeStart - pausedTime
    spanTime.innerHTML = (elapsedTime / 1000).toFixed(1) + 's'
}

function showRecord() {
    const record = localStorage.getItem('record_time')

    if (!record) {
        spanRecord.innerHTML = '0.0s'
    } else {
        spanRecord.innerHTML = (record / 1000).toFixed(1) + 's'
    }
}

function moveByKeys(event) {
    const moveFunctions = {
        ArrowUp: moveUp,
        ArrowLeft: moveLeft,
        ArrowRight: moveRight,
        ArrowDown: moveDown,
    }

    const moveFunction = moveFunctions[event.key]
    if (moveFunction) {
        moveFunction()
    }

    event.preventDefault()
}

function moveUp() {
    if (playerPosition.y <= 0) {
        return
    }

    playerPosition.y -= 1
    startGame()
}

function moveLeft() {
    if (playerPosition.x <= 0) {
        return
    }

    playerPosition.x -= 1
    startGame()
}

function moveRight() {
    if (playerPosition.x >= 9) {
        return
    }

    playerPosition.x += 1
    startGame()
}

function moveDown() {
    if (playerPosition.y >= 9) {
        return
    }

    playerPosition.y += 1
    startGame()
}