
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { afterEach, vi } from 'vitest';
import { ApiService } from '../../services/api.service';
import { NearbyWeather } from './nearby-weather';

describe('NearbyWeather', () => {
  let originalGeolocationDescriptor: PropertyDescriptor | undefined;
  let apiServiceSpy: {
    getNearbyWeather: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    originalGeolocationDescriptor = Object.getOwnPropertyDescriptor(
      navigator,
      'geolocation',
    );
    apiServiceSpy = {
      getNearbyWeather: vi.fn().mockReturnValue(of({
        weather_records: [] as Array<{
          _id: string;
          location_name: string;
          country: string;
          temperature_celsius: number;
          distance_km: number;
        }>,
      })),
    };

    await TestBed.configureTestingModule({
      imports: [NearbyWeather],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: apiServiceSpy },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    if (originalGeolocationDescriptor) {
      Object.defineProperty(
        navigator,
        'geolocation',
        originalGeolocationDescriptor,
      );
    } else {
      Reflect.deleteProperty(navigator, 'geolocation');
    }
  });

  it('displays the nearby weather search form', () => {
    const fixture = TestBed.createComponent(NearbyWeather);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain(
      'Nearby Weather',
    );
    expect(fixture.nativeElement.querySelector('#latitude')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#longitude')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#distance')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain(
      'Enter coordinates and a distance to search.',
    );
  });

  it('updates the map center from entered coordinates and keeps it compact', () => {
    const fixture = TestBed.createComponent(NearbyWeather);
    fixture.detectChanges();

    const map = fixture.nativeElement.querySelector('gmp-map') as HTMLElement;
    expect(map.getAttribute('center')).toBe('38.7946,-106.5348');
    const mapStyles = getComputedStyle(map);
    expect(mapStyles.height).toBe('220px');
    expect(mapStyles.width).toBe('100%');

    const latitude = fixture.nativeElement.querySelector(
      '#latitude',
    ) as HTMLInputElement;
    const longitude = fixture.nativeElement.querySelector(
      '#longitude',
    ) as HTMLInputElement;
    latitude.value = '64.1';
    latitude.dispatchEvent(new Event('input'));
    longitude.value = '-21.9';
    longitude.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(map.getAttribute('center')).toBe('64.1,-21.9');
  });

  it('fills the coordinate inputs with the browser location', () => {
    const position = {
      coords: { latitude: 64.1, longitude: -21.9 },
    } as GeolocationPosition;
    const getCurrentPosition = vi.fn((success: PositionCallback) => {
      success(position);
    });
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    const fixture = TestBed.createComponent(NearbyWeather);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('#use-location').click();
    fixture.detectChanges();

    expect(getCurrentPosition).toHaveBeenCalledOnce();
    expect(getCurrentPosition).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      { timeout: 10_000 },
    );
    expect(
      (fixture.nativeElement.querySelector('#latitude') as HTMLInputElement).value,
    ).toBe('64.1');
    expect(
      (fixture.nativeElement.querySelector('#longitude') as HTMLInputElement).value,
    ).toBe('-21.9');
  });

  it('shows a helpful message when location permission is denied', () => {
    const getCurrentPosition = vi.fn(
      (_success: PositionCallback, error?: PositionErrorCallback) => {
        error?.({ code: 1 } as GeolocationPositionError);
      },
    );
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    const fixture = TestBed.createComponent(NearbyWeather);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('#use-location').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Location access was denied. Allow location access in your browser settings and try again.',
    );
  });

  it('submits valid coordinates to the nearby weather API', () => {
    const fixture = TestBed.createComponent(NearbyWeather);
    fixture.detectChanges();

    const values: Record<string, string> = {
      '#latitude': '64.1',
      '#longitude': '-21.9',
      '#distance': '50',
    };

    for (const [selector, value] of Object.entries(values)) {
      const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }

    fixture.nativeElement.querySelector('form').dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    expect(apiServiceSpy.getNearbyWeather).toHaveBeenCalledWith({
      latitude: 64.1,
      longitude: -21.9,
      max_distance_km: 50,
    });
    expect(fixture.nativeElement.textContent).toContain(
      'No nearby weather records found.',
    );
  });

  it('displays nearby weather records returned by the API', () => {
    apiServiceSpy.getNearbyWeather.mockReturnValue(of({
      weather_records: [{
        _id: 'weather-1',
        location_name: 'Reykjavik',
        country: 'Iceland',
        temperature_celsius: 8,
        distance_km: 12.5,
      }],
    }));

    const fixture = TestBed.createComponent(NearbyWeather);
    fixture.detectChanges();

    const values: Record<string, string> = {
      '#latitude': '64.1',
      '#longitude': '-21.9',
      '#distance': '50',
    };

    for (const [selector, value] of Object.entries(values)) {
      const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }

    fixture.nativeElement.querySelector('form').dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Reykjavik');
    expect(fixture.nativeElement.textContent).toContain('Iceland');
    expect(fixture.nativeElement.textContent).toContain('8°C');
    expect(fixture.nativeElement.textContent).toContain('12.5 km away');
    expect(fixture.nativeElement.querySelector('.temperature-color--cool')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('a[href="/weather/weather-1"]')).not.toBeNull();
  });

  it('rejects invalid coordinates without calling the API', () => {
    const fixture = TestBed.createComponent(NearbyWeather);
    fixture.detectChanges();

    const values: Record<string, string> = {
      '#latitude': '91',
      '#longitude': '-21.9',
      '#distance': '50',
    };

    for (const [selector, value] of Object.entries(values)) {
      const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }

    fixture.nativeElement.querySelector('form').dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    expect(apiServiceSpy.getNearbyWeather).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain(
      'Enter valid coordinates and a positive maximum distance.',
    );
  });

  it('rejects a maximum distance below 0.1 km', () => {
    const fixture = TestBed.createComponent(NearbyWeather);
    fixture.detectChanges();

    const values: Record<string, string> = {
      '#latitude': '51.5',
      '#longitude': '-0.12',
      '#distance': '0.05',
    };

    for (const [selector, value] of Object.entries(values)) {
      const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }

    fixture.nativeElement.querySelector('form').dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    expect(apiServiceSpy.getNearbyWeather).not.toHaveBeenCalled();
  });

  it('displays an error when the nearby weather API request fails', () => {
    apiServiceSpy.getNearbyWeather.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 500,
            error: { message: 'Unable to retrieve weather data.' },
          }),
      ),
    );

    const fixture = TestBed.createComponent(NearbyWeather);
    fixture.detectChanges();

    const values: Record<string, string> = {
      '#latitude': '64.1',
      '#longitude': '-21.9',
      '#distance': '50',
    };

    for (const [selector, value] of Object.entries(values)) {
      const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }

    fixture.nativeElement.querySelector('form').dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Unable to retrieve weather data.',
    );
  });
});
