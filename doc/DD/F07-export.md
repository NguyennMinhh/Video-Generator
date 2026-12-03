# F07 — Xuất video MP4 (DD)

## Thành phần và API

`frontend/src/components/editor/ExportModal.jsx` gửi snapshot spec từ Zustand; `frontend/src/api/client.js` poll trạng thái. `backend/routers/export.py` tạo `ExportJob`, chạy render trong Python daemon thread, cập nhật tiến độ trong SQLite và bộ nhớ `_jobs`.

| API | Ý nghĩa |
| --- | --- |
| `POST /api/export` | Nhận `project_id`, chuỗi `spec_json`, `output_name`; trả `job_id`. |
| `GET /api/export/{job_id}/status` | `status`, `progress`, `output_path` hoặc `error`. |
| `GET /api/export/{job_id}/download` | Trả MP4 nếu job đã `done`. |

`backend/database.py::ExportJob` giữ ID, project ID, trạng thái, tiến độ, đường dẫn file, lỗi và thời điểm. Giá trị tiến độ 15/40/60/80/90/100 biểu thị các bước, không phải phần trăm thời gian FFmpeg chính xác.

## Pipeline FFmpeg

`backend/services/export.py::render_video()` thực hiện: (1) scale/crop và ghép slideshow, motion/filter/transition; (2) trộn BGM, voice, SFX; (3) burn title và phụ đề bằng `drawtext`; (4) overlay; (5) encode cuối bằng `libx264`, AAC khi có audio, `+faststart`. File tạm nằm trong thư mục tạm; file cuối nằm ở `exports/{output_name}.mp4` khi chạy từ `backend/`.

## Giới hạn kỹ thuật

Job chạy trong process backend, không có queue bền vững hay worker độc lập; tiến độ tức thời trong `_jobs` mất khi khởi động lại, còn trạng thái đã commit nằm ở SQLite. Renderer tin vào `spec_json` và `output_name` do client gửi, hiện thiếu kiểm tra chặt đường dẫn/tên file; vì vậy hệ thống phù hợp dùng cục bộ, chưa nên mở API trực tiếp cho nhiều người dùng không tin cậy. UI không nối endpoint download.
