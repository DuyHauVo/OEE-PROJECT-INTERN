import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { downtimeApi } from '../../../lib/api/downtime.api';
import { Downtime } from '../../../lib/types';
import { toast } from 'sonner';

export const DOWNTIME_QUERY_KEYS = {
  all: ['downtime'] as const,
  list: (params: any) => [...DOWNTIME_QUERY_KEYS.all, 'list', params] as const,
};

export const useDowntimes = (params: { key?: string; startDate: string; endDate: string }) => {
  return useQuery({
    queryKey: DOWNTIME_QUERY_KEYS.list(params),
    queryFn: () => downtimeApi.getDowntimes(params),
    enabled: !!params.startDate && !!params.endDate, // Chỉ fetch khi có đủ ngày
  });
};

export const useCreateDowntime = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: downtimeApi.create,
    onSuccess: () => {
      toast.success('Đã ghi nhận dừng máy');
      queryClient.invalidateQueries({ queryKey: DOWNTIME_QUERY_KEYS.all });
    },
    onError: (error: any) => {
      toast.error(error.message || 'Lỗi khi ghi nhận dừng máy');
    },
  });
};

export const useUpdateDowntime = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Partial<Downtime> }) =>
      downtimeApi.update(id, dto),
    onSuccess: () => {
      toast.success('Đã cập nhật thông tin dừng máy');
      queryClient.invalidateQueries({ queryKey: DOWNTIME_QUERY_KEYS.all });
    },
    onError: (error: any) => {
      toast.error(error.message || 'Lỗi khi cập nhật');
    },
  });
};

export const useDeleteDowntime = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: downtimeApi.delete,
    onSuccess: () => {
      toast.success('Đã xóa bản ghi dừng máy');
      queryClient.invalidateQueries({ queryKey: DOWNTIME_QUERY_KEYS.all });
    },
    onError: (error: any) => {
      toast.error(error.message || 'Lỗi khi xóa');
    },
  });
};
