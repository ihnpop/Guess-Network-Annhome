const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');

// Tự động nạp toàn bộ biến từ file .env vào process.env
const envPath = path.join(__dirname, '.env');
if (typeof process.loadEnvFile === 'function' && fs.existsSync(envPath)) {
  process.loadEnvFile(envPath);
} else if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, 'utf-8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = val;
  }
}

const app = express();
const PORT = process.env.PORT || 8000;
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'admin123';
const API_KEY = process.env.API_KEY || 'mk_portal_secret_key_2026';

const dataDir = path.join(__dirname, 'data');
const uploadsDir = path.join(__dirname, 'public', 'uploads');
const defaultsDir = path.join(__dirname, 'defaults');

fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(uploadsDir, { recursive: true });

const CONFIG_FILE = path.join(dataDir, 'portal-config.json');
const USER_DEFAULT_FILE = path.join(dataDir, 'default-config.json');
const BUNDLED_DEFAULT_FILE = path.join(defaultsDir, 'default-config.json');

function readDefault() {
  if (fs.existsSync(USER_DEFAULT_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(USER_DEFAULT_FILE, 'utf-8'));
    } catch (_) {}
  }
  if (fs.existsSync(BUNDLED_DEFAULT_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(BUNDLED_DEFAULT_FILE, 'utf-8'));
    } catch (_) {}
  }
  return {
    version: 2,
    pageSettings: {
      title: "Wi-Fi dành cho khách",
      bgColor: "#0B1530",
      bgImage: "/assets/quiet-signal-bg.jpg",
      cardStyle: "glass",
      cardColor: "#0F1C3F",
      cardOpacity: 0.72,
      accent: "#E2C27A",
      maxWidth: 420
    },
    elements: []
  };
}

// 1. Tự động khôi phục default-config.json vào thư mục data nếu chưa có (khi mount volume mới)
if (!fs.existsSync(USER_DEFAULT_FILE) && fs.existsSync(BUNDLED_DEFAULT_FILE)) {
  try {
    fs.copyFileSync(BUNDLED_DEFAULT_FILE, USER_DEFAULT_FILE);
  } catch (err) {
    console.warn('Không thể copy file default-config.json:', err.message);
  }
}

// 2. Tự động khởi tạo portal-config.json từ bản mẫu đã cấu hình nếu thư mục data trống
if (!fs.existsSync(CONFIG_FILE)) {
  const bundledPortal = path.join(defaultsDir, 'portal-config.json');
  if (fs.existsSync(bundledPortal)) {
    try {
      fs.copyFileSync(bundledPortal, CONFIG_FILE);
    } catch (_) {
      fs.writeFileSync(CONFIG_FILE, JSON.stringify(readDefault(), null, 2), 'utf-8');
    }
  } else {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(readDefault(), null, 2), 'utf-8');
  }
}

// 3. Tự động sao chép tài nguyên mẫu (ảnh/video) vào uploads nếu thư mục uploads đang rỗng
const bundledUploadsDir = path.join(defaultsDir, 'uploads');
if (fs.existsSync(bundledUploadsDir)) {
  try {
    const files = fs.readdirSync(bundledUploadsDir);
    for (const f of files) {
      const dest = path.join(uploadsDir, f);
      if (!fs.existsSync(dest)) {
        fs.copyFileSync(path.join(bundledUploadsDir, f), dest);
      }
    }
  } catch (_) {}
}

// ---------- Basic Auth / API Key cho khu vực quản trị ----------
function requireAdmin(req, res, next) {
  const apiKeyHeader = req.headers['x-api-key'];
  if (API_KEY && apiKeyHeader === API_KEY) return next();

  const header = req.headers.authorization || '';
  const [scheme, encoded] = header.split(' ');
  if (API_KEY && scheme === 'Bearer' && encoded === API_KEY) return next();

  if (scheme === 'Basic' && encoded) {
    const [user, ...rest] = Buffer.from(encoded, 'base64').toString('utf-8').split(':');
    if (user === ADMIN_USER && rest.join(':') === ADMIN_PASS) return next();
  }
  res.set('WWW-Authenticate', 'Basic realm="Portal Studio", charset="UTF-8"');
  return res.status(401).send('Yêu cầu đăng nhập quản trị');
}

app.use(cors());
app.use(express.json({ limit: process.env.JSON_LIMIT || '2mb' }));

