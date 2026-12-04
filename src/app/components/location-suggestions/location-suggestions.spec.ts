import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { LocationOptionsService } from '../../services/location-options.service';
import { LocationSuggestions } from './location-suggestions';

describe('LocationSuggestions', () => {
  it('renders country and city choices returned by the options service', () => {
    TestBed.configureTestingModule({
      imports: [LocationSuggestions],
      providers: [
        {
          provide: LocationOptionsService,
          useValue: {
            getOptions: () =>
              of({
                countries: ['Canada', 'Iceland'],
                locations: [
                  { name: 'Montreal', country: 'Canada' },
                  { name: 'Reykjavik', country: 'Iceland' },
                ],
              }),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(LocationSuggestions);
    fixture.detectChanges();

    fixture.componentInstance.load();
    fixture.detectChanges();

    const countries = fixture.nativeElement.querySelectorAll(
      '#weather-country-options option',
    ) as NodeListOf<HTMLOptionElement>;
    const cities = fixture.nativeElement.querySelectorAll(
      '#weather-city-options option',
    ) as NodeListOf<HTMLOptionElement>;
    expect(Array.from(countries, (option) => option.value)).toContain('Canada');
    expect(Array.from(cities, (option) => option.value)).toContain('Reykjavik');
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });

  it('shows an accessible error when location options cannot be loaded', () => {
    TestBed.configureTestingModule({
      imports: [LocationSuggestions],
      providers: [
        {
          provide: LocationOptionsService,
          useValue: { getOptions: () => throwError(() => new Error('network failure')) },
        },
      ],
    });
    const fixture = TestBed.createComponent(LocationSuggestions);
    fixture.detectChanges();

    fixture.componentInstance.load();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Unable to load location suggestions.',
    );
  });
});
