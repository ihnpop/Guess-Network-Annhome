# Tài Liệu Thiết Kế Triển Khai Wi-Fi Guest Captive Portal Cho Tòa Nhà 5 Tầng

**Ngày lập**: 2026-11-25  
**Trạng thái**: Chờ phê duyệt (Draft Design Doc)  
**Phạm vi**: Chuyển từ môi trường demo (MikroTik CHR máy ảo + Wi-Fi Viettel) sang triển khai thực tế cho tòa nhà 5 tầng, giữ nguyên dây mạng hiện hữu (**Phương án B**), thiết kế **2 hướng kiến trúc Host tách biệt** (Hướng 1: Tự host trên máy văn phòng | Hướng 2: Host trên VPS).

---

## 1. Mục tiêu, Phi mục tiêu & Rủi ro cần tránh

### Mục tiêu (Goals)
- Phát sóng Wi-Fi Guest có trang chào Captive Portal (`tuanp0p/guest-network:latest`, hỗ trợ xem video quảng cáo / đếm ngược / voucher) ổn định trên hạ tầng thật của tòa nhà.
- **Không rút hay đi lại dây mạng** hiện có tại tủ tầng 4 (**Phương án B**).
- **Điều khiển bật/tắt Wi-Fi Guest linh hoạt theo từng tầng** (hôm nay tầng 1–2, ngày mai chuyển sang tầng 3–4) trong vòng 10 giây qua **Ruijie Cloud**, không cần đụng lại MikroTik hay dây LAN.
- **Tách ly hoàn toàn mạng Khách (VLAN 20)** khỏi mạng nội bộ nhân viên (không ping, không thấy máy in/NAS/máy tính nội bộ).
- Cung cấp sẵn **2 kiến trúc Host độc lập** (Tự host tại văn phòng vs Thuê VPS) để dễ chọn hoặc chuyển đổi qua lại trong 2 phút.

### Phi mục tiêu (Non-goals)
- Không mua thêm AP, Switch hay Router mới trong giai đoạn này (tận dụng tối đa thiết bị sẵn có).
- Không chạy Docker trực tiếp bên trong Router MikroTik (vì `RB951G-2HnD` dùng chip MIPSBE, RouterOS không hỗ trợ Docker Container trên kiến trúc này).
- Không tích hợp trang chào vào Hosting WordPress (PHP).

### Anti-goals (Những điều tuyệt đối không được để xảy ra)
- Làm rớt mạng nhân viên đang làm việc hoặc bị tự khóa mất quyền vào Winbox khi cấu hình VLAN trên `RB951G-2HnD`.
- Khách Wi-Fi Guest truy cập được vào thiết bị nội bộ (LAN nhân viên, Winbox router, giao diện quản trị switch/AP).
- Quên đồng bộ trang quản trị `/admin` bảo mật (để lộ mật khẩu mặc định `admin/admin123` khi đưa lên VPS công khai).

---

## 2. Hạ tầng hiện có & Ràng buộc kỹ thuật

| Thiết bị | Model / Vai trò | Khả năng & Giới hạn |
|---|---|---|
| Modem nhà mạng | VNPT (Tầng 4) | Nối dây xuống cổng WAN của MikroTik. *(Cần kiểm tra tại chỗ xem đang chạy Bridge hay Router DHCP)*. |
| Router trung tâm | **MikroTik `RB951G-2HnD`** (Tầng 4) | 5 cổng Gigabit, CPU MIPSBE 600MHz, 128MB RAM. Hỗ trợ đầy đủ VLAN 802.1Q, Hotspot, Firewall, DHCP. **Khuyến nghị chịu tải tốt ở mức ~30–60 thiết bị đồng thời**; không chạy được Docker Container nội bộ. |
| Switch tầng 4 | **Ruijie `RG-ES209GC-P`** | Smart Cloud Managed PoE Switch (9 cổng Gigabit, 8 cổng PoE+). Hỗ trợ đầy đủ VLAN Trunk/Access qua Ruijie Cloud. |
| 5 cục AP | **AP Ruijie** (Tầng 1 $\rightarrow$ Tầng 5) | Hỗ trợ Multi-SSID gắn VLAN Tag riêng và quản lý bật/tắt SSID theo từng AP trên Ruijie Cloud. |
| Đấu nối hiện tại | Giữ nguyên (**Phương án B**) | 1 cổng MikroTik nối sang Switch Ruijie; các cổng còn lại của cả MikroTik và Switch Ruijie nối ra 5 cục AP. |

