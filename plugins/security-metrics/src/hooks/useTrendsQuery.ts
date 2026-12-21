import { MetricTypes } from '../utils/MetricTypes';
import { useTrendQuery } from './useTrendQuery';

export const useTrendsQuery = (
  entityName: string,
  componentNames: string[],
  fromDate: Date,
  toDate: Date,
  enabled: boolean,
) =>
  useTrendQuery(
    MetricTypes.trends,
    entityName,
    componentNames,
    fromDate,
    toDate,
    enabled,
  );
