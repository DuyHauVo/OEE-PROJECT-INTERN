"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { useAssignments } from "@/hooks/use-assignments";
import {
  assignmentsApi,
  toProductionAssignment,
} from "@/features/production/api/assignments.api";
import {
  useStartProductionMutation,
  useUpdateProductionLogMutation,
  useCompleteProductionLogMutation,
  usePauseProductionLogMutation,
  useResumeProductionLogMutation,
} from "@/features/production/hooks/useProductionLogs";
import { toast } from "sonner";
import { useProductionStore } from "@/features/production/store/production.store";
import { TaskDetailModal } from "@/components/oee/task-detail-modal";
import { StartSuccessDialog } from "@/components/oee/start-success-dialog";
import { OEEMetricsCard } from "@/components/oee/oee-metrics-card";
import { ProductionUpdateDialog } from "@/components/oee/production-update-dialog";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { ProductionAssignment } from "@/lib/types";
import { useAssets } from "@/features/asset/hooks/useAssets";
import { useStoppageReasons } from "@/features/stoppage-reasons/hooks/useStoppageReasons";
import { filterStoppageReasonsForAsset } from "@/features/stoppage-reasons/utils/stoppage-reason-filters";
import { useNgReasons } from "@/features/ng-reasons/hooks/useNgReasons";
import { filterNgReasonsForProduct } from "@/features/ng-reasons/utils/ng-reason-filters";
import {
  RotateCcw,
  Play,
  CheckCircle,
  List,
  Grid3x3,
  X,
  AlertTriangle,
  PartyPopper,
  Pencil,
  Pause,
  AlertCircle,
  Square,
  ArrowLeft,
  Save,
  Plus,
} from "lucide-react";

type Task = ProductionAssignment;

// Utility function to format time in HH:MM:SS
const formatTime = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

