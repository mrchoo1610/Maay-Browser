# Maay 3.5.0

## Deploy thủ công trên Linux với Docker Compose v2

```bash
git clone https://github.com/mrchoo1610/Maay-Browser.git
cd Maay-Browser
sudo bash deploy.sh
```

Script chỉ chạy Maay, đợi kiểm tra sức khỏe thành công rồi in địa chỉ truy cập. Cổng mặc định là `18310` và được giữ nguyên khi cập nhật. Nếu cổng đã bị dịch vụ khác chiếm, Docker báo lỗi. Để chỉ cho phép truy cập từ máy chủ, dùng `sudo MAAY_PORT=127.0.0.1:18310 bash deploy.sh`.

Để cập nhật, chạy `sudo bash deploy.sh` trong thư mục repo. Script tự chạy `git pull --ff-only origin main` trước khi build. Nếu pull thất bại hoặc đang ở nhánh khác, script dừng trước khi gọi Docker. Bản ZIP không có .git nên chỉ build mã đã giải nén.

Chế độ này mở HTTP trên các giao diện mạng và chưa có đăng nhập. Chỉ cho phép IP tin cậy truy cập.

Ứng dụng web cá nhân để đọc truyện và xem video trên máy tính hoặc iPhone.

## Chạy thử với Node.js 24

Từ thư mục dự án, chạy lần lượt hai lệnh sau. Không cần cài gói npm.

```powershell
node --test
node server/server.mjs
```

Mở http://127.0.0.1:3000 trên cùng máy. Nhấn Ctrl+C để dừng. Dán liên kết chương truyện HTTPS công khai rồi chọn **Mở ngay**.

## Đọc TruyenQQ và mở lại trang gần đây

Trong **Đọc truyện**, dán URL chương trên truyenqq.com.vn rồi chọn **Mở ngay**. Maay nhúng trang gốc trong khung hạn chế. Cuộn trong khung để ảnh tải dần. Có thể thấy quảng cáo của trang gốc. Nếu trang thay đổi quyền nhúng, khung có thể không hoạt động.

**Đọc tiếp** hoặc **Xem tiếp** mở lại mục gần nhất. Nút **Dán** chỉ đọc clipboard khi bạn bấm và trình duyệt cho phép. Nếu mở Maay qua HTTP bằng IP máy chủ, có thể cần dán thủ công. Nút **Đến ảnh** chuyển nhanh đến một ảnh trong bộ truyện do Maay hiển thị trực tiếp. Nhấn Esc để thoát chế độ toàn màn hình của Maay.

**Lịch sử đọc và xem** cho phép tìm không dấu theo tên tệp, tên miền, đường dẫn hoặc ghi chú, lọc theo truyện, phim và yêu thích. Chạm ☆ để giữ một mục. Maay lưu 50 mục gần nhất chưa đánh sao và tối đa 50 mục yêu thích trong localStorage của trình duyệt tại địa chỉ Maay hiện tại. Mỗi mục gồm URL đầy đủ hoặc thông tin nhận diện tệp (tên, dung lượng, ngày sửa), thời điểm mở, chế độ và tiến độ. Không lưu nội dung tệp hoặc đồng bộ tiến độ lên máy chủ. Tránh nhập URL chứa thông tin bí mật.

- Truyện ảnh do Maay hiển thị trực tiếp sẽ mở lại ở ảnh và vị trí cuộn đã lưu trong ảnh.
- Trình phát Maay tự tua tới thời gian đã lưu nếu video hỗ trợ tua. Nhấn phát để xem tiếp. Video đã phát hết sẽ mở lại từ đầu.
- Với tệp trên máy, chọn lại cùng video hoặc cùng bộ ảnh để tiếp tục.
- Trang nhúng khác tên miền như TruyenQQ quản lý vùng cuộn và trình phát riêng. Dùng **Ghi mốc** để lưu ghi chú chương, trang hoặc thời gian. Khi mở lại, Maay hiển thị ghi chú để bạn tự tìm đến vị trí đó. Maay chỉ lưu URL đã nhập, không theo dõi chuyển trang bên trong khung.
- **Xóa** xóa một mục và tiến độ đi kèm. **Xóa tất cả** xóa cả mục yêu thích, kể cả khi đang lọc.

## Bố cục dự án

| Vị trí | Trách nhiệm |
| --- | --- |
| public/ | index.html chứa giao diện, styles.css định dạng, app.js xử lý đọc và phát. Manifest và icon dùng cho màn hình chính. |
| server/ | Máy chủ HTTP, danh sách tệp công khai, /healthz và /read |
| tests/ | Kiểm thử bằng Node trên cổng tạm |
| deploy/ | Dockerfile, mẫu Caddy và công cụ đóng gói |
| docs/ | [Hướng dẫn triển khai, kiểm tra và quay lui](docs/deploy.md) |
| compose.yaml, .env.example | Cấu hình Compose và biến môi trường mẫu |
| gateway/, .env | Cấu hình riêng tạo trên máy triển khai |
| archive/, dist/ | Bản gốc và gói phát hành cục bộ, nằm ngoài Git và Docker image |

## Phương án triển khai

1. **Kiểm tra chức năng cục bộ.** Thử bộ ảnh đánh số và một video MP4 của bạn trước khi thử nguồn ngoài. Tệp cục bộ được trình duyệt mở ngay trên thiết bị.
2. **Chọn cổng vào.** VPS mới dùng Caddy cho HTTPS và đăng nhập toàn trang, chuyển tiếp đến maay:3000 trong mạng Docker. VPS có proxy dùng mục 7 của hướng dẫn để tránh tranh cổng 80 và 443. Node chạy riêng mặc định chỉ nghe trên loopback và chưa có đăng nhập.
3. **Đọc truyện.** Từ 3.2.0, Maay đọc HTML từ các tên miền HTTPS công khai mà không cần khai báo. READ_HOSTS trong .env cũ không còn giới hạn nguồn. Thiết bị tải ảnh, video và iframe trực tiếp nên nguồn ngoài có thể thấy IP. Trang phụ thuộc JavaScript hoặc cookie có thể không đọc được.
4. **Nghiệm thu.** Kiểm tra truy cập ẩn danh trả 401, đăng nhập đọc được /healthz và /read từ chối địa chỉ nội bộ. Trên Safari, thêm Maay vào màn hình chính và thử nhúng trang, xoay màn hình và phát MP4. Kiểm tra riêng nguồn nhúng vì /healthz chỉ phản ánh trạng thái Node.

## Bảo trì

Chạy `pwsh -File deploy/package.ps1` để tạo dist/Maay-3.5.0.zip. Khi nâng cấp từ gói gốc, cập nhật cùng lúc giao diện, máy chủ và reverse proxy vì header đã đổi từ X-May sang X-Maay và tên dịch vụ thành maay. Giữ lại cấu hình riêng và volume chứng chỉ cũ nếu đã triển khai trước đó.
