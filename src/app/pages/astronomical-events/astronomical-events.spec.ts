import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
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

  beforeEach(async () => {
    isAdminSubject = new BehaviorSubject(true);
    apiServiceSpy = {
      getAstronomicalEvents: vi.fn().mockReturnValue(of({
        astronomical_events: [{ _id: 'event-1', event: 'sunset', time: '2026-11-25T18:00:00Z', occurs: true }],
      })),
      getAstronomicalEvent: vi.fn().mockReturnValue(of({
        astronomical_event: { _id: 'event-1', event: 'sunset', time: '2026-11-25T18:00:00Z', occurs: true },
      })),
      createAstronomicalEvent: vi.fn().mockReturnValue(of({
        astronomical_event: { _id: 'event-2', event: 'sunrise', time: null, occurs: true },
      })),
      updateAstronomicalEvent: vi.fn().mockReturnValue(of({ message: 'Event updated' })),
      deleteAstronomicalEvent: vi.fn().mockReturnValue(of({ message: 'Event deleted' })),
    };

    await TestBed.configureTestingModule({
      imports: [AstronomicalEvents],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 'weather-1' }) } },
        },
        { provide: ApiAuthService, useValue: { isAdmin$: isAdminSubject.asObservable() } },
        { provide: ApiService, useValue: apiServiceSpy },
      ],
    }).compileComponents();
  });

  it('loads events for the weather record', () => {
    const fixture = TestBed.createComponent(AstronomicalEvents);
    fixture.detectChanges();

    expect(apiServiceSpy.getAstronomicalEvents).toHaveBeenCalledWith('weather-1');
    expect(fixture.nativeElement.textContent).toContain('sunset');
  });

  it('hides deletion from non-admins while retaining authenticated create and edit actions', () => {
    const fixture = TestBed.createComponent(AstronomicalEvents);
    fixture.detectChanges();

    isAdminSubject.next(false);
    fixture.detectChanges();

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    );
    expect(buttons.some((button) => button.textContent?.trim() === 'Delete')).toBe(false);
    expect(buttons.some((button) => button.textContent?.trim() === 'Edit')).toBe(true);
    expect(fixture.nativeElement.querySelector('#event-name')).not.toBeNull();
  });

  it('validates input then creates and displays an event through the API', () => {
    const fixture = TestBed.createComponent(AstronomicalEvents);
    fixture.detectChanges();

    const eventName = fixture.nativeElement.querySelector('#event-name') as HTMLInputElement;
    const time = fixture.nativeElement.querySelector('#event-time') as HTMLInputElement;
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.form-feedback')?.textContent).toContain(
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
    expect(fixture.nativeElement.textContent).toContain('Event saved.');
    expect(fixture.nativeElement.textContent).toContain('sunrise');
  });

  it('shows event details and updates an event', () => {
    vi.stubGlobal('confirm', vi.fn(() => true));
    const fixture = TestBed.createComponent(AstronomicalEvents);
    fixture.detectChanges();

    const viewButton = fixture.nativeElement.querySelector('button');
    viewButton.click();
    fixture.detectChanges();
    expect(apiServiceSpy.getAstronomicalEvent).toHaveBeenCalledWith('weather-1', 'event-1');
    expect(fixture.nativeElement.textContent).toContain('Event Details');

    const editButton = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.trim() === 'Edit');
    editButton?.click();
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      editEventName: string;
      editTime: string;
    };
    component.editEventName = 'solar noon';
    component.editTime = '';
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('[aria-labelledby="edit-event-title"] form') as HTMLFormElement)
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(apiServiceSpy.updateAstronomicalEvent).toHaveBeenCalledWith(
      'weather-1',
      'event-1',
      { event: 'solar noon', time: null },
    );
    expect(fixture.nativeElement.textContent).toContain('Astronomical event updated successfully.');
  });

  it('deletes an event after confirmation', () => {
    vi.stubGlobal('confirm', vi.fn(() => true));
    const fixture = TestBed.createComponent(AstronomicalEvents);
    fixture.detectChanges();

    const deleteButton = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.trim() === 'Delete');
    deleteButton?.click();
    fixture.detectChanges();

    expect(apiServiceSpy.deleteAstronomicalEvent).toHaveBeenCalledWith('weather-1', 'event-1');
    expect(fixture.nativeElement.textContent).toContain('Astronomical event deleted successfully.');
  });
});