### Các phương án đã cân nhắc
- **Phương án A (Cắm dồn cả 5 AP vào Switch Ruijie)**: Tối ưu CPU cho RB951G nhưng phải rút/cắm lại dây ở tủ mạng tầng 4 $\rightarrow$ *Không chọn*.
- **Phương án B (Giữ nguyên toàn bộ dây cắm hiện tại + Bridge VLAN Filtering trên cả MikroTik & Ruijie)** $\rightarrow$ **Đã chọn** vì không đụng vào dây mạng hiện hữu.

---

## 3. Phần Lõi Chung: Hạ Tầng Mạng Tòa Nhà (Dùng chung cho cả 2 hướng Host)

Dù bạn chọn **Hướng 1 (Tự host)** hay **Hướng 2 (VPS)**, toàn bộ hạ tầng từ AP $\rightarrow$ Switch Ruijie $\rightarrow$ MikroTik đều giống nhau 100%.

### Sơ đồ phân tầng & VLAN (Phương án B)

```mermaid
flowchart TD
    ISP["Modem VNPT (Tầng 4)"] --> MK["MikroTik RB951G-2HnD\n- Native/VLAN 1: Mạng Nội Bộ\n- VLAN 20: Wi-Fi Guest (10.2.20.0/24)\n- Hotspot Server + Firewall cách ly"]
    
    MK -->|"Trunk (Native + VLAN 20)"| SW["Switch Ruijie RG-ES209GC-P\n(Mở sẵn Trunk VLAN 20 mọi cổng AP)"]
    MK -->|"Trunk (Native + VLAN 20)\nCác AP đang cắm trực tiếp MikroTik"| AP_MK["AP Ruijie (nhóm cắm ở MikroTik)"]
    
    SW -->|"Trunk (Native + VLAN 20)"| AP1["AP Tầng 1\n(Bật SSID Guest)"]
    SW -->|"Trunk (Native + VLAN 20)"| AP2["AP Tầng 2\n(Bật SSID Guest)"]
    SW -->|"Trunk (Native + VLAN 20)"| AP345["AP Tầng 3, 4, 5\n(Tắt SSID Guest — bật lại trong 10s trên App)"]
```

### 3.1. Điều kiện tiên quyết cần kiểm tra tại tủ mạng tầng 4 *(Quyết định trước khi gõ lệnh)*
Kiểm tra trên Winbox của `RB951G-2HnD` xem con MikroTik đang hoạt động ở chế độ nào:
- **Trạng thái 1 (Chuẩn Router)**: Cổng `ether1` nối VNPT (có IP WAN hoặc PPPoE), các cổng `ether2–ether5` nằm trong `bridge` và MikroTik đang chạy DHCP Server cấp IP cho tòa nhà $\rightarrow$ **Tiến hành cấu hình VLAN 20 trực tiếp trên `bridge`**.
- **Trạng thái 2 (Đang cắm như Switch — VNPT cấp IP)**: Tất cả các cổng kể cả cổng nối VNPT nằm chung 1 bridge $\rightarrow$ Cần tách riêng cổng nối VNPT ra khỏi `bridge` làm WAN (hoặc chuyển modem VNPT sang Bridge/DMZ) **vào giờ ngoài hành chính** để tránh gián đoạn nhân viên.

### 3.2. Cấu hình mạng lõi trên MikroTik `RB951G-2HnD`
*(Đề xuất an toàn của kiến trúc sư: Luôn bật **Safe Mode** trước khi thao tác Bridge VLAN Filtering; nếu lỡ cấu hình sai làm rớt Winbox, router tự hoàn tác sau vài giây).*

1. **Tạo Interface VLAN 20 trên Bridge hiện hữu**:
   - Name: `vlan20-guest`, VLAN ID: `20`, Interface: `bridge` (bridge LAN hiện tại).
   - Đặt IP Gateway cho VLAN 20: `10.2.20.1/24` (không trùng dải mạng nội bộ hiện có).
2. **Mở Trunk VLAN 20 cho tất cả các cổng nối Switch Ruijie & AP** (giữ nguyên Native VLAN cho mạng nhân viên để không ảnh hưởng Wi-Fi nội bộ):
   - Trong `Bridge -> VLANs`: thêm entry `vlan-ids=20`, `tagged=bridge,ether2,ether3,ether4,ether5` (các cổng nào đang cắm Switch Ruijie hoặc AP Ruijie).
   - Bật `vlan-filtering=yes` trên `bridge` (lúc đã bật **Safe Mode**).
3. **DHCP Server riêng cho VLAN 20**:
   - Pool: `10.2.20.10-10.2.20.250`, Gateway: `10.2.20.1`, DNS: `10.2.20.1`.
   - Lease time: `1h`–`2h` (tránh cạn IP khi nhiều khách ra vào).
4. **Hotspot Server trên `vlan20-guest`**:
   - Profile: `hsprof_guest`, DNS Name: `wifi.annhome.vn`, HTML Directory: `hotspot`, Login-by: `http-pap, http-chap, trial`.
   - Giới hạn băng thông khách trên `User Profile` (ví dụ `5M/10M` mỗi thiết bị để khách không kéo hết băng thông nhân viên).
