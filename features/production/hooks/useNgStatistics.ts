import { useQuery } from '@tanstack/react-query';
import { ngDefectApi } from '../../../lib/api/ng-defect.api';

export const useNgStatistics = (params: { fromDate?: string; toDate?: string; productId?: string }) => {
  return useQuery({
    queryKey: ['ng-statistics', params],
    queryFn: () => ngDefectApi.getNgStatistics(params),
    placeholderData: (previousData) => previousData,
  });
};
