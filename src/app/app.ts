import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Angular class that implements app behavior. */
@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  /** title used by this component or service; */
  protected readonly title = signal('historical-weather-ui');
}
