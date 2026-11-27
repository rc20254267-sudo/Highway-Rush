(() => {
  const canvas = document.getElementById("road");
  const ctx = canvas.getContext("2d");
  const $ = (id) => document.getElementById(id);

  const W = 480, H = 680;
  const roadL = 65, roadR = 415, laneW = 350 / 3;
  const trafficColors = ["#f5b52d", "#40b9dc", "#a78bfa", "#e7e9ed", "#36b86e"];

  let player, traffic, score, best = 0, speed, offset;
  let playing = false, paused = false, last = 0, spawn = 0;
  const keys = { left: false, right: false };

  try { best = Number(localStorage.getItem("highwayRushBest")) || 0; } catch (_) {}
  $("best").textContent = best;

  function reset() {
    player = { x: 240, y: 555, w: 43, h: 76 };
    traffic = [];
    score = 0;
    speed = 5;
    offset = 0;
    spawn = 0;
    $("score").textContent = "0";
    $("speed").textContent = "5";
  }

  function drawCar(x, y, color, isPlayer = false) {
    ctx.save();
    ctx.translate(x, y);

    // Wheels
    ctx.fillStyle = "#080d0c";
    ctx.fillRect(-25, 12, 8, 20);
    ctx.fillRect(17, 12, 8, 20);
    ctx.fillRect(-25, 52, 8, 17);
    ctx.fillRect(17, 52, 8, 17);

    // Car body and windows
    ctx.fillStyle = isPlayer ? "#f04444" : color;
    ctx.beginPath();
    ctx.roundRect(-21, 0, 42, 76, 9);
    ctx.fill();

    ctx.fillStyle = isPlayer ? "#9ce5ed" : "#a9d9e0";
    ctx.beginPath();
    ctx.roundRect(-15, 12, 30, 20, 5);
    ctx.fill();

    ctx.fillStyle = "#273b42";
    ctx.fillRect(-15, 39, 30, 15);

    // Lights
    ctx.fillStyle = "#fff3b0";
    ctx.fillRect(-16, 3, 8, 5);
    ctx.fillRect(8, 3, 8, 5);
    ctx.fillStyle = "#ed4848";
    ctx.fillRect(-16, 67, 8, 5);
    ctx.fillRect(8, 67, 8, 5);
    ctx.restore();
  }

  function drawRoad() {
    ctx.fillStyle = "#277647";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#353a3c";
    ctx.fillRect(roadL, 0, 350, H);

    // Road edges
    ctx.fillStyle = "#e7e5d8";
    ctx.fillRect(roadL, 0, 5, H);
    ctx.fillRect(roadR - 5, 0, 5, H);

    // Moving road markings and kerbs
    for (let y = -50 + (offset % 70); y < H; y += 70) {
      for (const x of [roadL, roadR - 10]) {
        ctx.fillStyle = Math.floor((y + offset) / 70) % 2 ? "#e9e8e0" : "#e14e48";
        ctx.fillRect(x, y, 10, 35);
      }
      for (let i = 1; i <= 2; i++) {
        ctx.fillStyle = "#d2d3c8";
        ctx.fillRect(roadL + i * laneW - 2, y, 4, 37);
      }
    }

    // Simple roadside trees
    for (let y = -30 + (offset % 155); y < H; y += 155) {
      for (const x of [24, 445]) {
        ctx.fillStyle = "#583b26";
        ctx.fillRect(x + 10, y + 18, 7, 24);
        ctx.fillStyle = "#17603a";
        ctx.beginPath();
        ctx.arc(x + 13, y + 12, 17, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function draw() {
    drawRoad();
    traffic.forEach(car => drawCar(car.x, car.y, car.color));
    if (player) drawCar(player.x, player.y, "#f04444", true);
  }

  function collided(a, b) {
    return Math.abs(a.x - b.x) < 34 &&
           Math.abs((a.y + 38) - (b.y + 38)) < 60;
  }

  function endGame() {
    playing = false;
    $("final").textContent = Math.floor(score);
    if (score > best) {
      best = Math.floor(score);
      $("best").textContent = best;
      try { localStorage.setItem("highwayRushBest", best); } catch (_) {}
    }
    $("over").classList.remove("hidden");
  }

  function gameLoop(timestamp) {
    if (!playing || paused) return;

    const dt = Math.min((timestamp - last) / 16.67 || 1, 2.5);
    last = timestamp;

    score += dt;
    speed = Math.min(5 + score / 250, 14);
    $("score").textContent = Math.floor(score);
    $("speed").textContent = speed.toFixed(1);
    offset += speed * dt;

    const direction = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    player.x += direction * 6.5 * dt;
    player.x = Math.max(roadL + 30, Math.min(roadR - 30, player.x));

    spawn += dt;
    if (spawn > Math.max(29, 76 - score / 30)) {
      spawn = 0;
      const lane = Math.floor(Math.random() * 3);
      const x = roadL + laneW * (lane + 0.5);
      if (!traffic.some(car => Math.abs(car.x - x) < 30 && car.y < 145)) {
        traffic.push({
          x, y: -90,
          color: trafficColors[Math.floor(Math.random() * trafficColors.length)],
          v: speed * (0.78 + Math.random() * 0.3)
        });
      }
    }

    traffic.forEach(car => car.y += (speed * 0.75 + car.v * 0.24) * dt);
    traffic = traffic.filter(car => car.y < H + 100);

    for (const car of traffic) {
      if (collided(player, car)) {
        endGame();
        break;
      }
    }

    draw();
    if (playing && !paused) requestAnimationFrame(gameLoop);
  }

  function startGame() {
    reset();
    paused = false;
    playing = true;
    $("intro").classList.add("hidden");
    $("over").classList.add("hidden");
    $("pause").textContent = "Ⅱ PAUSE";
    last = performance.now();
    requestAnimationFrame(gameLoop);
  }

  function togglePause() {
    if (!playing) return;
    paused = !paused;
    $("pause").textContent = paused ? "▶ RESUME" : "Ⅱ PAUSE";
    if (!paused) {
      last = performance.now();
      requestAnimationFrame(gameLoop);
    }
  }

  $("start").addEventListener("click", startGame);
  $("again").addEventListener("click", startGame);
  $("pause").addEventListener("click", togglePause);

  window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();
    if (["arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    if (key === "arrowleft" || key === "a") keys.left = true;
    if (key === "arrowright" || key === "d") keys.right = true;
    if (key === " " && !event.repeat) {
      if (!playing) startGame();
      else togglePause();
    }
  });

  window.addEventListener("keyup", event => {
    const key = event.key.toLowerCase();
    if (key === "arrowleft" || key === "a") keys.left = false;
    if (key === "arrowright" || key === "d") keys.right = false;
  });

  window.addEventListener("blur", () => {
    keys.left = false;
    keys.right = false;
  });

  // Hold the on-screen buttons for continuous steering on touch devices.
  for (const [id, direction] of [["left", "left"], ["right", "right"]]) {
    const button = $(id);
    button.addEventListener("pointerdown", event => {
      event.preventDefault();
      keys[direction] = true;
      button.setPointerCapture(event.pointerId);
    });
    const release = event => {
      event.preventDefault();
      keys[direction] = false;
    };
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", () => { keys[direction] = false; });
  }

  reset();
  draw();
})();