5. **Firewall cách ly mạng Khách khỏi mạng Nội bộ**:
   - Chặn toàn bộ traffic từ `in-interface=vlan20-guest` đi tới dải IP mạng nội bộ (`dst-address=<LAN_SUBNET>` $\rightarrow$ `action=drop`), **chỉ đặt rule `accept` phía trên cho IP máy Docker (nếu đi theo Hướng 1)**.
   - Chặn khách VLAN 20 truy cập các cổng quản trị của MikroTik (Winbox `8291`, SSH `22`, WebFig `80` trên chain `input`, trừ DNS `53` và Hotspot `80/64872-64875`).

### 3.3. Cấu hình trên Switch Ruijie `RG-ES209GC-P` & 5 AP Ruijie (Ruijie Cloud)
1. **Trên Switch `RG-ES209GC-P`**:
   - Khai báo thêm **VLAN 20** (Tên: `Guest_WiFi`).
   - Đặt chế độ **Trunk** (Native VLAN 1 + Tagged VLAN 20) cho **cổng Uplink** nối MikroTik và **tất cả các cổng đang cắm AP Ruijie**.
2. **Trên 5 AP Ruijie (Điều khiển linh hoạt theo tầng)**:
   - Tạo SSID thứ 2 (ví dụ: `ANN_HOME_GUEST`), **không đặt mật khẩu** (Open), gắn **VLAN ID = 20**, bật **Client Isolation** (cách ly các điện thoại khách với nhau).
   - Dùng tính năng **Chọn thiết bị phát SSID (AP Group / Effective Devices)** trên Ruijie Cloud:
     - Hiện tại: tick chọn **AP Tầng 1** và **AP Tầng 2**.
     - Khi cần đổi sang tầng 3–4: mở app Ruijie Cloud $\rightarrow$ bỏ tick tầng 1–2, tick chọn tầng 3–4 $\rightarrow$ lưu (áp dụng sau ~10 giây, không đụng dây hay MikroTik).

---

## 4. HƯỚNG 1: Kiến Trúc Tự Host Docker Trên Máy Tính Văn Phòng

Phù hợp khi muốn **0đ chi phí hàng tháng**, tốc độ tải video quảng cáo **0ms qua mạng LAN**, không tốn băng thông Internet VNPT và vẫn mở được trang chào khi rớt mạng.

### Sơ đồ luồng dữ liệu — Hướng 1 (Local Office PC)

```mermaid
sequenceDiagram
    participant Phone as Điện thoại Khách (VLAN 20)
    participant MK as MikroTik RB951G-2HnD (10.2.20.1)
    participant PC as Máy Văn Phòng (IP tĩnh, Docker :80)

    Phone->>MK: Kết nối Wi-Fi Guest -> Nhận IP 10.2.20.x
    Phone->>MK: Kiểm tra mạng (CNA) -> MikroTik chặn, trả về hotspot/login.html
    MK-->>Phone: Redirect sang http://portal.annhome.vn/?link-login-only=...
    Phone->>MK: Hỏi DNS portal.annhome.vn -> Trả về IP tĩnh Máy Văn Phòng
    Phone->>PC: Tải trang chào & Video (đi qua Walled Garden + Firewall rule riêng)
    PC-->>Phone: Hiển thị trang chào & phát video tốc độ LAN 0ms
    Phone->>MK: Khách xem xong -> Submit form tới http://wifi.annhome.vn/login
    MK-->>Phone: Cấp quyền truy cập Internet
```

### 4.1. Cấu hình máy tính văn phòng (Docker Host)
- **Kết nối mạng**: Bắt buộc **cắm dây LAN trực tiếp** (không dùng Wi-Fi để host server) vào cổng còn trống trên MikroTik hoặc Switch Ruijie (cổng Access VLAN Nội bộ).
- **IP tĩnh**: Tạo **Static DHCP Lease** trên MikroTik cho máy này (ví dụ cố định `192.168.88.10` hoặc `10.2.0.130`).
- **Tối ưu chạy 24/7 (Windows/Linux)**:
  - Tắt chế độ **Sleep / Hibernate** trong Power Options.
  - Nếu chạy Windows: bật tự khởi động Docker Desktop cùng Windows và mở Windows Firewall cho cổng `80` (hoặc `3636`):
    ```powershell
    New-NetFirewallRule -DisplayName "Allow Captive Portal" -Direction Inbound -Protocol TCP -LocalPort 80 -Action Allow
    ```
