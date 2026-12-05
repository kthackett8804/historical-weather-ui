import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, RouterLink } from '@angular/router';
import { Weather } from './weather';

describe('Weather', () => {
  let httpTestingController: HttpTestingController;

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Weather],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTestingController.verify());

  it('keeps advanced filters collapsed until the user expands them', () => {
    const fixture = TestBed.createComponent(Weather);
    fixture.detectChanges();
    httpTestingController
      .expectOne((req) => req.url === '/api/v1.0/global-weather-data')
      .flush({ data: [], page: 1, per_page: 20, total_pages: 0, total_count: 0 });
    fixture.detectChanges();

    const advancedFilters = fixture.nativeElement.querySelector(
      'details.advanced-filters',
    ) as HTMLDetailsElement;

    expect(advancedFilters).not.toBeNull();
    expect(advancedFilters.open).toBe(false);
    (advancedFilters.querySelector('summary') as HTMLElement).click();
    fixture.detectChanges();
    expect(advancedFilters.open).toBe(true);
  });

  it('restores the saved page and filters for this tab', () => {
    sessionStorage.setItem('weather-page', '2');
    sessionStorage.setItem(
      'weather-filters',
      JSON.stringify({
        locationQuery: 'Reykjavik',
        selectedCountry: 'Iceland',
        dateFrom: '2026-01-01',
        dateTo: '2026-01-31',
        minTempCelsius: '2',
        maxTempCelsius: '',
        minTempFahrenheit: '',
        maxTempFahrenheit: '',
        selectedSortBy: 'date',
        selectedSort: 'oldest',
        perPage: 20,
      }),
    );

    const fixture = TestBed.createComponent(Weather);
    fixture.detectChanges();

    const request = httpTestingController.expectOne(
      (req) =>
        req.url === '/api/v1.0/global-weather-data' &&
        req.params.get('page') === '2' &&
        req.params.get('location_name') === 'Reykjavik' &&
        req.params.get('country') === 'Iceland' &&
        req.params.get('date_from') === '2026-01-01' &&
        req.params.get('order') === 'asc',
    );
    request.flush({ data: [], page: 2, per_page: 20, total_pages: 3, total_count: 50 });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Page 2 of 3');
    expect((fixture.nativeElement.querySelector('#location') as HTMLInputElement).value).toBe(
      'Reykjavik',
    );
  });

  it('renders API weather records with links to their detail pages', async () => {
    const fixture = TestBed.createComponent(Weather);
    fixture.detectChanges();
    httpTestingController
      .expectOne((req) => req.url === '/api/v1.0/global-weather-data')
      .flush({
        data: [
          {
            _id: 'weather-1',
            location_name: 'Vancouver',
            country: 'Canada',
            last_updated: '2026-03-10',
            condition_text: 'Partly cloudy',
            temperature_celsius: 12,
            precip_mm: 0.2,
          },
        ],
        page: 1,
        per_page: 10,
        total_pages: 1,
        total_count: 1,
      });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Weather Explorer');
    expect(fixture.nativeElement.querySelector('#location')?.getAttribute('list')).toBe(
      'weather-city-options',
    );
    expect(fixture.nativeElement.querySelector('#country')?.getAttribute('list')).toBe(
      'weather-country-options',
    );
    const routerLinks = fixture.debugElement.queryAll(By.directive(RouterLink));
    const searchLink = routerLinks
      .map((element) => element.injector.get(RouterLink))
      .find((link) => link.urlTree?.toString() === '/weather/search');
    const nearbyLink = routerLinks
      .map((element) => element.injector.get(RouterLink))
      .find((link) => link.urlTree?.toString() === '/weather/nearby');
    expect(searchLink).toBeDefined();
    expect(nearbyLink).toBeDefined();
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(
      '1 weather record',
    );
    expect(fixture.nativeElement.querySelector('.temperature-color--cool')).not.toBeNull();
    const links = fixture.nativeElement.querySelectorAll(
      '.result-card a[href^="/weather/"]',
    ) as NodeListOf<HTMLAnchorElement>;
    expect(links.length).toBeGreaterThan(0);
    expect(links[0]?.getAttribute('href')).toBe('/weather/weather-1');
  });

  it('loads city and country suggestions when a location filter receives focus', () => {
    const fixture = TestBed.createComponent(Weather);
    fixture.detectChanges();
    httpTestingController
      .expectOne((req) => req.url === '/api/v1.0/global-weather-data')
      .flush({ data: [], page: 1, per_page: 10, total_pages: 0, total_count: 0 });

    (fixture.nativeElement.querySelector('#location') as HTMLInputElement).dispatchEvent(
      new Event('focus'),
    );
    httpTestingController
      .expectOne(
        (req) =>
          req.url === '/api/v1.0/global-weather-data' &&
          req.params.get('page') === '1' &&
          req.params.get('per_page') === '20',
      )
      .flush({
        data: [
          { country: 'Canada', location_name: 'Toronto' },
          { country: 'Iceland', location_name: 'Reykjavik' },
        ],
        page: 1,
        per_page: 20,
        total_pages: 1,
        total_count: 2,
      });
    fixture.detectChanges();

    const cityOptions = fixture.nativeElement.querySelectorAll(
      '#weather-city-options option',
    ) as NodeListOf<HTMLOptionElement>;
    const countryOptions = fixture.nativeElement.querySelectorAll(
      '#weather-country-options option',
    ) as NodeListOf<HTMLOptionElement>;
    expect(Array.from(cityOptions, (option) => option.value)).toContain('Reykjavik');
    expect(Array.from(countryOptions, (option) => option.value)).toContain('Iceland');
  });

  it('sends every selected filter to the API when the user applies filters', async () => {
    const fixture = TestBed.createComponent(Weather);
    fixture.detectChanges();
    httpTestingController
      .expectOne((req) => req.url === '/api/v1.0/global-weather-data')
      .flush({
        data: [],
        page: 1,
        per_page: 10,
        total_pages: 0,
        total_count: 0,
      });
    fixture.detectChanges();

    const location = fixture.nativeElement.querySelector('#location') as HTMLInputElement;
    location.value = 'Reykjavik';
    location.dispatchEvent(new Event('input'));
    const country = fixture.nativeElement.querySelector('#country') as HTMLInputElement;
    country.value = 'Iceland';
    country.dispatchEvent(new Event('input'));
    const dateFrom = fixture.nativeElement.querySelector('#date-from') as HTMLInputElement;
    dateFrom.value = '2026-01-01';
    dateFrom.dispatchEvent(new Event('input'));
    const dateTo = fixture.nativeElement.querySelector('#date-to') as HTMLInputElement;
    dateTo.value = '2026-01-31';
    dateTo.dispatchEvent(new Event('input'));
    const minimumCelsius = fixture.nativeElement.querySelector('#min-celsius') as HTMLInputElement;
    minimumCelsius.value = '2.5';
    minimumCelsius.dispatchEvent(new Event('input'));
    const maximumFahrenheit = fixture.nativeElement.querySelector(
      '#max-fahrenheit',
    ) as HTMLInputElement;
    maximumFahrenheit.value = '50';
    maximumFahrenheit.dispatchEvent(new Event('input'));
    const sortOrder = fixture.nativeElement.querySelector('#sort-order') as HTMLSelectElement;
    sortOrder.value = 'asc';
    sortOrder.dispatchEvent(new Event('change'));
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    const request = httpTestingController.expectOne(
      (req) =>
        req.url === '/api/v1.0/global-weather-data' &&
        req.params.get('location_name') === 'Reykjavik' &&
        req.params.get('country') === 'Iceland' &&
        req.params.get('date_from') === '2026-01-01' &&
        req.params.get('date_to') === '2026-01-31' &&
        req.params.get('min_temp_celsius') === '2.5' &&
        req.params.get('max_temp_fahrenheit') === '50' &&
        req.params.get('sort_by') === 'date' &&
        req.params.get('order') === 'asc',
    );
    request.flush({ data: [], page: 1, per_page: 10, total_pages: 0, total_count: 0 });
    await fixture.whenStable();
  });

  it('loads the next page and keeps the current filters', () => {
    const fixture = TestBed.createComponent(Weather);
    fixture.detectChanges();
    httpTestingController
      .expectOne((req) => req.url === '/api/v1.0/global-weather-data')
      .flush({ data: [], page: 1, per_page: 20, total_pages: 2, total_count: 21 });
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll(
      'button',
    ) as NodeListOf<HTMLButtonElement>;
    const nextPage = Array.from(buttons).find((button) => button.textContent?.trim() === 'Next');
    expect(nextPage).toBeDefined();
    nextPage?.click();

    const request = httpTestingController.expectOne(
      (req) =>
        req.url === '/api/v1.0/global-weather-data' &&
        req.params.get('page') === '2' &&
        req.params.get('per_page') === '20',
    );
    request.flush({ data: [], page: 2, per_page: 20, total_pages: 2, total_count: 21 });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Page 2 of 2');
    expect(sessionStorage.getItem('weather-page')).toBe('2');
  });

  it('resets to the first page when the user changes how many records to show', () => {
    const fixture = TestBed.createComponent(Weather);
    fixture.detectChanges();
    httpTestingController
      .expectOne((req) => req.url === '/api/v1.0/global-weather-data')
      .flush({ data: [], page: 1, per_page: 20, total_pages: 1, total_count: 1 });
    fixture.detectChanges();

    const recordsPerPage = fixture.nativeElement.querySelector('#custom-per-page') as HTMLInputElement;
    recordsPerPage.value = '50';
    recordsPerPage.dispatchEvent(new Event('change'));

    const request = httpTestingController.expectOne(
      (req) =>
        req.url === '/api/v1.0/global-weather-data' &&
        req.params.get('page') === '1' &&
        req.params.get('per_page') === '50',
    );
    request.flush({ data: [], page: 1, per_page: 50, total_pages: 1, total_count: 1 });
  });

  it('supports a custom records-per-page value and a direct page jump', () => {
    const fixture = TestBed.createComponent(Weather);
    fixture.detectChanges();
    httpTestingController
      .expectOne((req) => req.url === '/api/v1.0/global-weather-data')
      .flush({ data: [], page: 1, per_page: 20, total_pages: 5, total_count: 137 });
    fixture.detectChanges();

    const customPerPage = fixture.nativeElement.querySelector('#custom-per-page') as HTMLInputElement;
    customPerPage.value = '37';
    customPerPage.dispatchEvent(new Event('change'));

    httpTestingController
      .expectOne((req) =>
        req.url === '/api/v1.0/global-weather-data' &&
        req.params.get('page') === '1' &&
        req.params.get('per_page') === '37',
      )
      .flush({ data: [], page: 1, per_page: 37, total_pages: 4, total_count: 137 });
    fixture.detectChanges();

    const pageInput = fixture.nativeElement.querySelector('#go-to-page') as HTMLInputElement;
    pageInput.value = '3';
    pageInput.dispatchEvent(new Event('change'));

    httpTestingController
      .expectOne((req) =>
        req.url === '/api/v1.0/global-weather-data' &&
        req.params.get('page') === '3' &&
        req.params.get('per_page') === '37',
      )
      .flush({ data: [], page: 3, per_page: 37, total_pages: 4, total_count: 137 });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Page 3 of 4');
  });
});