export default function TaskSelectionPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { updateTask, updateProductionData } = useAssignments();
  const startProductionMutation = useStartProductionMutation();
  const updateLogMutation = useUpdateProductionLogMutation();
  const completeLogMutation = useCompleteProductionLogMutation();
  const pauseLogMutation = usePauseProductionLogMutation();
  const resumeLogMutation = useResumeProductionLogMutation();
  const productionStore = useProductionStore();
  const [selectedLogId, setSelectedLogId] = useState<string>("");
  const { data: equipment = [] } = useAssets();
  const { data: stoppageReasons = [] } = useStoppageReasons();
  const { data: ngReasons = [] } = useNgReasons();

  const [dateFrom, setDateFrom] = useState(() =>
    format(new Date(), "yyyy-MM-dd"),
  );
  const [dateTo, setDateTo] = useState(() => format(new Date(), "yyyy-MM-dd"));

  const { data: assignmentsAssigned = [], isLoading: assignmentsLoading } =
    useQuery({
      queryKey: ["assignments", "production-start", dateFrom, dateTo],
      queryFn: () =>
        assignmentsApi.getAll({
          status: "ASSIGNED",
          startDateFrom: dateFrom,
          startDateTo: dateTo,
        }),
    });

  const tasks = useMemo(
    () => assignmentsAssigned.map(toProductionAssignment),
    [assignmentsAssigned],
  );

  const [equipmentFilter, setEquipmentFilter] = useState("all");
  const [processFilter, setProcessFilter] = useState("all");
  const [taskCodeFilter, setTaskCodeFilter] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [isUserToggled, setIsUserToggled] = useState(false);

  // Responsive default view mode
  useEffect(() => {
    const handleResize = () => {
      // Auto-switch based on window width on every resize
      if (typeof window !== "undefined") {
        setViewMode(window.innerWidth < 768 ? "grid" : "list");
      }
    };

    // Initial check
    handleResize();

    if (typeof window !== "undefined") {
      window.addEventListener("resize", handleResize);
      return () => window.removeEventListener("resize", handleResize);
    }
  }, []);

  // Dialog states
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [startDialogOpen, setStartDialogOpen] = useState(false);
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [pauseDialogOpen, setPauseDialogOpen] = useState(false);
  const [incidentDialogOpen, setIncidentDialogOpen] = useState(false);
  const [completeDialogOpen, setCompleteDialogOpen] = useState(false);
  const [completionSuccessDialogOpen, setCompletionSuccessDialogOpen] =
    useState(false);

  // Timer for running production
  const [runningTime, setRunningTime] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [pauseStartTime, setPauseStartTime] = useState<number | null>(null);
  const [totalWaitTime, setTotalWaitTime] = useState(0);

  // Incident tracking
  const [isIncident, setIsIncident] = useState(false);
  const [incidentStartTime, setIncidentStartTime] = useState<number | null>(
    null,
  );
  const [totalIncidentTime, setTotalIncidentTime] = useState(0);

  // Production update form
  const [updateForm, setUpdateForm] = useState({
    batchQuantity: 40,
    cumulativeQuantity: 40,
    machineStatus: "running",
    ngQuantity: 0,
    ngRatio: 0,
    ngReason: "",
    stoppageInterval: "",
    stoppageReason: "",
  });

  // NG entries list
  const [ngEntries, setNgEntries] = useState<
    Array<{ id: string; time: string; quantity: number; reason: string }>
  >([]);
  // Stoppage entries list
  const [stoppageEntries, setStoppageEntries] = useState<
    Array<{ id: string; time: string; interval: string; reason: string }>
  >([]);
  // Mock IoT stoppage intervals
  const [iotStoppageIntervals] = useState([
    "06:12 – 06:28",
    "07:45 – 07:52",
    "09:03 – 09:34",
  ]);

  // OEE calculation state
  const [oeeMetrics, setOeeMetrics] = useState({
    availability: 0,
    performance: 0,
    quality: 0,
    oee: 0,
    runningTime: 0,
    totalTime: 0,
  });

  // Pause production form
  const [pauseForm, setPauseForm] = useState({
    reason: "",
    notes: "",
  });

  // Incident report form
  const [incidentForm, setIncidentForm] = useState({
    type: "",
    description: "",
    severity: "normal",
  });

  // NG entry form state (separate from updateForm for input fields)
  const [ngEntryForm, setNgEntryForm] = useState({
    quantity: "",
    reason: "",
  });
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRunning && !isPaused) {
      interval = setInterval(() => {
        setRunningTime((prev) => prev + 1);
      }, 1000);
    } else if (isPaused && pauseStartTime === null) {
      // When paused starts, record the pause start time
      setPauseStartTime(Date.now());
    }
    return () => clearInterval(interval);
  }, [isRunning, isPaused, pauseStartTime]);

  // Calculate OEE metrics
  useEffect(() => {
    if (!selectedTask) return;

    // Calculate actual running time: total elapsed time - wait time - incident time
    const actualRunningTime = Math.max(
      0,
      runningTime - totalWaitTime - totalIncidentTime,
    );

    // Calculate Availability (A) = Running Time / Total Production Time
    const totalTime = 28800; // 8-hour shift in seconds
    const stopageTime = stoppageEntries.reduce((acc, s) => {
      if (s.interval.includes("–")) {
        const [from, to] = s.interval.split("–").map((t) => {
          const [h, m] = t.trim().split(":");
          return parseInt(h) * 3600 + parseInt(m) * 60;
        });
        return acc + (to - from);
      }
      return acc;
    }, 0);
    const availability = (actualRunningTime / (totalTime - stopageTime)) * 100;

    // Calculate Performance (P) = (Actual Qty × Cycle Time) / Running Time
    const cycleTimeSeconds =
      updateForm.batchQuantity > 0
        ? actualRunningTime / updateForm.cumulativeQuantity
        : 0;
    const performance =
      updateForm.cumulativeQuantity > 0 && actualRunningTime > 0
        ? ((updateForm.cumulativeQuantity * cycleTimeSeconds) /
            actualRunningTime) *
          100
        : 0;

    // Calculate Quality (Q) = (Total Qty - NG Qty) / Total Qty
    const quality =
      updateForm.cumulativeQuantity > 0
        ? ((updateForm.cumulativeQuantity - updateForm.ngQuantity) /
            updateForm.cumulativeQuantity) *
          100
        : 100;

    // Calculate OEE = A × P × Q
    const oee =
      (availability / 100) *
      (Math.min(performance, 100) / 100) *
      (quality / 100) *
      100;

    setOeeMetrics({
      availability: Math.min(availability, 100),
      performance: Math.min(performance, 100),
      quality: Math.min(quality, 100),
      oee: oee,
      runningTime: actualRunningTime,
      totalTime,
    });
  }, [
    runningTime,
    totalWaitTime,
    totalIncidentTime,
    updateForm.cumulativeQuantity,
    updateForm.ngQuantity,
    updateForm.batchQuantity,
    stoppageEntries,
    selectedTask,
  ]);

  // Format time as HH:MM:SS
  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  // Get unique processes
  const processes = Array.from(new Set(tasks.map((a) => a.process)));

  // Filter tasks
  const stoppageReasonsForTask = useMemo(
    () =>
      filterStoppageReasonsForAsset(stoppageReasons, selectedTask?.equipmentId),
    [stoppageReasons, selectedTask?.equipmentId],
  );

  const ngReasonsForTask = useMemo(
    () => filterNgReasonsForProduct(ngReasons, selectedTask?.productId),
    [ngReasons, selectedTask?.productId],
  );

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (equipmentFilter !== "all" && task.equipmentId !== equipmentFilter)
        return false;
      if (processFilter !== "all" && task.process !== processFilter)
        return false;
      if (taskCodeFilter && !task.jobId.includes(taskCodeFilter.toUpperCase()))
        return false;
      return true;
    });
  }, [tasks, equipmentFilter, processFilter, taskCodeFilter]);

  // Calculate progress
  const getProgress = (status: string, index: number) => {
    const progressMap: Record<string, number> = {
      completed: 100,
      "in-progress": [0, 30, 65][index % 3] || 0,
      pending: 0,
    };
    return progressMap[status] || 0;
  };

  // Get priority label with icon
  const getPriorityBadge = (status: string, index: number) => {
    if (status === "completed")
      return {
        label: "Thấp",
        icon: "▼",
        color: "border-green-400 bg-green-50 text-green-700",
      };
    if (status === "in-progress")
      return {
        label: "Trung bình",
        icon: "●",
        color: "border-orange-400 bg-orange-50 text-orange-700",
      };
    return {
      label: "Cao",
      icon: "▲",
      color: "border-red-400 bg-red-50 text-red-700",
    };
  };

  // Handle view button click
  const handleView = (task: Task) => {
    setSelectedTask(task);
    setViewDialogOpen(true);
  };

  // Handle start button click
  const handleStart = (task: Task) => {
    setSelectedTask(task);
    setStartDialogOpen(true);
  };

  /** Gọi API POST /production-logs/start — tạo nhật ký, cập nhật assignment IN_PROGRESS, chốt startCounter (TB) trên server */
  const confirmStartProduction = async () => {
    if (!selectedTask) return;
    try {
      const created = await startProductionMutation.mutateAsync({
        assignmentId: selectedTask.id,
      });
      setSelectedLogId(created.id);
      setSelectedTask((prev) =>
        prev ? { ...prev, status: "in-progress" } : null,
      );
      setStartDialogOpen(false);
      setViewDialogOpen(false);
      setSuccessDialogOpen(true);
    } catch {
      // toast lỗi đã có trong mutation
    }
  };

  // Open update dialog from success dialog
  const openUpdateFromSuccess = () => {
    setSuccessDialogOpen(false);
    setRunningTime(0);
    setIsRunning(true);
    setUpdateDialogOpen(true);
  };

  // Handle save update and navigate to update page
  const handleSaveUpdate = () => {
    if (!selectedTask) return;

    // Create update record
    const updateRecord = {
      id: String(Date.now()),
      timestamp: new Date().toLocaleString("vi-VN"),
      jobId: selectedTask?.jobId || "",
      equipmentName: selectedTask?.equipmentName || "",
      productCode: selectedTask?.productCode || "",
      process: selectedTask?.process || "",
      shift: "Ca Sáng",
      completedQuantity: updateForm.cumulativeQuantity,
      ngQuantity: updateForm.ngQuantity,
      stopReasonCode: "",
      stopReasonName: updateForm.stoppageReason,
      stopDuration: 0,
      notes: "",
    };

    // Add to production store
    productionStore.addProgressLog(updateRecord);

    // Check if task is completed (100% progress)
    if (
      selectedTask.targetQuantity &&
      updateForm.cumulativeQuantity >= selectedTask.targetQuantity
    ) {
      updateTask(selectedTask.id, { status: "completed" });
    }

    // Save production data to context
    updateProductionData(selectedTask.id, {
      taskId: selectedTask.id,
      cumulativeQuantity: updateForm.cumulativeQuantity,
      ngQuantity: updateForm.ngQuantity,
      metrics: oeeMetrics,
      ngEntries,
      stoppageEntries,
    });

    // Store in localStorage for the update page to pick up
    const existingUpdates = JSON.parse(
      localStorage.getItem("productionUpdates") || "[]",
    );
    localStorage.setItem(
      "productionUpdates",
      JSON.stringify([updateRecord, ...existingUpdates]),
    );

    setIsRunning(false);
    setUpdateDialogOpen(false);
    router.push("/production/update");
  };

  // Add NG entry handler
  // Add NG entry handler with validation and feedback
  const handleAddNgEntry = () => {
    // Validation Step 1: Validate NG quantity
    const quantity = parseInt(ngEntryForm.quantity) || 0;
    if (!quantity || quantity <= 0) {
      alert("⚠ Số lượng NG phải là số lớn hơn 0");
      return;
    }

    // Validation Step 2: Validate NG reason
    if (!ngEntryForm.reason || ngEntryForm.reason.trim() === "") {
      alert("⚠ Vui lòng chọn nguyên nhân NG");
      return;
    }

    // Validation Step 3: Check if NG exceeds production quantity
    const newTotalNg = updateForm.ngQuantity + quantity;
    if (newTotalNg > updateForm.cumulativeQuantity) {
      alert(
        "⚠ Số lượng NG không được vượt quá sản lượng sản xuất (" +
          updateForm.cumulativeQuantity +
          ")",
      );
      return;
    }

    // Step 2: Add to NG entries list
    const newEntry = {
      id: `ng-${Date.now()}`,
      time: new Date().toLocaleTimeString("vi-VN"),
      quantity: quantity,
      reason: ngEntryForm.reason,
    };
    setNgEntries([...ngEntries, newEntry]);

    // Step 3: Update total NG quantity in form
    const updatedNgQuantity = updateForm.ngQuantity + quantity;

    // Step 4: Automatically calculate NG ratio
    const ngRatio =
      updateForm.cumulativeQuantity > 0
        ? (updatedNgQuantity / updateForm.cumulativeQuantity) * 100
        : 0;

    setUpdateForm((f) => ({
      ...f,
      ngQuantity: updatedNgQuantity,
      ngRatio: ngRatio,
    }));

    // Reset form
    setNgEntryForm({ quantity: "", reason: "" });
  };

  // Add Stoppage entry handler
  const handleAddStoppageEntry = () => {
    if (!updateForm.stoppageInterval || !updateForm.stoppageReason) return;
    const newEntry = {
      id: `stop-${Date.now()}`,
      time: new Date().toLocaleTimeString("vi-VN"),
      interval: updateForm.stoppageInterval,
      reason: updateForm.stoppageReason,
    };
    setStoppageEntries([...stoppageEntries, newEntry]);
    setUpdateForm((f) => ({ ...f, stoppageInterval: "", stoppageReason: "" }));
  };

  // Handle pause production
  const handlePauseProduction = () => {
    if (!pauseForm.reason) return;
    setIsPaused(true);
    setIsRunning(false);
    setPauseStartTime(Date.now());
    setUpdateForm((f) => ({ ...f, machineStatus: "paused" }));
    setPauseDialogOpen(false);
  };

  // Handle resume production
  const handleResumeProduction = () => {
    if (!pauseStartTime) return;

    // Calculate wait duration
    const waitDuration = Math.floor((Date.now() - pauseStartTime) / 1000);
    setTotalWaitTime((prev) => prev + waitDuration);

    // Reset pause state
    setIsPaused(false);
    setPauseStartTime(null);
    setIsRunning(true);
    setUpdateForm((f) => ({ ...f, machineStatus: "running" }));
    setPauseForm({ reason: "", notes: "" });
  };

  // Refresh wait time display in real-time
  const [, setWaitTimeUpdate] = useState(0);
  useEffect(() => {
    if (!isPaused) return;
    const interval = setInterval(() => {
      setWaitTimeUpdate((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isPaused]);

  // Refresh incident time display in real-time
  const [, setIncidentTimeUpdate] = useState(0);
  useEffect(() => {
    if (!isIncident) return;
    const interval = setInterval(() => {
      setIncidentTimeUpdate((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isIncident]);

  // Calculate current wait time if paused
  const currentWaitTime = useMemo(() => {
    if (!isPaused || pauseStartTime === null) return totalWaitTime;
    const currentPauseTime = Math.floor((Date.now() - pauseStartTime) / 1000);
    return totalWaitTime + currentPauseTime;
  }, [isPaused, pauseStartTime, totalWaitTime]);

  // Handle report incident (same as pause, but for incident time)
  const handleReportIncident = () => {
    if (!incidentForm.type) return;
    setIsIncident(true);
    setIsRunning(false);
    setIncidentStartTime(Date.now());
    setUpdateForm((f) => ({ ...f, machineStatus: "incident" }));
    setIncidentDialogOpen(false);
  };

  // Handle end incident (same as resume, but for incident time)
  const handleEndIncident = () => {
    if (!incidentStartTime) return;

    // Calculate incident duration
    const incidentDuration = Math.floor(
      (Date.now() - incidentStartTime) / 1000,
    );
    setTotalIncidentTime((prev) => prev + incidentDuration);

    // Reset incident state
    setIsIncident(false);
    setIncidentStartTime(null);
    setIsRunning(true);
    setUpdateForm((f) => ({ ...f, machineStatus: "running" }));
    setIncidentForm({ type: "", description: "", severity: "normal" });
  };

  // Handle complete task
  const handleCompleteTask = () => {
    if (!selectedTask) return;
    setCompleteDialogOpen(false);
    setCompletionSuccessDialogOpen(true);
    // Update task status to completed
    updateTask(selectedTask.id, { status: "completed" });
    setUpdateForm((f) => ({ ...f, machineStatus: "idle" }));
    setIsRunning(false);
  };

  // Handle return to list after completion
  const handleReturnToList = () => {
    setCompletionSuccessDialogOpen(false);
    setUpdateDialogOpen(false);
    setSelectedTask(null);
    setPauseForm({ reason: "", notes: "" });
    setIncidentForm({ type: "", description: "", severity: "normal" });
  };

  // Get action button
  const getActionButton = (task: Task) => (
    <Button
      size="sm"
      className="bg-blue-600 hover:bg-blue-700 text-white gap-1 min-h-10 w-full sm:w-auto touch-manipulation"
      onClick={() => handleStart(task)}
    >
      <Play className="h-3 w-3" />
      Bắt đầu
    </Button>
  );

  const now = new Date();
  const currentShift = `Ca Sáng (06:00-14:00)`;

  return (
    <>
      <div className="space-y-4 px-1 sm:px-0 w-full min-w-0 overflow-x-hidden pb-8">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 leading-tight">
              Bắt đầu sản xuất
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 break-words">
              Operator Interface • {currentShift} •{" "}
              {now.toISOString().split("T")[0]}
            </p>
          </div>
        </div>

        {/* Filter Section */}
        <Card className="p-3 sm:p-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 items-end">
            <div className="col-span-2 sm:col-span-1">
              <label className="text-xs font-semibold text-slate-600 uppercase">
                Mã Thiết Bị
              </label>
              <Select
                value={equipmentFilter}
                onValueChange={setEquipmentFilter}
              >
                <SelectTrigger className="mt-1.5 min-h-11 w-full text-sm">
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
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label className="text-xs font-semibold text-slate-600 uppercase">
                Công Đoạn
              </label>
              <Select value={processFilter} onValueChange={setProcessFilter}>
                <SelectTrigger className="mt-1.5 min-h-11 w-full text-sm">
                  <SelectValue placeholder="Tất cả" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả</SelectItem>
                  {processes.map((process) => (
                    <SelectItem key={process} value={process}>
                      {process}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label className="text-xs font-semibold text-slate-600 uppercase">
                Mã Nhiệm Vụ
              </label>
              <Input
                placeholder="Tìm JOB..."
                value={taskCodeFilter}
                onChange={(e) => setTaskCodeFilter(e.target.value)}
                className="mt-1.5 min-h-11 text-sm"
              />
            </div>

            <div className="col-span-1">
              <label className="text-xs font-semibold text-slate-600 uppercase">
                Từ ngày
              </label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="mt-1.5 min-h-11 w-full pl-2 pr-1 text-sm"
              />
            </div>

            <div className="col-span-1">
              <label className="text-xs font-semibold text-slate-600 uppercase">
                Đến ngày
              </label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="mt-1.5 min-h-11 w-full pl-2 pr-1 text-sm"
              />
            </div>

            <div className="col-span-2 sm:col-span-1 flex flex-row gap-2 w-full sm:min-w-0">
              <Button
                type="button"
                className="bg-blue-600 hover:bg-blue-700 text-white flex-1 gap-1 min-h-11"
                onClick={() => {
                  void queryClient.invalidateQueries({
                    queryKey: ["assignments", "production-start"],
                  });
                }}
              >
                <RotateCcw className="h-4 w-4 hidden sm:inline" />
                Lọc
              </Button>
              <Button
                variant="outline"
                className="gap-1 min-h-11 flex-1 sm:flex-initial"
                type="button"
                onClick={() => {
                  const today = format(new Date(), "yyyy-MM-dd");
                  setEquipmentFilter("all");
                  setProcessFilter("all");
                  setTaskCodeFilter("");
                  setDateFrom(today);
                  setDateTo(today);
                }}
              >
                <RotateCcw className="h-4 w-4 hidden sm:inline" />
                Reset
              </Button>
            </div>
          </div>
        </Card>

        {/* Task List Header */}
        <div className="flex items-center justify-between mt-2">
          <h2 className="text-base sm:text-lg font-semibold text-slate-900">
            DS Nhiệm vụ ({filteredTasks.length})
          </h2>
          <div className="flex gap-1 shrink-0">
            <Button
              size="icon"
              variant={viewMode === "list" ? "default" : "outline"}
              onClick={() => {
                setViewMode("list");
                setIsUserToggled(true);
              }}
            >
              <List className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant={viewMode === "grid" ? "default" : "outline"}
              onClick={() => {
                setViewMode("grid");
                setIsUserToggled(true);
              }}
            >
              <Grid3x3 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Task List - Table View */}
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
                      Mã NV
                    </th>
                    <th className="px-3 md:px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">
                      Mã Thiết Bị
                    </th>
                    <th className="px-3 md:px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">
                      Mã Sản Phẩm
                    </th>
                    <th className="px-3 md:px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">
                      Công Đoạn
                    </th>
                    <th className="px-3 md:px-4 py-3 text-right font-semibold text-muted-foreground text-xs uppercase">
                      Sản Lượng
                    </th>
                    <th className="px-3 md:px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">
                      Ngày Bắt Đầu
                    </th>
                    <th className="px-3 md:px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">
                      Ngày Kết Thúc
                    </th>
                    <th className="px-3 md:px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">
                      Ưu Tiên
                    </th>
                    <th className="px-3 md:px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">
                      Tiến Độ
                    </th>
                    <th className="px-3 md:px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">
                      Thao Tác
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {assignmentsLoading ? (
                    <tr>
                      <td
                        colSpan={11}
                        className="px-4 py-12 text-center text-muted-foreground"
                      >
                        Đang tải danh sách...
                      </td>
                    </tr>
                  ) : filteredTasks.length === 0 ? (
                    <tr>
                      <td
                        colSpan={11}
                        className="px-4 py-12 text-center text-muted-foreground"
                      >
                        Không có lệnh sản xuất đã phân công.
                      </td>
                    </tr>
                  ) : (
                    filteredTasks.map((task, index) => {
                      const progress = getProgress(task.status, index);
                      const priority = getPriorityBadge(task.status, index);
                      return (
                        <tr
                          key={task.id}
                          className="border-b hover:bg-muted/50 transition-colors whitespace-nowrap"
                        >
                          <td className="px-3 md:px-4 py-3 text-foreground font-medium">
                            {index + 1}
                          </td>
                          <td className="px-3 md:px-4 py-3">
                            <button
                              onClick={() => handleView(task)}
                              className="text-primary hover:underline font-mono text-xs font-semibold"
                            >
                              {task.jobId}
                            </button>
                          </td>
                          <td className="px-3 md:px-4 py-3 text-foreground">
                            {task.equipmentName}
                          </td>
                          <td className="px-3 md:px-4 py-3 text-muted-foreground text-xs">
                            {task.productCode}
                          </td>
                          <td className="px-3 md:px-4 py-3 text-foreground">
                            {task.process}
                          </td>
                          <td className="px-3 md:px-4 py-3 text-right font-medium text-foreground">
                            {task.targetQuantity.toLocaleString()}
                          </td>
                          <td className="px-3 md:px-4 py-3 text-muted-foreground">
                            {task.startDate}
                          </td>
                          <td className="px-3 md:px-4 py-3 text-muted-foreground">
                            {task.endDate}
                          </td>
                          <td className="px-3 md:px-4 py-3">
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-xs font-medium",
                                priority.color,
                              )}
                            >
                              {priority.icon} {priority.label}
                            </Badge>
                          </td>
                          <td className="px-3 md:px-4 py-3">
                            <div className="flex items-center gap-2 w-16 sm:w-24">
                              <div className="flex-1 bg-secondary rounded-full h-1.5 overflow-hidden">
                                <div
                                  className={cn(
                                    "h-full transition-all",
                                    progress === 0
                                      ? "bg-muted-foreground/30"
                                      : progress < 100
                                        ? "bg-blue-400"
                                        : "bg-green-500",
                                  )}
                                  style={{ width: `${progress}%` }}
                                />
                              </div>
                              <span className="text-xs text-muted-foreground w-8 text-right block">
                                {progress}%
                              </span>
                            </div>
                          </td>
                          <td className="px-3 md:px-4 py-3">
                            {getActionButton(task)}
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

        {/* Task List - Grid View */}
        {viewMode === "grid" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
            {assignmentsLoading ? (
              <div className="col-span-full py-12 text-center text-muted-foreground">
                Đang tải danh sách...
              </div>
            ) : filteredTasks.length === 0 ? (
              <div className="col-span-full py-12 text-center text-muted-foreground">
                Không có lệnh sản xuất đã phân công.
              </div>
            ) : (
              filteredTasks.map((task, index) => {
                const progress = getProgress(task.status, index);
                const priority = getPriorityBadge(task.status, index);
                return (
                  <Card
                    key={task.id}
                    className="p-4 hover:shadow-lg transition-all cursor-pointer"
                  >
                    <div className="space-y-3">
                      {/* Header */}
                      <div className="border-b pb-2">
                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide">
                          JOB ID
                        </p>
                        <p
                          onClick={() => handleView(task)}
                          className="text-sm font-mono font-bold text-primary hover:underline truncate"
                        >
                          {task.jobId}
                        </p>
                      </div>

                      {/* Machine */}
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase">
                          Máy
                        </p>
                        <p className="text-sm text-foreground font-medium truncate">
                          {task.equipmentName}
                        </p>
                      </div>

                      {/* Product */}
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase">
                          Sản phẩm
                        </p>
                        <p className="text-sm text-foreground">
                          {task.productCode}
                        </p>
                      </div>

                      {/* Progress Bar */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-muted-foreground">
                            Tiến độ
                          </span>
                          <span className="text-xs font-bold text-foreground">
                            {progress}%
                          </span>
                        </div>
                        <div className="w-full bg-secondary rounded-full h-2 overflow-hidden">
                          <div
                            className={cn(
                              "h-full transition-all",
                              progress === 0
                                ? "bg-muted-foreground/30"
                                : progress < 100
                                  ? "bg-blue-400"
                                  : "bg-green-500",
                            )}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>

                      {/* Status Badge */}
                      <div>
                        <Badge
                          variant="outline"
                          className={cn("text-xs font-medium", priority.color)}
                        >
                          {priority.icon} {priority.label}
                        </Badge>
                      </div>

                      {/* Action Button */}
                      <div className="pt-2 border-t mt-auto">
                        {getActionButton(task)}
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        )}
      </div>
      {/* View Dialog (Figure 1 & 2) */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="!max-w-[min(32rem,calc(100vw-1rem))] max-h-[min(90vh,100dvh)] overflow-y-auto p-0 overflow-x-hidden">
          <DialogHeader className="bg-slate-700 text-white px-6 py-4">
            <DialogTitle className="text-base font-semibold">
              Chi tiết: {selectedTask?.jobId}
            </DialogTitle>
            <DialogDescription className="text-slate-300">
              Thông tin chi tiết nhiệm vụ sản xuất được phân công
            </DialogDescription>
          </DialogHeader>

          <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-h-[min(85vh,100dvh)] overflow-y-auto">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-4">
                Thông tin nhiệm vụ
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <p className="text-xs text-slate-500 uppercase">
                    Mã nhiệm vụ
                  </p>
                  <p className="text-sm font-semibold text-blue-600">
                    {selectedTask?.jobId}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">Trạng thái</p>
                  <Badge
                    variant="outline"
                    className={cn(
                      "mt-1",
                      selectedTask?.status === "pending"
                        ? "border-amber-400 bg-amber-50 text-amber-700"
                        : selectedTask?.status === "in-progress"
                          ? "border-blue-400 bg-blue-50 text-blue-700"
                          : "border-green-400 bg-green-50 text-green-700",
                    )}
                  >
                    <span className="mr-1">●</span>
                    {selectedTask?.status === "pending"
                      ? "Chờ thực hiện"
                      : selectedTask?.status === "in-progress"
                        ? "Đang thực hiện"
                        : "Hoàn thành"}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">
                    Mã thiết bị
                  </p>
                  <p className="text-sm font-medium text-slate-800">
                    {selectedTask?.equipmentName}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">
                    Mã sản phẩm
                  </p>
                  <p className="text-sm font-medium text-slate-800">
                    {selectedTask?.productCode}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">Công đoạn</p>
                  <p className="text-sm font-medium text-slate-800">
                    {selectedTask?.process}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">Sản lượng</p>
                  <p className="text-sm font-medium text-slate-800">
                    {selectedTask?.targetQuantity.toLocaleString()} sp
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">
                    Ngày bắt đầu
                  </p>
                  <p className="text-sm font-medium text-blue-600">
                    {selectedTask?.startDate}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">
                    Ngày kết thúc
                  </p>
                  <p className="text-sm font-medium text-blue-600">
                    {selectedTask?.endDate}
                  </p>
                </div>
              </div>
            </div>

            {/* Warning for pending tasks */}
            {selectedTask?.status === "pending" && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-sm text-slate-700">
                  Sau khi bấm "
                  <span className="font-semibold text-blue-600">Bắt đầu</span>",
                  nhiệm vụ chuyển sang{" "}
                  <span className="font-semibold text-blue-600">
                    Đang thực hiện
                  </span>
                  .
                </p>
              </div>
            )}

            {/* Footer buttons */}
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 sm:gap-3 pt-2 border-t">
              <Button
                variant="outline"
                className="min-h-11 w-full sm:w-auto"
                onClick={() => setViewDialogOpen(false)}
              >
                Hủy
              </Button>
              {selectedTask?.status === "pending" && (
                <Button
                  className="bg-blue-600 hover:bg-blue-700 text-white gap-2 min-h-11 w-full sm:w-auto touch-manipulation"
                  disabled={startProductionMutation.isPending}
                  onClick={() => {
                    void confirmStartProduction();
                  }}
                >
                  <Play className="h-4 w-4 shrink-0" />
                  {startProductionMutation.isPending
                    ? "Đang xử lý..."
                    : "Bắt đầu sản xuất"}
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Task Detail Modal - displayed when clicking "Start" */}
      <TaskDetailModal
        task={selectedTask || null}
        open={startDialogOpen}
        onOpenChange={setStartDialogOpen}
        onStartProduction={() => void confirmStartProduction()}
        loading={startProductionMutation.isPending}
      />

      {/* Success Notification Dialog */}
      <StartSuccessDialog
        open={successDialogOpen}
        onOpenChange={setSuccessDialogOpen}
        jobId={selectedTask?.jobId || ""}
        machineName={selectedTask?.equipmentName || ""}
        onUpdateProduction={openUpdateFromSuccess}
      />

      <ProductionUpdateDialog
        open={updateDialogOpen}
        onOpenChange={(open) => {
          if (!open) setIsRunning(false);
          setUpdateDialogOpen(open);
        }}
        selectedTask={selectedTask || null}
        ngReasons={ngReasonsForTask}
        stoppageReasons={stoppageReasonsForTask}
        onSave={async (payload) => {
          if (!selectedTask) return;
          if (selectedLogId) {
            try {
              await updateLogMutation.mutateAsync({
                id: selectedLogId,
                dto: {
                  goodQuantity: Math.max(0, payload.cumulativeQuantity - payload.ngQuantity),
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

              if (payload.isPaused) {
                await pauseLogMutation.mutateAsync(selectedLogId);
              }
            } catch (err) {
              console.error("Lỗi khi lưu thay đổi lên server", err);
            }
          }

          const updateRecord = {
            id: String(Date.now()),
            timestamp: new Date().toLocaleString("vi-VN"),
            jobId: selectedTask?.jobId || "",
            equipmentName: selectedTask?.equipmentName || "",
            productCode: selectedTask?.productCode || "",
            process: selectedTask?.process || "",
            shift: "Ca Sáng",
            completedQuantity: payload.cumulativeQuantity,
            ngQuantity: payload.ngQuantity,
            stopReasonCode: "",
            stopReasonName:
              payload.stoppageEntries[payload.stoppageEntries.length - 1]
                ?.reason || "",
            stopDuration: 0,
            notes: "",
          };
          productionStore.addProgressLog(updateRecord);
          if (
            selectedTask.targetQuantity &&
            payload.cumulativeQuantity >= selectedTask.targetQuantity
          ) {
            updateTask(selectedTask.id, { status: "completed" });
          }
          updateProductionData(selectedTask.id, {
            taskId: selectedTask.id,
            cumulativeQuantity: payload.cumulativeQuantity,
            ngQuantity: payload.ngQuantity,
          });
          const existingUpdates = JSON.parse(
            localStorage.getItem("productionUpdates") || "[]",
          );
          localStorage.setItem(
            "productionUpdates",
            JSON.stringify([updateRecord, ...existingUpdates]),
          );
          
          setIsRunning(false);
          setUpdateDialogOpen(false);
          toast.success("Đã ghi nhận cập nhật và trạng thái thành công");
          router.push("/production/update");
        }}
        onComplete={async (payload) => {
          if (!selectedTask) return;
          if (selectedLogId) {
            try {
              await completeLogMutation.mutateAsync({
                id: selectedLogId,
                dto: {
                  goodQuantity: Math.max(0, payload.cumulativeQuantity - payload.ngQuantity),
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
            } catch (err) {
              console.error("Lỗi khi hoàn thành sản xuất lên server", err);
            }
          }

          updateTask(selectedTask.id, { status: "completed" });
          updateProductionData(selectedTask.id, {
            taskId: selectedTask.id,
            cumulativeQuantity: payload.cumulativeQuantity,
            ngQuantity: payload.ngQuantity,
          });
          setCompletionSuccessDialogOpen(true);
          setIsRunning(false);
        }}
      />

      {/* Production Update Dialog (Figure 4) */}
      <Dialog
        open={false && updateDialogOpen}
        onOpenChange={(open) => {
          if (!open) setIsRunning(false);
          setUpdateDialogOpen(open);
        }}
      >
        <DialogContent className="sm:max-w-6xl max-h-[95vh] overflow-y-auto p-0">
          {/* Header */}
          <DialogHeader className="bg-slate-800 text-white px-6 py-3 sticky top-0 z-10">
            <div className="flex items-center gap-4 w-full justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => {
                    setIsRunning(false);
                    setUpdateDialogOpen(false);
                  }}
                  className="text-slate-300 hover:text-white flex items-center gap-1 text-sm"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Chọn Nhiệm Vụ SX
                </button>
                <span className="text-slate-400">/</span>
                <DialogTitle className="font-medium text-white m-0">
                  Cập Nhật Sản Xuất
                </DialogTitle>
              </div>
              <Badge className="bg-blue-600 text-white font-mono">
                {selectedTask?.jobId}
              </Badge>
            </div>
            <DialogDescription className="text-slate-400 mt-2">
              Cập nhật tiến độ sản xuất, số lượng lỗi, và nguyên nhân dừng máy
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 space-y-6">
            {/* Status bar */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {isIncident ? (
                  <>
                    <Badge
                      variant="outline"
                      className="gap-1 border-red-400 bg-red-50 text-red-700 animate-pulse"
                    >
                      <span className="w-2 h-2 rounded-full bg-red-500" />
                      Đang sự cố
                    </Badge>
                    <Badge
                      variant="outline"
                      className="font-mono text-red-600 border-red-300 bg-red-50"
                    >
                      {formatTime(
                        totalIncidentTime +
                          (incidentStartTime
                            ? Math.floor(
                                (Date.now() - incidentStartTime) / 1000,
                              )
                            : 0),
                      )}
                    </Badge>
                  </>
                ) : (
                  <>
                    <Badge
                      variant="outline"
                      className={cn(
                        "gap-1",
                        isPaused
                          ? "border-amber-400 bg-amber-50 text-amber-700"
                          : "border-green-400 bg-green-50 text-green-700",
                      )}
                    >
                      <span
                        className={cn(
                          "w-2 h-2 rounded-full",
                          isPaused
                            ? "bg-amber-500"
                            : "bg-green-500 animate-pulse",
                        )}
                      />
                      {isPaused ? "Tạm dừng" : "Đang gia công"}
                    </Badge>
                    <Badge variant="outline" className="font-mono">
                      {formatTime(runningTime)}
                    </Badge>
                  </>
                )}
              </div>
            </div>

            {/* Info grid */}
            <div className="grid grid-cols-4 gap-4">
              <div>
                <Label className="text-xs text-slate-500">Mã thiết bị</Label>
                <Input
                  value={selectedTask?.equipmentName || ""}
                  readOnly
                  className="mt-1 bg-slate-700 text-white border-slate-600"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-500">Mã nhiệm vụ</Label>
                <Input
                  value={selectedTask?.jobId || ""}
                  readOnly
                  className="mt-1 bg-blue-600 text-white border-blue-500"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-500">Mã sản phẩm</Label>
                <Input
                  value={selectedTask?.productCode || ""}
                  readOnly
                  className="mt-1 bg-slate-700 text-white border-slate-600"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-500">
                  Sản lượng mục tiêu
                </Label>
                <Input
                  value={selectedTask?.targetQuantity || 0}
                  readOnly
                  className="mt-1 bg-slate-100"
                />
              </div>
            </div>

            {/* Production metrics */}
            <div className="grid grid-cols-4 gap-4">
              <div>
                <Label className="text-xs text-slate-500">
                  Sản lượng theo mẻ
                </Label>
                <Input
                  type="number"
                  value={updateForm.batchQuantity}
                  onChange={(e) =>
                    setUpdateForm((f) => ({
                      ...f,
                      batchQuantity: parseInt(e.target.value) || 0,
                    }))
                  }
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-500">
                  Sản lượng cộng dồn
                </Label>
                <Input
                  type="number"
                  value={updateForm.cumulativeQuantity}
                  onChange={(e) =>
                    setUpdateForm((f) => ({
                      ...f,
                      cumulativeQuantity: parseInt(e.target.value) || 0,
                    }))
                  }
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-500">Trạng thái máy</Label>
                <Badge
                  variant="outline"
                  className={cn(
                    "mt-1 w-full justify-center py-2",
                    isPaused
                      ? "border-amber-400 bg-amber-50 text-amber-700"
                      : "border-green-400 bg-green-50 text-green-700",
                  )}
                >
                  <span
                    className={cn(
                      "w-2 h-2 rounded-full mr-2",
                      isPaused ? "bg-amber-500" : "bg-green-500",
                    )}
                  />
                  {isPaused ? "Tạm dừng" : "Đang gia công"}
                </Badge>
              </div>
              <div>
                <Label className="text-xs text-slate-500">Tổng TG chạy</Label>
                <div className="mt-1 bg-green-600 text-white text-center py-2 rounded-md font-mono font-bold">
                  {formatTime(runningTime)}
                </div>
              </div>
            </div>

            {/* More metrics */}
            <div className="grid grid-cols-4 gap-4">
              <div>
                <Label className="text-xs text-slate-500">SL chênh lệch</Label>
                <Input
                  value={
                    selectedTask?.targetQuantity
                      ? selectedTask.targetQuantity -
                        updateForm.cumulativeQuantity
                      : 0
                  }
                  readOnly
                  className="mt-1 bg-slate-100"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-500">Tiến độ (%)</Label>
                <Input
                  value={
                    selectedTask?.targetQuantity
                      ? (
                          (updateForm.cumulativeQuantity /
                            selectedTask.targetQuantity) *
                          100
                        ).toFixed(1)
                      : 0
                  }
                  readOnly
                  className="mt-1 bg-slate-100"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-500">TG chờ</Label>
                <div
                  className={cn(
                    "mt-1 text-center py-2 rounded-md font-mono font-bold border",
                    isPaused
                      ? "bg-amber-100 text-amber-700 border-amber-300"
                      : "bg-amber-100 text-amber-700 border-amber-300",
                  )}
                >
                  {formatTime(currentWaitTime)}
                </div>
              </div>
              <div>
                <Label className="text-xs text-slate-500">TG sự cố</Label>
                <div className="mt-1 bg-red-100 text-red-600 text-center py-2 rounded-md font-mono font-bold border border-red-300">
                  00:00:00
                </div>
              </div>
            </div>

            {/* OEE Metrics Dashboard */}
            <div className="grid grid-cols-4 gap-4">
              <OEEMetricsCard
                label="OEE Tổng Thể"
                value={oeeMetrics.oee}
                unit="%"
                type="oee"
                target={85}
              />
              <OEEMetricsCard
                label="Tỷ Lệ Sẵn Sàng (A)"
                value={oeeMetrics.availability}
                unit="%"
                type="availability"
                target={85}
              />
              <OEEMetricsCard
                label="Hiệu Suất (P)"
                value={oeeMetrics.performance}
                unit="%"
                type="performance"
                target={90}
              />
              <OEEMetricsCard
                label="Chất Lượng (Q)"
                value={oeeMetrics.quality}
                unit="%"
                type="quality"
                target={98}
              />
            </div>

            {/* NG and Stoppage sections */}
            <div className="grid grid-cols-2 gap-6">
              {/* Update NG */}
              <Card className="p-4">
                <h3 className="font-semibold text-center mb-4">Cập nhật NG</h3>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <Label className="text-xs">Số lượng NG</Label>
                    <Input
                      type="number"
                      value={updateForm.ngQuantity}
                      readOnly
                      className="mt-1 bg-slate-100 font-semibold text-slate-900"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Tỉ lệ NG (%)</Label>
                    <Input
                      value={
                        updateForm.cumulativeQuantity > 0
                          ? (
                              (updateForm.ngQuantity /
                                updateForm.cumulativeQuantity) *
                              100
                            ).toFixed(1)
                          : "0.0"
                      }
                      readOnly
                      className="mt-1 bg-slate-100 font-semibold text-slate-900"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <Label className="text-xs">Số lượng NG</Label>
                    <Input
                      type="number"
                      placeholder="Nhập số lượng"
                      value={ngEntryForm.quantity}
                      onChange={(e) =>
                        setNgEntryForm((f) => ({
                          ...f,
                          quantity: e.target.value,
                        }))
                      }
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Nguyên nhân NG</Label>
                    <Select
                      value={ngEntryForm.reason}
                      onValueChange={(value) =>
                        setNgEntryForm((f) => ({ ...f, reason: value }))
                      }
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Chọn nguyên nhân" />
                      </SelectTrigger>
                      <SelectContent>
                        {ngReasonsForTask.map((r) => (
                          <SelectItem key={r.id} value={r.name}>
                            [{r.code}] {r.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex justify-end mb-4">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1"
                    onClick={handleAddNgEntry}
                  >
                    <Plus className="h-4 w-4" />
                    Thêm mới
                  </Button>
                </div>
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-3 py-2 text-left">STT</th>
                        <th className="px-3 py-2 text-left">Thời gian</th>
                        <th className="px-3 py-2 text-left">Số lượng</th>
                        <th className="px-3 py-2 text-left">Nguyên nhân</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ngEntries.length === 0 && (
                        <tr>
                          <td
                            colSpan={4}
                            className="px-3 py-4 text-center text-slate-400"
                          >
                            Chưa có dữ liệu
                          </td>
                        </tr>
                      )}
                      {ngEntries.map((entry, idx) => (
                        <tr
                          key={entry.id}
                          className="border-t hover:bg-slate-50"
                        >
                          <td className="px-3 py-2">{idx + 1}</td>
                          <td className="px-3 py-2">{entry.time}</td>
                          <td className="px-3 py-2">{entry.quantity}</td>
                          <td className="px-3 py-2">{entry.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              {/* Machine stoppage reasons */}
              <Card className="p-4">
                <h3 className="font-semibold text-center mb-4">
                  Nguyên nhân ngừng máy
                </h3>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <Label className="text-xs">Khoảng dừng (IoT)</Label>
                    <Select
                      value={updateForm.stoppageInterval}
                      onValueChange={(value) =>
                        setUpdateForm((f) => ({
                          ...f,
                          stoppageInterval: value,
                        }))
                      }
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="-- Chọn khoảng dừng --" />
                      </SelectTrigger>
                      <SelectContent>
                        {iotStoppageIntervals.map((interval, idx) => (
                          <SelectItem key={idx} value={interval}>
                            {interval}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Nguyên nhân</Label>
                    <Select
                      value={updateForm.stoppageReason}
                      onValueChange={(value) =>
                        setUpdateForm((f) => ({ ...f, stoppageReason: value }))
                      }
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Chọn nguyên nhân" />
                      </SelectTrigger>
                      <SelectContent>
                        {stoppageReasonsForTask.map((r) => (
                          <SelectItem key={r.id} value={r.name}>
                            [{r.code}] {r.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex justify-end mb-4">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1"
                    onClick={handleAddStoppageEntry}
                  >
                    <Plus className="h-4 w-4" />
                    Thêm mới
                  </Button>
                </div>
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-3 py-2 text-left">STT</th>
                        <th className="px-3 py-2 text-left">
                          Thời gian khai báo
                        </th>
                        <th className="px-3 py-2 text-left">Khoảng dừng</th>
                        <th className="px-3 py-2 text-left">Nguyên nhân</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stoppageEntries.length === 0 && (
                        <tr>
                          <td
                            colSpan={4}
                            className="px-3 py-4 text-center text-slate-400"
                          >
                            Chưa có dữ liệu
                          </td>
                        </tr>
                      )}
                      {stoppageEntries.map((entry, idx) => (
                        <tr
                          key={entry.id}
                          className="border-t hover:bg-slate-50"
                        >
                          <td className="px-3 py-2">{idx + 1}</td>
                          <td className="px-3 py-2">{entry.time}</td>
                          <td className="px-3 py-2 font-mono text-xs">
                            {entry.interval}
                          </td>
                          <td className="px-3 py-2">{entry.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 justify-center py-4">
              {isIncident ? (
                <Button
                  className="gap-2 bg-green-600 hover:bg-green-700 text-white"
                  onClick={handleEndIncident}
                >
                  <Play className="h-4 w-4" />
                  Tiếp tục sản xuất
                </Button>
              ) : isPaused ? (
                <Button
                  className="gap-2 bg-green-600 hover:bg-green-700 text-white"
                  onClick={handleResumeProduction}
                >
                  <Play className="h-4 w-4" />
                  Tiếp tục
                </Button>
              ) : (
                <>
                  <Button
                    variant="outline"
                    className="gap-2 border-amber-300 text-amber-700 hover:bg-amber-50"
                    onClick={() => setPauseDialogOpen(true)}
                  >
                    <Pause className="h-4 w-4" />
                    Tạm dừng sản xuất
                  </Button>
                  <Button
                    variant="outline"
                    className="gap-2 border-red-300 text-red-700 hover:bg-red-50"
                    onClick={() => setIncidentDialogOpen(true)}
                  >
                    <AlertCircle className="h-4 w-4" />
                    Gọi sự cố
                  </Button>
                </>
              )}
              {!isIncident && (
                <Button
                  variant="outline"
                  className="gap-2 border-green-300 text-green-700 hover:bg-green-50"
                  onClick={() => setCompleteDialogOpen(true)}
                >
                  <CheckCircle className="h-4 w-4" />
                  Kết thúc nhiệm vụ
                </Button>
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => {
                  setIsRunning(false);
                  setUpdateDialogOpen(false);
                }}
                className="gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Quay lại
              </Button>
              <Button
                className="bg-orange-500 hover:bg-orange-600 text-white gap-2"
                onClick={handleSaveUpdate}
              >
                <Save className="h-4 w-4" />
                Lưu cập nhật
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Pause Production Modal */}
      <Dialog open={pauseDialogOpen} onOpenChange={setPauseDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader className="bg-amber-700 text-white px-6 py-4 -mx-6 -mt-6">
            <DialogTitle className="text-white">Tạm dừng sản xuất</DialogTitle>
            <DialogDescription className="text-amber-100">
              Máy sẽ tạm dừng, thời gian chạy sẽ dừng lại
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label>Lý do</Label>
              <Select
                value={pauseForm.reason}
                onValueChange={(value) =>
                  setPauseForm((f) => ({ ...f, reason: value }))
                }
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="-- Chọn lý do --" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="break">Nghỉ giữa ca</SelectItem>
                  <SelectItem value="material">Thiếu NVL</SelectItem>
                  <SelectItem value="quality">Chờ kiểm tra CL</SelectItem>
                  <SelectItem value="maintenance">Vệ sinh máy</SelectItem>
                  <SelectItem value="other">Khác</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Ghi chú</Label>
              <Textarea
                value={pauseForm.notes}
                onChange={(e) =>
                  setPauseForm((f) => ({ ...f, notes: e.target.value }))
                }
                className="mt-1"
                placeholder="Tùy chọn..."
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={() => setPauseDialogOpen(false)}>
              Hủy
            </Button>
            <Button
              className="bg-amber-600 hover:bg-amber-700 text-white gap-2"
              onClick={handlePauseProduction}
            >
              Xác nhận
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Report Incident Modal */}
      <Dialog open={incidentDialogOpen} onOpenChange={setIncidentDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader className="bg-red-700 text-white px-6 py-4 -mx-6 -mt-6">
            <DialogTitle className="text-white flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Gọi sự cố
            </DialogTitle>
            <DialogDescription className="text-red-100 mt-1">
              Báo cáo sự cố để hệ thống xử lý ngay lập tức
            </DialogDescription>
          </DialogHeader>

          <div className="bg-red-50 border border-red-200 rounded-lg p-3 my-4">
            <p className="text-sm text-red-700">
              <AlertTriangle className="h-4 w-4 inline mr-2" />
              Hệ thống sẽ dừng máy và thông báo bộ phận kỹ thuật ngay.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <Label>Loại sự cố</Label>
              <Select
                value={incidentForm.type}
                onValueChange={(value) =>
                  setIncidentForm((f) => ({ ...f, type: value }))
                }
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="-- Chọn loại --" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mechanical">Hỏng hóc cơ khí</SelectItem>
                  <SelectItem value="electrical">
                    Lỗi điện / điều khiển
                  </SelectItem>
                  <SelectItem value="jam">Kẹt phôi</SelectItem>
                  <SelectItem value="leak">Rò rỉ dầu</SelectItem>
                  <SelectItem value="cnc">Lỗi CNC</SelectItem>
                  <SelectItem value="other">Khác</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Mô tả</Label>
              <Textarea
                value={incidentForm.description}
                onChange={(e) =>
                  setIncidentForm((f) => ({
                    ...f,
                    description: e.target.value,
                  }))
                }
                className="mt-1"
                placeholder="Mô tả chi tiết..."
              />
            </div>

            <div>
              <Label>Mức độ</Label>
              <Select
                value={incidentForm.severity}
                onValueChange={(value) =>
                  setIncidentForm((f) => ({ ...f, severity: value }))
                }
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Chọn mức độ" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal">
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
                      Bình thường
                    </span>
                  </SelectItem>
                  <SelectItem value="serious">
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-orange-500"></span>
                      Nghiêm trọng
                    </span>
                  </SelectItem>
                  <SelectItem value="critical">
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-red-500"></span>
                      Khẩn cấp
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => setIncidentDialogOpen(false)}
            >
              Hủy
            </Button>
            <Button
              className="bg-red-600 hover:bg-red-700 text-white gap-2"
              onClick={handleReportIncident}
            >
              <AlertTriangle className="h-4 w-4" />
              Gửi cảnh báo
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Complete Task Modal */}
      <Dialog open={completeDialogOpen} onOpenChange={setCompleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Xác Nhận Kết Thúc</DialogTitle>
            <DialogDescription>
              Kiểm tra lại thông tin trước khi kết thúc nhiệm vụ
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 p-3 rounded-lg">
                <p className="text-xs text-slate-500 uppercase mb-1">JOB ID</p>
                <p className="font-semibold text-blue-600">
                  {selectedTask?.jobId}
                </p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg">
                <p className="text-xs text-slate-500 uppercase mb-1">
                  THIẾT BỊ
                </p>
                <p className="font-semibold text-slate-700">
                  {selectedTask?.equipmentName}
                </p>
              </div>
              <div className="bg-green-50 p-3 rounded-lg">
                <p className="text-xs text-slate-500 uppercase mb-1">
                  SL THỰC TẾ
                </p>
                <p className="font-semibold text-green-600">
                  {updateForm.cumulativeQuantity}
                </p>
              </div>
              <div className="bg-red-50 p-3 rounded-lg">
                <p className="text-xs text-slate-500 uppercase mb-1">
                  SỐ LƯỢNG NG
                </p>
                <p className="font-semibold text-red-600">
                  {updateForm.ngQuantity}
                </p>
              </div>
              <div className="bg-blue-50 p-3 rounded-lg col-span-2">
                <p className="text-xs text-slate-500 uppercase mb-1">
                  THỜI GIAN CHẠY
                </p>
                <p className="font-mono font-bold text-blue-600">
                  {formatTime(runningTime)}
                </p>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <p className="text-sm text-yellow-800">
                <AlertTriangle className="h-4 w-4 inline mr-2" />
                Sau khi xác nhận, lệnh sẽ chuyển sang trạng thái Hoàn thành.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => setCompleteDialogOpen(false)}
            >
              Hủy
            </Button>
            <Button
              className="bg-red-600 hover:bg-red-700 text-white gap-2"
              onClick={handleCompleteTask}
            >
              <CheckCircle className="h-4 w-4" />
              Xác nhận & Báo công
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Completion Success Modal */}
      <Dialog
        open={completionSuccessDialogOpen}
        onOpenChange={setCompletionSuccessDialogOpen}
      >
        <DialogContent className="max-w-md text-center">
          <DialogHeader className="sr-only">
            <DialogTitle>Kết thúc thành công</DialogTitle>
            <DialogDescription>
              Nhiệm vụ sản xuất đã hoàn thành thành công
            </DialogDescription>
          </DialogHeader>
          <div className="py-8">
            <div className="flex justify-center mb-4">
              <div className="bg-yellow-100 p-4 rounded-full">
                <PartyPopper className="h-8 w-8 text-yellow-600" />
              </div>
            </div>
            <h2 className="text-2xl font-bold mb-2">Kết thúc thành công!</h2>
            <p className="text-slate-600 mb-6">Dữ liệu đã được lưu.</p>

            <div className="bg-blue-50 rounded-lg p-4 mb-6">
              <p className="font-mono font-semibold text-blue-600">
                {selectedTask?.jobId} · {selectedTask?.equipmentName}
              </p>
            </div>

            <Button
              className="w-full bg-blue-600 hover:bg-blue-700 text-white gap-2"
              onClick={handleReturnToList}
            >
              <ArrowLeft className="h-4 w-4" />
              Quay về danh sách
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
