import { Component, computed, input } from '@angular/core';
import { AgCharts } from 'ag-charts-angular';
import {
  BarSeriesModule,
  CartesianChartModule,
  CategoryAxisModule,
  LegendModule,
  LineSeriesModule,
  NumberAxisModule,
} from 'ag-charts-community';
import type { AgChartOptions, AgChartModule } from 'ag-charts-community';
import type { MonthlyWeatherTrend } from '../../models';

/** Angular class that implements monthly Trend Chart behavior. */
@Component({
  selector: 'app-monthly-trend-chart',
  imports: [AgCharts],
  template: `
    @if (trends().length) {
      <div class="chart" aria-hidden="true">
        <ag-charts [options]="chartOptions()" [modules]="modules" />
      </div>

      <table aria-label="Monthly weather trends data">
        <caption class="visually-hidden">
          Monthly average temperature and total precipitation
        </caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">Average temperature</th>
            <th scope="col">Precipitation</th>
          </tr>
        </thead>
        <tbody>
          @for (trend of trends(); track trend.year + '-' + trend.month) {
            <tr>
              <th scope="row">{{ monthLabel(trend) }}</th>
              <td>{{ trend.avg_temperature }}°C</td>
              <td>{{ trend.total_precipitation_mm }} mm</td>
            </tr>
          }
        </tbody>
      </table>
    } @else {
      <p class="empty-state" role="status">No monthly trend data is available.</p>
    }
  `,
  styles: `
    :host {
      display: block;
    }

    .chart {
      height: 20rem;
      min-width: 0;
      margin-bottom: 1rem;
    }

    ag-charts {
      display: block;
      width: 100%;
      height: 100%;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.92rem;
    }

    th,
    td {
      padding: 0.65rem 0.75rem;
      border-bottom: 1px solid #dfe5ec;
      text-align: left;
    }

    thead th {
      color: #5b6b7d;
      font-size: 0.82rem;
      font-weight: 600;
    }

    tbody th {
      font-weight: 500;
    }

    .empty-state {
      margin: 0;
      padding: 1rem 1.25rem;
      border: 1px dashed #dfe5ec;
      border-radius: 8px;
      color: #5b6b7d;
    }

    .visually-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
  `,
})
export class MonthlyTrendChart {
  /** trends used by this component or service; */
  readonly trends = input.required<MonthlyWeatherTrend[]>();
  /** modules used by this component or service; */
  protected readonly modules: AgChartModule[] = [
    CartesianChartModule,
    CategoryAxisModule,
    NumberAxisModule,
    LineSeriesModule,
    BarSeriesModule,
    LegendModule,
  ];

  /** chart Options used by this component or service; */
  protected readonly chartOptions = computed<AgChartOptions>(() => ({
    data: this.trends().map((trend) => ({
      month: this.monthLabel(trend),
      averageTemperature: trend.avg_temperature,
      precipitation: trend.total_precipitation_mm,
    })),
    axes: {
      x: {
        type: 'category',
        position: 'bottom',
        title: { text: 'Month' },
      },
      temperature: {
        type: 'number',
        position: 'left',
        title: { text: 'Average temperature (°C)' },
      },
      precipitation: {
        type: 'number',
        position: 'right',
        title: { text: 'Precipitation (mm)' },
      },
    },
    series: [
      {
        type: 'line',
        xKey: 'month',
        yKey: 'averageTemperature',
        yKeyAxis: 'temperature',
        yName: 'Average temperature',
        stroke: '#cf128d',
      },
      {
        type: 'bar',
        xKey: 'month',
        yKey: 'precipitation',
        yKeyAxis: 'precipitation',
        yName: 'Precipitation',
        fill: '#1383d8',
      },
    ],
    legend: { position: 'bottom' },
    height: 320,
  }));

  /**
   * Runs month label data or state.
   * @param trend The trend value.
   * @returns The result of the operation.
   */
  protected monthLabel(trend: MonthlyWeatherTrend): string {
    if (!Number.isInteger(trend.month) || trend.month < 1 || trend.month > 12) {
      return `${trend.year}-${trend.month}`;
    }

    /** Defines month for application use. */
const month = new Intl.DateTimeFormat('en-GB', { month: 'short' }).format(
      new Date(trend.year, trend.month - 1, 1),
    );
    return `${month} ${trend.year}`;
  }
}
