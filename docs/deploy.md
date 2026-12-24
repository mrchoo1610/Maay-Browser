# Maay 3.1 • Triển khai trên máy chủ riêng

Gói Maay-3.1.zip được tạo từ thư mục dự án theo README. Các lệnh bên dưới dùng cấu trúc mới.

Mục tiêu là mở Maay bằng một tên miền HTTPS riêng trên Safari, đăng nhập và thêm vào màn hình chính iPhone. Sau khi triển khai, ứng dụng chạy độc lập với ChatGPT. Máy Windows cá nhân có thể tắt nếu dịch vụ chạy trên VPS.

**Chọn cách triển khai**

| Bạn đang có | Làm theo |
|---|---|
| Máy Windows muốn chạy thử | Mục 2 |
| VPS Ubuntu mới, có tên miền riêng | Mục 3 đến 6 |
| Server đã có Nginx, Caddy, IIS hoặc Nginx Proxy Manager | Mục 3, 4 và 7 |
| Chỉ muốn thay nguồn hoặc sửa giao diện | Mục 8 và 10 |

## 1. Thành phần và giới hạn

| Tệp | Vai trò |
|---|---|
| `public/index.html`, `public/styles.css`, `public/app.js` | Giao diện, CSS, JavaScript, danh sách tập và khung phát |
| `public/icon.png`, `public/manifest.webmanifest` | Biểu tượng và cấu hình ứng dụng web |
| `server/server.mjs` | Máy chủ Node.js thay cho Worker của bản ChatGPT Sites |
| `tests/server.test.mjs` | Kiểm thử cục bộ, dùng cổng tạm |
| `deploy/Dockerfile`, `.dockerignore` | Đóng gói ứng dụng, loại cấu hình riêng khỏi ảnh Docker |
| `compose.yaml` | Chạy Node.js cùng Caddy |
| `deploy/Caddyfile.example`, `.env.example` | Mẫu tên miền, xác thực và danh sách nguồn |

iPhone kết nối Caddy qua HTTPS. Caddy xác thực người dùng, chuyển tiếp tới dịch vụ `maay:3000`. Máy chủ chỉ trả giao diện và đọc HTML khi bạn cho phép. iPhone tải ảnh, khung phát và video trực tiếp từ bên thứ ba. Nguồn ngoài có thể thấy IP thiết bị.

- Không cần cơ sở dữ liệu, npm install, .NET, Chromium hoặc Playwright. Không có tính năng tải phim về server, xem ngoại tuyến hay đồng bộ lịch sử.
- Trình đọc lấy ảnh có trong HTML ban đầu. Trang cần JavaScript, cookie đăng nhập hoặc chống tải ngoài có thể không hoạt động.
- Phim mẫu có 21 mã tập lưu trong giao diện. Hai chế độ dùng cùng nguồn phát cuối, mỗi chế độ có đường nhúng khác nhau. Không tự dò tập mới cho mọi website.
- Khung hạn chế mở popup và điều hướng trang cha. Quảng cáo bên trong khung vẫn có thể xuất hiện. Không chạm vào lời mời cấp quyền lạ. Chỉ dùng nguồn bạn tin cậy và có quyền sử dụng.
- Đổi máy chủ không đảm bảo xử lý được lỗi màn hình đen trên Safari. Xem mục 9.

## 2. Chạy thử trên Windows

