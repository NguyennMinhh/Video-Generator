# F01 — Quản lý project và tag (DD)

## Thành phần và dữ liệu

- `frontend/src/components/home/Home.jsx`: liệt kê và tạo project.
- `frontend/src/components/editor/Editor.jsx`: nạp project, tự lưu mỗi 30 giây, Ctrl+S, xác nhận khi rời trang.
- `frontend/src/store/editorStore.js`: `loadProject()` parse `spec_json`; `save()` serialize các trường editor và PATCH project.
- `backend/database.py`: `Project(id, name, orientation, spec_json, thumbnail, template_id, created_at, updated_at)`, `Tag`, `ProjectTag`.

## API và luồng

| API | Xử lý |
| --- | --- |
| `GET/POST /api/projects` | Liệt kê theo `updated_at` giảm dần; tạo project, tùy chọn từ template. |
| `GET/PATCH/DELETE /api/projects/{id}` | Đọc, lưu, xóa project. |
| `GET /api/tags/popular`, `GET /api/tags/suggestions?q=` | Thống kê tag, gợi ý theo tiền tố. |

`backend/routers/projects.py` lưu nguyên chuỗi `spec_json`. Khi PATCH có ảnh, `thumbnail` nhận URL ảnh đầu. Tag được chuẩn hóa chữ thường và thay khoảng trắng bằng dấu gạch ngang; PATCH thay toàn bộ liên kết tag hiện có. `save()` phía UI đang gửi mảng tag rỗng, cần lưu ý khi dùng API tag song song với editor.

## Giới hạn kỹ thuật

SQLite là một file cục bộ; không có tài khoản, quyền truy cập, migration hay kiểm soát ghi đồng thời. Xóa project xóa hàng dữ liệu liên quan theo ORM, không tự dọn các file ảnh/âm thanh đã upload.
