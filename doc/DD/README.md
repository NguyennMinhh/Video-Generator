# Detailed Design

Mỗi file F01–F08 mô tả giao diện, state, API, lưu trữ và cách xử lý của feature cùng ID ở `../FD/`. Đường dẫn nguồn tính từ thư mục gốc repository.

`spec_json` là hợp đồng dữ liệu trung tâm: editor lưu trạng thái dự án vào SQLite, sau đó gửi bản spec hiện tại cho export. Các file media nằm trong `backend/uploads/`; video xuất ra `backend/exports/` khi backend chạy từ thư mục `backend/`.
