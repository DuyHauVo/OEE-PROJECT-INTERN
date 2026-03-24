import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productionApi, CreateTaskDto } from '../../../lib/api/production.api';
import { toast } from 'sonner';

export const PRODUCTION_QUERY_KEYS = {
  tasks: (params?: any) => ['production', 'tasks', params] as const,
  shifts: ['production', 'shifts'] as const,
  employees: ['production', 'employees'] as const,
};

export const useProductionTasks = (params?: { key?: string; startDate?: string; endDate?: string }) => {
  return useQuery({
    queryKey: PRODUCTION_QUERY_KEYS.tasks(params),
    queryFn: () => productionApi.getTasks(params),
  });
};

export const useDashboardStats = () => {
  return useQuery({
    queryKey: ['production', 'dashboard-stats'],
    queryFn: () => productionApi.getDashboardStats(),
    refetchInterval: 5000, // Cập nhật mỗi 5 giây
  });
};

export const useWorkShifts = () => {
  return useQuery({
    queryKey: PRODUCTION_QUERY_KEYS.shifts,
    queryFn: productionApi.getShifts,
  });
};

export const useEmployees = () => {
  return useQuery({
    queryKey: PRODUCTION_QUERY_KEYS.employees,
    queryFn: productionApi.getEmployees,
  });
};

export const useCreateTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: productionApi.createTask,
    onSuccess: () => {
      toast.success('Hệ thống đã nhận lệnh sản xuất');
      queryClient.invalidateQueries({ queryKey: ['production', 'tasks'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Lỗi khi tạo lệnh sản xuất');
    },
  });
};

export function useUpdateTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Partial<CreateTaskDto> }) => productionApi.updateTask(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production', 'tasks'] })
      toast.success('Đã cập nhật nhiệm vụ thành công')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Lỗi khi cập nhật nhiệm vụ')
    }
  })
};

export function usePauseTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason, note }: { id: string; reason: string; note: string }) => 
      productionApi.pauseTask(id, { reason, note }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production', 'tasks'] })
      toast.success('Đã tạm dừng nhiệm vụ và ghi log downtime')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Lỗi khi tạm dừng nhiệm vụ')
    }
  })
}

export function useResumeTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => productionApi.resumeTask(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production', 'tasks'] })
      toast.success('Đã tiếp tục thực hiện nhiệm vụ')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Lỗi khi tiếp tục nhiệm vụ')
    }
  })
}

export const useDeleteTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: productionApi.deleteTask,
    onSuccess: () => {
      toast.success('Đã hủy lệnh sản xuất');
      queryClient.invalidateQueries({ queryKey: ['production', 'tasks'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Lỗi khi hủy lệnh');
    },
  });
};
