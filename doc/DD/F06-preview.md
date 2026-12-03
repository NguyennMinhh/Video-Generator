# F06 — Xem trước video (DD)

## Thành phần và dữ liệu

`frontend/src/components/editor/Preview.jsx` vẽ canvas, điều khiển Play/Pause/seek và dùng HTML audio cho BGM/voice. `editorStore.js` có `currentTime`, `isPlaying` là UI state, không nằm trong `spec_json`.

## Thuật toán

Tổng thời lượng được cộng từ `images[].duration_seconds`. Ảnh tại thời điểm `t` là ảnh đầu tiên có tổng thời lượng lũy kế vượt `t`. Title và phụ đề được chọn bằng `start/end`; canvas vẽ ảnh, chữ và một số overlay. Khung preview là 270×480 cho vertical hoặc 480×270 cho horizontal. Playback tăng `currentTime`; seek cập nhật lại mốc audio đang phát.

## Giới hạn kỹ thuật

Preview không chạy FFmpeg. Nó không đảm bảo khớp toàn bộ motion/filter/transition, cách vẽ chữ hoặc trộn SFX trong MP4. Khi một hiệu ứng cụ thể là yêu cầu chấp nhận, kiểm tra video đã export bằng F07.
