"use client";

import { useMemo, useState } from "react";
import { TaskCard } from "@/components/oee/task-card";
import { JobDetailModal } from "@/components/oee/job-detail-modal";
import { KPISummary } from "@/components/oee/kpi-summary";
import { useAssignments } from "@/hooks/use-assignments";
import { useAssets } from "@/features/asset/hooks/useAssets";
import { GroupNodeTreePicker } from "@/features/group-node/components/GroupNodeTreePicker";
import {
  useGroupNodes,
  useFilteredAssetsByGroupNode,
} from "@/features/group-node/hooks/useGroupNodes";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  FileSpreadsheet,
  FileText,
  Settings,
  ClipboardList,
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import Link from "next/link";

interface ScheduleItem {
  id: string;
  jobId: string;
  productCode: string;
  process: string;
  targetQty: number;
  completedQty?: number;
  status: "completed" | "in-progress" | "pending";
  startDate: string;
  endDate: string;
}

interface Machine {
  id: string;
  name: string;
  code: string;
  status: "running" | "idle" | "has-job";
  schedule: Record<string, ScheduleItem[]>;
}

interface DateColumn {
  key: string;
  dayLabel: string;
  displayDate: string;
  isToday: boolean;
}

const DAY_NAMES = ["CN", "TH.2", "TH.3", "TH.4", "TH.5", "TH.6", "TH.7"];

const toDateKey = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const toDateDisplay = (date: Date) =>
  `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}`;

const parseDate = (dateLike: string) => {
  const parsed = new Date(dateLike);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getWeekStart = (referenceDate: Date) => {
  const date = new Date(referenceDate);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  date.setDate(diff);
  date.setHours(0, 0, 0, 0);
  return date;
};

const getDateRangeKeys = (start: Date, end: Date) => {
  const keys: string[] = [];
  const cursor = new Date(start);
  cursor.setHours(0, 0, 0, 0);
  const endDate = new Date(end);
  endDate.setHours(0, 0, 0, 0);

  let guard = 0;
  while (cursor <= endDate && guard < 370) {
    keys.push(toDateKey(cursor));
    cursor.setDate(cursor.getDate() + 1);
    guard += 1;
  }
  return keys;
};

const buildWeekColumns = (weekStart: Date): DateColumn[] =>
  Array.from({ length: 7 }, (_, idx) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + idx);
    return {
      key: toDateKey(date),
      dayLabel: DAY_NAMES[date.getDay()],
      displayDate: toDateDisplay(date),
      isToday: toDateKey(date) === toDateKey(new Date()),
    };
  });

const buildMonthColumns = (monthAnchor: Date): DateColumn[] => {
  const year = monthAnchor.getFullYear();
  const month = monthAnchor.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: daysInMonth }, (_, idx) => {
    const date = new Date(year, month, idx + 1);
    return {
      key: toDateKey(date),
      dayLabel: DAY_NAMES[date.getDay()],
      displayDate: toDateDisplay(date),
      isToday: toDateKey(date) === toDateKey(new Date()),
    };
  });
};

const normalizeStatus = (status?: string): ScheduleItem["status"] => {
  if (status === "completed") return "completed";
  if (status === "in-progress") return "in-progress";
  return "pending";
};