// admin.html chỉ phục vụ qua route /admin (có bảo vệ)
app.get(['/admin', '/admin/', '/admin.html'], requireAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.use(express.static(path.join(__dirname, 'public'), { index: 'index.html' }));

// Font tự host (khách chưa đăng nhập không truy cập được Google Fonts)
app.use('/fonts', express.static(path.join(__dirname, 'node_modules', '@fontsource'), { maxAge: '30d' }));

// Phục vụ trang khách cho các đường dẫn thông dụng /login, /login.html
app.get(['/login', '/login.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ---------- Upload ảnh & video ----------
const ALLOWED_EXT = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.mp4', '.webm'];
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const prefix = file.mimetype.startsWith('video/') ? 'vid_' : 'img_';
      cb(null, `${prefix}${Date.now()}_${Math.round(Math.random() * 1e6)}${ext}`);
    }
  }),
  limits: { fileSize: Number(process.env.MAX_UPLOAD_BYTES) || 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const isMedia = file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/');
    const ok = ALLOWED_EXT.includes(ext) && isMedia;
    cb(ok ? null : new Error('Chỉ chấp nhận file ảnh (PNG, JPG, WEBP, GIF) hoặc video (MP4, WEBM)'), ok);
  }
});

// ---------- API ----------
app.get('/api/config', (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    res.json(JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8')));
  } catch (err) {
    res.json(readDefault());
  }
});

app.get('/api/config/default', requireAdmin, (req, res) => res.json(readDefault()));

app.post('/api/config', requireAdmin, (req, res) => {
  const cfg = req.body;
  if (!cfg || typeof cfg !== 'object' || !Array.isArray(cfg.elements) || typeof cfg.pageSettings !== 'object') {
    return res.status(400).json({ error: 'Cấu hình không hợp lệ' });
  }

  // Kiểm tra điều kiện bắt buộc: nếu chọn xác thực Xem video thì trên trang phải có khối video có nguồn phát
  const gate = cfg.pageSettings.authGate || {};
  if (gate.mode === 'video') {
    const hasValidVideo = cfg.elements.some((el) => el && el.type === 'video' && String(el.src || '').trim().length > 0);
    if (!hasValidVideo) {
      return res.status(400).json({
        error: 'Chế độ xác thực "Xem video" yêu cầu phải có ít nhất 1 khối Video (đã có file video) trên trang!'
      });
    }
  }

  try {
    const tmp = CONFIG_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(cfg, null, 2), 'utf-8');
    fs.renameSync(tmp, CONFIG_FILE);
    res.json({ success: true, savedAt: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ error: 'Không ghi được file cấu hình' });
  }
});

app.post('/api/upload', requireAdmin, (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      const msg = err.code === 'LIMIT_FILE_SIZE' ? 'File vượt quá dung lượng tối đa (50MB)' : err.message;
      return res.status(400).json({ error: msg });
    }
    if (!req.file) return res.status(400).json({ error: 'Không tìm thấy file tải lên' });

    const filePath = req.file.path;
    if (req.file.mimetype && req.file.mimetype.startsWith('video/')) {
      const tmpPath = filePath + '.opt.mp4';
      const winFfmpeg = 'C:\\Users\\P0P\\.antigravity-ide\\extensions\\kilocode.kilo-code-7.8.27-win32-x64\\bin\\ffmpeg.exe';
      const ffmpegBin = process.env.FFMPEG_PATH || (fs.existsSync(winFfmpeg) ? winFfmpeg : 'ffmpeg');

      execFile(ffmpegBin, ['-i', filePath, '-vf', 'scale=720:-2', '-c:v', 'libx264', '-crf', '27', '-preset', 'fast', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', tmpPath, '-y'], (fErr) => {
        if (!fErr && fs.existsSync(tmpPath)) {
          try { fs.renameSync(tmpPath, filePath); } catch (_) {}
          return res.json({ success: true, url: `/uploads/${req.file.filename}` });
        }
        // Fallback qtfaststart nếu không gọi được ffmpeg
        execFile('python', ['-m', 'qtfaststart', filePath, tmpPath], (pErr) => {
          if (!pErr && fs.existsSync(tmpPath)) {
            try { fs.renameSync(tmpPath, filePath); } catch (_) {}
          }
          res.json({ success: true, url: `/uploads/${req.file.filename}` });
        });
      });
      return;
    }
    res.json({ success: true, url: `/uploads/${req.file.filename}` });
  });
});

// Fallback: điều hướng mọi đường dẫn khác của trang khách về index.html (tránh lỗi 404)
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/admin') || req.path.startsWith('/fonts') || req.path.startsWith('/uploads')) {
    return next();
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log('\n======================================================');
  console.log(' MikroTik External Captive Portal đang chạy');
  console.log(` Trang khách : http://localhost:${PORT}`);
  console.log(` Trang admin : http://localhost:${PORT}/admin`);
  console.log('======================================================\n');
});
