# OEE/MES Production Execution Flow

Tài liệu này mô tả luồng thực thi sản xuất OEE/MES đã triển khai gần đây, gồm:

- Flow nghiệp vụ từ `Phân công` -> `Bắt đầu` -> `Cập nhật` -> `Hoàn thành`.
- Flow gọi API giữa frontend và backend.
- Quy tắc trạng thái hiển thị (bao gồm case `PAUSED` => `Dừng`).
- Flow dashboard `Kế hoạch tuần/tháng` (read-only, data thật).

---

## 1) Thành phần chính

### Frontend

- `seep-oee-frontend/app/(protected)/production/start/page.tsx`
- `seep-oee-frontend/app/(protected)/production/update/page.tsx`
- `seep-oee-frontend/app/(protected)/production/weekly-plan/page.tsx`
- `seep-oee-frontend/components/oee/production-update-dialog.tsx`
- `seep-oee-frontend/features/production/api/production-logs.api.ts`
- `seep-oee-frontend/features/production/hooks/useProductionLogs.ts`
- `seep-oee-frontend/features/asset/hooks/useAssets.ts`
- `seep-oee-frontend/hooks/use-assignments.ts`

### Backend

- `seep-oee-backend-v1/src/modules/production-logs/production-logs.controller.ts`
- `seep-oee-backend-v1/src/modules/production-logs/production-logs.service.ts`
- `seep-oee-backend-v1/src/schemas/production-log.schema.ts`
- `seep-oee-backend-v1/src/modules/assignments/*`

---

## 2) Domain model và trạng thái

### Assignment (kế hoạch/phân công)

- Trạng thái backend: `ASSIGNED | IN_PROGRESS | COMPLETED | ...`
- Mapping UI: `pending | in-progress | completed`

### ProductionLog (thực thi thực tế)

- Trạng thái backend: `IN_PROGRESS | PAUSED | COMPLETED`
- Dùng để lưu dữ liệu thực thi: sản lượng tốt, NG, dừng máy, thời gian, OEE.

### Quy tắc ưu tiên hiển thị trạng thái trên UI cập nhật tiến độ

Ưu tiên trạng thái từ `ProductionLog` hơn `Assignment`:

1. `log.status = PAUSED` -> hiển thị `Dừng` (`stopped`)
2. `log.status = COMPLETED` -> hiển thị `Hoàn thành`
3. `log.status = IN_PROGRESS` -> hiển thị `Đang chạy`
4. Nếu không có log -> fallback theo `task.status`

---

## 3) API contract chính

### Assignment / Asset

- `GET /assignments` -> danh sách phân công
- `GET /assets` -> danh sách thiết bị thật cho ô `Mã thiết bị`

### Production Logs

- `POST /production-logs/start`
  - tạo log thực thi cho assignment
  - đồng thời chuyển assignment sang `IN_PROGRESS` (theo service)
- `GET /production-logs`
  - lấy log list để hiển thị trạng thái/tiến độ
- `GET /production-logs/:id`
  - lấy chi tiết log để prefill dialog cập nhật
- `PATCH /production-logs/:id`
  - lưu cập nhật tiến độ (goodQty, ngQty, stop/ng records, notes)
- `PATCH /production-logs/:id/pause`
  - chuyển log sang `PAUSED`
- `PATCH /production-logs/:id/resume`
  - chuyển log từ `PAUSED` về `IN_PROGRESS`
- `PATCH /production-logs/:id/complete`
  - chốt log, tính OEE, cập nhật assignment `COMPLETED`

---

## 4) Flow thực thi sản xuất theo màn hình

## 4.1 Flow `Bắt đầu sản xuất` (`/production/start`)

1. Load dữ liệu:
   - `useAssignments()` -> `GET /assignments`
   - `useAssets()` -> `GET /assets`
2. User bấm bắt đầu cho một assignment.
3. Frontend gọi start production (qua mutation/hook hoặc flow hiện hành tương ứng).
4. Backend tạo `ProductionLog` ở trạng thái `IN_PROGRESS`.
5. Khi mở form cập nhật, dialog hiển thị dữ liệu thực thi và cho phép:
   - Lưu tạm cập nhật
   - Tạm dừng / Tiếp tục
   - Hoàn thành

