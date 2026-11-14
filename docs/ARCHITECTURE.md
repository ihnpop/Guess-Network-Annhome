# System Architecture — MikroTik External Captive Portal

Tài liệu thiết kế kiến trúc hệ thống theo chuẩn **Senior Architect**.

---

## 1. Kiến trúc tổng thể (System Topology)

```mermaid
flowchart LR
    subgraph LAN["Mạng Guest Wi-Fi (MikroTik RouterOS)"]
        Guest["📱 Thiết bị Khách (Guest)"]
        Router["🌐 MikroTik Hotspot<br/>(mikrotik-files/login.html)"]
    end

    subgraph PortalServer["External Captive Portal Server (Node.js / Express)"]
        App["src/app.js<br/>Express Application"]
        Auth["src/middleware/auth.js<br/>Timing-Safe Basic Auth"]
        Validator["src/validators/portalValidator.js<br/>Schema & XSS Sanitizer"]
        Service["src/services/configService.js<br/>In-Memory Cache + Atomic FS"]
        Storage[("data/portal-config.json<br/>public/uploads/*")]
    end

    Admin["💻 Quản trị viên (/admin)"]

    Guest -->|"1. Kết nối Wi-Fi (Chưa xác thực)"| Router
    Router -->|"2. Redirect kèm $(link-login-only), $(mac)"| App
    App -->|"3. Trả giao diện + Font tự host"| Guest
    Guest -->|"4. Bấm Kết nối (POST credentials/Trial)"| Router

    Admin -->|"Thiết kế & Lưu bố cục"| Auth
    Auth --> Validator
    Validator --> Service
    Service --> Storage
```

---

## 2. Phân tách các tầng (Layered Architecture)

Mã nguồn được tách thành các tầng độc lập (Separation of Concerns) giúp dễ bảo trì, kiểm thử và mở rộng:

```text
├── server.js                        # Entrypoint & Graceful Shutdown (SIGINT/SIGTERM)
├── src/
│   ├── app.js                       # Khởi tạo Express, kết nối Middleware & Routes
│   ├── config/
│   │   └── env.js                   # Quản lý tập trung biến môi trường & hằng số
│   ├── middleware/
│   │   ├── auth.js                  # HTTP Basic Auth chống Timing Attack (crypto.timingSafeEqual)
│   │   ├── errorHandler.js          # Xử lý lỗi tập trung & chuẩn hóa JSON Error Response
│   │   ├── security.js              # Security Headers (nosniff, X-Frame-Options) & Rate Limiter
│   │   └── upload.js                # Kiểm soát Multer Upload (chặn SVG XSS, giới hạn dung lượng)
│   ├── routes/
│   │   └── apiRoutes.js             # Định tuyến REST API (/api/health, /api/config, /api/upload)
│   ├── services/
│   │   └── configService.js         # Business Logic: In-Memory Cache + Ghi file nguyên tử (Atomic Write)
│   ├── validators/
│   │   └── portalValidator.js       # Kiểm tra Schema, giới hạn thông số & lọc URL độc hại
│   └── utils/
│       ├── errors.js                # Lớp AppError chuẩn hóa mã lỗi
│       └── logger.js                # Structured Logger
├── views/
│   └── admin.html                   # Giao diện Portal Studio (Bảo vệ ngoài thư mục public)
├── public/                          # Tài nguyên tĩnh phục vụ khách (CSS, JS, Assets, Uploads)
└── tests/
    └── portal.test.js               # Bộ kiểm thử tích hợp tự động (Node Test Runner)
```

---

## 3. Các quyết định kiến trúc & Bảo mật trọng tâm (ADRs)

1. **Tự host toàn bộ Font & Tài nguyên (Offline-First Walled Garden):**
   * *Vấn đề:* Khách kết nối vào mạng Guest Wi-Fi chưa có quyền truy cập Internet nên không thể tải Google Fonts hoặc CDN ngoài.
   * *Giải pháp:* Đóng gói `@fontsource` (`Playfair Display`, `Be Vietnam Pro`, `Inter`) và phục vụ trực tiếp qua `/fonts` với `Cache-Control: max-age=30d, immutable`.

2. **Chống tấn công Timing Attack & Cô lập trang Admin:**
   * *Vấn đề:* So sánh chuỗi mật khẩu bằng toán tử `===` thông thường có thể bị dò qua thời gian phản hồi; đặt `admin.html` trong `public/` dễ bị lộ nếu cấu hình sai route.
   * *Giải pháp:* Sử dụng `crypto.timingSafeEqual` trong `src/middleware/auth.js` và di chuyển `admin.html` vào thư mục `views/` nằm ngoài `express.static`.

3. **Ngăn chặn Stored XSS qua cấu hình & File Upload:**
   * *Vấn đề:* File `.svg` tải lên có thể chứa mã `<script>` độc hại; cấu hình JSON có thể bị chèn `javascript:alert(1)` vào `href` hoặc `src`.
   * *Giải pháp:*
     * Loại bỏ `.svg` khỏi danh sách upload của Multer (chỉ cho phép `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`).
     * Bộ lọc `portalValidator.js` kiểm tra chặt chẽ toàn bộ cây phần tử (`elements`) và `pageSettings` ở phía Server, đồng thời kiểm tra lại ở `portal-render.js` phía Client.

4. **Hiệu năng đọc/ghi bất đồng bộ (In-Memory Cache + Atomic Write):**
   * *Vấn đề:* Dùng `fs.readFileSync` trên mỗi lượt khách vào trang chủ gây nghẽn Event Loop khi có hàng trăm khách bắt Wi-Fi cùng lúc.
   * *Giải pháp:* `configService.js` giữ cấu hình trong RAM (`this.cache`) để phản hồi `GET /api/config` tức thì (< 1ms), và khi Admin lưu cấu hình sẽ ghi bất đồng bộ ra file tạm `.tmp` rồi `rename` nguyên tử để không bao giờ làm hỏng file JSON khi mất điện.

