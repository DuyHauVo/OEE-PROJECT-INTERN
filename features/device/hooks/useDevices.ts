import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { deviceApi, gatewayApi, CreateDeviceDto } from '../../../lib/api/device.api';
import { toast } from 'sonner';

export const DEVICE_QUERY_KEYS = {
  all: ['devices'] as const,
  detail: (id: string) => ['devices', id] as const,
};

export const useDevices = () => {
  return useQuery({
    queryKey: DEVICE_QUERY_KEYS.all,
    queryFn: deviceApi.getAll,
  });
};

export const useDevice = (id: string) => {
  return useQuery({
    queryKey: DEVICE_QUERY_KEYS.detail(id),
    queryFn: () => deviceApi.getById(id),
    enabled: !!id,
  });
};

export const useCreateDevice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deviceApi.create,
    onSuccess: () => {
      toast.success('Thêm thiết bị thành công');
      queryClient.invalidateQueries({ queryKey: DEVICE_QUERY_KEYS.all });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Lỗi khi thêm thiết bị');
    },
  });
};

export const useUpdateDevice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Partial<CreateDeviceDto> }) =>
      deviceApi.update(id, dto),
    onSuccess: (_, { id }) => {
      toast.success('Cập nhật thiết bị thành công');
      queryClient.invalidateQueries({ queryKey: DEVICE_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: DEVICE_QUERY_KEYS.detail(id) });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Lỗi khi cập nhật thiết bị');
    },
  });
};

export const useDeleteDevice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deviceApi.delete,
    onSuccess: () => {
      toast.success('Xóa thiết bị thành công');
      queryClient.invalidateQueries({ queryKey: DEVICE_QUERY_KEYS.all });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Lỗi khi xóa thiết bị');
    },
  });
};

export const GATEWAY_QUERY_KEYS = {
  all: ['gateways'] as const,
};

export const useGateways = () => {
  return useQuery({
    queryKey: GATEWAY_QUERY_KEYS.all,
    queryFn: gatewayApi.getAll,
  });
};

export const useDeviceVariables = (deviceId: string) => {
  return useQuery({
    queryKey: ['device-variables', deviceId],
    queryFn: () => deviceApi.getVariables(deviceId),
    enabled: !!deviceId,
  });
};

export const useUpdateDeviceVariables = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ deviceId, variables }: { deviceId: string; variables: any[] }) =>
      deviceApi.updateVariables(deviceId, variables),
    onSuccess: (_, { deviceId }) => {
      queryClient.invalidateQueries({ queryKey: ['device-variables', deviceId] });
      toast.success('Cập nhật cấu hình biến thành công');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Lỗi khi cập nhật cấu hình biến');
    },
  });
};