Ghi chú: Ô `Mã thiết bị` ở trang này dùng asset real API (`useAssets`), không dùng mock catalog.

## 4.2 Flow `Cập nhật tiến độ sản xuất` (`/production/update`)

1. Load dữ liệu:
   - `useAssignments()` -> `GET /assignments`
   - `useAssets()` -> `GET /assets`
   - `useProductionLogsQuery()` -> `GET /production-logs`
2. User bấm `Hành động` trên 1 task:
   - Nếu task chưa completed:
     - tìm log active (`IN_PROGRESS | PAUSED`), nếu chưa có thì gọi `POST /production-logs/start`
   - Nếu task completed:
     - lấy log mới nhất (read-only mode)
3. Gọi `GET /production-logs/:id` để prefill dialog.
4. Trong dialog:
   - `Lưu cập nhật` -> `PATCH /production-logs/:id`
   - `Tạm dừng` -> `PATCH /production-logs/:id/pause`
   - `Tiếp tục` -> `PATCH /production-logs/:id/resume`
   - `Hoàn thành` -> `PATCH /production-logs/:id/complete`
5. Sau mutation, invalidate query để table/danh sách cập nhật lại trạng thái.

### Rule quan trọng đã implement

- Nếu log đang `PAUSED`, mở dialog phải hiện nút `Tiếp tục` ngay.
- Cột `Trạng thái` phải hiển thị `Dừng` khi `log.status = PAUSED`.
- Task `completed` mở dialog ở chế độ chỉ đọc (không cho cập nhật tiếp).

---

## 5) Flow dữ liệu chi tiết trong dialog cập nhật

Payload/field mapping điển hình:

- `cumulativeQuantity` -> `goodQuantity`
- `ngQuantity` -> `ngQuantity`
- Danh sách `NG entries` -> `ngRecords[]`
- Danh sách `stoppage entries` -> `stopRecords[]`
- Nút Pause/Resume điều khiển trực tiếp `log.status`

Khi complete:

- Backend tính `Availability`, `Performance`, `Quality`, `OEE`
- Lưu vào `ProductionLog`
- Đồng bộ quantity/status về `Assignment`

---

## 6) Flow dashboard `Kế hoạch tuần/tháng` (read-only)

Màn hình: `/production/weekly-plan`

1. Nguồn dữ liệu:
   - `GET /assignments` (tasks thật)
   - `GET /assets` (machines thật)
2. Build schedule model theo date key ISO `yyyy-MM-dd`.
3. Render 2 mode:
   - `Tuần`: 7 ngày theo tuần hiện tại
   - `Tháng`: toàn bộ ngày trong tháng hiện tại
4. Read-only behavior:
   - không drag-drop persist
   - không edit mutate local gây hiểu nhầm
5. KPI và bảng dùng cùng dataset theo `visibleDates` để đồng nhất số liệu.

---

## 7) Sequence API nhanh (happy path)

1. User vào update page -> `GET /assignments`, `GET /assets`, `GET /production-logs`
2. User chọn task -> (nếu cần) `POST /production-logs/start`
3. Frontend lấy detail -> `GET /production-logs/:id`
4. User thao tác trong ca:
   - `PATCH /production-logs/:id` (save định kỳ)
   - `PATCH /production-logs/:id/pause` / `.../resume` (khi dừng/chạy lại)
5. Kết ca -> `PATCH /production-logs/:id/complete`
6. Frontend refetch list -> trạng thái table/KPI đồng bộ.

---

## 8) Checklist track vận hành

- [ ] Task mới bắt đầu có tạo `ProductionLog` chưa?
- [ ] Mở dialog khi log `PAUSED` có hiện đúng nút `Tiếp tục`?
- [ ] Cột trạng thái có lên `Dừng` khi `PAUSED`?
- [ ] `Mã thiết bị` ở start/update đã lấy từ `GET /assets`?
- [ ] Task `completed` có bị khóa chỉnh sửa đúng chưa?
- [ ] Tab tuần/tháng đều hiển thị data thật và KPI nhất quán?