- **Lệnh chạy Docker (1 dòng, tự khởi động lại cùng máy)**:
  ```bash
  docker run -d --name mikrotik-portal --restart unless-stopped \
    -p 80:8000 \
    -v $(pwd)/data:/app/data \
    -v $(pwd)/uploads:/app/public/uploads \
    -e ADMIN_USER=admin \
    -e ADMIN_PASS=<MAT_KHAU_MANH> \
    tuanp0p/guest-network:latest
  ```
  *(Đề xuất của kiến trúc sư: Chạy cổng `80:8000` để URL gọn đẹp `http://portal.annhome.vn` không có `:3636` hay `:8000`; nếu cổng 80 trên máy đã có ứng dụng khác dùng thì giữ `-p 3636:8000`)*.

### 4.2. Cấu hình riêng trên MikroTik cho Hướng 1
1. **Static DNS** (`/ip dns static`):
   - `portal.annhome.vn` $\rightarrow$ `<IP_TINH_MAY_DOCKER>`
2. **Walled Garden IP List** (`/ip hotspot walled-garden ip`):
   - `server=hotspot_guest`, `protocol=tcp`, `dst-address=<IP_TINH_MAY_DOCKER>`, `dst-port=80` (hoặc `3636`), `action=accept`.
3. **Firewall Filter** (đặt **trên** rule chặn VLAN 20 $\rightarrow$ LAN):
   - `chain=forward`, `in-interface=vlan20-guest`, `dst-address=<IP_TINH_MAY_DOCKER>`, `protocol=tcp`, `dst-port=80`, `action=accept`.
4. **File `hotspot/login.html` trên MikroTik**:
   - Chuyển hướng về: `http://portal.annhome.vn/?link-login-only=$(link-login-only)&link-orig=$(link-orig)&mac=$(mac)&ip=$(ip)&error=$(error)`

### 4.3. Lưu ý vận hành Hướng 1
- **Điểm yếu duy nhất**: Nếu máy văn phòng bị tắt nguồn, Windows Update tự khởi động lại mà chưa đăng nhập, hoặc cúp điện $\rightarrow$ khách kết nối Wi-Fi Guest sẽ không mở được trang chào.
- **Quản trị `/admin`**: Truy cập `http://portal.annhome.vn/admin` từ bất kỳ máy nào trong mạng văn phòng. *(Nếu sau này muốn sửa từ xa, có thể cài thêm Tailscale trên máy Docker mà không ảnh hưởng luồng khách)*.

---

## 5. HƯỚNG 2: Kiến Trúc Host Docker Trên VPS (Cloud)

Phù hợp khi ưu tiên **ổn định tuyệt đối 24/7** (không sợ nhân viên tắt máy), có **HTTPS chuẩn ổ khóa xanh** (`https://portal.annhome.vn`) và **chỉnh sửa banner/video ở `/admin` từ bất cứ đâu**.

### Sơ đồ luồng dữ liệu — Hướng 2 (VPS + HTTPS)

```mermaid
sequenceDiagram
    participant Phone as Điện thoại Khách (VLAN 20)
    participant MK as MikroTik RB951G-2HnD (10.2.20.1)
    participant VPS as VPS Việt Nam (Caddy HTTPS :443 -> Docker :8000)

    Phone->>MK: Kết nối Wi-Fi Guest -> Nhận IP 10.2.20.x
    Phone->>MK: Kiểm tra mạng (CNA) -> MikroTik trả về hotspot/login.html
    MK-->>Phone: Redirect sang https://portal.annhome.vn/?link-login-only=...
    Phone->>MK: Hỏi DNS portal.annhome.vn -> Trả về IP Public của VPS
    Phone->>VPS: Tải trang chào & Video qua HTTPS (đi qua Walled Garden)
    VPS-->>Phone: Trả về trang chào & video (SSL chuẩn)
    Phone->>MK: Khách xem xong -> Submit form tới http://wifi.annhome.vn/login
    MK-->>Phone: Cấp quyền truy cập Internet
```

### 5.1. Yêu cầu VPS & Cấu hình DNS Domain
- **Thông số VPS khuyến nghị**: Ubuntu 22.04/24.04 LTS, **1–2 vCPU, 1–2GB RAM, 20GB SSD**, **đặt tại Việt Nam** (Hà Nội hoặc TP.HCM để ping ~5–15ms, tải video cực nhanh).
- **Trỏ DNS tên miền**: Trên trang quản lý DNS của domain `annhome.vn`, tạo bản ghi:
  - Type: `A` | Name: `portal` | Value: `<IP_PUBLIC_VPS>` | Proxy (nếu dùng Cloudflare DNS): **TẮT đám mây cam (DNS Only / Grey Cloud)** để IP VPS cố định tuyệt đối cho Walled Garden của MikroTik.

