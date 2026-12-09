import { Component, input } from '@angular/core';

/** Angular class that implements temperature Color behavior. */
@Component({
  selector: 'app-temperature-color',
  template: `
    <span [class]="'temperature-color ' + colorClass()">{{ temperature() }}°C</span>
  `,
  styles: `
    .temperature-color {
      display: inline-block;
      padding: 0.125rem 0.375rem;
      border-radius: 0.25rem;
      font-weight: 600;
      white-space: nowrap;
    }

    .temperature-color--cool {
      color: #155e75;
      background: #ecfeff;
    }

    .temperature-color--mild {
      color: #166534;
      background: #f0fdf4;
    }

    .temperature-color--hot {
      color: #991b1b;
      background: #fef2f2;
    }
  `,
})
export class TemperatureColor {
  /** temperature used by this component or service; */
  readonly temperature = input.required<number>();

  /**
   * Runs color class data or state.
   * @returns The result of the operation.
   */
  protected colorClass(): string {
    /** Defines temperature for application use. */
const temperature = this.temperature();
    if (temperature > 30) return 'temperature-color--hot';
    if (temperature >= 20) return 'temperature-color--mild';
    return 'temperature-color--cool';
  }
}
