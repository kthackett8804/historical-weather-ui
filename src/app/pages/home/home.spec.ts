import { Component, input } from '@angular/core';
import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import type { MonthlyWeatherTrend } from '../../models';
import { MonthlyTrendChart } from '../../components/monthly-trend-chart/monthly-trend-chart';
import { ApiAuthService } from '../../services/api-auth.service';
import { ApiService } from '../../services/api.service';
import { Home } from './home';

@Component({
  selector: 'app-monthly-trend-chart',
  standalone: true,
  template: `
    @for (trend of trends(); track trend.year + '-' + trend.month) {
      <p>{{ trend.year }}-{{ trend.month }} · {{ trend.avg_temperature }}°C · {{ trend.total_precipitation_mm }} mm</p>
    }
  `,
})
class MonthlyTrendChartStub {
  trends = input.required<MonthlyWeatherTrend[]>();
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
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        { provide: ApiService, useValue: apiServiceSpy },
        { provide: ApiAuthService, useValue: { session$: of({ user_id: 'user-1' }) } },
      ],
    })
      .overrideComponent(Home, {
        remove: { imports: [MonthlyTrendChart] },
        add: { imports: [MonthlyTrendChartStub] },
      })
      .compileComponents();
  });

  /**
   * Creates create fixture data or state.
   */
  async function createFixture() {
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();
    const [monthlyTrendsBlock] = await fixture.getDeferBlocks();
    await monthlyTrendsBlock.render(DeferBlockState.Complete);
    fixture.detectChanges();
    return fixture;
  }

  it('loads dashboard summaries, trends, and favourite weather from the API', async () => {
    const fixture = await createFixture();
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
    expect(text).toContain('2026-11');
    expect(text).toContain('12°C');
    expect(fixture.nativeElement.querySelector('app-monthly-trend-chart')).not.toBeNull();
    expect(text).toContain('12 mm');
    expect(fixture.nativeElement.querySelectorAll('app-temperature-color')).toHaveLength(2);
    expect(fixture.nativeElement.querySelector('.temperature-color--cool')).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('#country')?.getAttribute('list'),
    ).toBe('weather-country-options');
  });

  it('does not render any pagination controls', async () => {
    const fixture = await createFixture();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#home-custom-per-page')).toBeNull();
    expect(el.querySelector('#home-go-to-page')).toBeNull();

    const buttonLabels = Array.from(el.querySelectorAll('button')).map((b) =>
      b.textContent?.trim(),
    );
    expect(buttonLabels).not.toContain('← Previous');
    expect(buttonLabels).not.toContain('Next →');
  });

  it('applies a country filter', async () => {
    const fixture = await createFixture();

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

  it('clears the country filter and reloads all records', async () => {
    const fixture = await createFixture();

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

  it('asks unauthenticated users to sign in for favourite weather', async () => {
    TestBed.overrideProvider(ApiAuthService, {
      useValue: { session$: of(null) },
    });
    const fixture = await createFixture();

    expect(fixture.nativeElement.textContent).toContain(
      'Sign in to see weather for your favourite locations.',
    );
  });
});