export default function WeeklyPlanPage() {
  const { tasks, updateTask, deleteTask } = useAssignments();
  const { data: rawAssets = [] } = useAssets();
  const { data: groupNodes = [] } = useGroupNodes();

  const [selectedGroupNodeId, setSelectedGroupNodeId] = useState<string | null>(
    null,
  );
  const assets = useFilteredAssetsByGroupNode(selectedGroupNodeId, rawAssets);

  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverCell, setDragOverCell] = useState<string | null>(null);

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData("taskId", taskId);
    setDraggedTaskId(taskId);
  };

  const handleDragOver = (e: React.DragEvent, cellId: string) => {
    e.preventDefault();
    setDragOverCell(cellId);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOverCell(null);
  };

  const handleDrop = (
    e: React.DragEvent,
    machineId: string,
    dateKey: string,
  ) => {
    e.preventDefault();
    setDragOverCell(null);
    setDraggedTaskId(null);
    const taskId = e.dataTransfer.getData("taskId");
    if (taskId) {
      updateTask(taskId, {
        equipmentId: machineId,
        startDate: dateKey,
        endDate: dateKey,
      });
    }
  };
  const [viewMode, setViewMode] = useState<"week" | "month">("week");
  const [jobDetailModalOpen, setJobDetailModalOpen] = useState(false);
  const [selectedJobDetail, setSelectedJobDetail] = useState<any>(null);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [taskDetailModalOpen, setTaskDetailModalOpen] = useState(false);

  // Pagination states for bottom panels
  const [machinePage, setMachinePage] = useState(1);
  const [machineLimit, setMachineLimit] = useState(10);

  const [taskPage, setTaskPage] = useState(1);
  const [taskLimit, setTaskLimit] = useState(5);

  const currentWeekStart = useMemo(
    () => getWeekStart(currentDate),
    [currentDate],
  );
  const weekDates = useMemo(
    () => buildWeekColumns(currentWeekStart),
    [currentWeekStart],
  );
  const monthDates = useMemo(
    () => buildMonthColumns(currentDate),
    [currentDate],
  );
  const visibleDates = viewMode === "week" ? weekDates : monthDates;
  const visibleDateSet = useMemo(
    () => new Set(visibleDates.map((d) => d.key)),
    [visibleDates],
  );

  const machines = useMemo<Machine[]>(() => {
    const scheduleByMachine = new Map<string, Machine>();

    assets.forEach((asset) => {
      scheduleByMachine.set(asset.id, {
        id: asset.id,
        name: asset.name,
        code: asset.code,
        status: "idle",
        schedule: {},
      });
    });

    tasks.forEach((task) => {
      const machine = scheduleByMachine.get(task.equipmentId);
      if (!machine) return;
      const start = parseDate(task.startDate);
      const end = parseDate(task.endDate);
      if (!start || !end || end < start) return;

      const assignmentDays = getDateRangeKeys(start, end);
      const mappedStatus = normalizeStatus(task.status);
      const completedQty =
        mappedStatus === "completed"
          ? task.targetQuantity
          : mappedStatus === "in-progress"
            ? 0
            : 0;

      assignmentDays.forEach((dateKey) => {
        if (!machine.schedule[dateKey]) machine.schedule[dateKey] = [];
        machine.schedule[dateKey].push({
          id: task.id,
          jobId: task.jobId,
          productCode: task.productCode,
          process: task.process,
          targetQty: task.targetQuantity,
          completedQty,
          status: mappedStatus,
          startDate: task.startDate,
          endDate: task.endDate,
        });
      });
    });

    scheduleByMachine.forEach((machine) => {
      const allItems = Object.values(machine.schedule).flat();
      if (allItems.some((item) => item.status === "in-progress")) {
        machine.status = "running";
      } else if (allItems.length > 0) {
        machine.status = "has-job";
      }
    });

    return Array.from(scheduleByMachine.values()).sort((a, b) =>
      a.code.localeCompare(b.code),
    );
  }, [assets, tasks]);

  const displayMachines = useMemo<Machine[]>(() => {
    return machines.map((machine) => {
      const filteredSchedule: Record<string, ScheduleItem[]> = {};
      Object.entries(machine.schedule).forEach(([dateKey, items]) => {
        if (visibleDateSet.has(dateKey)) {
          filteredSchedule[dateKey] = items;
        }
      });
      const allItems = Object.values(filteredSchedule).flat();
      const status: Machine["status"] = allItems.some(
        (item) => item.status === "in-progress",
      )
        ? "running"
        : allItems.length > 0
          ? "has-job"
          : "idle";
      return { ...machine, status, schedule: filteredSchedule };
    });
  }, [machines, visibleDateSet]);

  const handlePrevious = () => {
    const nextDate = new Date(currentDate);
    if (viewMode === "week") {
      nextDate.setDate(nextDate.getDate() - 7);
    } else {
      nextDate.setMonth(nextDate.getMonth() - 1);
    }
    setCurrentDate(nextDate);
  };

  const handleNext = () => {
    const nextDate = new Date(currentDate);
    if (viewMode === "week") {
      nextDate.setDate(nextDate.getDate() + 7);
    } else {
      nextDate.setMonth(nextDate.getMonth() + 1);
    }
    setCurrentDate(nextDate);
  };

  const getRangeDisplay = () => {
    if (viewMode === "week") {
      const startDate = weekDates[0]?.displayDate;
      const endDate = weekDates[6]?.displayDate;
      return `${startDate} - ${endDate}/${currentWeekStart.getFullYear()}`;
    }
    return `Tháng ${currentDate.getMonth() + 1}/${currentDate.getFullYear()}`;
  };

  // Helper function to map task status to display label
  const getStatusDisplay = (status: string) => {
    const statusMap: Record<
      string,
      { label: string; color: string; borderColor: string; bgColor: string }
    > = {
      pending: {
        label: "Chờ thực hiện",
        color: "text-red-700",
        borderColor: "border-l-red-500",
        bgColor: "bg-red-50",
      },
      "in-progress": {
        label: "Đang thực hiện",
        color: "text-amber-700",
        borderColor: "border-l-amber-500",
        bgColor: "bg-amber-50",
      },
      completed: {
        label: "Đã hoàn thành",
        color: "text-green-700",
        borderColor: "border-l-green-500",
        bgColor: "bg-green-50",
      },
    };
    return statusMap[status] || statusMap.pending;
  };

  // Handle task click to show detail modal
  const handleTaskClick = (task: any) => {
    setSelectedTask(task);
    setTaskDetailModalOpen(true);
  };

  const getDayTotals = (dateKey: string) => {
    let targetTotal = 0;
    let completedTotal = 0;
    displayMachines.forEach((machine) => {
      const items = machine.schedule[dateKey] || [];
      const seen = new Set<string>();
      items.forEach((item) => {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          targetTotal += item.targetQty || 0;
          completedTotal += item.completedQty || 0;
        }
      });
    });
    return { targetTotal, completedTotal };
  };

  const getMachineStatusColor = (status: string) => {
    switch (status) {
      case "running":
        return "text-status-running";
      case "idle":
        return "text-status-idle";
      case "has-job":
        return "text-status-running";
      default:
        return "text-muted-foreground";
    }
  };

  const totalMachinePages = Math.max(
    1,
    Math.ceil(displayMachines.length / machineLimit),
  );
  const paginatedMachines = displayMachines.slice(
    (machinePage - 1) * machineLimit,
    machinePage * machineLimit,
  );

  const filteredTasksForView = useMemo(() => {
    const todayKey = toDateKey(new Date());
    const validAssetIds = new Set(assets.map((a) => a.id));

    return tasks.filter((task) => {
      if (!validAssetIds.has(task.equipmentId)) return false;

      const start = parseDate(task.startDate);
      const end = parseDate(task.endDate);
      if (!start || !end || end < start) return false;
      const assignmentDays = getDateRangeKeys(start, end);
      return assignmentDays.includes(todayKey);
    });
  }, [tasks, assets]);

  const totalTaskPages = Math.max(
    1,
    Math.ceil(filteredTasksForView.length / taskLimit),
  );
  const paginatedTasks = filteredTasksForView.slice(
    (taskPage - 1) * taskLimit,
    taskPage * taskLimit,
  );

  return (
    <div className="space-y-6">
      {/* KPI Summary */}
      <KPISummary machines={displayMachines} />

      {/* Legend */}
      <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-6 text-xs sm:text-sm">
        {/* Top 3 on mobile */}
        <div className="flex items-center justify-between md:justify-start gap-2 sm:gap-4 md:gap-6">
          <div className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
            <div className="w-3 h-3 sm:w-4 sm:h-4 bg-green-50 border border-green-300 rounded shrink-0" />
            <span>Đã hoàn thành</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
            <div className="w-3 h-3 sm:w-4 sm:h-4 bg-amber-50 border border-amber-300 rounded shrink-0" />
            <span>Đang thực hiện</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
            <div className="w-3 h-3 sm:w-4 sm:h-4 bg-red-50 border border-red-300 rounded shrink-0" />
            <span>Chờ thực hiện</span>
          </div>
        </div>

        {/* Bottom 2 on mobile */}
        <div className="flex items-center justify-center md:justify-start gap-4 sm:gap-6 md:ml-4">
          <div className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
            <span className="font-bold text-slate-900 shrink-0">KH</span>
            <span>Mục tiêu</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
            <span className="font-bold text-green-600 shrink-0">HT</span>
            <span>Hoàn thành</span>
          </div>
        </div>
      </div>

      {/* Weekly Schedule */}
      <Card className="overflow-hidden">
        <div className="space-y-4 border-b p-4">
          {/* Header & Controls Container */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            {/* Left/Top side */}
            <div className="flex flex-col gap-3 w-full md:w-auto">
              {/* Chart Name */}
              <h2 className="text-lg sm:text-lg font-semibold text-center md:text-left">
                Biểu đồ kế hoạch {viewMode === "week" ? "tuần" : "tháng"}
              </h2>

              {/* Date Navigation */}
              <div className="flex items-center justify-center md:justify-start">
                <div className="flex items-center gap-2 sm:gap-3">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 sm:h-9 sm:w-9"
                    onClick={handlePrevious}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-sm sm:text-base font-semibold min-w-48 sm:min-w-64 text-center">
                    {getRangeDisplay()}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 sm:h-9 sm:w-9"
                    onClick={handleNext}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Right/Bottom side: Actions & View Toggles */}
            <div className="flex flex-wrap items-center justify-center md:justify-end gap-2 w-full md:w-auto mt-2 md:mt-0">
              <GroupNodeTreePicker
                label=""
                allLabel="Tất cả khu vực"
                placeholder="Lọc khu vực"
                groupNodes={groupNodes}
                value={selectedGroupNodeId}
                onChange={setSelectedGroupNodeId}
                className="w-full sm:w-[220px]"
              />

              {/* View Mode Toggle */}
              <div className="flex items-center border rounded-lg overflow-hidden shrink-0">
                <Button
                  variant={viewMode === "week" ? "default" : "ghost"}
                  size="sm"
                  className="rounded-r-none h-8 sm:h-9 rounded-l-md px-3 sm:px-4"
                  onClick={() => setViewMode("week")}
                >
                  <CalendarDays className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                  <span className="text-xs sm:text-sm">Tuần</span>
                </Button>
                <Button
                  variant={viewMode === "month" ? "default" : "ghost"}
                  size="sm"
                  className="rounded-l-none h-8 sm:h-9 rounded-r-md px-3 sm:px-4"
                  onClick={() => setViewMode("month")}
                >
                  <Calendar className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                  <span className="text-xs sm:text-sm">Tháng</span>
                </Button>
              </div>

              <Link href="/production/assignment" className="shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1 sm:gap-2 h-8 sm:h-9"
                >
                  <ClipboardList className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="text-xs sm:text-sm hidden sm:inline">
                    Phân công sản xuất
                  </span>
                  <span className="text-xs sm:text-sm sm:hidden">
                    Phân công
                  </span>
                </Button>
              </Link>

              <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 w-8 sm:h-9 sm:w-9 p-0"
                >
                  <FileSpreadsheet className="h-3 w-3 sm:h-4 sm:w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 w-8 sm:h-9 sm:w-9 p-0"
                >
                  <FileText className="h-3 w-3 sm:h-4 sm:w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-sidebar text-sidebar-foreground">
                <th className="p-3 text-left font-medium border-r border-sidebar-border min-w-48">
                  THIẾT BỊ
                </th>
                {visibleDates.map((date) => (
                  <th
                    key={date.key}
                    className={cn(
                      "p-3 text-center font-medium border-r border-sidebar-border min-w-32",
                      date.isToday && "bg-primary/20",
                    )}
                  >
                    <div className="text-xs text-sidebar-foreground/70">
                      {date.dayLabel}
                    </div>
                    <div
                      className={cn(date.isToday && "text-primary font-bold")}
                    >
                      {date.displayDate}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {displayMachines.map((machine) => (
                <tr key={machine.id} className="border-b">
                  <td className="p-3 border-r">
                    <div className="font-semibold">{machine.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {machine.code}
                    </div>
                    <div
                      className={cn(
                        "text-xs mt-1",
                        getMachineStatusColor(machine.status),
                      )}
                    >
                      {machine.status === "running"
                        ? "Đang chạy"
                        : machine.status === "has-job"
                          ? "Có lệnh"
                          : "Chờ"}
                    </div>
                  </td>
                  {visibleDates.map((date) => {
                    const items = machine.schedule[date.key] || [];
                    const cellId = `${machine.id}-${date.key}`;
                    const isDragOver = dragOverCell === cellId;
                    return (
                      <td
                        key={date.key}
                        onDragEnter={(e) => e.preventDefault()}
                        onDragOver={(e) => handleDragOver(e, cellId)}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, machine.id, date.key)}
                        className={cn(
                          "p-2 border-r align-top min-w-32 transition-colors relative",
                          date.isToday && "bg-primary/5",
                          isDragOver &&
                            "bg-blue-50 border-2 border-dashed border-blue-400",
                        )}
                      >
                        <div className="h-full min-h-[60px]">
                          {items.map((item) => (
                            <div
                              key={item.id}
                              className={cn(
                                draggedTaskId &&
                                  draggedTaskId !== item.id &&
                                  "pointer-events-none",
                              )}
                            >
                              <TaskCard
                                id={item.id}
                                jobId={item.jobId}
                                productCode={item.productCode}
                                process={item.process}
                                targetQty={item.targetQty}
                                completedQty={item.completedQty}
                                status={item.status}
                                readOnly={item.status !== "pending"}
                                isDragging={draggedTaskId === item.id}
                                onDragStart={(e) => handleDragStart(e, item.id)}
                                onDragEnd={() => setDraggedTaskId(null)}
                                onClick={() => {
                                  setSelectedJobDetail({
                                    ...item,
                                    equipmentName: machine.name,
                                    equipmentCode: machine.code,
                                  });
                                  setJobDetailModalOpen(true);
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}

              {/* Target quantity row */}
              <tr className="border-t-2 border-slate-300 bg-slate-50">
                <td className="p-3 border-r">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                    SL Mục tiêu
                  </span>
                </td>
                {visibleDates.map((date) => {
                  const { targetTotal } = getDayTotals(date.key);
                  return (
                    <td
                      key={date.key}
                      className={cn(
                        "p-3 border-r text-center",
                        date.isToday && "bg-primary/5",
                      )}
                    >
                      <span className="font-bold text-slate-900 text-sm">
                        {targetTotal > 0 ? targetTotal.toLocaleString() : "–"}
                      </span>
                    </td>
                  );
                })}
              </tr>

              {/* Completed quantity row */}
              <tr className="border-t border-slate-200 bg-green-50/50">
                <td className="p-3 border-r">
                  <span className="text-xs font-bold text-green-700 uppercase tracking-wide">
                    SL Hoàn thành
                  </span>
                </td>
                {visibleDates.map((date) => {
                  const { completedTotal } = getDayTotals(date.key);
                  return (
                    <td
                      key={date.key}
                      className={cn(
                        "p-3 border-r text-center",
                        date.isToday && "bg-primary/5",
                      )}
                    >
                      <span className="font-bold text-green-600 text-sm">
                        {completedTotal > 0
                          ? completedTotal.toLocaleString()
                          : "–"}
                      </span>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      {/* Bottom panels: Machine stats + Task list */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Machine statistics */}
        <Card className="p-0 overflow-hidden flex flex-col">
          <div className="flex items-center gap-2 px-4 py-3 border-b">
            <div className="p-1.5 bg-slate-100 rounded">
              <Settings className="h-4 w-4 text-slate-600" />
            </div>
            <span className="font-semibold text-sm">Thống kê theo máy</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
                  <th className="text-left px-4 py-2 font-medium">Thiết bị</th>
                  <th className="text-center px-3 py-2 font-medium">Lệnh</th>
                  <th className="text-center px-3 py-2 font-medium">
                    <span className="text-green-600">✓</span>
                  </th>
                  <th className="text-center px-3 py-2 font-medium">
                    <span className="text-amber-500">⚙</span>
                  </th>
                  <th className="text-center px-3 py-2 font-medium">
                    <span className="text-red-500">⏳</span>
                  </th>
                  <th className="text-right px-3 py-2 font-medium">
                    SL Mục tiêu
                  </th>
                  <th className="text-right px-4 py-2 font-medium">
                    SL Hoàn thành
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedMachines.map((machine) => {
                  // Collect unique jobs across all days
                  const jobMap = new Map<
                    string,
                    {
                      status: string;
                      targetQty: number;
                      completedQty: number;
                      machineName: string;
                      machineCode: string;
                      productCode: string;
                      process: string;
                      startDate: string;
                      endDate: string;
                    }
                  >();
                  Object.entries(machine.schedule).forEach(([date, items]) => {
                    items.forEach((item) => {
                      if (!jobMap.has(item.jobId)) {
                        jobMap.set(item.jobId, {
                          status: item.status,
                          targetQty: item.targetQty,
                          completedQty: item.completedQty || 0,
                          machineName: machine.name,
                          machineCode: machine.code,
                          productCode: item.productCode,
                          process: item.process,
                          startDate: date,
                          endDate: date,
                        });
                      } else {
                        const existing = jobMap.get(item.jobId)!;
                        existing.endDate = date;
                        // Promote status: completed > in-progress > pending
                        if (item.status === "completed")
                          existing.status = "completed";
                        else if (
                          item.status === "in-progress" &&
                          existing.status === "pending"
                        )
                          existing.status = "in-progress";
                      }
                    });
                  });
                  const jobs = Array.from(jobMap.values());
                  const totalJobs = jobs.length;
                  const completedJobs = jobs.filter(
                    (j) => j.status === "completed",
                  ).length;
                  const inProgressJobs = jobs.filter(
                    (j) => j.status === "in-progress",
                  ).length;
                  const pendingJobs = jobs.filter(
                    (j) => j.status === "pending",
                  ).length;
                  const totalTarget = jobs.reduce(
                    (sum, j) => sum + j.targetQty,
                    0,
                  );
                  const totalCompleted = jobs.reduce(
                    (sum, j) => sum + j.completedQty,
                    0,
                  );

                  return (
                    <tr
                      key={machine.id}
                      className="border-b hover:bg-slate-50 transition-colors"
                    >
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-slate-800">
                          {machine.name}
                        </div>
                        <div className="text-xs text-slate-400">
                          {machine.code}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span className="font-bold text-blue-600">
                          {totalJobs}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span className="font-bold text-green-600">
                          {completedJobs}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span className="font-bold text-amber-500">
                          {inProgressJobs}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span className="font-bold text-red-500">
                          {pendingJobs}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <span className="font-bold text-slate-900">
                          {totalTarget.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {totalCompleted > 0 ? (
                          <span className="font-bold text-green-600">
                            {totalCompleted.toLocaleString()}
                          </span>
                        ) : (
                          <span className="text-slate-400">–</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between px-4 py-2 border-t bg-slate-50/50 mt-auto">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Hiển thị</span>
              <select
                value={machineLimit}
                onChange={(e) => {
                  setMachineLimit(Number(e.target.value));
                  setMachinePage(1);
                }}
                className="border rounded p-1 bg-white outline-none cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
              <span className="hidden sm:inline">
                tổng số {displayMachines.length}
              </span>
              <span className="sm:hidden">/ {displayMachines.length}</span>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-7 w-7"
                onClick={() => setMachinePage((p) => Math.max(1, p - 1))}
                disabled={machinePage === 1}
              >
                <ChevronLeft className="h-3 w-3" />
              </Button>
              <span className="text-xs px-2 text-slate-600">
                {machinePage} / {totalMachinePages}
              </span>
              <Button
                variant="outline"
                size="icon"
                className="h-7 w-7"
                onClick={() =>
                  setMachinePage((p) => Math.min(totalMachinePages, p + 1))
                }
                disabled={machinePage === totalMachinePages}
              >
                <ChevronRight className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </Card>

        {/* Task list */}
        <Card className="p-0 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-slate-100 rounded">
                <ClipboardList className="h-4 w-4 text-slate-600" />
              </div>
              <span className="font-semibold text-sm">Danh sách nhiệm vụ</span>
            </div>
            <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-full">
              {filteredTasksForView.length} nhiệm vụ
            </span>
          </div>
          <div className="overflow-y-auto flex-1 space-y-2 p-3">
            {paginatedTasks && paginatedTasks.length > 0 ? (
              paginatedTasks.map((task) => {
                const statusInfo = getStatusDisplay(task.status);
                return (
                  <div
                    key={task.id}
                    onClick={() => handleTaskClick(task)}
                    className={cn(
                      "border-l-4 rounded-r p-3 cursor-pointer transition-all hover:shadow-sm",
                      statusInfo.borderColor,
                      statusInfo.bgColor,
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono font-bold text-primary text-sm">
                            {task.jobId}
                          </span>
                          <span
                            className={cn(
                              "text-xs font-medium",
                              statusInfo.color,
                            )}
                          >
                            {statusInfo.label}
                          </span>
                        </div>
                        <div className="text-sm font-medium text-slate-700 mb-0.5">
                          {task.equipmentName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {task.process} · {task.productCode}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-bold text-slate-900 text-sm mb-1">
                          KH: {task.targetQuantity.toLocaleString()}
                        </div>
                        <div className="text-xs text-slate-500">
                          <div>
                            {task.startDate} → {task.endDate}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex items-center justify-center py-8 text-slate-400">
                <span className="text-sm">Không có nhiệm vụ</span>
              </div>
            )}
          </div>
          <div className="flex items-center justify-between px-4 py-2 border-t bg-slate-50/50 shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Hiển thị</span>
              <select
                value={taskLimit}
                onChange={(e) => {
                  setTaskLimit(Number(e.target.value));
                  setTaskPage(1);
                }}
                className="border rounded p-1 bg-white outline-none cursor-pointer"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
              </select>
              <span className="hidden sm:inline">
                tổng số {filteredTasksForView.length}
              </span>
              <span className="sm:hidden">/ {filteredTasksForView.length}</span>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-7 w-7"
                onClick={() => setTaskPage((p) => Math.max(1, p - 1))}
                disabled={taskPage === 1}
              >
                <ChevronLeft className="h-3 w-3" />
              </Button>
              <span className="text-xs px-2 text-slate-600">
                {taskPage} / {totalTaskPages}
              </span>
              <Button
                variant="outline"
                size="icon"
                className="h-7 w-7"
                onClick={() =>
                  setTaskPage((p) => Math.min(totalTaskPages, p + 1))
                }
                disabled={taskPage === totalTaskPages}
              >
                <ChevronRight className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {/* Task Detail Modal */}
      <Dialog open={taskDetailModalOpen} onOpenChange={setTaskDetailModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Chi tiết: {selectedTask?.jobId}</DialogTitle>
            <DialogDescription>
              Thông tin chi tiết về nhiệm vụ sản xuất
            </DialogDescription>
          </DialogHeader>

          {selectedTask && (
            <div className="space-y-4 py-4">
              {/* Task Status */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-slate-500 uppercase">
                    Mã Nhiệm Vụ
                  </Label>
                  <p className="font-mono font-bold text-primary mt-1">
                    {selectedTask.jobId}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-slate-500 uppercase">
                    Trạng Thái
                  </Label>
                  <div className="mt-1">
                    {(() => {
                      const statusInfo = getStatusDisplay(selectedTask.status);
                      return (
                        <span
                          className={cn(
                            "text-xs font-medium px-2 py-1 rounded",
                            statusInfo.color,
                            statusInfo.bgColor,
                          )}
                        >
                          {statusInfo.label}
                        </span>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Equipment & Product Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-slate-500 uppercase">
                    Thiết Bị
                  </Label>
                  <p className="text-sm font-medium mt-1">
                    {selectedTask.equipmentName}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-slate-500 uppercase">
                    Mã Sản Phẩm
                  </Label>
                  <p className="text-sm font-mono mt-1">
                    {selectedTask.productCode}
                  </p>
                </div>
              </div>

              {/* Process & Standard Time */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-slate-500 uppercase">
                    Công Đoạn
                  </Label>
                  <p className="text-sm font-medium mt-1">
                    {selectedTask.process}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-slate-500 uppercase">
                    Thời Gian Chuẩn
                  </Label>
                  <p className="text-sm font-medium mt-1">
                    {selectedTask.standardTime}
                  </p>
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-slate-500 uppercase">
                    Ngày Bắt Đầu
                  </Label>
                  <p className="text-sm font-medium mt-1">
                    {selectedTask.startDate}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-slate-500 uppercase">
                    Ngày Kết Thúc
                  </Label>
                  <p className="text-sm font-medium mt-1">
                    {selectedTask.endDate}
                  </p>
                </div>
              </div>

              {/* Target Quantity */}
              <div>
                <Label className="text-xs text-slate-500 uppercase">
                  Sản Lượng Mục Tiêu
                </Label>
                <p className="text-lg font-bold text-primary mt-1">
                  {selectedTask.targetQuantity.toLocaleString()}
                  <span className="text-sm font-normal text-slate-600 ml-1">
                    sp
                  </span>
                </p>
              </div>

              {/* Notes */}
              {selectedTask.notes && (
                <div>
                  <Label className="text-xs text-slate-500 uppercase">
                    Ghi Chú
                  </Label>
                  <p className="text-sm text-slate-600 mt-1">
                    {selectedTask.notes}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setTaskDetailModalOpen(false)}
            >
              Đóng
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Job Detail Modal */}
      <JobDetailModal
        open={jobDetailModalOpen}
        onOpenChange={setJobDetailModalOpen}
        task={selectedJobDetail}
        onDelete={(id: string) => {
          deleteTask(id);
          setJobDetailModalOpen(false);
        }}
        onSave={(id: string, updates: any) => {
          updateTask(id, updates);
          setJobDetailModalOpen(false);
        }}
      />
    </div>
  );
}
