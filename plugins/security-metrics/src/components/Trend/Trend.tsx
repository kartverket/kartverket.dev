import { useRef, useState } from 'react';
import { getFromDate } from '../../utils/utils';
import { ErrorBanner } from '../shared/ErrorBanner';
import { useTrendsQuery } from '../../hooks/useTrendsQuery';
import { useSolvedTrendsQuery } from '../../hooks/useSolvedTrendsQuery';
import Typography from '@mui/material/Typography';
import { CardTitle } from '../shared/CardTitle';
import { Graph } from './TrendGraph';
import { SolvedTrendBarChart } from './SolvedTrendBarChart';
import { GraphLabels } from './GraphLabels';
import { GraphChoices } from './GraphChoices';
import { Progress } from '@backstage/core-components';
import { useEntity } from '@backstage/plugin-catalog-react';
import { GraphTimeline, GraphData } from '../../typesFrontend';

interface TrendProps {
  componentNames: string[] | string;
  showTotal: boolean;
  showOpen: boolean;
}

export const Trend = ({ componentNames, showTotal, showOpen }: TrendProps) => {
  const { entity } = useEntity();
  const toDate = useRef(new Date()).current;

  const [graphTimeline, setGraphTimeline] = useState<GraphTimeline>('oneMonth');

  const [graphData, setGraphData] = useState<GraphData>('open');

  const [fromDate, setFromDate] = useState<Date>(() =>
    getFromDate('oneMonth', toDate),
  );

  const items = Array.isArray(componentNames)
    ? componentNames
    : [componentNames];

  const trends = useTrendsQuery(
    entity.metadata.name,
    items,
    fromDate,
    toDate,
    graphData === 'open',
  );
  const solvedTrends = useSolvedTrendsQuery(
    entity.metadata.name,
    items,
    fromDate,
    toDate,
    graphData === 'solved',
  );

  const selected = graphData === 'solved' ? solvedTrends : trends;

  const { data, isPending, error } = selected;
  let title = showOpen ? 'Åpne sårbarheter over tid' : 'Sårbarheter over tid';
  if (graphData === 'solved') {
    title = 'Løste sårbarheter over tid';
  }

  return (
    <CardTitle title={title} marginBottom>
      <GraphChoices graphData={graphData} setGraphData={setGraphData} />
      {isPending && <Progress />}
      {data?.length === 0 && (
        <Typography sx={{ fontSize: '1rem', my: 2, ml: 2 }}>
          <i>Vi fant dessverre ingen historiske data.</i>
        </Typography>
      )}
      {graphData === 'solved'
        ? solvedTrends.data &&
          solvedTrends.data.length > 0 && (
            <SolvedTrendBarChart
              trendData={solvedTrends.data}
              graphTimeline={graphTimeline}
            />
          )
        : trends.data &&
          trends.data.length > 0 && (
            <Graph
              trendData={trends.data}
              graphTimeline={graphTimeline}
              showTotal={showTotal}
              showOpen={showOpen}
            />
          )}
      <GraphLabels
        graphTimeline={graphTimeline}
        setGraphTimeline={setGraphTimeline}
        setFromDate={setFromDate}
      />
      {error && <ErrorBanner errorMessage={error?.message} />}
    </CardTitle>
  );
};
