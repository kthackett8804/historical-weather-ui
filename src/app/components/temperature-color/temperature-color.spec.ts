import { TestBed } from '@angular/core/testing';
import { TemperatureColor } from './temperature-color';

describe('TemperatureColor', () => {
  it('uses the cool style below 20 degrees', () => {
    TestBed.configureTestingModule({ imports: [TemperatureColor] });
    const fixture = TestBed.createComponent(TemperatureColor);
    fixture.componentRef.setInput('temperature', 19.9);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent.trim()).toBe('19.9°C');
    expect(fixture.nativeElement.querySelector('.temperature-color--cool')).not.toBeNull();
  });

  it('uses the mild style from 20 through 30 degrees', () => {
    TestBed.configureTestingModule({ imports: [TemperatureColor] });
    const fixture = TestBed.createComponent(TemperatureColor);
    fixture.componentRef.setInput('temperature', 20);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.temperature-color--mild')).not.toBeNull();

    fixture.componentRef.setInput('temperature', 30);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.temperature-color--mild')).not.toBeNull();
  });

  it('uses the hot style above 30 degrees', () => {
    TestBed.configureTestingModule({ imports: [TemperatureColor] });
    const fixture = TestBed.createComponent(TemperatureColor);
    fixture.componentRef.setInput('temperature', 30.1);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.temperature-color--hot')).not.toBeNull();
  });
});
