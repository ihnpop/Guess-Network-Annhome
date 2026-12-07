# HƯỚNG DẪN CẤU HÌNH CHI TIẾT HỆ THỐNG WI-FI GUEST TỪ ĐẦU TỚI CUỐI (MIKROTIK → CAPTIVE PORTAL → ADMIN LOG)

> Tài liệu này tổng hợp đầy đủ quy trình cấu hình từ bước dựng mạng **Wi-Fi Guest (VLAN 20)** trên MikroTik, thiết lập **External Captive Portal (Docker)**, áp dụng tường lửa **Default-Deny**, đẩy **Remote Syslog**, cho tới lúc **hiển thị và gom nhóm log realtime trên trang `/admin`**.

---

## Mục lục

1. [Tổng quan kiến trúc & Quy hoạch IP / Port](#1-tổng-quan-kiến-trúc--quy-hoạch-ip--port)
2. [Bước 1: Chuẩn bị môi trường máy Host (Windows, VirtualBox, Docker, Firewall)](#2-bước-1-chuẩn-bị-môi-trường-máy-host-windows-virtualbox-docker-firewall)
3. [Bước 2: Cấu hình VLAN 20, DHCP (Option 114) & DNS trên MikroTik](#3-bước-2-cấu-hình-vlan-20-dhcp-option-114--dns-trên-mikrotik)
4. [Bước 3: Cấu hình Hotspot, Walled Garden, NAT & Bộ file HTML trên MikroTik](#4-bước-3-cấu-hình-hotspot-walled-garden-nat--bộ-file-html-trên-mikrotik)
5. [Bước 4: Cấu hình bảo mật Firewall Default-Deny & Remote Syslog trên MikroTik](#5-bước-4-cấu-hình-bảo-mật-firewall-default-deny--remote-syslog-trên-mikrotik)
6. [Bước 5: Cấu hình & chạy External Captive Portal + Syslog Server (Docker)](#6-bước-5-cấu-hình--chạy-external-captive-portal--syslog-server-docker)
7. [Bước 6: Cấu hình trang chào & theo dõi Log trên `/admin`](#7-bước-6-cấu-hình-trang-chào--theo-dõi-log-trên-admin)
8. [Bước 7: Kiểm thử End-to-End & Khắc phục các lỗi thường gặp](#8-bước-7-kiểm-thử-end-to-end--khắc-phục-các-lỗi-thường-gặp)

---

## 1. Tổng quan kiến trúc & Quy hoạch IP / Port

### 1.1. Bảng quy hoạch thành phần

| Thành phần | Môi trường | Địa chỉ IP / Port | Vai trò |
| :--- | :--- | :--- | :--- |
| **Windows Host** | Máy vật lý | `192.168.56.1/24` (Host-Only) | Chạy Docker Desktop & nhận Remote Syslog từ MikroTik |
| **MikroTik CHR** | VirtualBox VM (`MikroTik_CHR`) | `192.168.56.101` (`admin` / `229205`) | Router trung tâm, VLAN 10/20, DHCP, Hotspot, Firewall Default-Deny, Syslog |
| **Mạng Guest (`VLAN20_Guest`)** | VLAN ID `20` (cổng `ether4`) | `10.2.20.0/24` (GW/DNS: `10.2.20.1`, DHCP: `10.2.20.10–200`) | Mạng Wi-Fi Open `AnnHome_Guest` cho khách |
| **Mạng Staff (`VLAN10_Staff`)** | VLAN ID `10` (cổng `ether3`) | `10.2.10.0/24` (GW: `10.2.10.1`) | Mạng nhân viên (được cô lập hoàn toàn khỏi Guest) |
| **Guest Captive Portal** | Docker (`mikrotik-portal`) | Host TCP `80`, `8001` → Container `3000`; Host UDP `5514` → `5514` | Trang chào (`/portal`, `/`), Portal Studio & Log hệ thống (`/admin`), Syslog UDP receiver |

### 1.2. Luồng vận hành End-to-End

```mermaid
flowchart TD
    A["Khách kết nối Wi-Fi AnnHome_Guest (VLAN 20)"] --> B["MikroTik cấp DHCP 10.2.20.x + Option 114 (api.json)"]
    B --> C["OS gửi probe HTTP (iOS/Android/Windows)"]
    C --> D["MikroTik Hotspot chặn & trả 302 (rlogin.html / redirect.html)"]
    D --> E["Mở http://wifi.annhome.vn/login (hotspot/login.html)"]
    E --> F["Redirect về External Portal: http://192.168.56.1/portal?link-login-only=...&mac=..."]
    F --> G["Khách bấm nút 'Ấn để kết nối' (login_button, mode=trial)"]
    G --> H["Submit POST username=T-<MAC> về MikroTik Hotspot"]
    H --> I["MikroTik xác thực Trial (30M/60M, 2h) & chạy script on-login"]
    I --> J["hotspot/alogin.html chuyển hướng tới https://annhome.vn"]
    I --> K["Ghi log GUEST-IN / GUEST-OUT / Firewall (GUEST-TO-ROUTER, GUEST-TO-STAFF, GUEST-BAD-PORT)"]
    K --> L["MikroTik đẩy Remote Syslog UDP → 192.168.56.1:5514"]
    L --> M["guestLogService.js parse & lưu data/guest-logs.json"]
    M --> N["Trang /admin → Log hệ thống hiển thị realtime & gom nhóm theo (event_type + MAC)"]
```

---

## 2. Bước 1: Chuẩn bị môi trường máy Host (Windows, VirtualBox, Docker, Firewall)

### 2.1. Đặt IP tĩnh cho card VirtualBox Host-Only

Card mạng Host-Only trên Windows **bắt buộc** có IP `192.168.56.1/24` để máy Host thông với `MikroTik_CHR` (`192.168.56.101`) và nhận được gói tin Syslog UDP `5514`:

```powershell
& "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe" hostonlyif ipconfig "VirtualBox Host-Only Ethernet Adapter" --ip 192.168.56.1 --netmask 255.255.255.0
```

Kiểm tra lại IP:

```powershell
Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -eq "192.168.56.1" }
```

### 2.2. Quy hoạch card mạng (NIC) của VM `MikroTik_CHR` trong VirtualBox

- **Adapter 1 (`ether1`):** `Host-Only Adapter` (`VirtualBox Host-Only Ethernet Adapter`) → nhận `192.168.56.101/24` để quản trị và nối tới Docker Portal.
- **Adapter 2 (`ether2`):** `Bridged Adapter` → nối ra mạng Internet (WAN).
- **Adapter 3 (`ether3`):** `Internal Network` → gắn `VLAN10_Staff` (PVID `10`).
- **Adapter 4 (`ether4`):** `Bridged Adapter` (tới AP phát Wi-Fi Guest) → gắn `VLAN20_Guest` (PVID `20`).

### 2.3. Mở Windows Firewall cho Captive Portal & Remote Syslog

Mở **PowerShell với quyền Administrator** và mở đủ 3 cổng (`80/tcp`, `8001/tcp`, `5514/udp`):

```powershell
New-NetFirewallRule -DisplayName "AnnHome Guest Portal HTTP 80"   -Direction Inbound -Protocol TCP -LocalPort 80   -Action Allow
New-NetFirewallRule -DisplayName "AnnHome Guest Portal HTTP 8001" -Direction Inbound -Protocol TCP -LocalPort 8001 -Action Allow
New-NetFirewallRule -DisplayName "AnnHome MikroTik Syslog 5514"   -Direction Inbound -Protocol UDP -LocalPort 5514 -Action Allow
```

> **Lưu ý:** Nếu chưa mở cổng `8001/tcp` trên Windows Firewall, hãy dùng cổng `80` (`http://192.168.56.1/portal`) trong `hotspot/login.html` để khách không bị timeout khi mở trang chào.

---

## 3. Bước 2: Cấu hình VLAN 20, DHCP (Option 114) & DNS trên MikroTik

Kết nối WinBox hoặc SSH tới `192.168.56.101` (`admin` / `229205`), mở **New Terminal** và cấu hình lớp mạng nền cho `VLAN20_Guest`:

```routeros
# 1. Đặt tên Router & múi giờ Việt Nam
/system identity set name=MikroTik_ANN_HOME
/system clock set time-zone-autodetect=no time-zone-name=Asia/Ho_Chi_Minh

# 2. Tạo Bridge có VLAN Filtering và 2 VLAN (Staff 10, Guest 20)
/interface bridge add name=bridge-lan vlan-filtering=yes
/interface vlan add interface=bridge-lan name=VLAN10_Staff vlan-id=10
/interface vlan add interface=bridge-lan name=VLAN20_Guest vlan-id=20

/interface bridge port add bridge=bridge-lan hw=no interface=ether3 pvid=10
/interface bridge port add bridge=bridge-lan interface=ether4 pvid=20

/interface bridge vlan add bridge=bridge-lan tagged=bridge-lan untagged=ether3 vlan-ids=10
/interface bridge vlan add bridge=bridge-lan tagged=bridge-lan untagged=ether4 vlan-ids=20

# 3. Gán IP Gateway cho 2 VLAN và nhận IP trên ether1 (Host-Only) & ether2 (WAN)
/ip address add address=10.2.10.1/24 interface=VLAN10_Staff comment="Gateway Staff & PC Sep"
/ip address add address=10.2.20.1/24 interface=VLAN20_Guest comment="Gateway Guest"
/ip dhcp-client add interface=ether1
/ip dhcp-client add interface=ether2 comment="WAN Internet"

# 4. Tạo DHCP Pool, DHCP Option 114 (RFC 8910) và DHCP Server cho Guest
/ip pool add name=pool_staff ranges=10.2.10.10-10.2.10.200
/ip pool add name=pool_guest ranges=10.2.20.10-10.2.20.200

/ip dhcp-server option add code=114 name=captive-portal value="'http://wifi.annhome.vn/api.json'"

/ip dhcp-server add address-pool=pool_staff interface=VLAN10_Staff lease-time=2d name=dhcp_staff
/ip dhcp-server add address-pool=pool_guest interface=VLAN20_Guest lease-time=2h name=dhcp_guest

/ip dhcp-server network add address=10.2.10.0/24 gateway=10.2.10.1 dns-server=8.8.8.8,1.1.1.1 comment="Network Staff & Sep"
/ip dhcp-server network add address=10.2.20.0/24 gateway=10.2.20.1 dns-server=10.2.20.1 dhcp-option=captive-portal comment="Network Guest"

# 5. Cấu hình DNS Server & Static DNS (kèm chặn iCloud Private Relay để tránh lọt Captive Portal)
/ip dns set allow-remote-requests=yes servers=8.8.8.8,1.1.1.1
/ip dns static add name=wifi.annhome.vn    type=A        address=10.2.20.1
/ip dns static add name=wifi.annhome.local type=A        address=10.2.20.1
/ip dns static add name=portal.annhome.vn  type=A        address=192.168.56.1
/ip dns static add name=mask.icloud.com    type=NXDOMAIN
/ip dns static add name=mask-h2.icloud.com type=NXDOMAIN
```

---

## 4. Bước 3: Cấu hình Hotspot, Walled Garden, NAT & Bộ file HTML trên MikroTik

### 4.1. Cấu hình Hotspot Server, Profile, Walled Garden & NAT

```routeros
# 1. User Profile cho Guest: giới hạn 30M/60M, keepalive 30s, tự ghi log GUEST-IN & GUEST-OUT
/ip hotspot user profile add \
  name=guest_profile \
  rate-limit=30M/60M \
  shared-users=100 \
  add-mac-cookie=no \
  keepalive-timeout=30s \
  on-login=":log info (\"GUEST-IN: user=\" . \$user . \" ip=\" . \$address . \" mac=\" . \$\"mac-address\")" \
  on-logout=":log info (\"GUEST-OUT: user=\" . \$user . \" ip=\" . \$address . \" mac=\" . \$\"mac-address\" . \" cause=\" . \$cause)"

# 2. Hotspot Server Profile (bật Trial 2 giờ) & gắn lên VLAN20_Guest (1 IP / 1 MAC)
/ip hotspot profile add \
  name=hsprof_guest \
  hotspot-address=10.2.20.1 \
  dns-name=wifi.annhome.vn \
  html-directory=hotspot \
  login-by=http-chap,http-pap,trial \
  trial-uptime-limit=2h \
  trial-uptime-reset=0s \
  trial-user-profile=guest_profile

/ip hotspot add \
  name=hotspot_guest \
  interface=VLAN20_Guest \
  address-pool=pool_guest \
  profile=hsprof_guest \
  addresses-per-mac=1 \
  disabled=no

# 3. Walled Garden: cho phép thiết bị chưa đăng nhập truy cập Docker Captive Portal (192.168.56.1)
/ip hotspot walled-garden add dst-host=portal.annhome.vn comment="Allow Portal Domain"
/ip hotspot walled-garden add dst-host=192.168.56.1      comment="Allow Portal Host IP"

/ip hotspot walled-garden ip add action=accept server=hotspot_guest dst-address=192.168.56.1 protocol=tcp dst-port=80   comment="Portal Port 80"
/ip hotspot walled-garden ip add action=accept server=hotspot_guest dst-address=192.168.56.1 protocol=tcp dst-port=8001 comment="Portal Port 8001"

# 4. NAT: Masquerade ra WAN (ether2), Masquerade vào Host-Only Portal (ether1), không chặn HTTPS 443 trước auth
/ip firewall nat add chain=srcnat out-interface=ether1 dst-address=192.168.56.1 action=masquerade comment="NAT to Local Portal Server"
/ip firewall nat add chain=srcnat out-interface=ether2                          action=masquerade comment="NAT WAN Out"
/ip firewall nat add chain=pre-hotspot protocol=tcp dst-port=443                action=accept     comment="Do Not Intercept Port 443"
```

### 4.2. Bộ 5 file bắt buộc trong thư mục `hotspot/` của MikroTik

> **Rất quan trọng:** Thiếu `hotspot/rlogin.html` hoặc `hotspot/redirect.html` sẽ khiến iPhone/Android/Windows **không tự bật popup Captive Portal** khi bấm kết nối Wi-Fi.

Upload (qua WinBox → **Files** hoặc SFTP) đủ các file sau vào thư mục `hotspot/` trên RouterOS:

#### (a) `hotspot/rlogin.html` — Trả mã `HTTP 302` + WISPr XML để kích hoạt popup tự động
```html
$(if http-status == 302)Hotspot login required$(endif)
$(if http-header == "Location")$(link-redirect)$(endif)
<html>
<!--
<?xml version="1.0" encoding="UTF-8"?>
  <WISPAccessGatewayParam
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:noNamespaceSchemaLocation="http://$(hostname)/xml/WISPAccessGatewayParam.xsd">
    <Redirect>
	<AccessProcedure>1.0</AccessProcedure>
	<AccessLocation>$(location-id)</AccessLocation>
	<LocationName>$(location-name)</LocationName>
	<LoginURL>$(link-login-only)?target=xml</LoginURL>
	<MessageType>100</MessageType>
	<ResponseCode>0</ResponseCode>
    </Redirect>
  </WISPAccessGatewayParam>
-->
<head>
<title>...</title>
<meta http-equiv="refresh" content="0; url=$(link-redirect)">
<meta http-equiv="pragma" content="no-cache">
<meta http-equiv="expires" content="-1">
</head>
<body>
</body>
</html>
```

#### (b) `hotspot/redirect.html` — Chuyển hướng `HTTP 302` chuẩn Hotspot
```html
$(if http-status == 302)Hotspot redirect$(endif)
$(if http-header == "Location")$(link-redirect)$(endif)
<html>
<head>
<title>...</title>
<meta http-equiv="refresh" content="0; url=$(link-redirect)">
<meta http-equiv="pragma" content="no-cache">
<meta http-equiv="expires" content="-1">
</head>
<body>
</body>
</html>
```

#### (c) `hotspot/login.html` (và chép giống hệt sang `hotspot/index.html`) — Đẩy tham số sang External Portal
```html
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="pragma" content="no-cache">
  <meta http-equiv="expires" content="-1">
  <meta http-equiv="refresh" content="0; url=http://192.168.56.1/portal?link-login-only=$(link-login-only)&link-orig=$(link-orig)&mac=$(mac)&ip=$(ip)&error=$(error)">
  <title>Cổng chào Wi-Fi Ann Home</title>
</head>
<body style="background:#0b1530;color:#fff;font-family:-apple-system,BlinkMacSystemFont,sans-serif;text-align:center;padding:20% 16px;">
  <form id="redirect" action="http://192.168.56.1/portal" method="get">
    <input type="hidden" name="link-login-only" value="$(link-login-only)">
    <input type="hidden" name="link-orig" value="$(link-orig)">
    <input type="hidden" name="mac" value="$(mac)">
    <input type="hidden" name="ip" value="$(ip)">
    <input type="hidden" name="error" value="$(error)">
    <h2 style="color:#e2c27a;">ANN HOME WI-FI</h2>
    <p>Đang chuyển hướng tới trang đăng nhập Wi-Fi...</p>
    <div style="margin-top:24px;">
      <button type="submit" style="padding:14px 28px;font-size:16px;background:#e2c27a;color:#0b1530;border:none;border-radius:12px;font-weight:bold;cursor:pointer;">
        Bấm vào đây để đăng nhập
      </button>
    </div>
  </form>
  <script>
    try { document.getElementById('redirect').submit(); } catch(e) {}
  </script>
</body>
</html>
```

#### (d) `hotspot/alogin.html` — Chuyển hướng sau khi đăng nhập thành công
```html
<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="refresh" content="0; url=$(link-redirect)">
<meta http-equiv="pragma" content="no-cache">
<meta http-equiv="expires" content="-1">
<title>Kết nối thành công</title>
<script>
  function startClock() {
    var target = "$(link-redirect)";
    if (!target || target.indexOf("http") !== 0) {
      target = "https://annhome.vn";
    }
    window.location.href = target;
  }
</script>
</head>
<body onload="startClock()" style="background:#0b1530;color:#fff;font-family:-apple-system,BlinkMacSystemFont,sans-serif;text-align:center;padding:20% 16px;">
  <h2 style="color:#e2c27a;">Kết nối Wi-Fi thành công!</h2>
  <p>Đang chuyển hướng, nếu trình duyệt không tự mở vui lòng <a href="$(link-redirect)" style="color:#e2c27a;">bấm vào đây</a>.</p>
</body>
</html>
```

> **Lưu ý:** RouterOS dùng `$(link-redirect)` (không dùng `$(link-redirect-esc)` vì sẽ không được thay thế và gây lỗi **404**).

#### (e) `hotspot/api.json` — Phản hồi RFC 8910 cho DHCP Option 114
```json
{
   "captive": $(if logged-in == 'yes')false$(else)true$(endif),
   "user-portal-url": "$(link-login-only)",
$(if session-timeout-secs != 0)
   "seconds-remaining": $(session-timeout-secs),
$(endif)
$(if remain-bytes-total)
   "bytes-remaining": $(remain-bytes-total),
$(endif)
   "can-extend-session": true
}
```

---

## 5. Bước 4: Cấu hình bảo mật Firewall Default-Deny & Remote Syslog trên MikroTik

Dán đoạn lệnh sau vào Terminal MikroTik để khóa dịch vụ quản trị, cô lập mạng Guest và đẩy log realtime về Docker Portal:

```routeros
# 1. Tắt dịch vụ không an toàn & giới hạn IP quản trị RouterOS
/ip service disable [find name=telnet]
/ip service disable [find name=ftp]
/ip service set [find name=www]     address=192.168.56.0/24,10.2.10.0/24
/ip service set [find name=winbox]  address=192.168.56.0/24,10.2.10.0/24
/ip service set [find name=ssh]     address=192.168.56.0/24,10.2.10.0/24
/ip service set [find name=api]     address=192.168.56.0/24,10.2.10.0/24
/ip service set [find name=api-ssl] address=192.168.56.0/24,10.2.10.0/24

# 2. Firewall Forward: Cho Established/Related & Cho Guest truy cập Docker Portal
/ip firewall filter add chain=forward connection-state=established,related action=accept comment="Allow Established, Related"
/ip firewall filter add chain=forward in-interface=VLAN20_Guest dst-address=192.168.56.1 protocol=tcp dst-port=80,8001 action=accept comment="Allow Guest to Docker Portal"

# 3. Cô lập Guest khỏi VLAN10_Staff & mạng nội bộ (ghi log GUEST-TO-STAFF:)
/ip firewall filter add chain=forward in-interface=VLAN20_Guest dst-address=10.2.10.0/24 action=drop log=yes log-prefix="GUEST-TO-STAFF:" comment="SECURITY: DROP Guest to Boss PC & Staff LAN"
/ip firewall filter add chain=forward in-interface=VLAN20_Guest out-interface=!ether2 action=drop comment="SECURITY: DROP Guest to Internal"

# 4. Firewall Input Default-Deny cho Guest (chỉ mở DNS 53 & DHCP 67, còn lại drop & ghi log GUEST-TO-ROUTER:)
/ip firewall filter add chain=input in-interface=VLAN20_Guest protocol=udp dst-port=53,67 action=accept comment="Allow Guest DNS & DHCP"
/ip firewall filter add chain=input in-interface=VLAN20_Guest protocol=tcp dst-port=53 action=accept comment="Allow Guest DNS TCP"
/ip firewall filter add chain=input in-interface=VLAN20_Guest dst-address-type=broadcast,multicast action=drop comment="Drop Guest Broadcast/Multicast quietly"
/ip firewall filter add chain=input in-interface=VLAN20_Guest action=drop log=yes log-prefix="GUEST-TO-ROUTER:" comment="SECURITY: Default-Deny Guest to Router Input"

# 5. Firewall Outbound WAN Default-Deny cho Guest (chỉ mở TCP 80,443 & UDP 53,443, còn lại ghi log GUEST-BAD-PORT:)
/ip firewall filter add chain=forward in-interface=VLAN20_Guest out-interface=ether2 protocol=tcp dst-port=80,443 action=accept comment="Allow Guest HTTP/HTTPS to WAN"
/ip firewall filter add chain=forward in-interface=VLAN20_Guest out-interface=ether2 protocol=udp dst-port=53,443 action=accept comment="Allow Guest DNS/QUIC to WAN"
/ip firewall filter add chain=forward in-interface=VLAN20_Guest out-interface=ether2 action=drop log=yes log-prefix="GUEST-BAD-PORT:" comment="SECURITY: Default-Deny Guest Outbound to WAN"

# 6. Cấu hình Remote Syslog đẩy về Windows Host (192.168.56.1:5514)
# LƯU Ý: Tên action chỉ chứa chữ & số (weblog), KHÔNG dùng dấu gạch dưới (_)
/system logging action add name=weblog target=remote remote=192.168.56.1 remote-port=5514
/system logging add topics=script,info   action=weblog
/system logging add topics=firewall,info action=weblog
```

---

## 6. Bước 5: Cấu hình & chạy External Captive Portal + Syslog Server (Docker)

Toàn bộ mã nguồn Portal nằm tại thư mục `C:\Users\P0P\Documents\AN-HOME\web`.

### 6.1. Cấu hình biến môi trường (`.env`)

Tạo hoặc kiểm tra file `.env` — **bắt buộc** phải có giá trị cho cả 3 biến `ADMIN_USER`, `ADMIN_PASS`, `API_KEY` (nếu để trống server sẽ chủ động thoát vì lý do bảo mật):

```dotenv
# Server Configuration
NODE_ENV=production
PORT=3000
HOST=0.0.0.0
SYSLOG_PORT=5514

# Admin Credentials & API Keys (Bắt buộc có giá trị)
ADMIN_USER=admin
ADMIN_PASS=annhome123
API_KEY=annhome_secret_key

# Upload & Payload Limits
MAX_UPLOAD_BYTES=52428800
JSON_LIMIT=2mb

# Rate Limit Configuration
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_WRITE=40
```

### 6.2. Cấu hình `docker-compose.yml`

Đảm bảo container `mikrotik-portal` lắng nghe nội bộ cổng `3000` và map ra Host đủ `80`, `8001` (TCP) + `5514` (UDP):

```yaml
services:
  captive-portal:
    build: .
    container_name: mikrotik-portal
    restart: unless-stopped
    ports:
      - "80:3000"
      - "8001:3000"
      - "5514:5514/udp"
    env_file:
      - .env
    volumes:
      - ./data:/app/data
      - ./public/uploads:/app/public/uploads
```

### 6.3. Build & khởi chạy container

Mở **Docker Desktop**, sau đó mở PowerShell tại `C:\Users\P0P\Documents\AN-HOME\web` và chạy:

```powershell
docker compose up -d --build
```

Kiểm tra trạng thái container và log khởi động:

```powershell
docker ps --filter name=mikrotik-portal
docker logs --tail 20 mikrotik-portal
```

Kết quả đạt yêu cầu phải thấy 2 dòng:
- `MikroTik External Captive Portal Server started`
- `Syslog UDP listener started for MikroTik Guest Logs` (`port: 5514`)

---

## 7. Bước 6: Cấu hình trang chào & theo dõi Log trên `/admin`

### 7.1. Truy cập Portal Studio (`/admin`)

1. Mở trình duyệt (Brave/Chrome) truy cập:
   - `http://127.0.0.1:8001/admin` hoặc `http://localhost/admin`
2. Đăng nhập hộp thoại HTTP Basic Auth với tài khoản trong `.env`:
   - **Tên người dùng:** `admin`
   - **Mật khẩu:** `annhome123`

### 7.2. Thiết kế nút kết nối Wi-Fi trên trang chào (Lưu ý quan trọng)

Trong trình thiết kế kéo thả của Portal Studio:
- **Bắt buộc dùng thành phần `Nút kết nối` (`type: "login_button"`)** để khách xác thực với MikroTik Hotspot:
  - **Chế độ (`mode`):** `trial` (1 chạm, gửi `username=T-<MAC>` về `$(link-login-only)` của MikroTik).
  - **Trang đích sau khi kết nối (`targetUrl`):** `https://annhome.vn`.
- **KHÔNG dùng `Nút liên kết` (`link_button`)** làm nút kết nối chính vì khách chưa xác thực sẽ bị MikroTik chặn kết nối ra `https://annhome.vn`.
- Sau khi chỉnh xong, bấm **Lưu & xuất bản** (cấu hình được lưu vào `data/portal-config.json`).

### 7.3. Cơ chế nhận Log & Xem Log hệ thống trên `/admin`

Khi khách sử dụng Wi-Fi Guest, MikroTik tự động đẩy gói tin Syslog UDP về `192.168.56.1:5514`. Dịch vụ `src/services/guestLogService.js` lắng nghe cổng `5514/udp`, tự động tách 6 trường chuẩn (`timestamp`, `event_type`, `mac`, `ip`, `cause`, `target`) và lưu bền vững vào `data/guest-logs.json` (tối đa `2000` bản ghi gần nhất).

> Ngoài Syslog UDP `5514`, server cũng hỗ trợ đẩy log qua REST API `POST /api/wifi/guest-events` (xác thực bằng header `X-API-Key: annhome_secret_key` hoặc `?key=annhome_secret_key`).

Trên trang `/admin`, bấm nút **Log hệ thống** ở góc trên bên phải để xem bảng giám sát realtime:

#### Ý nghĩa 5 trạng thái (`event_type`)

| Trạng thái | Nguồn sinh log | Ý nghĩa |
| :--- | :--- | :--- |
| **`GUEST-IN`** | Script `on-login` của `guest_profile` | Khách đăng nhập Hotspot thành công, bắt đầu phiên Wi-Fi |
| **`GUEST-OUT`** | Script `on-logout` của `guest_profile` | Phiên Wi-Fi kết thúc (cột `cause` ghi rõ lý do: `keepalive timeout`, `idle timeout`, `user request`...) |
| **`GUEST-TO-STAFF`** | Firewall `forward` → `10.2.10.0/24` | Thiết bị khách cố truy cập sang mạng nhân viên VLAN 10 → bị chặn |
| **`GUEST-TO-ROUTER`** | Firewall `input` Default-Deny | Thiết bị khách gửi gói tin (ICMP/quản trị) vào Router MikroTik ngoài DNS/DHCP → bị chặn |
| **`GUEST-BAD-PORT`** | Firewall `forward` WAN Default-Deny | Thiết bị khách kết nối ra Internet qua cổng không được phép (VD: DoT `853`, APNs `5223`, ICMP...) → bị chặn |

#### Tính năng trên bảng Log hệ thống
- **Tự làm mới (5s):** Tự động cập nhật log realtime mà không làm mất trạng thái đang mở của người dùng.
- **Lọc & Tìm kiếm:** Lọc nhanh theo loại sự kiện (`GUEST-IN`, `GUEST-OUT`, `FIREWALL`, từng nhóm cảnh báo) hoặc tìm theo MAC, IP, lý do thoát, đích chặn.
- **Gom nhóm thông minh:** Các bản ghi có **cùng `event_type` và cùng `mac`** từ **2 dòng trở lên** sẽ được gom gọn thành **1 dòng tổng hợp** kèm huy hiệu số lượng (`×N`) và **nút mũi tên (`▾`) ở bên phải**. Bấm vào dòng hoặc mũi tên để xổ/thu gọn toàn bộ danh sách chi tiết từng thời điểm bên trong.

---

## 8. Bước 7: Kiểm thử End-to-End & Khắc phục các lỗi thường gặp

### 8.1. Checklist kiểm thử từ đầu tới cuối

1. **Kiểm tra máy Host & Docker:**
   - Truy cập `http://localhost:8001/api/health` → trả về `{"status":"ok",...}`.
   - Truy cập `http://192.168.56.1/portal` → hiện trang chào Wi-Fi.
   - Truy cập `http://127.0.0.1:8001/admin` (`admin` / `annhome123`) → vào được Portal Studio.
2. **Kiểm tra kết nối từ MikroTik về Host:**
   - Chạy thử lệnh trên Terminal MikroTik:
     ```routeros
     /log info "GUEST-IN: user=T-TEST ip=10.2.20.250 mac=AA:BB:CC:DD:EE:FF"
     ```
   - Mở `/admin` → **Log hệ thống** → phải thấy ngay dòng `GUEST-IN` xuất hiện.
3. **Kiểm tra thực tế trên điện thoại khách:**
   - Kết nối Wi-Fi `AnnHome_Guest` → nhận IP `10.2.20.x` và **tự động bật popup trang chào**.
   - Bấm **`Ấn để kết nối`** → xác thực thành công, tự chuyển sang `https://annhome.vn` và có Internet.
   - Mở `/admin` → **Log hệ thống** → thấy bản ghi `GUEST-IN` của MAC điện thoại (và các cảnh báo tường lửa đã được gom gọn nếu phát sinh nhiều).

### 8.2. Bảng khắc phục nhanh các lỗi thường gặp

| Triệu chứng | Nguyên nhân | Cách khắc phục |
| :--- | :--- | :--- |
| Kết nối Wi-Fi nhưng **không tự bật popup Captive Portal** | Thiếu `hotspot/rlogin.html` hoặc `hotspot/redirect.html`; hoặc chưa gắn `dhcp-option=captive-portal` | Nạp lại đủ `rlogin.html`, `redirect.html`, `api.json` vào `hotspot/` và bật `dhcp-option=captive-portal` cho mạng `10.2.20.0/24` |
| Popup mở ra nhưng **quay vòng / timeout không tải được trang chào** | Cổng `8001/tcp` bị Windows Firewall chặn, hoặc IP Host-Only không phải `192.168.56.1` | Kiểm tra IP Host-Only = `192.168.56.1`, mở Firewall cổng `80`/`8001`, hoặc đặt `hotspot/login.html` trỏ về cổng `80` (`http://192.168.56.1/portal`) |
| Bấm nút kết nối bị báo *"không thể kết nối với máy chủ"* | Nút trên trang chào đặt nhầm thành `link_button` mở thẳng web ngoài thay vì `login_button` | Đổi nút sang loại `login_button` (`mode: "trial"`, `targetUrl: "https://annhome.vn"`) trong `/admin` rồi bấm **Lưu & xuất bản** |
| Bấm kết nối thành công nhưng chuyển trang bị **404** | File `hotspot/alogin.html` dùng sai biến `$(link-redirect-esc)` | Sửa `hotspot/alogin.html` về đúng biến `$(link-redirect)` như mục [4.2 (d)](#d-hotspotaloginhtml--chuyển-hướng-sau-khi-đăng-nhập-thành-công) |
| Trang `/admin` không nhận được Log từ MikroTik | Tên action trên MikroTik chứa dấu `_` (`web_log`), sai IP `remote`, hoặc Windows Firewall chặn UDP `5514` | Đặt tên action là `weblog`, `remote=192.168.56.1 remote-port=5514`, gắn đủ `script,info` & `firewall,info` và mở Firewall `5514/udp` |
| Container `mikrotik-portal` vừa bật đã thoát (crash) | Thiếu hoặc để trống `ADMIN_USER`, `ADMIN_PASS` hoặc `API_KEY` trong `.env` | Điền đủ cả 3 biến trong `.env` rồi chạy lại `docker compose up -d` |
