import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { vi } from 'vitest';
import { ApiAuthService } from '../../services/api-auth.service';
import { ApiService } from '../../services/api.service';
import { AstronomicalEvents } from './astronomical-events';

describe('AstronomicalEvents', () => {
  let isAdminSubject: BehaviorSubject<boolean>;
  let apiServiceSpy: {
    getAstronomicalEvents: ReturnType<typeof vi.fn>;
    getAstronomicalEvent: ReturnType<typeof vi.fn>;
    createAstronomicalEvent: ReturnType<typeof vi.fn>;
    updateAstronomicalEvent: ReturnType<typeof vi.fn>;
    deleteAstronomicalEvent: ReturnType<typeof vi.fn>;
  };

  /**
   * Retrieves find button data or state.
   * @param fixture The Angular test fixture.
   * @param label The text used to find the element.
   */
  function findButton(
    fixture: ReturnType<typeof TestBed.createComponent<AstronomicalEvents>>,
    label: string,
  ) {
    return Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.trim() === label);
  }

  beforeEach(async () => {
    isAdminSubject = new BehaviorSubject(true);
    apiServiceSpy = {
      getAstronomicalEvents: vi.fn().mockReturnValue(
        of({
          astronomical_events: [
            { _id: 'event-1', event: 'sunset', time: '2026-11-25T18:00:00Z', occurs: true },
          ],
        }),
      ),
      getAstronomicalEvent: vi.fn().mockReturnValue(
        of({
          astronomical_event: {
            _id: 'event-1',
            event: 'sunset',
            time: '2026-11-25T18:00:00Z',
            occurs: true,
          },
        }),
      ),
      createAstronomicalEvent: vi.fn().mockReturnValue(
        of({
          astronomical_event: { _id: 'event-2', event: 'sunrise', time: null, occurs: true },
        }),
      ),
      updateAstronomicalEvent: vi.fn().mockReturnValue(of({ message: 'Event updated' })),
      deleteAstronomicalEvent: vi.fn().mockReturnValue(of({ message: 'Event deleted' })),
    };

    await TestBed.configureTestingModule({
      imports: [AstronomicalEvents],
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

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads events for the weather record', () => {
    const fixture = TestBed.createComponent(AstronomicalEvents);
    fixture.detectChanges();

    expect(apiServiceSpy.getAstronomicalEvents).toHaveBeenCalledWith('weather-1');
    expect(fixture.nativeElement.textContent).toContain('sunset');
  });

  it('links back to the weather record', () => {
    const fixture = TestBed.createComponent(AstronomicalEvents);
    fixture.detectChanges();

    const back = fixture.nativeElement.querySelector('a.back') as HTMLAnchorElement;
    expect(back).not.toBeNull();
    expect(back.textContent).toContain('Back to weather record');
    expect(back.getAttribute('href')).toBe('/weather/weather-1');
  });

  it('hides deletion from non-admins while retaining authenticated create and edit actions', () => {
    const fixture = TestBed.createComponent(AstronomicalEvents);
    fixture.detectChanges();

    isAdminSubject.next(false);
    fixture.detectChanges();

    expect(findButton(fixture, 'Delete')).toBeUndefined();
    expect(findButton(fixture, 'Edit')).toBeDefined();
    expect(findButton(fixture, 'Add event')).toBeDefined();

    findButton(fixture, 'Add event')?.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#event-name')).not.toBeNull();
  });

  it('keeps the add form hidden until "Add event" is clicked', () => {
    const fixture = TestBed.createComponent(AstronomicalEvents);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#event-name')).toBeNull();

    const toggle = findButton(fixture, 'Add event');
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    toggle?.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#event-name')).not.toBeNull();
    expect(findButton(fixture, 'Close')?.getAttribute('aria-expanded')).toBe('true');
  });

  it('validates input then creates and displays an event through the API', () => {
    const fixture = TestBed.createComponent(AstronomicalEvents);
    fixture.detectChanges();

    findButton(fixture, 'Add event')?.click();
    fixture.detectChanges();

    const eventName = fixture.nativeElement.querySelector('#event-name') as HTMLInputElement;
    const time = fixture.nativeElement.querySelector('#event-time') as HTMLInputElement;
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.notice')?.textContent).toContain(
      'Enter an event name',
    );

    eventName.value = 'sunrise';
    eventName.dispatchEvent(new Event('input'));
    time.value = '06:30';
    time.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(apiServiceSpy.createAstronomicalEvent).toHaveBeenCalledWith('weather-1', {
      event: 'sunrise',
      time: '06:30',
    });
    expect(fixture.nativeElement.querySelector('.notice')?.textContent).toContain('Event saved.');
    expect(fixture.nativeElement.textContent).toContain('sunrise');
    // The add form closes after a successful save.
    expect(fixture.nativeElement.querySelector('#event-name')).toBeNull();
  });

  it('shows event details inline and hides them again', () => {
    const fixture = TestBed.createComponent(AstronomicalEvents);
    fixture.detectChanges();

    findButton(fixture, 'View details')?.click();
    fixture.detectChanges();

    expect(apiServiceSpy.getAstronomicalEvent).toHaveBeenCalledWith('weather-1', 'event-1');
    const details = fixture.nativeElement.querySelector('.details') as HTMLElement;
    expect(details).not.toBeNull();
    expect(details.textContent).toContain('event-1');
    expect(details.textContent).toContain('sunset');
    expect(details.textContent).toContain('Yes');

    findButton(fixture, 'Hide details')?.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.details')).toBeNull();
    expect(findButton(fixture, 'View details')).toBeDefined();
  });

  it('opens the edit form inside the event row and cancels it', () => {
    const fixture = TestBed.createComponent(AstronomicalEvents);
    fixture.detectChanges();

    findButton(fixture, 'Edit')?.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('li form #edit-event-name')).not.toBeNull();

    findButton(fixture, 'Cancel')?.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('li form')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('sunset');
  });

  it('updates an open event detail view after saving its edits', () => {
    const fixture = TestBed.createComponent(AstronomicalEvents);
    fixture.detectChanges();

    findButton(fixture, 'View details')?.click();
    fixture.detectChanges();

    findButton(fixture, 'Edit')?.click();
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      editEventName: string;
      editTime: string;
    };
    component.editEventName = 'solar noon';
    component.editTime = '';
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('li form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    expect(apiServiceSpy.updateAstronomicalEvent).toHaveBeenCalledWith('weather-1', 'event-1', {
      event: 'solar noon',
      time: null,
    });
    expect(fixture.nativeElement.querySelector('.notice')?.textContent).toContain(
      'Astronomical event updated successfully.',
    );

    const details = fixture.nativeElement.querySelector('.details') as HTMLElement;
    expect(details.textContent).toContain('solar noon');
    expect(details.textContent).toContain('Time not recorded');
  });

  it('deletes an event after confirmation', () => {
    vi.stubGlobal('confirm', vi.fn(() => true));
    const fixture = TestBed.createComponent(AstronomicalEvents);
    fixture.detectChanges();

    findButton(fixture, 'Delete')?.click();
    fixture.detectChanges();

    expect(apiServiceSpy.deleteAstronomicalEvent).toHaveBeenCalledWith('weather-1', 'event-1');
    expect(fixture.nativeElement.querySelector('.notice')?.textContent).toContain(
      'Astronomical event deleted successfully.',
    );
  });
});