import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { LocationOptions } from './location-options.service';
import { LocationOptionsService } from './location-options.service';

describe('LocationOptionsService', () => {
  let service: LocationOptionsService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [LocationOptionsService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(LocationOptionsService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTestingController.verify());

  it('returns at most 20 unique suggestions from one weather page', () => {
    let options: LocationOptions | undefined;
    service.getOptions().subscribe((result) => (options = result));

    const records = Array.from({ length: 20 }, (_, index) => ({
      country: index % 2 === 0 ? 'Canada' : 'Iceland',
      location_name: `City ${String(index + 1).padStart(2, '0')}`,
    }));
    records[2] = { country: 'Canada', location_name: 'City 01' };

    httpTestingController
      .expectOne(
        (request) =>
          request.url === '/api/v1.0/global-weather-data' &&
          request.params.get('page') === '1' &&
          request.params.get('per_page') === '20',
      )
      .flush({
        data: [...records, { country: 'Zanzibar', location_name: 'Outside the first page' }],
        page: 1,
        per_page: 20,
        total_pages: 3,
        total_count: 60,
      });

    expect(options!.countries).toEqual(['Canada', 'Iceland']);
    expect(options!.locations).toHaveLength(19);
    expect(options!.locations[0]).toEqual({ name: 'City 01', country: 'Canada' });
    expect(
      options!.locations.some((location) => location.name === 'Outside the first page'),
    ).toBe(false);
  });
});
