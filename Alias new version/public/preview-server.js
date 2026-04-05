/**
 * preview-server.js
 * Простой сервер для предпросмотра дизайна (без реального socket.io бекенда)
 * Запуск: node preview-server.js
 * Затем открыть: http://localhost:3000
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME = {
  '.html': 'text/html',
  '.css':  'text/css',
  '.js':   'application/javascript',
  '.jsx':  'application/javascript',
  '.png':  'image/png',
  '.mp3':  'audio/mpeg',
  '.json': 'application/json',
};

// Простая HTML-страница для предпросмотра дизайна (без socket.io)
const PREVIEW_HTML = `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <title>Alias — предпросмотр дизайна</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@400;700;900&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
  <link href="https://fonts.googleapis.com/icon?family=Material+Icons" rel="stylesheet">
  <link rel="stylesheet" href="/alias/style.css">
  <style>
    .preview-note {
      position: fixed; top: 12px; left: 50%; transform: translateX(-50%);
      background: rgba(123,94,167,0.9); color: #fff;
      padding: 6px 16px; border-radius: 20px;
      font-family: 'Inter', sans-serif; font-size: 12px;
      z-index: 999; white-space: nowrap;
    }
    .preview-section { padding: 16px 20px 4px; font-family: 'Inter', sans-serif; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; color: rgba(240,238,255,0.3); }
  </style>
</head>
<body>
  <div class="preview-note">🎨 Предпросмотр дизайна — без реального сервера</div>

  <div class="game">
    <div class="game-board active">

      <!-- LOBBY: команды -->
      <div class="preview-section">Лобби — команды и счёт</div>
      <div class="teams-pane">
        <div class="team-list started">
          <div class="team current">
            <div class="score">Score: 12 <span class="word-points active positive">3</span></div>
            <div class="players-container">
              <div class="player self current">Алекс</div>
              <div class="player ready">Маша</div>
              <div class="player offline">Петя</div>
            </div>
          </div>
          <div class="team goal-reached">
            <div class="score">Score: 38</div>
            <div class="players-container">
              <div class="player">Катя</div>
              <div class="player assistant">Дима</div>
            </div>
          </div>
          <div class="team winner">
            <div class="score">Score: 42 🏆</div>
            <div class="players-container">
              <div class="player">Вова</div>
              <div class="player ready">Оля</div>
            </div>
          </div>
          <div class="team join"></div>
        </div>

        <!-- Spectators -->
        <div class="spectators-section active">
          <div class="spectators">
            <div class="player">Зритель1</div>
            <div class="player">Зритель2</div>
          </div>
        </div>
      </div>

      <!-- SETTINGS PANEL -->
      <div class="preview-section">Панель настроек (хост)</div>
      <div style="display:flex;justify-content:center;padding:0 20px 20px">
        <div class="game-settings">
          <div class="little-controls">
            <i class="material-icons">timer</i>
            <div>Время: <input type="number" value="60"></div>
            <i class="material-icons">flag</i>
            <div>До победы: <input type="number" value="40"></div>
          </div>
          <div class="start-game-buttons">
            <div class="settings-button level-selected"><i class="material-icons">pets</i>Easy</div>
            <div class="settings-button"><i class="material-icons">child_friendly</i>Normal</div>
            <div class="settings-button"><i class="material-icons">school</i>Hard</div>
            <div class="settings-button"><i class="material-icons">whatshot</i>Insane</div>
          </div>
          <div class="start-game-buttons row-2">
            <div class="team-mode settings-button level-selected">team</div>
            <div class="team-mode settings-button">solo</div>
            <div class="team-mode settings-button">deaf</div>
            <div class="custom-game-button settings-button"><i class="material-icons">accessible</i>Custom</div>
            <div class="ranked-game-button settings-button"><i class="material-icons">emoji_events</i>Ranked</div>
          </div>
        </div>
      </div>

      <!-- PLAYING PHASE: timer + words -->
      <div class="preview-section">Игровой процесс — таймер и слова</div>
      <div style="text-align:center;padding-bottom:20px">
        <div class="timer">01:23</div>
        <div class="words counting">
          <div class="word">&nbsp;Слон&nbsp;<input class="positive" type="number" value="1"></div>
          <div class="word">&nbsp;Велосипед&nbsp;<input class="negative" type="number" value="-1"></div>
          <div class="word">&nbsp;Парашют&nbsp;<input type="number" value="0"></div>
          <div class="word reported">&nbsp;Кенгуру&nbsp;<input type="number" value="0"></div>
        </div>
      </div>

      <!-- ACTION PANE -->
      <div class="preview-section">Кнопки действий</div>
      <div class="control-pane">
        <div class="action-pane">
          <div class="status-text">Ваш ход — объясняйте!</div>
          <div class="button-action active">Следующее слово →</div>
        </div>
      </div>

    </div>
  </div>

  <!-- HOST CONTROLS -->
  <div class="host-controls">
    <div class="host-controls-menu">
      <i class="material-icons host-button">sync</i>
      <i class="material-icons host-button">pause</i>
      <i class="material-icons host-button">edit</i>
      <i class="material-icons host-button">brightness_2</i>
    </div>
    <i class="material-icons">settings</i>
  </div>

  <!-- SNACKBAR -->
  <div id="snackbar" class="show">Слово «Велосипед» перемещено в Normal</div>

</body>
</html>`;

const server = http.createServer((req, res) => {
  let urlPath = req.url.split('?')[0];

  // Root → preview
  if (urlPath === '/' || urlPath === '') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(PREVIEW_HTML);
    return;
  }

  // /alias/... → serve from public/
  if (urlPath.startsWith('/alias/')) {
    const filePath = path.join(PUBLIC_DIR, urlPath.slice('/alias/'.length));
    const ext = path.extname(filePath);
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'text/plain' });
      res.end(data);
    });
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`\n✅  Сервер запущен!`);
  console.log(`🎨  Предпросмотр дизайна: http://localhost:${PORT}\n`);
});
