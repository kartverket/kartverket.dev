import { format } from 'date-fns';
import { useTheme } from '@mui/material/styles';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  NameType,
  ValueType,
} from 'recharts/types/component/DefaultTooltipContent';
import type { TooltipContentProps } from 'recharts';
import { SEVERITY_COLORS } from '../../colors';
import { GraphTimeline, SolvedSeverityCounts } from '../../typesFrontend';
import { TrendTooltip } from './TrendTooltip';

interface SolvedTrendBarChartProps {
  trendData: SolvedSeverityCounts[];
  graphTimeline: GraphTimeline;
}

export const SolvedTrendBarChart = ({
  trendData,
  graphTimeline,
}: SolvedTrendBarChartProps) => {
  const isDarkMode = useTheme().palette.mode === 'dark';
  const data = [...trendData].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );

  return (
    <ResponsiveContainer
      width="100%"
      height={220}
      style={{ paddingRight: '50px' }}
    >
      <BarChart data={data}>
        <XAxis
          dataKey="date"
          tickFormatter={timestamp =>
            graphTimeline === 'oneYear'
              ? format(new Date(timestamp), 'dd-MM-yyyy')
              : format(new Date(timestamp), 'dd-MM')
          }
        />
        <YAxis allowDecimals={false} />
        <Tooltip
          content={(props: TooltipContentProps<ValueType, NameType>) => (
            <TrendTooltip {...props} isDarkMode={isDarkMode} />
          )}
        />
        <Bar
          dataKey="solvedCritical"
          name="Løste kritiske sårbarheter"
          stackId="solved"
          fill={SEVERITY_COLORS.CRITICAL}
        />
        <Bar
          dataKey="solvedHigh"
          name="Løste høye sårbarheter"
          stackId="solved"
          fill={SEVERITY_COLORS.HIGH}
        />
      </BarChart>
    </ResponsiveContainer>
  );
};