---

## 9) Lưu ý kỹ thuật để mở rộng sau này

- Nếu cần hiển thị trạng thái chi tiết hơn ở Weekly Plan (ví dụ paused), nên kết hợp thêm `production-logs` vào model lịch thay vì chỉ assignment.
- Nên giữ chuẩn mapping trạng thái ở 1 helper dùng chung để tránh lệch label/màu giữa các page.
- Nếu bổ sung IoT realtime, có thể cập nhật `ProductionLog` theo event stream nhưng vẫn giữ endpoint hiện tại làm source of truth.

---

## 10) Sơ đồ flow quy trình (Mermaid)

### 10.1 Flow tổng thể thực thi sản xuất

```mermaid
flowchart TD
  A[Phân công sản xuất<br/>Assignment: ASSIGNED] --> B[Trang Bắt đầu sản xuất]
  B --> C[POST /production-logs/start]
  C --> D[ProductionLog: IN_PROGRESS]
  D --> E[Trang Cập nhật tiến độ]
  E --> F[Lưu cập nhật<br/>PATCH /production-logs/:id]
  E --> G[Tạm dừng<br/>PATCH /production-logs/:id/pause]
  G --> H[ProductionLog: PAUSED]
  H --> I[Tiếp tục<br/>PATCH /production-logs/:id/resume]
  I --> D
  E --> J[Hoàn thành<br/>PATCH /production-logs/:id/complete]
  J --> K[ProductionLog: COMPLETED]
  K --> L[Assignment: COMPLETED + OEE đã tính]
```

### 10.2 Sequence API cho page Cập nhật tiến độ

```mermaid
sequenceDiagram
  autonumber
  participant U as User
  participant FE as Frontend (update page)
  participant BE as Backend API
  participant DB as MongoDB

  U->>FE: Mở /production/update
  FE->>BE: GET /assignments
  FE->>BE: GET /assets
  FE->>BE: GET /production-logs
  BE->>DB: Query dữ liệu
  DB-->>BE: assignments/assets/logs
  BE-->>FE: Danh sách hiển thị

  U->>FE: Bấm Hành động trên task
  FE->>BE: (nếu chưa có log active) POST /production-logs/start
  BE->>DB: Create log IN_PROGRESS
  BE-->>FE: logId

  FE->>BE: GET /production-logs/:id
  BE->>DB: Get detail
  DB-->>BE: Log detail
  BE-->>FE: Prefill data

  U->>FE: Lưu cập nhật
  FE->>BE: PATCH /production-logs/:id
  BE->>DB: Update good/ng/stop/ngRecords
  BE-->>FE: Updated log

  U->>FE: Tạm dừng
  FE->>BE: PATCH /production-logs/:id/pause
  BE->>DB: status = PAUSED
  BE-->>FE: status PAUSED

  U->>FE: Tiếp tục
  FE->>BE: PATCH /production-logs/:id/resume
  BE->>DB: status = IN_PROGRESS
  BE-->>FE: status IN_PROGRESS

  U->>FE: Hoàn thành
  FE->>BE: PATCH /production-logs/:id/complete
  BE->>DB: Calculate OEE + complete log + update assignment
  BE-->>FE: COMPLETED + OEE
```

### 10.3 State machine của ProductionLog

```mermaid
stateDiagram-v2
  [*] --> IN_PROGRESS: start()
  IN_PROGRESS --> PAUSED: pause()
  PAUSED --> IN_PROGRESS: resume()
  IN_PROGRESS --> COMPLETED: complete()
  PAUSED --> COMPLETED: complete()
  COMPLETED --> [*]
```

### 10.4 Data flow dashboard Kế hoạch tuần/tháng (read-only)

```mermaid
flowchart LR
  A[GET /assignments] --> C[weekly-plan page]
  B[GET /assets] --> C
  C --> D[Build schedule theo yyyy-MM-dd]
  D --> E[Week model]
  D --> F[Month model]
  E --> G[KPISummary]
  F --> G
  E --> H[Grid tuần]
  F --> I[Grid tháng]
```
