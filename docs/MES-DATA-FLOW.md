# Manufacturing Execution System (MES) - Data Flow Architecture

## Overview

This MES system implements a synchronized data flow across four interconnected modules, ensuring real-time data consistency throughout the production workflow.

## System Architecture

### 1. State Management (Zustand Store)

**Location:** `lib/store/production-store.ts`

The Zustand store manages all production data with three main collections:

#### Collections:
- **assignmentTasks**: All tasks created from production assignments (source of truth for tasks)
- **runningTasks**: Tasks currently being executed
- **progressLogs**: Time-series records of production updates

#### Task Status Enum:
```typescript
enum TaskStatus {
  PENDING = 'pending',      // Awaiting execution
  RUNNING = 'running',      // Currently executing
  COMPLETED = 'completed'   // Finished
}
```

### 2. Data Flow Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    PRODUCTION WORKFLOW                          │
└─────────────────────────────────────────────────────────────────┘

STEP 1: PHÂN CÔNG SẢN XUẤT (Production Assignment)
─────────────────────────────────────────────────────
• Create task with: equipmentId, productCode, quantity, startDate, endDate
• Store.createTask() → Task added to assignmentTasks with status: PENDING
• Task immediately available in "Bắt đầu sản xuất" page
• Real-time sync: No page reload needed

↓

STEP 2: BẮT ĐẦU SẢN XUẤT (Start Production)
──────────────────────────────────────────────
• User selects PENDING task from list
• Calls Store.startTask(taskId)
• Task status changed: PENDING → RUNNING
• Task moved to runningTasks array
• actualStartTime recorded (ISO timestamp)
• Automatically triggers update modal/page

↓

STEP 3: CẬP NHẬT SẢN XUẤT (Production Update)
────────────────────────────────────────────────
• User records progress:
  - Completed quantity
  - NG (defect) quantity
  - Stop reason code/name
  - Stop duration
• Calls Store.addProgressLog()
• New entry added to progressLogs with timestamp
• Task progress updated
• Changes automatically visible in reports without reload

↓

STEP 4: KẾ HOẠCH TUẦN (Weekly Plan - Aggregation)
──────────────────────────────────────────────────
• Real-time aggregation from all above data:
  - assignmentTasks: Source of task schedule
  - progressLogs: Source of completion data
• Store.getWeeklyPlanData(weekStart) calculates:
  - Target quantity = task.quantity
  - Completed quantity = sum(progressLogs.completedQuantity for task)
  - Status = task.status
• Store.getMachineStats(equipmentId) provides:
  - Total tasks, Completed count, Running count, Pending count
• Chart updates automatically when data changes
```

## Data Consistency Features

### Real-Time Synchronization
1. **No Page Reloads**: All updates propagate through Zustand state
2. **Automatic Calculations**: Derived data (totals, percentages) computed on demand
3. **Single Source of Truth**: Each data piece has one authoritative location

### Data Integrity
1. **Task References**: All progress logs reference task by jobId
2. **Foreign Key Relationships**: 
   - taskId → equipmentId (links to equipment master)
   - taskId → productCode (links to product master)
3. **Status Validation**: Task status must be valid enum value

## Usage Guide

### In Assignment Page (Phân công sản xuất)
```typescript
import { useProductionStore } from '@/lib/store/production-store'

function AssignmentPage() {
  const { createTask } = useProductionStore()
  
  const handleCreateTask = (formData) => {
    const newTask = createTask({
      jobId: formData.jobId,
      equipmentId: formData.equipmentId,
      equipmentName: formData.equipmentName,
      productId: formData.productId,
      productCode: formData.productCode,
      process: formData.process,
      quantity: formData.quantity,
      startDate: formData.startDate,
      endDate: formData.endDate,
      priority: 'high',
      progress: 0,
      stt: 1,
    })
    // Task immediately appears in Start Production page
  }
}
```

### In Start Production Page (Bắt đầu sản xuất)
```typescript
import { useProductionStore } from '@/lib/store/production-store'

function StartProductionPage() {
  const { assignmentTasks, startTask } = useProductionStore()
  
  const pendingTasks = assignmentTasks.filter(t => t.status === 'pending')
  
  const handleStartProduction = (taskId) => {
    startTask(taskId)  // Status: pending → running
    // Task now appears in running tasks, ready for updates
  }
}
```

### In Production Update Page (Cập nhật sản xuất)
```typescript
import { useProductionStore } from '@/lib/store/production-store'

function ProductionUpdatePage() {
  const { addProgressLog, getProgressForTask } = useProductionStore()
  
  const handleSaveUpdate = (formData) => {
    addProgressLog({
      jobId: formData.jobId,
      equipmentName: formData.equipmentName,
      productCode: formData.productCode,
      process: formData.process,
      shift: formData.shift,
      completedQuantity: formData.completedQuantity,
      ngQuantity: formData.ngQuantity,
      stopReasonCode: formData.stopReasonCode,
      stopReasonName: formData.stopReasonName,
      stopDuration: formData.stopDuration,
      notes: formData.notes,
    })
    // Immediately visible in reports and weekly plan
  }
  
  const progressLogs = getProgressForTask(taskId)
}
```

### In Weekly Plan Page (Kế hoạch tuần)
```typescript
import { useProductionStore } from '@/lib/store/production-store'

function WeeklyPlanPage() {
  const { getWeeklyPlanData, getMachineStats } = useProductionStore()
  
  const weeklyData = getWeeklyPlanData(weekStart)  // Map<date, tasks>
  
  weeklyData.forEach((tasks, date) => {
    tasks.forEach(task => {
      // task.targetQty = from assignmentTasks
      // task.completedQty = calculated from progressLogs
      // task.status = current task status
    })
  })
  
  const stats = getMachineStats(equipmentId)
  // { total: 10, completed: 5, running: 3, pending: 2 }
}
```

## Advanced Features

### 1. Task Progress Calculation
```typescript
// Automatically sums all progress logs for a task
const completedQty = getCompletedQuantity(taskId)
const targetQty = task.quantity
const progressPercent = (completedQty / targetQty) * 100
```

### 2. Machine Statistics
```typescript
// Get real-time stats for any equipment
const stats = getMachineStats(equipmentId)
// Shows distribution: completed, running, pending counts
```

### 3. Weekly Aggregation
```typescript
// Automatically calculates weekly plan:
// - Groups tasks by date
// - Sums quantities by machine
// - Aggregates status distribution
```

## Component Integration

### Provider Setup
The `ProductionProvider` automatically:
1. Initializes store with mock data
2. Loads productionTasks into assignmentTasks
3. Loads productionProgressUpdates into progressLogs
4. Makes store available to all child components via hooks

### Hook Usage
Import anywhere:
```typescript
import { useProductionStore } from '@/lib/store/production-store'
const { assignmentTasks, progressLogs, createTask, startTask, ... } = useProductionStore()
```

## Performance Optimization

1. **Selective Re-renders**: Only components using changed data re-render
2. **Computed Selectors**: Use getter methods to avoid prop drilling
3. **Bulk Operations**: Update multiple related items in single action
4. **Lazy Calculations**: Aggregations computed on-demand via getters

## Data Persistence (Future Enhancement)

To persist data to backend:
1. Add API calls in store actions
2. Load initial data from API instead of mock
3. Sync changes via middleware: `useShallow`, custom subscribe

## Testing

Each module tests its store interactions:
- Assignment page: createTask()
- Start page: startTask()
- Update page: addProgressLog()
- Weekly plan: getWeeklyPlanData(), getMachineStats()

Mocks ensure isolated testing while real Zustand instance enables integration tests.
