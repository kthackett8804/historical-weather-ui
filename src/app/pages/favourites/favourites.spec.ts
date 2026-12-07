import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, vi } from 'vitest';
import { ApiAuthService } from '../../services/api-auth.service';
import { ApiService } from '../../services/api.service';
import { Favourites } from './favourites';

describe('Favourites', () => {
  const savedFavourite = {
    _id: 'favourite-1',
    country: 'Canada',
    location_name: 'Vancouver',
    preferred: true,
  };
  let apiServiceSpy: {
    getFavourites: ReturnType<typeof vi.fn>;
    createFavourite: ReturnType<typeof vi.fn>;
    updateFavourite: ReturnType<typeof vi.fn>;
    deleteFavourite: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    apiServiceSpy = {
      getFavourites: vi.fn().mockReturnValue(of({ favourites: [] })),
      createFavourite: vi.fn().mockReturnValue(of({ location: savedFavourite })),
      updateFavourite: vi.fn().mockReturnValue(of({ message: 'Favourite updated' })),
      deleteFavourite: vi.fn().mockReturnValue(of({ message: 'Favourite deleted' })),
    };
  });

  it('shows a warning popup for unauthenticated users', () => {
    TestBed.overrideProvider(ApiAuthService, {
      useValue: { isAuthenticated$: of(false), isLoading$: of(false), currentSession: null },
    });
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: { snapshot: { queryParamMap: { get: () => 'true' } } },
    });
    const fixture = TestBed.createComponent(Favourites);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alertdialog"]')?.textContent).toContain(
      'authenticated user',
    );
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Favourites],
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

  it('loads and displays the authenticated user’s favourite locations', () => {
    apiServiceSpy.getFavourites.mockReturnValue(of({ favourites: [savedFavourite] }));
    const fixture = TestBed.createComponent(Favourites);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Favourites');
    expect(apiServiceSpy.getFavourites).toHaveBeenCalledWith('user-1');
    expect(fixture.nativeElement.textContent).toContain('Vancouver');
    expect(fixture.nativeElement.textContent).toContain('Canada');
    expect(fixture.nativeElement.querySelector('#favourite-country')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#favourite-location')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#favourite-details-title')).toBeNull();
  });

  it('validates required fields and saves a favourite through the API', () => {
    const fixture = TestBed.createComponent(Favourites);
    fixture.detectChanges();

    const country = fixture.nativeElement.querySelector('#favourite-country') as HTMLInputElement;
    const location = fixture.nativeElement.querySelector('#favourite-location') as HTMLInputElement;
    const preferred = fixture.nativeElement.querySelector('#favourite-preferred') as HTMLInputElement;
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;

    expect(country.required).toBe(true);
    expect(location.required).toBe(true);

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.form-feedback')?.textContent).toContain(
      'Enter a country and location name',
    );

    country.value = 'Canada';
    country.dispatchEvent(new Event('input', { bubbles: true }));
    location.value = 'Vancouver';
    location.dispatchEvent(new Event('input', { bubbles: true }));
    preferred.checked = true;
    preferred.dispatchEvent(new Event('change', { bubbles: true }));
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(apiServiceSpy.createFavourite).toHaveBeenCalledWith('user-1', {
      country: 'Canada',
      location_name: 'Vancouver',
      preferred: true,
    });
    expect(fixture.nativeElement.querySelector('.form-feedback')?.textContent).toContain(
      'Favourite location saved.',
    );
    expect(fixture.nativeElement.textContent).toContain('Vancouver');
    expect(fixture.nativeElement.textContent).toContain('Canada');
  });

  it('edits a favourite location through its form', () => {
    apiServiceSpy.getFavourites.mockReturnValue(of({ favourites: [savedFavourite] }));
    const fixture = TestBed.createComponent(Favourites);
    fixture.detectChanges();

    const editButton = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.trim() === 'Edit');
    editButton?.click();
    fixture.detectChanges();

    const country = fixture.nativeElement.querySelector(
      '#edit-country-favourite-1',
    ) as HTMLInputElement;
    country.value = 'Iceland';
    country.dispatchEvent(new Event('input', { bubbles: true }));

    const location = fixture.nativeElement.querySelector(
      '#edit-location-favourite-1',
    ) as HTMLInputElement;
    location.value = 'Reykjavik';
    location.dispatchEvent(new Event('input', { bubbles: true }));

    const preferred = fixture.nativeElement.querySelector(
      'input[name="editPreferred"]',
    ) as HTMLInputElement;
    preferred.checked = true;
    preferred.dispatchEvent(new Event('change', { bubbles: true }));

    (fixture.nativeElement.querySelector('.edit-form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    expect(apiServiceSpy.updateFavourite).toHaveBeenCalledWith(
      'user-1',
      'favourite-1',
      { country: 'Iceland', location_name: 'Reykjavik', preferred: true },
    );
    expect(fixture.nativeElement.textContent).toContain('Favourite updated successfully.');
  });

  it('deletes a favourite location after confirmation', () => {
    vi.stubGlobal('confirm', vi.fn(() => true));
    apiServiceSpy.getFavourites.mockReturnValue(of({ favourites: [savedFavourite] }));
    const fixture = TestBed.createComponent(Favourites);
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.danger-button') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(apiServiceSpy.deleteFavourite).toHaveBeenCalledWith('user-1', 'favourite-1');
    expect(fixture.nativeElement.textContent).not.toContain('Vancouver');
  });
});