Cài [Node.js 24](https://nodejs.org/) và tải ZIP về Downloads. Trong PowerShell, chọn thư mục mới để tránh ghi đè mã cũ.

```powershell
$destination = Join-Path $HOME "Maay31"
Expand-Archive -LiteralPath "$HOME\Downloads\Maay-3.1.zip" -DestinationPath $destination
Set-Location "$destination\maay"
node --version
node tests/server.test.mjs
node server/server.mjs
```

Khi thấy `PASS` rồi `Maay ready`, mở [http://127.0.0.1:3000](http://127.0.0.1:3000) trên chính máy tính. Dừng bằng Ctrl+C. Bản này chỉ nghe trên loopback và chưa có đăng nhập. Không chuyển tiếp cổng 3000 ra Internet. Trên iPhone, địa chỉ 127.0.0.1 trỏ về chính điện thoại.

## 3. Chuẩn bị VPS

Ví dụ dùng Ubuntu Server 24.04 LTS, tài khoản SSH có sudo và tên miền phụ `maay.example.com`. Thay tên miền và tên người dùng mẫu bằng thông tin thật trong toàn bộ hướng dẫn. Dùng tên miền phụ riêng vì các đường dẫn bắt đầu từ thư mục gốc.

1. Tạo bản ghi A cho tên miền phụ trỏ tới IPv4 công khai của VPS. Chỉ thêm AAAA nếu IPv6 hoạt động. Kiểm tra bằng `nslookup maay.example.com`.
2. Nếu dùng Caddy trong gói, mở TCP 80 và 443 tại firewall VPS và nhà cung cấp. Giữ quyền SSH từ địa chỉ quản trị. Không mở 3000. Nếu server ở nhà cần có đường truy cập công khai hợp lệ hoặc mạng riêng phù hợp. Với CGNAT, mở cổng trên router có thể chưa đủ.
3. Cài [Docker Engine và Compose plugin theo hướng dẫn Ubuntu](https://docs.docker.com/engine/install/ubuntu/). Các lệnh bên dưới dùng Compose v2, có khoảng trắng giữa docker và compose.

```bash
sudo apt-get update
sudo apt-get install -y unzip curl
sudo docker version
sudo docker compose version
sudo ss -ltnp | grep -E ':(80|443|3000) ' || true
```

Nếu 80 hoặc 443 đã có dịch vụ, giữ nguyên dịch vụ đó và sử dụng mục 7.

## 4. Đưa mã lên máy chủ

Từ PowerShell trên máy Windows có tệp ZIP, thay `deploy` và `vps.example.com` bằng tài khoản và địa chỉ SSH của bạn.

```powershell
scp "$HOME\Downloads\Maay-3.1.zip" deploy@vps.example.com:~/
ssh deploy@vps.example.com
```

Trong phiên SSH, giải nén lần đầu vào thư mục mới. Nếu đã có bản cũ, xem mục 10 trước.

```bash
mkdir -p "$HOME/apps"
unzip "$HOME/Maay-3.1.zip" -d "$HOME/apps"
cd "$HOME/apps/maay"
cp .env.example .env
chmod 600 .env
sudo docker compose config --quiet
sudo docker compose build --pull maay
sudo docker run --rm -v "$PWD:/work:ro" -w /work node:24-alpine node tests/server.test.mjs
```

Kết quả kiểm thử mong đợi là `PASS`. Bản mặc định cho phép phim mẫu, URL media trực tiếp, nhúng và tệp trên thiết bị. Để đọc từ một trang HTML, thêm nguồn theo mục 8. Nếu có proxy sẵn, chuyển thẳng sang mục 7.

## 5. Caddy, HTTPS và đăng nhập cho VPS mới

Đứng ở thư mục `~/apps/maay`. Tạo một mật khẩu riêng, dài, không dùng lại mật khẩu SSH. Chạy lệnh tương tác và nhập mật khẩu khi được hỏi.

```bash
mkdir -p gateway
cp deploy/Caddyfile.example gateway/Caddyfile
sudo docker run --rm -it caddy:2-alpine caddy hash-password
nano gateway/Caddyfile
```

Trong nano, thay tên miền, tùy chọn đổi tên tài khoản `chung`, thay toàn bộ `REPLACE_WITH_BCRYPT` bằng chuỗi băm được in ra, giữ nguyên các dấu đô la. Không dán mật khẩu gốc vào file. Ctrl+O, Enter để lưu, Ctrl+X để thoát.

```caddyfile
maay.example.com {
    basic_auth {
        chung REPLACE_WITH_BCRYPT
    }
    reverse_proxy maay:3000 {
        header_up -Authorization
    }
}
```

Kiểm tra và chạy dịch vụ.

```bash
sudo docker compose run --rm --no-deps caddy caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
sudo docker compose up -d
sudo docker compose ps
sudo docker compose logs --tail=60 caddy maay
```

Caddy tự xin và gia hạn chứng chỉ khi DNS và kết nối đáp ứng yêu cầu. Dữ liệu chứng chỉ nằm trong volume `data`. Giữ volume này khi cập nhật. Đợi dịch vụ maay chuyển sang healthy. Nếu thấy mẫu mật khẩu chưa được thay, sửa ngay trước khi sử dụng.

Tham khảo [Caddy Automatic HTTPS](https://caddyserver.com/docs/automatic-https), [Basic Auth](https://caddyserver.com/docs/caddyfile/directives/basic_auth) và [hash-password](https://caddyserver.com/docs/command-line#caddy-hash-password).

## 6. Kiểm tra và cài trên iPhone

Trên VPS, đặt tên miền và tài khoản đúng với Caddyfile. curl hỏi mật khẩu khi có tham số -u chỉ gồm tên người dùng.

```bash
BASE=https://maay.example.com
curl -sS -o /dev/null -w '%{http_code}\\n' "$BASE/"
curl -fsS -u chung "$BASE/healthz"
curl -fsS -u chung "$BASE/manifest.webmanifest"
curl -sS -u chung -H 'X-Maay: 1' -o /dev/null -w '%{http_code}\\n' "$BASE/read?https%3A%2F%2F127.0.0.1%2F"
```

Mong đợi lần lượt 401, `ok`, JSON có tên Maay và 403. Nếu chưa nhập mật khẩu mà nhận 200 từ trang chính qua curl, kiểm tra xác thực trước khi dùng tiếp.

1. Trên Safari mở `https://maay.example.com/` và đăng nhập. Kiểm tra biểu tượng và tên Maay 3.1.
2. Chọn Chia sẻ → Thêm vào MH chính → bật Mở dưới dạng ứng dụng web nếu có → Thêm. Có thể cần đăng nhập lại lần đầu mở từ biểu tượng.
3. Mở chế độ Xem phim, chọn tệp MP4 tương thích có sẵn để kiểm tra phát nội bộ trước. Sau đó thử phim mẫu. Chọn tập, thử Trước, Tiếp, Tải lại tập và xoay ngang.
4. Để thử đọc truyện, chọn nhiều ảnh tên 01.jpg, 02.jpg hoặc dùng URL của một chương đã cho phép.

| Đường dẫn sau tên miền | Kết quả |
|---|---|
| `/` | Trang chủ |
| `/#10107-1` | Tập 1 trực tiếp |
| `/#10107-1-alt` | Tập 1 qua MovieKHHD |
| `/#10107-5` | Tập 5 |
| `/healthz` | Tình trạng Node.js, không kiểm tra nguồn phim |

Biểu tượng Maay trên tên miền ChatGPT cũ vẫn trỏ về bản cũ. Hãy thêm biểu tượng mới từ tên miền riêng.

## 7. Khi đã có reverse proxy

### Linux có Nginx hoặc Caddy chạy trên máy chủ

Sau mục 4, tạo cấu hình riêng chỉ xuất cổng trên loopback. Giữ tên tệp và dùng đúng hai tham số -f trong mọi lần cập nhật.

```bash
cd "$HOME/apps/maay"
cat > compose.local.yaml <<'YAML'
services:
  maay:
    ports:
      - "127.0.0.1:3000:3000"
YAML
sudo docker compose -f compose.yaml -f compose.local.yaml up -d --build maay
curl -fsS http://127.0.0.1:3000/healthz
```

Trên proxy hiện có, tạo host HTTPS riêng trỏ tới `http://127.0.0.1:3000`. Bật xác thực cho toàn bộ host. Nếu proxy chạy trong container khác, loopback của container không trỏ về máy chủ. Trong trường hợp đó, nối hai container vào một mạng Docker riêng dùng chung và dùng tên dịch vụ `maay:3000`, không xuất cổng 3000 công khai.

Ví dụ cho Nginx cài trực tiếp trên VPS đã có khối server HTTPS và chứng chỉ. Tạo file mật khẩu mới bằng `sudo apt-get install -y apache2-utils` rồi `sudo htpasswd -cB /etc/nginx/maay.htpasswd chung`. Chỉ dùng -c lần đầu vì tham số này tạo lại tệp. Đặt cấu hình sau trong khối server của tên miền Maay, thay khối location / cũ nếu có.

```nginx
location / {
    auth_basic "maay";
    auth_basic_user_file /etc/nginx/maay.htpasswd;
    access_log off;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Authorization "";
    proxy_read_timeout 20s;
    proxy_pass http://127.0.0.1:3000;
}
```

Kiểm tra `sudo nginx -t && sudo systemctl reload nginx`. Đảm bảo host HTTP chuyển sang HTTPS. Kiểm tra mục 6.

### Windows Server có IIS

Chạy Node.js bằng lệnh ở mục 2 trên máy Windows Server. Dùng tài khoản dịch vụ quyền thấp và trình quản lý dịch vụ sẵn có để chạy `node.exe` với đường dẫn tuyệt đối đến `server/server.mjs`, tự khởi động lại sau reboot. Đặt READ_HOSTS ở môi trường tiến trình nếu cần. Tệp .env chỉ được Compose tự đọc trong phương án Docker.

Nếu IIS đã có ARR và URL Rewrite, bật proxy trong ARR, tạo website riêng với HTTPS binding, bật xác thực cho website và tắt Anonymous Authentication. Tạo inbound rule khớp `(.*)`, action Rewrite tới `http://127.0.0.1:3000/{R:1}`, giữ query string. Bảo đảm header X-Maay được chuyển tiếp. Không đặt thư mục mã nguồn làm thư mục tĩnh công khai. Kiểm tra mục 6 bằng curl.exe. Nhánh IIS là hướng dẫn tích hợp, chưa có tập lệnh tự cài dịch vụ.

## 8. Thêm nguồn, bảo vệ API và thay phim mẫu

Trên Linux, mở `nano .env`. Ví dụ nếu bạn quản lý hai tên miền sau, đặt một dòng rồi thay bằng tên thật.

```dotenv
READ_HOSTS=truyen.example.com,www.truyen.example.com
```

Không thêm giao thức, đường dẫn hay ký tự đại diện. Mỗi tên miền con là một mục riêng. Chỉ cho phép tên miền công khai đáng tin cậy. Để trống nếu chỉ dùng tệp và video trực tiếp.

```bash
sudo docker compose up -d --force-recreate maay
```

Nếu dùng mục 7, thêm `-f compose.yaml -f compose.local.yaml` ngay sau `docker compose`. Khi chạy Node trực tiếp, dùng `node --env-file=.env server/server.mjs` sau khi dừng tiến trình cũ.

Giao diện gửi GET tới `/read?` kèm URL đã encodeURIComponent và header `X-Maay: 1`. Header này chỉ nhận diện yêu cầu của ứng dụng. Xác thực thực sự được thực hiện tại proxy. Không đưa token hoặc URL có dữ liệu bí mật vào ô nhập vì URL có thể xuất hiện trong log hạ tầng.

Máy chủ kiểm tra danh sách tên miền, chỉ nhận HTTPS cổng mặc định, phân giải IPv4, loại các dải nội bộ phổ biến và dùng địa chỉ đã kiểm tra cho kết nối. Không theo chuyển hướng, không gửi cookie của người xem, chỉ nhận HTML tối đa 5.000.000 byte, giới hạn 12 giây và 5 lượt đọc đồng thời. Nên chặn thêm kết nối từ container tới mạng quản trị và dịch vụ metadata tại firewall hạ tầng. Cấu hình này dành cho sử dụng riêng. Không bỏ đăng nhập hoặc biến /read thành proxy công cộng.

READ_HOSTS chỉ kiểm soát máy chủ đọc HTML. Trình duyệt vẫn kết nối trực tiếp tới URL ảnh, video hoặc khung nhúng do bạn chọn. Không dùng địa chỉ không đáng tin cậy.

**Tùy biến giao diện và nguồn riêng**

- Trong `public/app.js`, tìm `function extract` để chỉnh vùng đọc, thẻ ảnh và thuộc tính lazy-load. Dùng trang thử chứa thẻ img hoặc video có src. Tránh chép script bên ngoài vào giao diện.
- Tìm `const episodes`, `function series` và `const example` để thay danh sách mã, cách tạo URL và phim mặc định. Các mã hiện tại dành riêng cho trình phát mẫu. Khi đổi nhà cung cấp, dùng địa chỉ nhúng chính thức của họ, không ghép mã từ hệ thống khác.
- Trong public/index.html và public/app.js, tìm thêm `10107`, tên phim, `21 tập`, `/ 21`, `ep<=11`, `i<11`, `moviekhhd.biz` để sửa đường dẫn, tiêu đề, số tập và ranh giới hai phần. Với video riêng có URL MP4 hoặc HLS trực tiếp, có thể dán vào Xem phim mà không sửa mã.
- Giữ giới hạn sandbox. Không cấp quyền mở popup hoặc điều hướng trang cha chỉ để xử lý lỗi phát. Khi thay mã, build lại theo mục 10.

## 9. Xử lý lỗi

| Hiện tượng | Cách kiểm tra |
|---|---|
| Trang không vào được | Kiểm tra DNS A/AAAA, TCP 80/443, `sudo docker compose ps` và log Caddy |
| Hỏi mật khẩu liên tục | Kiểm tra tên tài khoản, hash trong gateway/Caddyfile, tạo lại hash và restart Caddy |
| 502 ngay tại trang chủ | Kiểm tra log dịch vụ maay, cổng và địa chỉ upstream của proxy |
| /read trả 403 | Kiểm tra tên miền chính xác, READ_HOSTS và HTTPS. Tạo lại container sau khi sửa .env |
| /read trả 404 | Kiểm tra proxy có chuyển header X-Maay và giữ query string không |
| /read trả 429, 502 hoặc 504 | Lần lượt là đang bận, lỗi nguồn hoặc quá thời gian. Dùng URL đích cuối, kiểm tra DNS và loại nội dung |
| Danh sách tập hiện nhưng khung đen | Thử cả hai chế độ, thử một tệp MP4 của bạn rồi so sánh trên cùng iPhone với Wi-Fi và 4G/5G. Nếu MP4 chạy, cần kiểm tra nguồn nhúng riêng |
| Có quảng cáo che Play | Dùng nút Đóng của Maay. Không cấp quyền thông báo, không tắt bảo vệ trình duyệt |
| Thấy bản cũ sau cập nhật | Kiểm tra tên miền, tải lại Safari và kiểm tra image đã được build lại |

Khung khác tên miền có thể tải xong dù video chưa phát. Dấu hiệu kiểm tra tốt là thời gian phát tăng, có hình và âm thanh khi bật tiếng. Nút toàn màn hình của Maay mở rộng vùng xem. Toàn màn hình gốc của iOS còn phụ thuộc trình phát.

## 10. Vận hành, nâng cấp và quay lui

Chạy lệnh từ thư mục dự án. Ví dụ bên dưới dùng cấu hình VPS mới ở mục 5.

```bash
cd "$HOME/apps/maay"
sudo docker compose ps
sudo docker compose logs --tail=100 maay caddy
sudo docker compose restart caddy
```

Trước khi sửa, sao lưu thư mục vào nơi riêng tư vì có thông tin đăng nhập đã băm.

```bash
umask 077
tar -czf "$HOME/maay-$(date +%Y%m%d-%H%M%S).tar.gz" -C "$HOME/apps" maay
```

Bản sao lưu này gồm mã và cấu hình, không gồm volume chứng chỉ Docker. Giữ volume trên máy chủ hoặc sao lưu riêng theo quy trình vận hành. Không gửi bản sao lưu vào kho công khai.

Sau khi sửa giao diện hoặc máy chủ, chạy lại kiểm thử và build.

```bash
sudo docker run --rm -v "$PWD:/work:ro" -w /work node:24-alpine node tests/server.test.mjs
sudo docker compose up -d --build maay
sudo docker compose ps
```

Nếu cần quay lui, giải nén bản sao lưu vào thư mục tạm, đối chiếu rồi khôi phục các tệp đã thay đổi vào thư mục cũ. Build lại maay và restart caddy nếu thay Caddyfile. Không dùng `down -v` khi cập nhật thông thường.

## 11. Phạm vi kiểm thử

Kiểm thử tự động bao gồm tài nguyên web, cú pháp JS, tên ứng dụng, tình trạng máy chủ, đường dẫn riêng và các yêu cầu đọc bị từ chối. Sau triển khai cần kiểm tra riêng DNS, TLS, đăng nhập, nguồn được phép và phát video trên iPhone theo mục 6.
