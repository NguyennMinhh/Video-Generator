# F08 — Template và cấu hình dịch vụ (DD)

## Template: thành phần và dữ liệu

`frontend/src/components/editor/Editor.jsx` xây `config_json` từ editor state khi Save template, bỏ nội dung/ảnh/phụ đề/giọng đọc mang tính project nhưng giữ BGM đã chọn. `frontend/src/components/home/Home.jsx` gọi `POST /api/projects` với `template_id`; `backend/routers/projects.py` lấy config JSON và tạo project mới. Model `Template` trong `backend/database.py` gồm `id`, `name`, `config_json`, `thumbnail`, `created_at`.

| API | Ý nghĩa |
| --- | --- |
| `GET/POST /api/templates` | Liệt kê/tạo template. |
| `PATCH/DELETE /api/templates/{id}` | Sửa/xóa template qua API. |
| `POST /api/projects` kèm `template_id` | Clone cấu hình vào `spec_json` của project mới. |

## Settings: thành phần và dữ liệu

`frontend/src/components/settings/Settings.jsx` gọi `GET/POST /api/settings` và `POST /api/settings/test/{key_name}`. `backend/routers/settings.py` chỉ chấp nhận danh sách key khai báo trước, lưu vào `backend/.env`, trả cờ `set` và giá trị che; các service đọc key qua environment khi chạy.

## Giới hạn kỹ thuật

File `.env` là cấu hình cục bộ, không phải kho bí mật cho môi trường nhiều người dùng; endpoint Settings không có xác thực. Test connection gọi thật với Anthropic, Gemini, OpenAI, ElevenLabs, Pixabay; các key khác chỉ xác nhận đã được nhập. Chức năng xóa/sửa template có ở API nhưng chưa có nút tương ứng trên Home.
