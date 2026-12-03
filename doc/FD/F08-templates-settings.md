# F08 — Template và cấu hình dịch vụ (FD)

## Mục tiêu và người dùng

Người tạo video lưu các lựa chọn trình bày để tái sử dụng, và cấu hình dịch vụ AI/stock trong Settings.

## Luồng template

1. Từ editor, bấm Save template và nhập tên.
2. Home hiển thị template đã lưu. Chọn template để tạo một project mới với cấu hình đó.
3. Template giữ style, transition, cấu hình title và cả nhạc nền nếu đã chọn; nội dung câu chuyện, ảnh, phụ đề và voice cụ thể được bỏ đi khi lưu từ UI để dùng lại cho video khác.

## Luồng Settings

1. Mở Settings, nhập key cho provider cần dùng: AI, TTS, YouTube hoặc Pixabay.
2. Lưu key vào file `.env` phía backend. UI chỉ nhận giá trị đã che khi tải lại.
3. Có thể thử kết nối với một số provider từ Settings.

## Ngoại lệ và tiêu chí chấp nhận

- Template ID không tồn tại hoặc config JSON không hợp lệ làm tạo project thất bại.
- API có sửa/xóa template; UI hiện có lưu và tạo project từ template, chưa có đầy đủ thao tác quản trị template.
- Sau tạo project từ template, editor mở với style đã lưu nhưng nội dung cá nhân của video trước không được sao chép.
- Key được che khi đọc lại; test connection trả trạng thái và thông báo. Chức năng dùng dịch vụ ngoài chỉ hoạt động khi key và mạng khả dụng.
