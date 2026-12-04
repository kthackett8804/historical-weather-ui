import { TestBed } from '@angular/core/testing';
import { provideRouter, ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ApiAuthService } from '../../services/api-auth.service';
import { ApiService } from '../../services/api.service';
import { Comparison } from './comparison';

describe('Comparison', () => {
  let apiServiceSpy: {
    getComparisonAreas: ReturnType<typeof vi.fn>;
    getComparisonArea: ReturnType<typeof vi.fn>;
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
      getComparisonArea: vi.fn().mockReturnValue(of({
        location: { _id: 'area-1', country: 'Canada', location_name: 'Vancouver', label: 'Home' },
      })),
      createComparisonArea: vi.fn().mockReturnValue(of({
        location: { _id: 'area-3', country: 'Japan', location_name: 'Tokyo', label: 'Trip 2' },
      })),
      updateComparisonArea: vi.fn().mockReturnValue(of({ message: 'Area updated' })),
      deleteComparisonArea: vi.fn().mockReturnValue(of({ message: 'Area deleted' })),
      compareCountries: vi.fn().mockReturnValue(of({
        requested: ['Canada', 'Iceland'],
        countries: [{ country: 'Canada', avg_temperature: 12, records: 5 }],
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

  it('loads the user’s comparison areas and retrieves comparison results', () => {
    const fixture = TestBed.createComponent(Comparison);
    fixture.detectChanges();

    expect(apiServiceSpy.getComparisonAreas).toHaveBeenCalledWith('user-1');
    expect(fixture.nativeElement.textContent).toContain('Vancouver, Canada');
    expect(fixture.nativeElement.querySelector('button').disabled).toBe(false);

    (fixture.nativeElement.querySelector('[data-compare]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(apiServiceSpy.compareCountries).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Canada');
    expect(fixture.nativeElement.textContent).toContain('12');
    expect(fixture.nativeElement.querySelector('.temperature-color--cool')).not.toBeNull();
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
    expect(fixture.nativeElement.textContent).toContain('Tokyo, Japan');
  });

  it('views, edits, and deletes a comparison area', () => {
    vi.stubGlobal('confirm', vi.fn(() => true));
    const fixture = TestBed.createComponent(Comparison);
    fixture.detectChanges();

    const viewButton = fixture.nativeElement.querySelector('button');
    viewButton.click();
    fixture.detectChanges();
    expect(apiServiceSpy.getComparisonArea).toHaveBeenCalledWith('user-1', 'area-1');
    expect(fixture.nativeElement.textContent).toContain('Comparison area details');

    const editButton = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.trim() === 'Edit');
    editButton?.click();
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      editLabel: { set(value: string): void };
      editLocationName: { set(value: string): void };
      editCountry: { set(value: string): void };
    };
    component.editLabel.set('Primary');
    component.editLocationName.set('Victoria');
    component.editCountry.set('Canada');
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('[aria-labelledby="edit-area-title"] form') as HTMLFormElement)
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(apiServiceSpy.updateComparisonArea).toHaveBeenCalledWith(
      'user-1',
      'area-1',
      { label: 'Primary', location_name: 'Victoria', country: 'Canada' },
    );

    const deleteButton = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.trim() === 'Delete');
    deleteButton?.click();
    fixture.detectChanges();
    expect(apiServiceSpy.deleteComparisonArea).toHaveBeenCalledWith('user-1', 'area-1');
  });
});
