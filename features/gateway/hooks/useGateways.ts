import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { gatewayApi, CreateGatewayDto } from '../../../lib/api/gateway.api';
import { toast } from 'sonner';

export const GATEWAY_QUERY_KEYS = {
  all: ['gateways'] as const,
  groups: ['gateways', 'groups'] as const,
  attributes: (id: string) => ['gateways', id, 'attributes'] as const,
};

export const useGateways = () => {
  return useQuery({
    queryKey: GATEWAY_QUERY_KEYS.all,
    queryFn: gatewayApi.getAll,
  });
};

export const useGatewayGroups = () => {
  return useQuery({
    queryKey: GATEWAY_QUERY_KEYS.groups,
    queryFn: gatewayApi.getGroups,
  });
};

export const useGatewayAttributes = (id?: string | null, options?: { refetchInterval?: number }) => {
  return useQuery({
    queryKey: id ? GATEWAY_QUERY_KEYS.attributes(id) : ['gateways', 'none', 'attributes'],
    queryFn: () => id ? gatewayApi.getAttributes(id) : Promise.resolve([]),
    enabled: !!id,
    refetchInterval: options?.refetchInterval,
  });
};

export const useCreateGateway = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: gatewayApi.create,
    onSuccess: () => {
      toast.success('Tạo gateway thành công');
      queryClient.invalidateQueries({ queryKey: GATEWAY_QUERY_KEYS.all });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Lỗi khi tạo gateway');
    },
  });
};

export const useDeleteGateway = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: gatewayApi.delete,
    onSuccess: () => {
      toast.success('Xóa gateway thành công');
      queryClient.invalidateQueries({ queryKey: GATEWAY_QUERY_KEYS.all });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Lỗi khi xóa gateway');
    },
  });
};
