import { useQuery } from '@tanstack/react-query';
import { masterDataApi } from '../../../lib/api/master-data.api';

export const MASTER_DATA_QUERY_KEYS = {
  areas: ['master-data', 'areas'] as const,
  products: ['master-data', 'products'] as const,
  stoppageReasons: ['master-data', 'stoppage-reasons'] as const,
  ngReasons: ['master-data', 'ng-reasons'] as const,
};

export const useAreas = () => {
  return useQuery({
    queryKey: MASTER_DATA_QUERY_KEYS.areas,
    queryFn: masterDataApi.getAreas,
  });
};

export const useProducts = () => {
  return useQuery({
    queryKey: MASTER_DATA_QUERY_KEYS.products,
    queryFn: masterDataApi.getProducts,
  });
};

export const useStoppageReasons = () => {
  return useQuery({
    queryKey: MASTER_DATA_QUERY_KEYS.stoppageReasons,
    queryFn: masterDataApi.getStoppageReasons,
  });
};

export const useNGReasons = () => {
  return useQuery({
    queryKey: MASTER_DATA_QUERY_KEYS.ngReasons,
    queryFn: masterDataApi.getNGReasons,
  });
};
