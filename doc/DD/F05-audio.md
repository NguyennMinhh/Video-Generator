# F05 — Âm thanh và giọng đọc (DD)

## Thành phần và dữ liệu

`frontend/src/components/editor/tabs/AudioTab.jsx` quản lý upload và TTS; `ContentTab.jsx` cũng gọi TTS khi Auto-build bật narration. Store giữ `audio: {original_volume,bgm,tts,sfx[]}`; mỗi track có `path`, `url`, `volume`, SFX có `start_at`.

## API và xử lý

| API | Xử lý |
| --- | --- |
| `POST /api/media/audio` | Kiểm tra đuôi file, lưu `uploads/audio/{uuid}.{ext}`. |
| `POST /api/ai/tts` | Tạo audio từ văn bản, trả URL/path/duration. |
| `GET /api/ai/tts/voices` | Danh sách voice của provider đang dùng; UI hiện chưa dùng endpoint này. |

`backend/services/tts.py` chọn provider theo key: ElevenLabs → OpenAI → Google TTS; dùng `mutagen` lấy duration. `backend/services/export.py::_mix_audio()` thêm BGM với `stream_loop`, đặt `volume`, dùng `adelay` cho SFX, trộn các track qua `amix`, giới hạn theo tổng thời lượng ảnh và mã hóa AAC. Không có track thì copy slideshow không âm thanh.

## Giới hạn kỹ thuật

`original_volume` tồn tại trong store nhưng slideshow ảnh không có audio gốc, nên renderer không dùng giá trị này. Preview phát BGM, voice và SFX tại mốc bắt đầu qua HTML audio, nhưng cách đồng bộ/trộn có thể khác FFmpeg; đối chiếu âm thanh cuối trong MP4.
