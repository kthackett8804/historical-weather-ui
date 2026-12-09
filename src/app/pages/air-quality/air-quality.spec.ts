import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ApiAuthService } from '../../services/api-auth.service';
import { ApiService } from '../../services/api.service';
import { AirQuality } from './air-quality';

describe('AirQuality', () => {
  let isAdminSubject: BehaviorSubject<boolean>;
  let apiServiceSpy: {
    getAirQualityReadings: ReturnType<typeof vi.fn>;
    getAirQualityReading: ReturnType<typeof vi.fn>;
    createAirQualityReading: ReturnType<typeof vi.fn>;
    updateAirQualityReading: ReturnType<typeof vi.fn>;
  };

  /**
   * Retrieves find button data or state.
   * @param fixture The Angular test fixture.
   * @param label The text used to find the element.
   */
  function findButton(fixture: ReturnType<typeof TestBed.createComponent<AirQuality>>, label: string) {
    return Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.trim() === label);
  }

  beforeEach(async () => {
    isAdminSubject = new BehaviorSubject(true);
    apiServiceSpy = {
      getAirQualityReadings: vi.fn().mockReturnValue(
        of({
          air_quality_readings: [
            { _id: 'reading-1', type: 'pollutant', name: 'PM2.5', value: 12.5 },
          ],
        }),
      ),
      getAirQualityReading: vi.fn().mockReturnValue(
        of({
          air_quality_reading: { _id: 'reading-1', type: 'pollutant', name: 'PM2.5', value: 12.5 },
        }),
      ),
      createAirQualityReading: vi.fn().mockReturnValue(
        of({
          air_quality_reading: { _id: 'reading-2', type: 'index', name: 'us-epa-index', value: 2 },
        }),
      ),
      updateAirQualityReading: vi.fn().mockReturnValue(
        of({
          message: 'Air-quality reading updated successfully',
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [AirQuality],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 'weather-1' }) } },
        },
        { provide: ApiAuthService, useValue: { isAdmin$: isAdminSubject.asObservable() } },
        { provide: ApiService, useValue: apiServiceSpy },
      ],
    }).compileComponents();
  });

  it('loads readings for the weather record', () => {
    const fixture = TestBed.createComponent(AirQuality);
    fixture.detectChanges();

    expect(apiServiceSpy.getAirQualityReadings).toHaveBeenCalledWith('weather-1');
    expect(fixture.nativeElement.textContent).toContain('PM2.5');
    expect(fixture.nativeElement.textContent).toContain('12.5');
  });

  it('links back to the weather record', () => {
    const fixture = TestBed.createComponent(AirQuality);
    fixture.detectChanges();

    const back = fixture.nativeElement.querySelector('a.back') as HTMLAnchorElement;
    expect(back).not.toBeNull();
    expect(back.textContent).toContain('Back to weather record');
    expect(back.getAttribute('href')).toBe('/weather/weather-1');
  });

  it('hides deletion from non-admins while retaining authenticated create and edit actions', () => {
    const fixture = TestBed.createComponent(AirQuality);
    fixture.detectChanges();

    isAdminSubject.next(false);
    fixture.detectChanges();

    expect(findButton(fixture, 'Delete')).toBeUndefined();
    expect(findButton(fixture, 'Edit')).toBeDefined();
    expect(findButton(fixture, 'Add reading')).toBeDefined();

    findButton(fixture, 'Add reading')?.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#reading-type')).not.toBeNull();
  });

  it('keeps the add form hidden until "Add reading" is clicked', () => {
    const fixture = TestBed.createComponent(AirQuality);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#reading-type')).toBeNull();

    const toggle = findButton(fixture, 'Add reading');
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    toggle?.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#reading-type')).not.toBeNull();
    expect(findButton(fixture, 'Close')?.getAttribute('aria-expanded')).toBe('true');
  });

  it('validates input then creates and displays a reading through the API', () => {
    const fixture = TestBed.createComponent(AirQuality);
    fixture.detectChanges();

    findButton(fixture, 'Add reading')?.click();
    fixture.detectChanges();

    const type = fixture.nativeElement.querySelector('#reading-type') as HTMLSelectElement;
    const name = fixture.nativeElement.querySelector('#reading-name') as HTMLInputElement;
    const value = fixture.nativeElement.querySelector('#reading-value') as HTMLInputElement;
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.notice')?.textContent).toContain(
      'Enter a type, name, and valid non-negative value',
    );

    type.value = 'index';
    type.dispatchEvent(new Event('change'));
    name.value = 'us-epa-index';
    name.dispatchEvent(new Event('input'));
    value.value = '2';
    value.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(apiServiceSpy.createAirQualityReading).toHaveBeenCalledWith('weather-1', {
      type: 'index',
      name: 'us-epa-index',
      value: 2,
    });
    expect(fixture.nativeElement.textContent).toContain('us-epa-index');
    expect(fixture.nativeElement.querySelector('.notice')?.textContent).toContain('Reading saved.');
    // The add form closes after a successful save.
    expect(fixture.nativeElement.querySelector('#reading-type')).toBeNull();
  });

  it('shows reading details inline and hides them again', () => {
    const fixture = TestBed.createComponent(AirQuality);
    fixture.detectChanges();

    findButton(fixture, 'View details')?.click();
    fixture.detectChanges();

    expect(apiServiceSpy.getAirQualityReading).toHaveBeenCalledWith('weather-1', 'reading-1');
    const details = fixture.nativeElement.querySelector('.details') as HTMLElement;
    expect(details).not.toBeNull();
    expect(details.textContent).toContain('reading-1');
    expect(details.textContent).toContain('PM2.5');

    findButton(fixture, 'Hide details')?.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.details')).toBeNull();
    expect(findButton(fixture, 'View details')).toBeDefined();
  });

  it('opens the edit form inside the reading row', () => {
    const fixture = TestBed.createComponent(AirQuality);
    fixture.detectChanges();

    findButton(fixture, 'Edit')?.click();
    fixture.detectChanges();

    const editForm = fixture.nativeElement.querySelector('li form') as HTMLFormElement;
    expect(editForm).not.toBeNull();
    expect((editForm.querySelector('#edit-name') as HTMLInputElement).id).toBe('edit-name');

    findButton(fixture, 'Cancel')?.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('li form')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('PM2.5');
  });

  it('updates an open reading detail view after saving its edits', () => {
    const fixture = TestBed.createComponent(AirQuality);
    fixture.detectChanges();

    findButton(fixture, 'View details')?.click();
    fixture.detectChanges();

    findButton(fixture, 'Edit')?.click();
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      editName: string;
      editValue: string;
    };
    component.editName = 'PM10';
    component.editValue = '20';
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('li form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    expect(apiServiceSpy.updateAirQualityReading).toHaveBeenCalledWith('weather-1', 'reading-1', {
      type: 'pollutant',
      name: 'PM10',
      value: 20,
    });
    expect(fixture.nativeElement.querySelector('.notice')?.textContent).toContain(
      'Air-quality reading updated successfully.',
    );

    const details = fixture.nativeElement.querySelector('.details') as HTMLElement;
    expect(details.textContent).toContain('PM10');
    expect(details.textContent).toContain('20');
  });
});