import { MetricTypes } from '../utils/MetricTypes';
import { useTrendQuery } from './useTrendQuery';

export const useSolvedTrendsQuery = (
  entityName: string,
  componentNames: string[],
  fromDate: Date,
  toDate: Date,
  enabled: boolean,
) =>
  useTrendQuery(
    MetricTypes.solvedTrends,
    entityName,
    componentNames,
    fromDate,
    toDate,
    enabled,
  );