### 5.2. Triển khai Docker + HTTPS tự động (Caddy) trên VPS
*(Đề xuất của kiến trúc sư: Dùng `docker-compose.yml` gồm 2 container: `portal` + `caddy` — Caddy tự động xin và gia hạn chứng chỉ SSL Let's Encrypt miễn phí cho `https://portal.annhome.vn` chỉ với 3 dòng cấu hình).*

1. **Mở tường lửa VPS (UFW)**: Chỉ mở cổng `22` (SSH), `80` (HTTP), `443` (HTTPS). **Không mở trực tiếp cổng `8000` ra ngoài Internet**.
2. **Bảo mật bắt buộc khi lên Internet**:
   - Đổi `ADMIN_USER`, `ADMIN_PASS` và `API_KEY` sang chuỗi mạnh ngay trong file `.env` trên VPS (không giữ `admin/admin123`).
3. **Chạy `docker compose up -d`** trên VPS với `Caddyfile`:
   ```caddyfile
   portal.annhome.vn {
       reverse_proxy portal:8000
   }
   ```
   *(Caddy tự chuyển HTTP $\rightarrow$ HTTPS và tự gia hạn chứng chỉ SSL vĩnh viễn)*.

### 5.3. Cấu hình riêng trên MikroTik cho Hướng 2
1. **Không tạo Static DNS nội bộ** cho `portal.annhome.vn` (để MikroTik phân giải DNS thật ra IP Public của VPS).
2. **Walled Garden IP List** (`/ip hotspot walled-garden ip`):
   - `server=hotspot_guest`, `protocol=tcp`, `dst-address=<IP_PUBLIC_VPS>`, `dst-port=443`, `action=accept`, `comment="VPS Portal HTTPS"`
   - `server=hotspot_guest`, `protocol=tcp`, `dst-address=<IP_PUBLIC_VPS>`, `dst-port=80`, `action=accept`, `comment="VPS Portal HTTP"`
3. **Walled Garden Host** (`/ip hotspot walled-garden`):
   - `server=hotspot_guest`, `dst-host=portal.annhome.vn`, `action=accept`
4. **Firewall Filter**:
   - Chặn hoàn toàn `vlan20-guest` đi vào mạng nội bộ (`drop`) — sạch tuyệt đối, không cần đục lỗ nào vào LAN văn phòng!
5. **File `hotspot/login.html` trên MikroTik**:
   - Chuyển hướng về: `https://portal.annhome.vn/?link-login-only=$(link-login-only)&link-orig=$(link-orig)&mac=$(mac)&ip=$(ip)&error=$(error)`

### 5.4. Lưu ý quan trọng về Mixed Content (HTTPS $\rightarrow$ HTTP login)
- Trang chào trên VPS chạy **`https://portal.annhome.vn`**, còn đường dẫn submit đăng nhập `$(link-login-only)` của MikroTik mặc định là **`http://wifi.annhome.vn/login`**.
- Trình duyệt iOS/Android hiện đại có thể hiện cảnh báo nhẹ hoặc chặn nhẹ khi trang HTTPS submit form về HTTP trên một số máy:
  - **Cách xử lý chuẩn**: Dùng thẻ `<form method="post">` (đang có sẵn trong [index.html](file:///c:/Users/P0P/Documents/AN-HOME/web/public/index.html)) — hoạt động tốt trên hầu hết CNA. Nếu gặp trình duyệt khắt khe trên Chrome mới, có thể bật thêm SSL cho `wifi.annhome.vn` trên MikroTik hoặc để trang chào chạy HTTP cho khách (`http://portal.annhome.vn`) còn `/admin` dùng HTTPS. *(Cần test thực tế trên 1 máy iPhone + 1 máy Android ngay sau khi dựng VPS)*.

---

## 6. Chuyển Đổi Qua Lại Giữa Hướng 1 $\leftrightarrow$ Hướng 2 (Trong 2 Phút)

Vì cả 2 hướng dùng **cùng 1 Docker image (`tuanp0p/guest-network:latest`)** và **cùng 1 hạ tầng mạng tòa nhà**, khi bạn muốn chuyển từ Tự host sang VPS (hoặc ngược lại), chỉ cần:
1. Copy 2 thư mục `data/` và `uploads/` sang máy mới rồi chạy `docker run` / `docker compose up -d`.
2. Trên MikroTik sửa đúng **3 chỗ**:
   - **Static DNS** (bật nếu dùng Hướng 1 / tắt nếu dùng Hướng 2).
   - **Walled Garden IP** (đổi sang IP máy văn phòng hoặc IP VPS).
   - **File `hotspot/login.html`** (đổi `http://` hoặc `https://` tương ứng).

---

## 7. Checklist Nghiệm Thu Trước Khi Đưa Vào Sử Dụng

- [ ] **Không ảnh hưởng nhân viên**: Nhân viên kết nối Wi-Fi nội bộ ở cả 5 tầng vẫn vào mạng & máy in/nội bộ bình thường.
- [ ] **Đúng phạm vi tầng**: Tầng 1–2 thấy SSID Guest; tầng 3–5 không thấy; thử bật thêm tầng 3 trên Ruijie Cloud thấy sóng hiện sau ~10–15 giây.
- [ ] **Tự bung trang chào (CNA)**: Test trên cả **iPhone (iOS)** và **Android** (Quên mạng $\rightarrow$ kết nối Wi-Fi Guest $\rightarrow$ tự bung trang chào & phát được video).
- [ ] **Xác thực thành công**: Xem hết video $\rightarrow$ bấm kết nối $\rightarrow$ vào được Google/YouTube bình thường.
- [ ] **Cách ly bảo mật**: Điện thoại đang bắt Wi-Fi Guest **không ping được** IP mạng nội bộ, **không mở được** Winbox (`10.2.20.1:8291`), **không thấy** các điện thoại khách khác.
- [ ] **Sao lưu cấu hình**: Export file `.rsc` và `.backup` của `RB951G-2HnD` sau khi chạy ổn định.

---

## 8. Những mục cần xác nhận tại chỗ trước bước lập kế hoạch thi công (Builder Notes)
1. Xác nhận trên Winbox của `RB951G-2HnD` tầng 4: router đang chạy **chế độ Router chính** (ether1 nối VNPT) hay đang cắm làm **Switch** (VNPT cấp IP).
2. Xác nhận tên interface bridge và danh sách cổng nào đang cắm **Switch Ruijie** vs **AP Ruijie trực tiếp**.
3. Chọn hướng Host triển khai trước (**Hướng 1: Máy văn phòng** hay **Hướng 2: VPS**) để sinh bộ lệnh cấu hình cụ thể.


---

## 9. Thời Gian Triển Khai Thực Tế Dự Kiến

- **Hướng 1 (Tự host trên máy văn phòng)**: **45 – 75 phút**
- **Hướng 2 (Host trên VPS + HTTPS)**: **60 – 90 phút** *(tính thêm thời gian cài VPS và chờ DNS cập nhật)*
- *(Nếu `RB951G-2HnD` hiện đang cắm như Switch và Modem VNPT đang cấp IP, cộng thêm **30 – 45 phút** và nên làm sau giờ hành chính).*

| Bước | Công việc | Thời gian dự kiến |
|---|---|---|
| **0. Khảo sát & Backup** | Vào Winbox kiểm tra `RB951G-2HnD`, ghi nhận cổng cắm & backup cấu hình cũ. | 5 – 10 phút |
| **1. Ruijie Cloud (Switch + AP)** | Mở VLAN 20 Trunk trên `RG-ES209GC-P`, tạo SSID Guest gắn VLAN 20, chọn phát tầng 1–2. | 10 – 15 phút |
| **2. MikroTik `RB951G-2HnD`** | Bật Safe Mode $\rightarrow$ tạo VLAN 20, Bridge VLAN Filtering, DHCP, Hotspot, Firewall cách ly. | 15 – 20 phút |
| **3. Dựng Docker Portal** | Hướng 1 (Máy văn phòng): 5–10 phút \| Hướng 2 (VPS + Caddy HTTPS): 15–25 phút. | 5 – 25 phút |
| **4. Test nghiệm thu** | Test iPhone + Android trên tầng 1–2, test chặn LAN, test đổi tầng trên Ruijie Cloud. | 15 – 20 phút |

---

## 10. Hướng Dẫn Cấu Hình Trực Tiếp Từng Bước (Runbook)

### BƯỚC 0: Khảo sát & Backup an toàn trên MikroTik `RB951G-2HnD`
Mở Winbox kết nối vào **`RB951G-2HnD`** ở tầng 4 $\rightarrow$ **New Terminal** $\rightarrow$ chạy:

```routeros
/system backup save name=backup-truoc-guest
/export file=backup-truoc-guest
/interface bridge print
/interface bridge port print
/ip address print
```

Ghi lại 3 thông tin từ kết quả in ra:
1. **Tên Bridge** (thường là `bridge` hoặc `bridge-local`).
2. **Các cổng LAN** đang cắm Switch Ruijie và AP (thường là `ether2,ether3,ether4,ether5`, còn `ether1` nối VNPT).
3. **Dải IP mạng nội bộ** (ví dụ `192.168.88.0/24` hoặc `10.2.0.0/16`).

---

### BƯỚC 1: Cấu hình Ruijie Cloud (Switch `RG-ES209GC-P` + 5 AP)
*(Làm bước này trước — hoàn toàn không ảnh hưởng Wi-Fi nhân viên).*

#### 1A. Trên Switch `RG-ES209GC-P`
1. Vào **Ruijie Cloud** $\rightarrow$ chọn Project tòa nhà $\rightarrow$ **Switches** $\rightarrow$ chọn `RG-ES209GC-P`.
2. Vào **VLAN** $\rightarrow$ thêm **VLAN ID = `20`**, tên `Guest_WiFi` $\rightarrow$ **Save**.
3. Vào **Port Settings**: chọn **cổng Uplink** (nối MikroTik) và **tất cả các cổng đang cắm AP Ruijie**:
   - **Port Mode**: `Trunk`
   - **Native VLAN**: `1`
   - **Permit / Allowed VLANs**: `1,20` (hoặc `ALL`)
   - Bấm **Save**.

#### 1B. Trên 5 AP Ruijie
1. Vào **Wireless / Wi-Fi** $\rightarrow$ **Add Wi-Fi**:
   - **SSID Name**: `ANN_HOME_GUEST`
   - **Encryption / Security**: `Open` *(không đặt mật khẩu)*
   - **VLAN ID**: `20`
   - **Client Isolation**: **Enable**
2. Ở mục **Effective Devices / AP Group**: chỉ tick chọn **AP Tầng 1** và **AP Tầng 2** $\rightarrow$ **Save**. *(Sau này muốn đổi sang tầng 3–4 chỉ cần mở app Ruijie Cloud tick đổi lại mục này).*

---

### BƯỚC 2: Cấu hình MikroTik `RB951G-2HnD`

> [!CAUTION]
> **BẮT BUỘC bật nút `Safe Mode` ở góc trên Winbox trước khi chạy Bước 2B.** Nếu lỡ cấu hình sai gây rớt Winbox, router sẽ tự hoàn tác về trạng thái cũ sau vài giây.

#### 2A. Tạo VLAN 20, IP Gateway và DHCP Server cho Khách
```routeros
/interface vlan add name=vlan20-guest vlan-id=20 interface=bridge comment="Wi-Fi Guest VLAN 20"
/ip address add address=10.2.20.1/24 interface=vlan20-guest comment="Gateway Wi-Fi Guest"
/ip pool add name=pool_guest ranges=10.2.20.10-10.2.20.250
/ip dhcp-server add name=dhcp_guest interface=vlan20-guest address-pool=pool_guest lease-time=1h disabled=no
/ip dhcp-server network add address=10.2.20.0/24 gateway=10.2.20.1 dns-server=10.2.20.1
```

#### 2B. Bật Trunk VLAN 20 trên Bridge *(khi đang bật Safe Mode)*
*(Thay `ether2,ether3,ether4,ether5` bằng đúng danh sách cổng LAN nối Switch Ruijie & AP ở Bước 0)*:
```routeros
/interface bridge vlan add bridge=bridge vlan-ids=20 tagged=bridge,ether2,ether3,ether4,ether5
/interface bridge set bridge vlan-filtering=yes
```
*(Chờ 5 giây, thấy Winbox vẫn ổn định thì **tắt Safe Mode để lưu** rồi làm tiếp 2C).*

#### 2C. Tạo Hotspot Server cho Wi-Fi Guest
```routeros
/ip hotspot profile add name=hsprof_guest hotspot-address=10.2.20.1 dns-name=wifi.annhome.vn html-directory=hotspot login-by=http-pap,http-chap,trial trial-uptime-limit=2h trial-uptime-reset=0s
/ip hotspot user profile add name=guest_profile rate-limit=5M/10M shared-users=1
/ip hotspot profile set hsprof_guest trial-user-profile=guest_profile
/ip hotspot add name=hotspot_guest interface=vlan20-guest address-pool=pool_guest profile=hsprof_guest disabled=no
/ip dns static add name=wifi.annhome.vn address=10.2.20.1
```

#### 2D. Firewall cách ly mạng Khách khỏi mạng Nội bộ
*(Thay `192.168.88.0/24` bằng đúng dải mạng nội bộ của tòa nhà ở Bước 0)*:
```routeros
/ip firewall filter add chain=input in-interface=vlan20-guest protocol=tcp dst-port=8291,22,23 action=drop place-before=0 comment="Chan Guest vao quan tri Router"
/ip firewall filter add chain=forward in-interface=vlan20-guest dst-address=192.168.88.0/24 action=drop comment="Chan Guest vao mang Noi Bo"
```

---

### BƯỚC 3: Dựng Docker Portal & Nối vào MikroTik (Chọn 1 trong 2 nhánh)

#### NHÁNH 1: Tự host trên máy tính văn phòng (0đ/tháng)
1. Cắm dây LAN cho máy văn phòng $\rightarrow$ trên Winbox vào **IP $\rightarrow$ DHCP Server $\rightarrow$ Leases** $\rightarrow$ nhấp đúp máy đó $\rightarrow$ bấm **Make Static** (ghi lại `<IP_MAY_DOCKER>`).
2. Mở **PowerShell (Run as Administrator)** trên máy đó, mở cổng 80 và chạy Docker:
   ```powershell
   New-NetFirewallRule -DisplayName "Allow Captive Portal 80" -Direction Inbound -Protocol TCP -LocalPort 80 -Action Allow
   docker run -d --name mikrotik-portal --restart unless-stopped -p 80:8000 -v ${PWD}/data:/app/data -v ${PWD}/uploads:/app/public/uploads -e ADMIN_USER=admin -e ADMIN_PASS=MatKhauManh2026 tuanp0p/guest-network:latest
   ```
   *(Tắt chế độ Sleep/Hibernate trong Windows Power Options).*
3. Chạy trên **New Terminal** của MikroTik (thay `<IP_MAY_DOCKER>`):
   ```routeros
   /ip dns static add name=portal.annhome.vn address=<IP_MAY_DOCKER>
   /ip hotspot walled-garden ip add server=hotspot_guest protocol=tcp dst-address=<IP_MAY_DOCKER> dst-port=80 action=accept comment="Docker Portal Local"
   /ip firewall filter add chain=forward in-interface=vlan20-guest dst-address=<IP_MAY_DOCKER> protocol=tcp dst-port=80 action=accept place-before=[find comment="Chan Guest vao mang Noi Bo"] comment="Cho Guest vao Docker Portal"
   ```
4. Sửa URL trong file `login.html` thành `http://portal.annhome.vn/?link-login-only=$(link-login-only)&link-orig=$(link-orig)&mac=$(mac)&ip=$(ip)&error=$(error)` rồi kéo thả đè vào Winbox $\rightarrow$ **Files** $\rightarrow$ **`hotspot/login.html`**.

#### NHÁNH 2: Host trên VPS Linux Việt Nam (Chạy 24/7 + HTTPS)
1. Trỏ DNS tên miền `annhome.vn`: tạo **A Record** `portal` $\rightarrow$ `<IP_VPS>` *(nếu dùng Cloudflare DNS thì **tắt đám mây cam** sang DNS Only)*.
2. SSH vào VPS Ubuntu (đã cài Docker), mở cổng `80, 443` và chạy:
   ```bash
   mkdir -p ~/portal && cd ~/portal

   cat <<'EOF' > Caddyfile
   portal.annhome.vn {
       reverse_proxy portal:8000
   }
   EOF

   cat <<'EOF' > docker-compose.yml
   services:
     portal:
       image: tuanp0p/guest-network:latest
       restart: unless-stopped
       environment:
         - ADMIN_USER=admin
         - ADMIN_PASS=MatKhauManh2026
         - API_KEY=AnnhomeSecretKey2026
       volumes:
         - ./data:/app/data
         - ./uploads:/app/public/uploads
     caddy:
       image: caddy:2-alpine
       restart: unless-stopped
       ports:
         - "80:80"
         - "443:443"
       volumes:
         - ./Caddyfile:/etc/caddy/Caddyfile
         - ./caddy_data:/data
   EOF

   docker compose up -d
   ```
3. Chạy trên **New Terminal** của MikroTik (thay `<IP_VPS>`):
   ```routeros
   /ip hotspot walled-garden ip add server=hotspot_guest protocol=tcp dst-address=<IP_VPS> dst-port=443 action=accept comment="VPS Portal HTTPS"
   /ip hotspot walled-garden ip add server=hotspot_guest protocol=tcp dst-address=<IP_VPS> dst-port=80 action=accept comment="VPS Portal HTTP"
   /ip hotspot walled-garden add server=hotspot_guest dst-host=portal.annhome.vn action=accept
   ```
4. Sửa URL trong file `login.html` thành `https://portal.annhome.vn/?link-login-only=$(link-login-only)&link-orig=$(link-orig)&mac=$(mac)&ip=$(ip)&error=$(error)` rồi kéo thả đè vào Winbox $\rightarrow$ **Files** $\rightarrow$ **`hotspot/login.html`**.

---

### BƯỚC 4: Test nghiệm thu thực tế & Lưu Backup
1. Xuống tầng 1–2 dùng **iPhone** và **Android** kết nối `ANN_HOME_GUEST` $\rightarrow$ kiểm tra tự bung trang chào, phát video và đăng nhập vào Internet.
2. Đứng ở tầng 3–4 kiểm tra không thấy sóng `ANN_HOME_GUEST`, sau đó thử bật thêm AP tầng 3 trên app Ruijie Cloud kiểm tra sóng hiện lên sau ~10 giây.
3. Chạy `/system backup save name=backup-guest-ok` trên MikroTik để lưu bản cấu hình hoàn chỉnh.
