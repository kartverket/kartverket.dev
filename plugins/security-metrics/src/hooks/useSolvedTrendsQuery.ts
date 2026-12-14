import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getAuthenticationTokens } from '../utils/authenticationUtils';
import { MetricTypes } from '../utils/MetricTypes';
import { useConfig } from './getConfig';
import { SolvedSeverityCounts } from '../typesFrontend';
import { post } from '../api/client';

export const useSolvedTrendsQuery = (
  entityName: string,
  componentNames: string[],
  fromDate: Date,
  toDate: Date,
  enabled: boolean,
) => {
  const { config, backstageAuthApi, microsoftAuthApi, endpointUrl } = useConfig(
    MetricTypes.solvedTrends,
  );

  return useQuery<SolvedSeverityCounts[], Error>({
    queryKey: [
      'solved-trends',
      entityName,
      [...componentNames],
      fromDate,
      toDate,
    ],
    queryFn: async () => {
      const { entraIdToken, backstageToken } = await getAuthenticationTokens(
        config,
        backstageAuthApi,
        microsoftAuthApi,
      );
      endpointUrl.searchParams.set('entityName', entityName);
      return post<
        {
          componentNames: string[];
          fromDate: Date;
          toDate: Date;
          entraIdToken: string;
        },
        SolvedSeverityCounts[]
      >(endpointUrl, backstageToken, {
        componentNames,
        fromDate,
        toDate,
        entraIdToken,
      });
    },
    staleTime: 3600000,
    refetchOnWindowFocus: false,
    enabled: enabled && componentNames.length > 0,
    placeholderData: keepPreviousData,
  });
};
