import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import type { AgChartModule, AgChartOptions } from 'ag-charts-community';
import { MonthlyTrendChart } from '../../components/monthly-trend-chart/monthly-trend-chart';
import { ApiAuthService } from '../../services/api-auth.service';
import { ApiService } from '../../services/api.service';
import { Home } from './home';

@Component({
  selector: 'ag-charts',
  standalone: true,
  template: '',
})
class AgChartsStub {
  options = input.required<AgChartOptions>();
  modules = input<AgChartModule[]>();
}

describe('Home', () => {
  let apiServiceSpy: {
    getWeatherRecords: ReturnType<typeof vi.fn>;
    getMonthlyTrend: ReturnType<typeof vi.fn>;
    getFavouritesWeather: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    apiServiceSpy = {
      getWeatherRecords: vi.fn().mockReturnValue(of({
        data: [{ _id: 'weather-1', country: 'Canada', location_name: 'Vancouver',
          last_updated: '2026-11-25', temperature_celsius: 12, condition_text: 'Cloudy' }],
        page: 1, per_page: 1, total_pages: 81, total_count: 81,
      })),
      getMonthlyTrend: vi.fn().mockReturnValue(of({
        monthly_trend: [{ year: 2026, month: 11, avg_temperature: 8,
          total_precipitation_mm: 12, avg_humidity: 70 }],
      })),
      getFavouritesWeather: vi.fn().mockReturnValue(of({
        count: 1,
        weather_records: [{ country: 'Canada', location_name: 'Vancouver',
          last_updated: '2026-11-25', temperature_celsius: 12,
          condition_text: 'Cloudy', humidity: 70, wind_kph: 10,
          precip_mm: 0, uv_index: 2 }],
      })),
    };

    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [
        { provide: ApiService, useValue: apiServiceSpy },
        { provide: ApiAuthService, useValue: { session$: of({ user_id: 'user-1' }) } },
      ],
    })
      .overrideComponent(MonthlyTrendChart, {
        set: { imports: [AgChartsStub] },
      })
      .compileComponents();
  });

  it('loads dashboard summaries, trends, and favourite weather from the API', () => {
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();

    expect(apiServiceSpy.getWeatherRecords).toHaveBeenCalledWith({
      page: 1,
      per_page: 1,
      sort_by: 'date',
      order: 'desc',
    });
    expect(apiServiceSpy.getMonthlyTrend).toHaveBeenCalledWith('Canada');
    expect(apiServiceSpy.getFavouritesWeather).toHaveBeenCalled();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('81');
    expect(text).toContain('Vancouver');
    expect(text).toContain('Canada');
    expect(text).toContain('Nov 2026');
    expect(text).toContain('12°C');
    expect(fixture.nativeElement.querySelector('app-monthly-trend-chart')).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector(
        'app-monthly-trend-chart table[aria-label="Monthly weather trends data"]',
      ),
    ).not.toBeNull();
    expect(fixture.nativeElement.querySelectorAll('app-temperature-color')).toHaveLength(2);
    expect(fixture.nativeElement.querySelector('.temperature-color--cool')).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('#country')?.getAttribute('list'),
    ).toBe('weather-country-options');
  });

  it('does not render any pagination controls', () => {
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#home-custom-per-page')).toBeNull();
    expect(el.querySelector('#home-go-to-page')).toBeNull();

    const buttonLabels = Array.from(el.querySelectorAll('button')).map((b) =>
      b.textContent?.trim(),
    );
    expect(buttonLabels).not.toContain('← Previous');
    expect(buttonLabels).not.toContain('Next →');
  });

  it('applies a country filter', () => {
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      country: string;
      applyCountryFilter(): void;
    };
    component.country = 'Canada';
    component.applyCountryFilter();
    fixture.detectChanges();

    expect(apiServiceSpy.getWeatherRecords).toHaveBeenCalledWith({
      country: 'Canada',
      page: 1,
      per_page: 1,
      sort_by: 'date',
      order: 'desc',
    });
  });

  it('clears the country filter and reloads all records', () => {
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      country: string;
      clearFilter(): void;
    };
    component.country = 'Canada';
    component.clearFilter();
    fixture.detectChanges();

    expect(component.country).toBe('');
    expect(apiServiceSpy.getWeatherRecords).toHaveBeenLastCalledWith({
      page: 1,
      per_page: 1,
      sort_by: 'date',
      order: 'desc',
    });
  });

  it('asks unauthenticated users to sign in for favourite weather', () => {
    TestBed.overrideProvider(ApiAuthService, {
      useValue: { session$: of(null) },
    });
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Sign in to see weather for your favourite locations.',
    );
  });
});