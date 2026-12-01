import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ApiAuthService } from '../../services/api-auth.service';
import { ApiService } from '../../services/api.service';
import { Home } from './home';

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
        page: 1, per_page: 20, total_pages: 1, total_count: 81,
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
    }).compileComponents();
  });

  it('loads dashboard summaries, trends, and favourite weather from the API', () => {
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();

    expect(apiServiceSpy.getWeatherRecords).toHaveBeenCalled();
    expect(apiServiceSpy.getMonthlyTrend).toHaveBeenCalledWith('Canada');
    expect(apiServiceSpy.getFavouritesWeather).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('81');
    expect(fixture.nativeElement.textContent).toContain('Vancouver, Canada');
    expect(fixture.nativeElement.textContent).toContain('2026-11');
    expect(fixture.nativeElement.textContent).toContain('12°C');
  });

  it('applies a country filter and changes pages', () => {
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
      per_page: 10,
      sort_by: 'date',
      order: 'desc',
    });

    const nextButton = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.trim() === 'Next');
    nextButton?.click();
    fixture.detectChanges();

    expect(apiServiceSpy.getWeatherRecords).toHaveBeenCalledWith({
      country: 'Canada',
      page: 2,
      per_page: 10,
      sort_by: 'date',
      order: 'desc',
    });
  });

  it('allows a custom page size and direct page jump', () => {
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();

    const perPage = fixture.nativeElement.querySelector('#home-custom-per-page') as HTMLInputElement;
    perPage.value = '25';
    perPage.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(apiServiceSpy.getWeatherRecords).toHaveBeenCalledWith({
      page: 1,
      per_page: 25,
      sort_by: 'date',
      order: 'desc',
    });

    const page = fixture.nativeElement.querySelector('#home-go-to-page') as HTMLInputElement;
    page.value = '2';
    page.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(apiServiceSpy.getWeatherRecords).toHaveBeenCalledWith({
      page: 2,
      per_page: 25,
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
