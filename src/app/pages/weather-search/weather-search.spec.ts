import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { WeatherSearch } from './weather-search';

describe('WeatherSearch', () => {
  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [WeatherSearch],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('keeps sorting and page-size controls collapsed until requested', () => {
    const fixture = TestBed.createComponent(WeatherSearch);
    fixture.detectChanges();

    const resultOptions = fixture.nativeElement.querySelector(
      'details.result-options',
    ) as HTMLDetailsElement;

    expect(resultOptions).not.toBeNull();
    expect(resultOptions.open).toBe(false);
    (resultOptions.querySelector('summary') as HTMLElement).click();
    fixture.detectChanges();
    expect(resultOptions.open).toBe(true);
  });

  it('restores the saved page and search filters for this tab', () => {
    sessionStorage.setItem('weather-search-page', '2');
    sessionStorage.setItem(
      'weather-search-filters',
      JSON.stringify({
        countries: 'Iceland',
        condition: 'Partly cloudy',
        perPage: 10,
        sortBy: 'date',
        sortOrder: 'asc',
      }),
    );

    const fixture = TestBed.createComponent(WeatherSearch);
    fixture.detectChanges();

    const request = TestBed.inject(HttpTestingController).expectOne(
      (req) =>
        req.url === '/api/v1.0/global-weather-data/search' &&
        req.params.get('page') === '2' &&
        req.params.get('countries') === 'Iceland' &&
        req.params.get('condition_text') === 'Partly cloudy' &&
        req.params.get('order') === 'asc',
    );
    request.flush({
      data: [
        {
          _id: 'weather-1',
          location_name: 'Reykjavik',
          country: 'Iceland',
          last_updated: '2026-01-15',
          condition_text: 'Partly cloudy',
          temperature_celsius: 8,
          precip_mm: 0,
        },
      ],
      page: 2,
      per_page: 10,
      total_pages: 3,
      total_count: 25,
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Page 2 of 3');
    expect(fixture.nativeElement.querySelector('.temperature-color--cool')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#countries')?.getAttribute('list')).toBe(
      'weather-country-options',
    );
    expect((fixture.nativeElement.querySelector('#countries') as HTMLInputElement).value).toBe(
      'Iceland',
    );
  });

  it('searches weather records using the entered country and condition filters', () => {
    const fixture = TestBed.createComponent(WeatherSearch);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Weather Search');
    const countries = fixture.nativeElement.querySelector('#countries') as HTMLInputElement;
    const condition = fixture.nativeElement.querySelector('#condition') as HTMLInputElement;
    countries.value = 'Iceland, Canada';
    countries.dispatchEvent(new Event('input'));
    condition.value = 'Partly cloudy';
    condition.dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('form').dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );

    const request = TestBed.inject(HttpTestingController).expectOne(
      (req) =>
        req.url === '/api/v1.0/global-weather-data/search' &&
        req.params.get('countries') === 'Iceland, Canada' &&
        req.params.get('condition_text') === 'Partly cloudy',
    );
    request.flush({
      data: [],
      page: 1,
      per_page: 10,
      total_pages: 0,
      total_count: 0,
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No weather records found');
  });

  it('supports custom page sizes and direct page jumps', () => {
    const fixture = TestBed.createComponent(WeatherSearch);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('form').dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );

    const request = TestBed.inject(HttpTestingController).expectOne(
      (req) => req.url === '/api/v1.0/global-weather-data/search',
    );
    request.flush({ data: [], page: 1, per_page: 10, total_pages: 4, total_count: 137 });
    fixture.detectChanges();

    const perPage = fixture.nativeElement.querySelector('#search-custom-per-page') as HTMLInputElement;
    perPage.value = '37';
    perPage.dispatchEvent(new Event('change'));
    const perPageRequest = TestBed.inject(HttpTestingController).expectOne(
      (req) =>
        req.url === '/api/v1.0/global-weather-data/search' &&
        req.params.get('per_page') === '37',
    );
    perPageRequest.flush({ data: [], page: 1, per_page: 37, total_pages: 4, total_count: 137 });
    fixture.detectChanges();

    const page = fixture.nativeElement.querySelector('#search-go-to-page') as HTMLInputElement;
    page.value = '3';
    page.dispatchEvent(new Event('change'));
    const pageRequest = TestBed.inject(HttpTestingController).expectOne(
      (req) =>
        req.url === '/api/v1.0/global-weather-data/search' &&
        req.params.get('page') === '3',
    );
    pageRequest.flush({ data: [], page: 3, per_page: 37, total_pages: 4, total_count: 137 });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Page 3 of 4');
    expect(sessionStorage.getItem('weather-search-page')).toBe('3');
  });
});
