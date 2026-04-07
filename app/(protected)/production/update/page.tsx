"use client";

import { useEffect, useMemo, useState } from "react";
import { useAssignments } from "@/hooks/use-assignments";
import { useAssets } from "@/features/asset/hooks/useAssets";
import { useStoppageReasons } from "@/features/stoppage-reasons/hooks/useStoppageReasons";
import { filterStoppageReasonsForAsset } from "@/features/stoppage-reasons/utils/stoppage-reason-filters";
import { useNgReasons } from "@/features/ng-reasons/hooks/useNgReasons";
import { filterNgReasonsForProduct } from "@/features/ng-reasons/utils/ng-reason-filters";
import {
  useCompleteProductionLogMutation,
  usePauseProductionLogMutation,
  useProductionLogByIdQuery,
  useProductionLogsQuery,
  useResumeProductionLogMutation,
  useStartProductionMutation,
  useUpdateProductionLogMutation,
} from "@/features/production/hooks/useProductionLogs";
import { mapProductionLogToInitialDialogData } from "@/features/production/utils/map-production-log-to-initial-dialog";
import { TaskDetailModal } from "@/components/oee/task-detail-modal";
import { ProductionUpdateDialog } from "@/components/oee/production-update-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Badge as StatusBadge } from "@/components/ui/badge";
import type { ProductionAssignment } from "@/lib/types";
import {
  Search,
  RefreshCw,
  Eye,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Task = ProductionAssignment;

const statusColors: Record<
  string,
  { bg: string; text: string; label: string }
> = {
  pending: { bg: "bg-yellow-50", text: "text-yellow-700", label: "Chờ" },
  "in-progress": {
    bg: "bg-blue-50",
    text: "text-blue-700",
    label: "Đang chạy",
  },
  completed: { bg: "bg-green-50", text: "text-green-700", label: "Hoàn thành" },
  stopped: { bg: "bg-red-50", text: "text-red-700", label: "Dừng" },
};

const normalizeDisplayStatus = (
  taskStatus: ProductionAssignment["status"],
  logStatus?: "IN_PROGRESS" | "PAUSED" | "COMPLETED",
): "pending" | "in-progress" | "completed" | "stopped" => {
  if (taskStatus === "completed") return "completed";
  if (logStatus === "PAUSED") return "stopped";
  if (logStatus === "COMPLETED") return "completed";
  if (logStatus === "IN_PROGRESS") return "in-progress";
  return taskStatus;
};

export default function ProductionUpdatePage() {
  const [isHydrated, setIsHydrated] = useState(false);
  const { tasks } = useAssignments();
  const { data: equipment = [] } = useAssets();
  const { data: stoppageReasons = [] } = useStoppageReasons();
  const { data: ngReasons = [] } = useNgReasons();
  const { data: productionLogs = [] } = useProductionLogsQuery();
  const startMutation = useStartProductionMutation();
  const updateLogMutation = useUpdateProductionLogMutation();
  const completeLogMutation = useCompleteProductionLogMutation();
  const pauseLogMutation = usePauseProductionLogMutation();
  const resumeLogMutation = useResumeProductionLogMutation();

  // List view state
  const [filterTaskCode, setFilterTaskCode] = useState("");
  const [filterEquipment, setFilterEquipment] = useState("all");
  const [filterStatus, setFilterStatus] = useState("in-progress");

  // View and Pagination state
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setViewMode("grid");
      } else {
        setViewMode("list");
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Detail modal state
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [selectedLogId, setSelectedLogId] = useState<string>("");
  const [taskDetailModalOpen, setTaskDetailModalOpen] = useState(false);

  const productionLogQuery = useProductionLogByIdQuery(
    selectedLogId || undefined,
    { enabled: detailDialogOpen && Boolean(selectedLogId) },
  );

  const initialDialogData = useMemo(
    () =>
      productionLogQuery.data
        ? mapProductionLogToInitialDialogData(productionLogQuery.data)
        : undefined,
    [productionLogQuery.data],
  );

  useEffect(() => {
    if (!detailDialogOpen || !selectedLogId) return;
    if (!productionLogQuery.isError) return;
    toast.error(
      (
        productionLogQuery.error as {
          response?: { data?: { message?: string } };
        }
      )?.response?.data?.message || "Không thể tải nhật ký sản xuất",
    );
    setDetailDialogOpen(false);
  }, [
    detailDialogOpen,
    selectedLogId,
    productionLogQuery.isError,
    productionLogQuery.error,
  ]);

  const stoppageReasonsForTask = useMemo(
    () =>
      filterStoppageReasonsForAsset(stoppageReasons, selectedTask?.equipmentId),
    [stoppageReasons, selectedTask?.equipmentId],
  );

  const ngReasonsForTask = useMemo(
    () => filterNgReasonsForProduct(ngReasons, selectedTask?.productId),
    [ngReasons, selectedTask?.productId],
  );

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const logsForTask = productionLogs
        .filter((l) => l.assignmentId === task.id)
        .sort(
          (a, b) =>
            new Date(b.actualStartTime || 0).getTime() -
            new Date(a.actualStartTime || 0).getTime(),
        );
      const latestLog = logsForTask[0];
      const displayStatus = normalizeDisplayStatus(
        task.status,
        latestLog?.status,
      );
      if (
        filterTaskCode &&
        !task.jobId.toLowerCase().includes(filterTaskCode.toLowerCase())
      )
        return false;
      if (filterEquipment !== "all" && task.equipmentId !== filterEquipment)
        return false;
      if (filterStatus !== "all" && displayStatus !== filterStatus)
        return false;
      return true;
    });
  }, [tasks, productionLogs, filterTaskCode, filterEquipment, filterStatus]);

  const totalPages = Math.ceil(filteredTasks.length / pageSize);

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) setCurrentPage(totalPages);
  }, [totalPages, currentPage]);

  const paginatedTasks = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTasks.slice(start, start + pageSize);
  }, [filteredTasks, currentPage, pageSize]);

  const getOrCreateActiveLog = async (task: Task) => {
    const existing = productionLogs.find(
      (l) =>
        l.assignmentId === task.id &&
        (l.status === "IN_PROGRESS" || l.status === "PAUSED"),
    );
    if (existing) return existing.id;
    const created = await startMutation.mutateAsync({ assignmentId: task.id });
    return created.id;
  };

  const getLatestLogId = (task: Task) => {
    const logs = productionLogs
      .filter((l) => l.assignmentId === task.id)
      .sort(
        (a, b) =>
          new Date(b.actualStartTime || 0).getTime() -
          new Date(a.actualStartTime || 0).getTime(),
      );
    return logs[0]?.id || "";
  };

  const handleTaskClick = async (task: Task) => {
    // Important: do not start production from "Update Production Progress"
    // for tasks that are still waiting/pending.
    if (task.status === "pending") {
      toast.message("Order is in Pending status", {
        description:
          "Please start production in the Start Production screen before updating progress.",
      });
      return;
    }

    try {
      const logId =
        task.status === "completed"
          ? getLatestLogId(task)
          : await getOrCreateActiveLog(task);
      if (!logId) {
        toast.error("Không tìm thấy nhật ký sản xuất cho nhiệm vụ này");
        return;
      }
      setSelectedTask(task);
      setSelectedLogId(logId);
      setDetailDialogOpen(true);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Không thể mở form cập nhật sản xuất",
      );
    }
  };

  const handleTaskCodeClick = (task: Task) => {
    const logsForTask = productionLogs
      .filter((l) => l.assignmentId === task.id)
      .sort(
        (a, b) =>
          new Date(b.actualStartTime || 0).getTime() -
          new Date(a.actualStartTime || 0).getTime(),
      );
    const log = logsForTask[0];
    const displayStatus = normalizeDisplayStatus(task.status, log?.status);

    setSelectedTask({ ...task, status: displayStatus as any });
    setTaskDetailModalOpen(true);
  };

  return (
    <div className="p-3 sm:p-6 space-y-4 sm:space-y-6 max-w-full min-w-0">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-xl sm:text-3xl font-bold text-slate-900 leading-tight">
          Cập nhật tiến độ sản xuất
        </h1>
        <p className="text-sm text-slate-600">
          Quản lý và cập nhật tiến độ sản xuất cho các nhiệm vụ
        </p>
      </div>

      {/* Filter Bar */}
      <Card className="bg-card border p-3 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="flex flex-col gap-1.5 w-full sm:w-auto sm:min-w-[200px]">
            <span className="text-xs sm:text-sm font-medium text-muted-foreground">
              MÃ NHIỆM VỤ
            </span>
            <Input
              placeholder="Nhập mã JOB..."
              value={filterTaskCode}
              onChange={(e) => setFilterTaskCode(e.target.value)}
              className="w-full sm:w-40 min-h-11 text-base sm:text-sm"
            />
          </div>

          <div className="flex flex-col gap-1.5 w-full sm:w-auto sm:min-w-[200px]">
            <span className="text-xs sm:text-sm font-medium text-muted-foreground">
              THIẾT BỊ
            </span>
            {isHydrated ? (
              <Select
                value={filterEquipment}
                onValueChange={setFilterEquipment}
              >
                <SelectTrigger className="w-full sm:w-40 min-h-11">
                  <SelectValue placeholder="Tất cả" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  {equipment.map((eq) => (
                    <SelectItem key={eq.id} value={eq.id}>
                      {eq.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                className="w-full sm:w-40 min-h-11"
                value="Tất cả"
                readOnly
              />
            )}
          </div>

          <div className="flex flex-col gap-1.5 w-full sm:w-auto sm:min-w-[200px]">
            <span className="text-xs sm:text-sm font-medium text-muted-foreground">
              TRẠNG THÁI
            </span>
            {isHydrated ? (
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-full sm:w-40 min-h-11">
                  <SelectValue placeholder="Tất cả" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  <SelectItem value="pending">Chờ</SelectItem>
                  <SelectItem value="in-progress">Đang chạy</SelectItem>
                  <SelectItem value="completed">Hoàn thành</SelectItem>
                  <SelectItem value="stopped">Dừng</SelectItem>
                </SelectContent>
              </Select>
            ) : (
              <Input
                className="w-full sm:w-40 min-h-11"
                value="Tất cả"
                readOnly
              />
            )}
          </div>

          <div className="flex flex-wrap gap-2 w-full sm:w-auto sm:ml-0">
            <Button className="bg-primary min-h-11 flex-1 sm:flex-initial">
              <Search className="h-4 w-4 mr-2 shrink-0" />
              Lọc
            </Button>
            <Button
              variant="outline"
              className="min-h-11 min-w-11"
              onClick={() => {
                setFilterTaskCode("");
                setFilterEquipment("all");
                setFilterStatus("in-progress");
              }}
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>

          <span className="text-sm text-muted-foreground font-medium sm:ml-auto pt-1 sm:pt-0 w-full sm:w-auto text-center sm:text-left">
            {filteredTasks.length} / {tasks.length} tasks
          </span>
        </div>
      </Card>

      {/* Tasks View */}
      {viewMode === "list" && (
        <Card className="min-w-0 w-full max-w-[calc(100vw-16px)] sm:max-w-[calc(100vw-32px)] md:max-w-full overflow-hidden border">
          <div className="overflow-x-auto w-full touch-pan-x scrollbar-themed">
            <table className="w-full text-sm min-w-[900px]">
              <thead>
                <tr className="border-b bg-muted/50 whitespace-nowrap">
                  <th className="px-3 md:px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">
                    STT
                  </th>
                  <th className="px-3 md:px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">
                    Thời gian
                  </th>
                  <th className="px-3 md:px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">
                    Mã Nhiệm Vụ
                  </th>
                  <th className="px-3 md:px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">
                    Thiết Bị
                  </th>
                  <th className="px-3 md:px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">
                    Mã SP
                  </th>
                  <th className="px-3 md:px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">
                    Công Đoạn
                  </th>
                  <th className="px-3 md:px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">
                    Trạng Thái
                  </th>
                  <th className="px-3 md:px-4 py-3 text-center font-semibold text-muted-foreground text-xs uppercase w-20">
                    Hành Động
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedTasks.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="text-center py-8 text-muted-foreground"
                    >
                      Không có nhiệm vụ nào
                    </td>
                  </tr>
                ) : (
                  paginatedTasks.map((task, idx) => {
                    const absoluteIdx = (currentPage - 1) * pageSize + idx + 1;
                    const logsForTask = productionLogs
                      .filter((l) => l.assignmentId === task.id)
                      .sort(
                        (a, b) =>
                          new Date(b.actualStartTime || 0).getTime() -
                          new Date(a.actualStartTime || 0).getTime(),
                      );
                    const log = logsForTask[0];
                    const displayStatus = normalizeDisplayStatus(
                      task.status,
                      log?.status,
                    );
                    return (
                      <tr
                        key={task.id}
                        className="border-b hover:bg-slate-50 transition-colors whitespace-nowrap"
                      >
                        <td className="px-3 md:px-4 py-3 text-sm text-slate-600">
                          {absoluteIdx}
                        </td>
                        <td className="px-3 md:px-4 py-3 text-sm text-slate-600">
                          {log?.actualStartTime
                            ? new Date(log.actualStartTime).toLocaleString(
                                "vi-VN",
                              )
                            : "-"}
                        </td>
                        <td className="px-3 md:px-4 py-3">
                          <button
                            onClick={() => handleTaskCodeClick(task)}
                            className="text-primary font-mono font-semibold hover:underline text-sm"
                          >
                            {task.jobId}
                          </button>
                        </td>
                        <td className="px-3 md:px-4 py-3 text-sm text-slate-600 font-medium">
                          {task.equipmentName}
                        </td>
                        <td className="px-3 md:px-4 py-3 text-sm text-slate-600">
                          {task.productCode}
                        </td>
                        <td className="px-3 md:px-4 py-3 text-sm text-slate-600">
                          {task.process}
                        </td>
                        <td className="px-3 md:px-4 py-3">
                          <StatusBadge
                            variant="outline"
                            className={cn(
                              "font-medium",
                              statusColors[displayStatus]?.bg,
                              statusColors[displayStatus]?.text,
                            )}
                          >
                            {statusColors[displayStatus]?.label ||
                              displayStatus}
                          </StatusBadge>
                        </td>
                        <td className="px-3 md:px-4 py-3 flex justify-center">
                          {displayStatus === "in-progress" ||
                          displayStatus === "completed" ? (
                            <Button
                              size="sm"
                              variant="outline"
                              className="min-h-10 min-w-10 touch-manipulation"
                              onClick={() => void handleTaskClick(task)}
                              title={
                                task.status === "completed"
                                  ? "Xem chi tiết (đã hoàn thành)"
                                  : "Cập nhật sản xuất"
                              }
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {viewMode === "grid" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
          {paginatedTasks.length === 0 ? (
            <div className="col-span-full py-12 text-center text-muted-foreground">
              Không có nhiệm vụ nào.
            </div>
          ) : (
            paginatedTasks.map((task) => {
              const logsForTask = productionLogs
                .filter((l) => l.assignmentId === task.id)
                .sort(
                  (a, b) =>
                    new Date(b.actualStartTime || 0).getTime() -
                    new Date(a.actualStartTime || 0).getTime(),
                );
              const log = logsForTask[0];
              const displayStatus = normalizeDisplayStatus(
                task.status,
                log?.status,
              );
              return (
                <Card
                  key={task.id}
                  className="p-4 hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    {/* Header */}
                    <div className="border-b pb-2 flex justify-between items-start">
                      <div>
                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide">
                          JOB ID
                        </p>
                        <p
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTaskCodeClick(task);
                          }}
                          className="text-sm font-mono font-bold text-primary hover:underline truncate"
                        >
                          {task.jobId}
                        </p>
                      </div>
                      <StatusBadge
                        variant="outline"
                        className={cn(
                          "font-medium mt-1",
                          statusColors[displayStatus]?.bg,
                          statusColors[displayStatus]?.text,
                        )}
                      >
                        {statusColors[displayStatus]?.label || displayStatus}
                      </StatusBadge>
                    </div>

                    {/* Info Grid */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase">
                          Máy
                        </p>
                        <p className="text-sm text-foreground font-medium truncate">
                          {task.equipmentName}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase">
                          Mã SP
                        </p>
                        <p className="text-sm text-foreground truncate">
                          {task.productCode}
                        </p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-xs font-semibold text-muted-foreground uppercase">
                          Công Đoạn
                        </p>
                        <p className="text-sm text-foreground truncate">
                          {task.process}
                        </p>
                      </div>
                    </div>

                    {/* Time */}
                    <div className="pt-2 border-t">
                      <p className="text-xs text-muted-foreground">
                        {log?.actualStartTime
                          ? new Date(log.actualStartTime).toLocaleString(
                              "vi-VN",
                            )
                          : "Chưa bắt đầu"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t flex justify-end">
                    {displayStatus === "in-progress" ||
                    displayStatus === "completed" ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleTaskClick(task);
                        }}
                        className="w-full sm:w-auto font-medium"
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        {task.status === "completed"
                          ? "Xem chi tiết"
                          : "Cập nhật"}
                      </Button>
                    ) : (
                      <span className="text-muted-foreground w-full text-right">
                        -
                      </span>
                    )}
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* Pagination Section */}
      {filteredTasks.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-200 mt-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Hiển thị</span>
            <Select
              value={String(pageSize)}
              onValueChange={(v) => {
                setPageSize(Number(v));
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="w-[70px] h-8 text-xs font-medium bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
              </SelectContent>
            </Select>
            <span>trên tổng số {filteredTasks.length} nhiệm vụ</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 bg-white"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="text-sm font-medium px-2 py-1 bg-muted/50 rounded-md">
              Trang {currentPage} / {totalPages || 1}
            </div>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 bg-white"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages || totalPages === 0}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <ProductionUpdateDialog
        open={detailDialogOpen}
        onOpenChange={setDetailDialogOpen}
        selectedTask={selectedTask}
        ngReasons={ngReasonsForTask}
        stoppageReasons={stoppageReasonsForTask}
        readOnly={selectedTask?.status === "completed"}
        initialData={initialDialogData}
        isInitialDataLoading={
          Boolean(detailDialogOpen && selectedLogId) &&
          productionLogQuery.isPending &&
          !productionLogQuery.data
        }
        onPause={async (payload) => {
          if (!selectedLogId) {
            toast.error("Không tìm thấy nhật ký sản xuất để tạm dừng");
            return;
          }
          await pauseLogMutation.mutateAsync(selectedLogId);
          toast.success("Đã ghi nhận và tạm dừng sản xuất");
        }}
        onResume={async (payload) => {
          if (!selectedLogId) {
            toast.error("Không tìm thấy nhật ký sản xuất để tiếp tục");
            return;
          }
          await resumeLogMutation.mutateAsync(selectedLogId);
          toast.success("Đã ghi nhận và tiếp tục sản xuất");
        }}
        onSave={async (payload) => {
          if (selectedTask?.status === "completed") {
            toast.error("Nhiệm vụ đã hoàn thành, không thể cập nhật");
            return;
          }
          if (!selectedLogId) {
            toast.error("Không tìm thấy nhật ký sản xuất để lưu");
            return;
          }
          await updateLogMutation.mutateAsync({
            id: selectedLogId,
            dto: {
              goodQuantity: Math.max(
                0,
                payload.cumulativeQuantity - payload.ngQuantity,
              ),
              ngQuantity: payload.ngQuantity,
              ngRecords: payload.ngEntries.map((item) => ({
                reason: item.reason,
                quantity: item.quantity,
                notes: "",
              })),
              stopRecords: payload.stoppageEntries.map((item) => ({
                reason: item.reason,
                category: "STOP",
                durationSec: 0,
                notes: item.interval,
              })),
            },
          });

          // Sync pause state only on save
          const wasPaused = initialDialogData?.logStatus === "PAUSED";
          if (payload.isPaused && !wasPaused) {
            await pauseLogMutation.mutateAsync(selectedLogId);
          } else if (!payload.isPaused && wasPaused) {
            await resumeLogMutation.mutateAsync(selectedLogId);
          }

          toast.success("Đã lưu cập nhật sản xuất");
          setDetailDialogOpen(false);
        }}
        onComplete={async (payload) => {
          if (selectedTask?.status === "completed") {
            toast.error("Nhiệm vụ đã hoàn thành");
            return;
          }
          if (!selectedLogId) {
            toast.error("Không tìm thấy nhật ký sản xuất để hoàn thành");
            return;
          }
          await completeLogMutation.mutateAsync({
            id: selectedLogId,
            dto: {
              goodQuantity: Math.max(
                0,
                payload.cumulativeQuantity - payload.ngQuantity,
              ),
              ngQuantity: payload.ngQuantity,
              ngRecords: payload.ngEntries.map((item) => ({
                reason: item.reason,
                quantity: item.quantity,
                notes: "",
              })),
              stopRecords: payload.stoppageEntries.map((item) => ({
                reason: item.reason,
                category: "STOP",
                durationSec: 0,
                notes: item.interval,
              })),
            },
          });
          toast.success("Đã hoàn thành cập nhật sản xuất");
          setDetailDialogOpen(false);
        }}
      />

      {/* Task Detail Modal for Production Start Interface */}
      {selectedTask && (
        <TaskDetailModal
          open={taskDetailModalOpen}
          onOpenChange={setTaskDetailModalOpen}
          task={selectedTask}
          actionLabel="Cập nhật sản xuất"
          onStartProduction={() => {
            setTaskDetailModalOpen(false);
            handleTaskClick(selectedTask);
          }}
        />
      )}
    </div>
  );
}
