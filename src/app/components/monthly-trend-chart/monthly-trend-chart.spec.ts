import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import type { AgChartModule, AgChartOptions } from 'ag-charts-community';
import type { MonthlyWeatherTrend } from '../../models';
import { MonthlyTrendChart } from './monthly-trend-chart';

@Component({
  selector: 'ag-charts',
  standalone: true,
  template: '',
})
class AgChartsStub {
  options = input.required<AgChartOptions>();
  modules = input<AgChartModule[]>();
}

describe('MonthlyTrendChart', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MonthlyTrendChart],
    })
      .overrideComponent(MonthlyTrendChart, {
        set: { imports: [AgChartsStub] },
      })
      .compileComponents();
  });

  it('charts real monthly values and exposes them in a data table', () => {
    const fixture = TestBed.createComponent(MonthlyTrendChart);
    const trends: MonthlyWeatherTrend[] = [
      {
        year: 2026,
        month: 11,
        avg_temperature: 8,
        total_precipitation_mm: 12,
        avg_humidity: 70,
      },
      {
        year: 2026,
        month: 12,
        avg_temperature: 4,
        total_precipitation_mm: 25,
        avg_humidity: 75,
      },
    ];
    fixture.componentRef.setInput('trends', trends);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nov 2026');
    expect(fixture.nativeElement.textContent).toContain('8°C');
    expect(fixture.nativeElement.textContent).toContain('12 mm');
    expect(fixture.nativeElement.querySelector('table[aria-label]')).not.toBeNull();

    const chart = fixture.debugElement.query(By.directive(AgChartsStub))
      .componentInstance as AgChartsStub;
    expect(chart.options()).toMatchObject({
      data: [
        {
          month: 'Nov 2026',
          averageTemperature: 8,
          precipitation: 12,
        },
        {
          month: 'Dec 2026',
          averageTemperature: 4,
          precipitation: 25,
        },
      ],
      series: [
        {
          type: 'line',
          yKey: 'averageTemperature',
          yKeyAxis: 'temperature',
          stroke: '#cf128d',
        },
        { type: 'bar', yKey: 'precipitation', yKeyAxis: 'precipitation' },
      ],
    });
  });

  it('shows an accessible empty state without creating a chart when there are no trends', () => {
    const fixture = TestBed.createComponent(MonthlyTrendChart);
    fixture.componentRef.setInput('trends', []);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(
      'No monthly trend data is available.',
    );
    expect(fixture.nativeElement.querySelector('ag-charts')).toBeNull();
  });
});
