import { Component, computed, input } from '@angular/core';

/** Angular class that implements password Strength behavior. */
@Component({
  selector: 'app-password-strength',
  template: `
    <div class="password-strength" id="password-strength-guidance">
      <div class="strength-summary">
        <strong>Password strength</strong>
        <span>{{ strengthLabel() }}</span>
      </div>
      <div
        class="strength-meter"
        [class]="strengthClass()"
        role="meter"
        aria-label="Password strength"
        aria-valuemin="0"
        aria-valuemax="5"
        [attr.aria-valuenow]="score()"
        [attr.aria-valuetext]="strengthLabel()"
      >
        @for (step of steps; track step) {
          <span class="strength-segment" [class.filled]="score() >= step"></span>
        }
      </div>
      <p>Meet each requirement to create your account:</p>
      <ul>
        @for (requirement of requirements(); track requirement.label) {
          <li [class.met]="requirement.met">
            <span aria-hidden="true">{{ requirement.met ? '✓' : '○' }}</span>
            <span>{{ requirement.label }}</span>
            <span class="visually-hidden">{{ requirement.met ? ' met' : ' not met' }}</span>
          </li>
        }
      </ul>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .password-strength {
      display: grid;
      gap: 0.5rem;
      color: #475b73;
      font-size: 0.875rem;
    }
    .strength-summary {
      display: flex;
      justify-content: space-between;
      gap: 0.75rem;
      color: #172b46;
    }
    .strength-meter {
      display: flex;
      gap: 0.25rem;
    }
    .strength-segment {
      flex: 1;
      height: 0.35rem;
      border-radius: 0.125rem;
      background: #d7e0ed;
    }
    .strength-meter.weak .filled {
      background: #a32121;
    }
    .strength-meter.fair .filled {
      background: #806000;
    }
    .strength-meter.good .filled {
      background: #1d67c8;
    }
    .strength-meter.strong .filled {
      background: #287044;
    }
    p,
    ul {
      margin: 0;
    }
    ul {
      display: grid;
      gap: 0.25rem;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      gap: 0.5rem;
    }
    li.met {
      color: #287044;
    }
    .visually-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
  `,
})
export class PasswordStrength {
  /** password used by this component or service; */
  readonly password = input('');

  /** steps used by this component or service; */
  protected readonly steps = [1, 2, 3, 4, 5];
  /** requirements used by this component or service; */
  protected readonly requirements = computed(() => [
    { label: 'At least 8 characters', met: this.password().length >= 8 },
    { label: 'A lowercase letter', met: /[a-z]/.test(this.password()) },
    { label: 'An uppercase letter', met: /[A-Z]/.test(this.password()) },
    { label: 'A number', met: /\d/.test(this.password()) },
    { label: 'A special character', met: /[^A-Za-z0-9]/.test(this.password()) },
  ]);
  /** score used by this component or service; */
  protected readonly score = computed(
    () => this.requirements().filter((requirement) => requirement.met).length,
  );
  /** strength Label used by this component or service; */
  protected readonly strengthLabel = computed(() => {
    if (!this.password()) return 'Not entered';
    if (this.score() <= 2) return 'Weak';
    if (this.score() === 3) return 'Fair';
    if (this.score() === 4) return 'Good';
    return 'Strong';
  });
  /** strength Class used by this component or service; */
  protected readonly strengthClass = computed(() => {
    if (!this.password()) return '';
    if (this.score() <= 2) return 'weak';
    if (this.score() === 3) return 'fair';
    if (this.score() === 4) return 'good';
    return 'strong';
  });
}
