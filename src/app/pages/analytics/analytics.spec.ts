import { Component, input } from '@angular/core';
import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import type { MonthlyWeatherTrend } from '../../models';
import { LocationOptionsService } from '../../services/location-options.service';
import { MonthlyTrendChart } from '../../components/monthly-trend-chart/monthly-trend-chart';
import { ApiService } from '../../services/api.service';
import { Analytics } from './analytics';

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

describe('Analytics', () => {
  let apiServiceSpy: Record<string, ReturnType<typeof vi.fn>>;
  let locationOptionsSpy: { getOptions: ReturnType<typeof vi.fn> };

  /**
   * Runs open tab data or state.
   * @param fixture The Angular test fixture.
   * @param id The resource identifier.
   */
  function openTab(fixture: ReturnType<typeof TestBed.createComponent<Analytics>>, id: string) {
    (fixture.nativeElement.querySelector(`#tab-${id}`) as HTMLButtonElement).click();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    locationOptionsSpy = {
      getOptions: vi.fn().mockReturnValue(
        of({
          countries: ['Canada', 'Iceland'],
          locations: [{ name: 'Reykjavik', country: 'Iceland' }],
        }),
      ),
    };
    apiServiceSpy = {
      getExtremeWeather: vi.fn().mockReturnValue(
        of({
          hottest: [],
          coldest: [],
          windiest: [],
          highest_uv: [],
          limit: 10,
        }),
      ),
      getAirQualityRanking: vi.fn().mockReturnValue(
        of({
          index: 'us-epa-index',
          order: 'desc',
          ranking: [{ rank: 1, country: 'Canada', avg_aqi: 2, readings: 4 }],
        }),
      ),
      getReviewStats: vi.fn().mockReturnValue(
        of({
          min_reviews: 0,
          count: 0,
          locations: [],
        }),
      ),
      getDaylightHours: vi.fn().mockReturnValue(
        of({
          group_by: 'country',
          exclude_anomalies: true,
          daylight_hours: [],
        }),
      ),
      getDaylightAnomalies: vi.fn().mockReturnValue(
        of({
          data: [
            {
              _id: 'weather-1',
              location_name: 'Reykjavik',
              country: 'Iceland',
              last_updated: '2026-01-15',
              astronomical_events: [
                { _id: 'event-1', event: 'sunrise', time: '09:30', occurs: true },
                { _id: 'event-2', event: 'sunset', time: '15:45', occurs: true },
              ],
            },
          ],
          page: 1,
          per_page: 10,
          total_pages: 1,
          total_count: 1,
        }),
      ),
      getCountrySummary: vi.fn().mockReturnValue(
        of([
          {
            country: 'Iceland',
            avg_temperature: 4,
            min_temperature: -2,
            max_temperature: 9,
            avg_humidity: 70,
            avg_wind_speed: 12,
            distinct_locations: 2,
          },
        ]),
      ),
      getMonthlyTrend: vi.fn().mockReturnValue(
        of({
          monthly_trend: [
            {
              year: 2026,
              month: 11,
              avg_temperature: 8,
              total_precipitation_mm: 12,
              avg_humidity: 70,
            },
          ],
        }),
      ),
      getPollutantAverages: vi.fn().mockReturnValue(of({ pollutants: [] })),
      getMoonPhaseDistribution: vi.fn().mockReturnValue(
        of({
          phase_distribution: [],
          avg_moon_illumination: 50,
          astronomical_event_occurs: { true: 1, false: 0, null: 0 },
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [Analytics],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        { provide: ApiService, useValue: apiServiceSpy },
        { provide: LocationOptionsService, useValue: locationOptionsSpy },
      ],
    })
      .overrideComponent(Analytics, {
        remove: { imports: [MonthlyTrendChart] },
        add: { imports: [MonthlyTrendChartStub] },
      })
      .compileComponents();
  });

  it('shows the Country tab first and does not load other tabs up front', () => {
    const fixture = TestBed.createComponent(Analytics);
    fixture.detectChanges();

    const tabs = Array.from(
      fixture.nativeElement.querySelectorAll('[role="tab"]') as NodeListOf<HTMLElement>,
    );
    expect(tabs.map((tab) => tab.textContent?.trim())).toEqual([
      'Country',
      'Extreme weather',
      'Air quality',
      'Reviews',
      'Daylight',
    ]);
    expect(
      (fixture.nativeElement.querySelector('#tab-country') as HTMLElement).getAttribute(
        'aria-selected',
      ),
    ).toBe('true');

    expect(apiServiceSpy['getExtremeWeather']).not.toHaveBeenCalled();
    expect(apiServiceSpy['getAirQualityRanking']).not.toHaveBeenCalled();
    expect(apiServiceSpy['getReviewStats']).not.toHaveBeenCalled();
    expect(apiServiceSpy['getDaylightHours']).not.toHaveBeenCalled();
    expect(apiServiceSpy['getDaylightAnomalies']).not.toHaveBeenCalled();
  });

  it('loads global analytics from the API when each tab is opened', () => {
    const fixture = TestBed.createComponent(Analytics);
    fixture.detectChanges();

    openTab(fixture, 'extremes');
    expect(apiServiceSpy['getExtremeWeather']).toHaveBeenCalledWith({ limit: 10 });
    expect(fixture.nativeElement.textContent).toContain('Extreme weather');

    openTab(fixture, 'air');
    expect(apiServiceSpy['getAirQualityRanking']).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Canada');
    expect(fixture.nativeElement.textContent).toContain('Air quality ranking');

    openTab(fixture, 'reviews');
    expect(apiServiceSpy['getReviewStats']).toHaveBeenCalledWith(0);
  });

  it('only loads a tab once when it is revisited', () => {
    const fixture = TestBed.createComponent(Analytics);
    fixture.detectChanges();

    openTab(fixture, 'air');
    openTab(fixture, 'country');
    openTab(fixture, 'air');

    expect(apiServiceSpy['getAirQualityRanking']).toHaveBeenCalledTimes(1);
  });

  it('switches tabs with the arrow keys', () => {
    const fixture = TestBed.createComponent(Analytics);
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('#tab-country') as HTMLElement).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    expect(
      (fixture.nativeElement.querySelector('#tab-extremes') as HTMLElement).getAttribute(
        'aria-selected',
      ),
    ).toBe('true');
    expect(apiServiceSpy['getExtremeWeather']).toHaveBeenCalled();
  });

  it('requests country-specific analytics using the selected country', async () => {
    const fixture = TestBed.createComponent(Analytics);
    fixture.detectChanges();

    const country = fixture.nativeElement.querySelector('#analytics-country') as HTMLInputElement;
    country.value = 'Iceland';
    country.dispatchEvent(new Event('input'));
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
    const [monthlyTrendsBlock] = await fixture.getDeferBlocks();
    await monthlyTrendsBlock.render(DeferBlockState.Complete);
    fixture.detectChanges();

    expect(apiServiceSpy['getCountrySummary']).toHaveBeenCalledWith('Iceland');
    expect(apiServiceSpy['getMonthlyTrend']).toHaveBeenCalledWith('Iceland');
    expect(apiServiceSpy['getPollutantAverages']).toHaveBeenCalledWith('Iceland');
    expect(apiServiceSpy['getMoonPhaseDistribution']).toHaveBeenCalledWith('Iceland');
    expect(fixture.nativeElement.textContent).toContain('Average:');
    expect(fixture.nativeElement.textContent).toContain('4°C');
    expect(fixture.nativeElement.querySelector('app-monthly-trend-chart')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('2026-11');
    expect(fixture.nativeElement.textContent).toContain('12 mm');
    expect(fixture.nativeElement.querySelector('.temperature-color--cool')).not.toBeNull();
  });

  it('loads country suggestions when the analytics search receives focus', () => {
    const fixture = TestBed.createComponent(Analytics);
    fixture.detectChanges();

    const country = fixture.nativeElement.querySelector('#analytics-country') as HTMLInputElement;
    expect(country.getAttribute('list')).toBe('weather-country-options');

    country.dispatchEvent(new Event('focus'));
    fixture.detectChanges();

    const countries = fixture.nativeElement.querySelectorAll(
      '#weather-country-options option',
    ) as NodeListOf<HTMLOptionElement>;
    expect(Array.from(countries, (option) => option.value)).toContain('Iceland');
    expect(locationOptionsSpy.getOptions).toHaveBeenCalledOnce();
  });

  it("shows sunrise and sunset times from each record's astronomical events", () => {
    const fixture = TestBed.createComponent(Analytics);
    fixture.detectChanges();

    openTab(fixture, 'daylight');

    expect(apiServiceSpy['getDaylightHours']).toHaveBeenCalledWith({ group_by: 'country' });
    expect(apiServiceSpy['getDaylightAnomalies']).toHaveBeenCalledWith({ page: 1, per_page: 10 });
    expect(fixture.nativeElement.textContent).toContain('Sunrise: 09:30');
    expect(fixture.nativeElement.textContent).toContain('Sunset: 15:45');
  });
});