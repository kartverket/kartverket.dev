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
import { BASIC_COLORS, SEVERITY_COLORS } from '../../colors';
import { GraphTimeline, SolvedSeverityCounts } from '../../typesFrontend';
import { TrendTooltip } from './TrendTooltip';

interface SolvedTrendBarChartProps {
  trendData: SolvedSeverityCounts[];
  graphTimeline: GraphTimeline;
  showTotal: boolean;
}

export const SolvedTrendBarChart = ({
  trendData,
  graphTimeline,
  showTotal,
}: SolvedTrendBarChartProps) => {
  const isDarkMode = useTheme().palette.mode === 'dark';
  const data = trendData
    .map(item => {
      const other =
        item.solvedUnknown +
        item.solvedNegligible +
        item.solvedLow +
        item.solvedMedium;

      return {
        ...item,
        other,
        total: item.solvedCritical + item.solvedHigh + other,
      };
    })
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const totalByDate = new Map(data.map(({ date, total }) => [date, total]));
  const yAxisMax = Math.max(
    0,
    ...data.map(item =>
      showTotal ? item.total : item.solvedCritical + item.solvedHigh,
    ),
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
        <YAxis type="number" domain={[0, yAxisMax]} allowDecimals={false} />
        <Tooltip
          content={(props: TooltipContentProps<ValueType, NameType>) => (
            <TrendTooltip
              {...props}
              isDarkMode={isDarkMode}
              payload={props.payload?.map(entry =>
                entry.dataKey === 'other'
                  ? {
                      ...entry,
                      name: 'Totalt antall løste sårbarheter',
                      value: totalByDate.get(String(props.label)),
                    }
                  : entry,
              )}
            />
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
        {showTotal && (
          <Bar
            dataKey="other"
            name="Øvrige løste sårbarheter"
            stackId="solved"
            fill={
              isDarkMode
                ? BASIC_COLORS.PRIMARY_LIGHT
                : BASIC_COLORS.PRIMARY_DARK
            }
          />
        )}
      </BarChart>
    </ResponsiveContainer>
  );
};
