"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useCompleteProductionLogMutation,
  useProductionLogsQuery,
  useUpdateProductionLogMutation,
} from "@/features/production/hooks/useProductionLogs";
import type { ProductionLog } from "@/features/production/api/production-logs.api";

const statusLabel: Record<string, string> = {
  IN_PROGRESS: "Đang chạy",
  PAUSED: "Tạm dừng",
  COMPLETED: "Hoàn thành",
};

export default function ProductionUpdatePage() {
  const [jobIdFilter, setJobIdFilter] = useState("");
  const [assetIdFilter, setAssetIdFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selected, setSelected] = useState<ProductionLog | null>(null);
  const [goodQuantity, setGoodQuantity] = useState("0");
  const [ngQuantity, setNgQuantity] = useState("0");
  const [notes, setNotes] = useState("");

  const { data: logs = [], isLoading } = useProductionLogsQuery({
    jobId: jobIdFilter || undefined,
    assetId: assetIdFilter || undefined,
    status: statusFilter === "all" ? undefined : statusFilter,
  });

  const updateMutation = useUpdateProductionLogMutation();
  const completeMutation = useCompleteProductionLogMutation();

  const filtered = useMemo(
    () =>
      logs.filter((item) =>
        jobIdFilter
          ? item.jobId.toLowerCase().includes(jobIdFilter.toLowerCase())
          : true,
      ),
    [logs, jobIdFilter],
  );

  const openDetail = (item: ProductionLog) => {
    setSelected(item);
    setGoodQuantity(String(item.goodQuantity || 0));
    setNgQuantity(String(item.ngQuantity || 0));
    setNotes(item.notes || "");
  };

  const handleSave = async () => {
    if (!selected) return;
    await updateMutation.mutateAsync({
      id: selected.id,
      dto: {
        goodQuantity: Number(goodQuantity || 0),
        ngQuantity: Number(ngQuantity || 0),
        notes,
      },
    });
  };

  const handleComplete = async () => {
    if (!selected) return;
    const completed = await completeMutation.mutateAsync({
      id: selected.id,
      dto: {
        goodQuantity: Number(goodQuantity || 0),
        ngQuantity: Number(ngQuantity || 0),
        notes,
      },
    });
    setSelected(completed);
  };

  return (
    <div className="space-y-4 p-4">
      <Card className="p-4 space-y-3">
        <h1 className="text-xl font-semibold">Cập nhật sản xuất</h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <Label>Mã lệnh</Label>
            <Input
              value={jobIdFilter}
              onChange={(e) => setJobIdFilter(e.target.value)}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label>Mã thiết bị</Label>
            <Input
              value={assetIdFilter}
              onChange={(e) => setAssetIdFilter(e.target.value)}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label>Trạng thái</Label>
            <select
              className="mt-1.5 w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">Tất cả</option>
              <option value="IN_PROGRESS">Đang chạy</option>
              <option value="PAUSED">Tạm dừng</option>
              <option value="COMPLETED">Hoàn thành</option>
            </select>
          </div>
        </div>
      </Card>

      <Card className="p-4 overflow-auto">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Đang tải dữ liệu...</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2">Mã lệnh</th>
                <th className="text-left py-2">Thiết bị</th>
                <th className="text-left py-2">Sản phẩm</th>
                <th className="text-left py-2">Good/NG</th>
                <th className="text-left py-2">OEE</th>
                <th className="text-left py-2">Trạng thái</th>
                <th className="text-left py-2">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id} className="border-b">
                  <td className="py-2">{item.jobId}</td>
                  <td className="py-2">{item.assetName}</td>
                  <td className="py-2">{item.productCode}</td>
                  <td className="py-2">
                    {item.goodQuantity} / {item.ngQuantity}
                  </td>
                  <td className="py-2">
                    {Number(item.oeePct || 0).toFixed(2)}%
                  </td>
                  <td className="py-2">
                    <Badge variant="outline">
                      {statusLabel[item.status] || item.status}
                    </Badge>
                  </td>
                  <td className="py-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openDetail(item)}
                    >
                      Chi tiết
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Chi tiết cập nhật sản xuất</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-3">
              <div className="text-sm text-muted-foreground">
                {selected.jobId} - {selected.assetName}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Sản lượng tốt</Label>
                  <Input
                    value={goodQuantity}
                    onChange={(e) => setGoodQuantity(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label>Sản lượng NG</Label>
                  <Input
                    value={ngQuantity}
                    onChange={(e) => setNgQuantity(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
              </div>
              <div>
                <Label>Ghi chú</Label>
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1.5"
                />
              </div>
              <div className="text-sm">
                Availability: {Number(selected.availabilityPct || 0).toFixed(2)}
                % | Performance:{" "}
                {Number(selected.performancePct || 0).toFixed(2)}% | Quality:{" "}
                {Number(selected.qualityPct || 0).toFixed(2)}% | OEE:{" "}
                {Number(selected.oeePct || 0).toFixed(2)}%
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={handleSave}
                  disabled={
                    selected.status === "COMPLETED" || updateMutation.isPending
                  }
                >
                  Lưu cập nhật
                </Button>
                <Button
                  onClick={handleComplete}
                  disabled={
                    selected.status === "COMPLETED" ||
                    completeMutation.isPending
                  }
                >
                  Hoàn thành
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
