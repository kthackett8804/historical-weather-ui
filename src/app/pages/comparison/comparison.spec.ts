import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import { afterEach, vi } from 'vitest';
import { ApiAuthService } from '../../services/api-auth.service';
import { ApiService } from '../../services/api.service';
import { Comparison } from './comparison';

describe('Comparison', () => {
  let apiServiceSpy: {
    getComparisonAreas: ReturnType<typeof vi.fn>;
    createComparisonArea: ReturnType<typeof vi.fn>;
    updateComparisonArea: ReturnType<typeof vi.fn>;
    deleteComparisonArea: ReturnType<typeof vi.fn>;
    compareCountries: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    apiServiceSpy = {
      getComparisonAreas: vi.fn().mockReturnValue(of({
        comparison_areas: [
          { _id: 'area-1', country: 'Canada', location_name: 'Vancouver', label: 'Home' },
          { _id: 'area-2', country: 'Iceland', location_name: 'Reykjavik', label: 'Trip' },
        ],
      })),
      createComparisonArea: vi.fn().mockReturnValue(of({
        location: { _id: 'area-3', country: 'Japan', location_name: 'Tokyo', label: 'Trip 2' },
      })),
      updateComparisonArea: vi.fn().mockReturnValue(of({ message: 'Area updated' })),
      deleteComparisonArea: vi.fn().mockReturnValue(of({ message: 'Area deleted' })),
      compareCountries: vi.fn().mockReturnValue(of({
        requested: ['Canada', 'Iceland'],
        countries: [{
          country: 'Canada',
          avg_temperature: 12.3,
          min_temperature: -4.2,
          max_temperature: 28.7,
          avg_humidity: 61.5,
          avg_wind_speed: 14.2,
          total_precipitation_mm: 842.6,
          avg_uv_index: 3.8,
          records: 5,
        }],
      })),
    };

    await TestBed.configureTestingModule({
      imports: [Comparison],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: { get: () => null } } },
        },
        {
          provide: ApiAuthService,
          useValue: {
            isAuthenticated$: of(true),
            isLoading$: of(false),
            currentSession: { user_id: 'user-1' },
          },
        },
        { provide: ApiService, useValue: apiServiceSpy },
      ],
    }).compileComponents();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('loads the user’s comparison areas and retrieves comparison results', () => {
    const fixture = TestBed.createComponent(Comparison);
    fixture.detectChanges();

    expect(apiServiceSpy.getComparisonAreas).toHaveBeenCalledWith('user-1');
    expect(fixture.nativeElement.textContent).toContain('Vancouver');
    expect(fixture.nativeElement.textContent).toContain('Canada');
    expect(fixture.nativeElement.querySelector('#area-details-title')).toBeNull();
    expect(fixture.nativeElement.querySelector('button').disabled).toBe(false);

    (fixture.nativeElement.querySelector('[data-compare]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(apiServiceSpy.compareCountries).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Canada');
    expect(fixture.nativeElement.textContent).toContain('Average temperature');
    expect(fixture.nativeElement.textContent).toContain('12.3°C');
    expect(fixture.nativeElement.textContent).toContain('Minimum temperature');
    expect(fixture.nativeElement.textContent).toContain('-4.2°C');
    expect(fixture.nativeElement.textContent).toContain('Maximum temperature');
    expect(fixture.nativeElement.textContent).toContain('28.7°C');
    expect(fixture.nativeElement.textContent).toContain('Average humidity');
    expect(fixture.nativeElement.textContent).toContain('61.5%');
    expect(fixture.nativeElement.textContent).toContain('Average wind speed');
    expect(fixture.nativeElement.textContent).toContain('14.2 km/h');
    expect(fixture.nativeElement.textContent).toContain('Total precipitation');
    expect(fixture.nativeElement.textContent).toContain('842.6 mm');
    expect(fixture.nativeElement.textContent).toContain('Average UV index');
    expect(fixture.nativeElement.textContent).toContain('3.8');
    expect(fixture.nativeElement.textContent).toContain('5 weather records');
    expect(fixture.nativeElement.querySelector('.temperature-color--cool')).not.toBeNull();
  });

  it('lets the user choose two saved countries and shows only those comparison rows', () => {
    apiServiceSpy.getComparisonAreas.mockReturnValueOnce(of({
      comparison_areas: [
        { _id: 'area-1', country: 'Canada', location_name: 'Vancouver', label: 'Home' },
        { _id: 'area-2', country: 'Iceland', location_name: 'Reykjavik', label: 'Trip' },
        { _id: 'area-3', country: 'Japan', location_name: 'Tokyo', label: 'Visit' },
      ],
    }));
    apiServiceSpy.compareCountries.mockReturnValueOnce(of({
      requested: ['Canada', 'Iceland', 'Japan'],
      countries: [
        { country: 'Canada', avg_temperature: 12, records: 5 },
        { country: 'Iceland', avg_temperature: 4, records: 3 },
        { country: 'Japan', avg_temperature: 18, records: 7 },
      ],
    }));
    const fixture = TestBed.createComponent(Comparison);
    fixture.detectChanges();

    const firstCountry = fixture.nativeElement.querySelector(
      '#compare-country-a',
    ) as HTMLSelectElement | null;
    const secondCountry = fixture.nativeElement.querySelector(
      '#compare-country-b',
    ) as HTMLSelectElement | null;
    expect(firstCountry).not.toBeNull();
    expect(secondCountry).not.toBeNull();
    if (!firstCountry || !secondCountry) return;

    firstCountry.value = 'Iceland';
    firstCountry.dispatchEvent(new Event('change', { bubbles: true }));
    secondCountry.value = 'Japan';
    secondCountry.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('[data-compare]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(apiServiceSpy.compareCountries).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Comparing saved countries: Iceland, Japan');
    const resultRows = Array.from(
      fixture.nativeElement.querySelectorAll('.comparison-table tbody tr') as NodeListOf<HTMLTableRowElement>,
    );
    expect(resultRows.map((row) => row.querySelector('th')?.textContent?.trim())).toEqual([
      'Iceland',
      'Japan',
    ]);
  });

  it('explains when the compare endpoint returns no country weather records', () => {
    apiServiceSpy.compareCountries.mockReturnValueOnce(of({
      requested: ['Canada', 'Iceland'],
      countries: [],
    }));
    const fixture = TestBed.createComponent(Comparison);
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('[data-compare]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Comparing saved countries: Canada, Iceland');
    expect(fixture.nativeElement.textContent).toContain(
      'No weather records are available for the requested countries.',
    );
  });

  it('keeps saved places visible when the country comparison request fails', () => {
    apiServiceSpy.compareCountries.mockReturnValueOnce(
      throwError(() => new Error('network unavailable')),
    );
    const fixture = TestBed.createComponent(Comparison);
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('[data-compare]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Unable to compare saved countries.');
    expect(fixture.nativeElement.textContent).toContain('Vancouver');
  });

  it('saves a comparison area through the API', () => {
    const fixture = TestBed.createComponent(Comparison);
    fixture.detectChanges();

    const country = fixture.nativeElement.querySelector('#comparison-country') as HTMLInputElement;
    const location = fixture.nativeElement.querySelector('#comparison-location') as HTMLInputElement;
    const label = fixture.nativeElement.querySelector('#comparison-label') as HTMLInputElement;
    country.value = 'Japan';
    country.dispatchEvent(new Event('input'));
    location.value = 'Tokyo';
    location.dispatchEvent(new Event('input'));
    label.value = 'Trip 2';
    label.dispatchEvent(new Event('input'));
    (fixture.nativeElement.querySelector('form') as HTMLFormElement)
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(apiServiceSpy.createComparisonArea).toHaveBeenCalledWith('user-1', {
      country: 'Japan',
      location_name: 'Tokyo',
      label: 'Trip 2',
    });
    expect(fixture.nativeElement.textContent).toContain('Comparison area saved.');
    expect(fixture.nativeElement.textContent).toContain('Tokyo');
    expect(fixture.nativeElement.textContent).toContain('Japan');
  });

  it('edits a comparison area through its form', async () => {
    const fixture = TestBed.createComponent(Comparison);
    fixture.detectChanges();

    const editButton = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.trim() === 'Edit');
    editButton?.click();
    fixture.detectChanges();

    fixture.debugElement
      .query(By.css('#edit-label'))
      .triggerEventHandler('ngModelChange', 'Primary');
    fixture.detectChanges();

    fixture.debugElement
      .query(By.css('#edit-location'))
      .triggerEventHandler('ngModelChange', 'Victoria');
    fixture.detectChanges();

    fixture.debugElement
      .query(By.css('#edit-country'))
      .triggerEventHandler('ngModelChange', 'Canada');
    await fixture.whenStable();
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('[aria-labelledby="edit-area-title"] form') as HTMLFormElement)
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(apiServiceSpy.updateComparisonArea).toHaveBeenCalledWith(
      'user-1',
      'area-1',
      { label: 'Primary', location_name: 'Victoria', country: 'Canada' },
    );
  });

  it('deletes a comparison area after confirmation', () => {
    vi.stubGlobal('confirm', vi.fn(() => true));
    const fixture = TestBed.createComponent(Comparison);
    fixture.detectChanges();

    const deleteButton = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.trim() === 'Delete');
    deleteButton?.click();
    fixture.detectChanges();

    expect(apiServiceSpy.deleteComparisonArea).toHaveBeenCalledWith('user-1', 'area-1');
    expect(fixture.nativeElement.textContent).not.toContain('Vancouver');
  });
});
