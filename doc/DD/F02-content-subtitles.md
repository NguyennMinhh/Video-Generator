# F02 — Nội dung, transcript, dịch và phụ đề (DD)

## Thành phần và dữ liệu

`frontend/src/components/editor/tabs/ContentTab.jsx` xử lý nhập văn bản, YouTube, tách/dịch và Auto-build; `SubtitlesTab.jsx` sửa từng segment. `frontend/src/utils/autoDraft.js` tách câu, giới hạn khoảng 100 ký tự mỗi đoạn; ước lượng thời lượng từ số từ hoặc dùng thời lượng TTS, rồi phân bổ thời gian phụ đề theo tỷ lệ số từ. Store lưu `content_text`, `transcript`, `translations`, `subtitles`, `subtitle_style`, `subtitle_position`, `subtitle_start/end` trong `spec_json`.

## API và xử lý

| API | Service | Kết quả |
| --- | --- | --- |
| `POST /api/ai/youtube-transcript` | `backend/services/youtube.py` | `text`, `segments` |
| `POST /api/ai/translate` | `backend/services/translate.py` | `translations` với `id`, `vi_text` |
| `POST /api/ai/transcribe` | `backend/services/transcribe.py` | `segments` có thời gian; API only |

`ContentTab` lấy transcript YouTube và đưa thẳng các segment vào phụ đề. Tách nội dung thủ công chia thời lượng hiện có cho từng câu; Auto-build dùng `buildDraft()`. Dịch chọn nhà cung cấp theo key sẵn có: Anthropic, Gemini, OpenAI. Nếu bật tạo giọng đọc, Auto-build gọi `POST /api/ai/tts` rồi dùng duration trả về.

## Giới hạn kỹ thuật

`backend/services/export.py` vẽ từng segment dựa vào `start/end` và style/position. Hai trường cửa sổ `subtitle_start/end` được lưu và chỉnh ở UI nhưng hiện không được áp dụng như bộ lọc toàn cục trong render; thời điểm của từng segment mới quyết định phụ đề xuất hiện. API transcribe nhận đường dẫn âm thanh phía server; chưa có luồng UI upload → transcribe.
