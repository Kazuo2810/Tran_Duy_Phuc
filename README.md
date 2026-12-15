# Trần Duy Phúc · Personal Portfolio

Website trung tâm giới thiệu Trần Duy Phúc và bốn đồ án trong học phần **Học máy nâng cao**.

## Website

- **Trang giới thiệu bản thân:** https://tran-duy-phuc-portfolio.onrender.com/
- **Trang giới thiệu DA1–DA4:** https://tran-duy-phuc-portfolio.onrender.com/projects.html

## Bốn dự án

| Dự án | Nội dung | Ứng dụng |
|---|---|---|
| DA1 | Nhận diện hoa Iris với 5 cấu hình SVM | https://iris-app-3wyk.onrender.com |
| DA2 | Phân loại dữ liệu WDBC với 4 kernel SVM | https://healthcare-wdbc-app.onrender.com |
| DA3 | Dự báo PM2.5 tại 12 trạm với Random Forest, Voting và Stacking | https://da3-air-quality-forecast.onrender.com |
| DA4 | Hệ thống gợi ý phim MovieLens với Collaborative, Content-Based và Hybrid | https://da4-movie-recommendation.onrender.com |

Mỗi dự án trên trang portfolio có liên kết đến ứng dụng Render và repository GitHub tương ứng.

## Cấu trúc

- `docs/index.html`: trang giới thiệu bản thân.
- `docs/projects.html`: trang giới thiệu bốn dự án.
- `docs/style.css`: giao diện dùng chung, responsive.
- `docs/assets/iris-study.webp`: hình ảnh trang trí.

## Chạy local (Windows)

Từ thư mục repository:

```powershell
python -m http.server 8000 --directory docs
```

Mở http://localhost:8000.

## Triển khai

Render Static Site đang kết nối repository `Kazuo2810/Tran_Duy_Phuc`, nhánh `main`, publish directory `docs`. Khi cập nhật mã nguồn trên nhánh `main`, Render tự động triển khai phiên bản mới.

Website dùng HTML/CSS tĩnh, không cần backend hoặc biến môi trường riêng.
