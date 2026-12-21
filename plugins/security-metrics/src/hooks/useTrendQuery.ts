import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { post } from '../api/client';
import { SolvedSeverityCounts, TrendSeverityCounts } from '../typesFrontend';
import { getAuthenticationTokens } from '../utils/authenticationUtils';
import { MetricTypes } from '../utils/MetricTypes';
import { useConfig } from './getConfig';

type TrendResponses = {
  [MetricTypes.trends]: TrendSeverityCounts;
  [MetricTypes.solvedTrends]: SolvedSeverityCounts;
};

type TrendRequestBody = {
  componentNames: string[];
  fromDate: Date;
  toDate: Date;
  entraIdToken: string;
};

export const useTrendQuery = <T extends keyof TrendResponses>(
  type: T,
  entityName: string,
  componentNames: string[],
  fromDate: Date,
  toDate: Date,
  enabled: boolean,
) => {
  const { config, backstageAuthApi, microsoftAuthApi, endpointUrl } =
    useConfig(type);

  return useQuery<TrendResponses[T][], Error>({
    queryKey: [type, entityName, [...componentNames], fromDate, toDate],
    queryFn: async () => {
      const { entraIdToken, backstageToken } = await getAuthenticationTokens(
        config,
        backstageAuthApi,
        microsoftAuthApi,
      );
      endpointUrl.searchParams.set('entityName', entityName);
      return post<TrendRequestBody, TrendResponses[T][]>(
        endpointUrl,
        backstageToken,
        {
          componentNames,
          fromDate,
          toDate,
          entraIdToken,
        },
      );
    },
    staleTime: 3600000,
    refetchOnWindowFocus: false,
    enabled: enabled && componentNames.length > 0,
    placeholderData: keepPreviousData,
  });
};
