import { Component, input } from '@angular/core';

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
  readonly temperature = input.required<number>();

  protected colorClass(): string {
    const temperature = this.temperature();
    if (temperature > 30) return 'temperature-color--hot';
    if (temperature >= 20) return 'temperature-color--mild';
    return 'temperature-color--cool';
  }
}
