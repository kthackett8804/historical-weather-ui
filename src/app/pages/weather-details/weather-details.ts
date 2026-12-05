import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminOnlyDirective } from '../../components/admin-only/admin-only.directive';
import { TemperatureColor } from '../../components/temperature-color/temperature-color';
import type { UpdateWeatherReviewRequest, WeatherRecord, WeatherReview } from '../../models';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-weather-details',
  imports: [AdminOnlyDirective, FormsModule, RouterLink, TemperatureColor],
  template: `
    <section aria-labelledby="details-title">
      <h1 id="details-title">Weather Details</h1>
      @if (loading()) {
        <p role="status">Loading weather details...</p>
      } @else if (error()) {
        <p role="alert">{{ error() }}</p>
      } @else if (weather(); as record) {
        <p role="status">{{ record.location_name }}, {{ record.country }}</p>
        <dl>
          <dt>Last updated</dt>
          <dd>{{ record.last_updated }}</dd>
          <dt>Conditions</dt>
          <dd>{{ record.condition_text }}</dd>
          <dt>Temperature</dt>
          <dd><app-temperature-color [temperature]="record.temperature_celsius" /></dd>
          <dt>Precipitation</dt>
          <dd>{{ record.precip_mm }} mm</dd>
        </dl>
        <nav aria-label="Related weather details">
          <a [routerLink]="['/weather', record._id, 'air-quality']">Air quality</a>
          <a [routerLink]="['/weather', record._id, 'astronomical-events']">
            Astronomical events
          </a>
        </nav>
      } @else {
        <p role="status">
          {{
            weatherId
              ? 'No weather record found for this ID.'
              : 'Select a weather record to see details.'
          }}
        </p>
      }

      <section aria-labelledby="reviews-title">
        <h2 id="reviews-title">Reviews</h2>
        @if (reviews().length) {
          <ul>
            @for (review of reviews(); track review._id) {
              <li>
                <h3>{{ review.username }}</h3>
                <div
                  class="review-rating"
                  role="img"
                  [attr.aria-label]="review.rating + ' out of 5 stars'"
                >
                  @for (star of starIndexes(review.rating); track star) {
                    <img src="/imgs/star.png" alt="" width="20" height="20" />
                  }
                  <span class="rating-value">{{ review.rating }}/5</span>
                </div>
                <p>{{ review.comment }}</p>
                <div class="review-actions">
                  <button type="button" (click)="startEdit(review)" [disabled]="updating()">
                    Edit review
                  </button>
                  <ng-container *appAdminOnly>
                    <button
                      type="button"
                      (click)="deleteReview(review)"
                      [disabled]="deletingReviewId() === review._id"
                    >
                      {{ deletingReviewId() === review._id ? 'Deleting...' : 'Delete review' }}
                    </button>
                  </ng-container>
                </div>
                @if (editingReviewId() === review._id) {
                  <form class="edit-review-form" (submit)="updateReview($event)">
                    <label [for]="'edit-rating-' + review._id">Rating</label>
                    <select
                      [id]="'edit-rating-' + review._id"
                      [(ngModel)]="editRating"
                      name="edit-rating"
                      required
                    >
                      <option value="1">1 star</option>
                      <option value="2">2 stars</option>
                      <option value="3">3 stars</option>
                      <option value="4">4 stars</option>
                      <option value="5">5 stars</option>
                    </select>
                    <label [for]="'edit-comment-' + review._id">Review</label>
                    <textarea
                      [id]="'edit-comment-' + review._id"
                      [(ngModel)]="editComment"
                      name="edit-comment"
                      rows="4"
                      required
                      maxlength="1000"
                    ></textarea>
                    <div class="review-actions">
                      <button type="submit" [disabled]="updating()">Save changes</button>
                      <button type="button" (click)="cancelEdit()">Cancel</button>
                    </div>
                    <p role="status">{{ editFeedback() }}</p>
                  </form>
                }
              </li>
            }
          </ul>
        } @else {
          <p>No reviews are available for this record.</p>
        }
        @if (weather()) {
          <form (submit)="submitReview($event)" novalidate>
            <h3>Add or update a review</h3>
            <label for="rating">Rating</label>
            <select id="rating" required (change)="onRatingChange($event)">
              <option value="">Select a rating</option>
              <option value="1">1 star</option>
              <option value="2">2 stars</option>
              <option value="3">3 stars</option>
              <option value="4">4 stars</option>
              <option value="5">5 stars</option>
            </select>
            <label for="review-text">Review</label>
            <textarea id="review-text" rows="4" required maxlength="1000" (input)="onReviewInput($event)"></textarea>
            <button type="submit">Submit review</button>
            <p class="review-feedback" role="status" aria-live="polite">{{ feedback() }}</p>
          </form>
        } @else {
          <p>Review form is unavailable until a weather record is selected.</p>
        }
      </section>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }
    section section {
      margin-block: 1.5rem;
      padding: 1rem;
      border: 1px solid #d7e0ed;
      background: white;
    }
    dl {
      display: grid;
      grid-template-columns: max-content 1fr;
      gap: 0.5rem 1rem;
    }
    dt {
      font-weight: 700;
    }
    dd {
      margin: 0;
    }
    nav {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
    }
    ul {
      display: grid;
      gap: 0.75rem;
      padding: 0;
      list-style: none;
    }
    li {
      padding: 0.75rem;
      border: 1px solid #d7e0ed;
    }
    .review-rating {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      margin-bottom: 0.5rem;
    }
    .review-rating img {
      display: block;
      width: 1.25rem;
      height: 1.25rem;
    }
    .rating-value {
      margin-left: 0.25rem;
      font-size: 0.875rem;
      color: #455468;
    }
    form {
      display: grid;
      gap: 0.75rem;
      max-width: 32rem;
      margin-top: 1.5rem;
    }
    select,
    textarea,
    button {
      min-height: 2.75rem;
      padding: 0.5rem 0.75rem;
      font: inherit;
    }
    textarea {
      resize: vertical;
    }
    .review-feedback {
      margin: 0;
    }
  `,
})
export class WeatherDetails implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);
  protected weatherId: string | null = null;
  protected weather = signal<WeatherRecord | null>(null);
  protected reviews = signal<WeatherReview[]>([]);
  protected loading = signal(false);
  protected error = signal('');
  protected rating = '';
  protected reviewText = '';
  protected feedback = signal('');
  protected updating = signal(false);
  protected deletingReviewId = signal<string | null>(null);
  protected editingReviewId = signal<string | null>(null);
  protected editRating = '';
  protected editComment = '';
  protected editFeedback = signal('');

  protected starIndexes(rating: number): number[] {
    const safeRating = Math.max(0, Math.min(5, Math.round(rating)));
    return Array.from({ length: safeRating }, (_, index) => index);
  }

  ngOnInit(): void {
    this.weatherId = this.route.snapshot.paramMap.get('id');
    if (!this.weatherId) return;

    this.loading.set(true);
    this.api.getWeatherRecord(this.weatherId).subscribe({
      next: (response) => {
        this.weather.set(response.weather);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(
          error instanceof HttpErrorResponse
            ? (error.error?.message ?? 'Unable to load this weather record.')
            : 'Unable to load this weather record.',
        );
        this.loading.set(false);
      },
    });
    this.api.getWeatherRecordReviews(this.weatherId).subscribe({
      next: (response) => this.reviews.set(response.weather_reviews),
      error: (error: unknown) => {
        this.feedback.set(
          error instanceof HttpErrorResponse
            ? (error.error?.message ?? 'Unable to load reviews.')
            : 'Unable to load reviews.',
        );
      },
    });
  }

  protected onRatingChange(event: Event): void {
    this.rating = (event.target as HTMLSelectElement).value;
  }

  protected onReviewInput(event: Event): void {
    this.reviewText = (event.target as HTMLTextAreaElement).value;
  }

  protected submitReview(event: Event): void {
    event.preventDefault();

    if (
      !this.weatherId ||
      !this.rating ||
      !this.reviewText.trim() ||
      this.reviewText.trim().length > 1000
    ) {
      this.feedback.set('Enter a rating and review to continue.');
      return;
    }

    this.api
      .createWeatherReview(this.weatherId, {
        rating: Number(this.rating),
        comment: this.reviewText.trim(),
      })
      .subscribe({
        next: (response) => {
          this.reviews.update((reviews) => [...reviews, response.weather_review]);
          this.rating = '';
          this.reviewText = '';
          this.feedback.set('Review submitted successfully.');
        },
        error: (error: unknown) => {
          this.feedback.set(
            error instanceof HttpErrorResponse
              ? (error.error?.message ?? 'Unable to submit the review.')
              : 'Unable to submit the review.',
          );
        },
      });
  }

  protected startEdit(review: WeatherReview): void {
    this.editingReviewId.set(review._id);
    this.editRating = String(review.rating);
    this.editComment = review.comment;
    this.editFeedback.set('');
  }

  protected cancelEdit(): void {
    this.editingReviewId.set(null);
    this.editRating = '';
    this.editComment = '';
    this.editFeedback.set('');
  }

  protected updateReview(event: Event): void {
    event.preventDefault();
    const reviewId = this.editingReviewId();

    if (
      !this.weatherId ||
      !reviewId ||
      !this.editRating ||
      !this.editComment.trim() ||
      this.editComment.trim().length > 1000
    ) {
      this.editFeedback.set('Enter a rating and review to continue.');
      return;
    }

    const request: UpdateWeatherReviewRequest = {
      rating: Number(this.editRating),
      comment: this.editComment.trim(),
    };
    this.updating.set(true);

    this.api.updateWeatherReview(this.weatherId, reviewId, request).subscribe({
      next: () => {
        this.reviews.update((reviews) =>
          reviews.map((review) => (review._id === reviewId ? { ...review, ...request } : review)),
        );
        this.updating.set(false);
        this.cancelEdit();
        this.feedback.set('Review updated successfully.');
      },
      error: (error: unknown) => {
        this.editFeedback.set(
          error instanceof HttpErrorResponse
            ? (error.error?.message ?? 'Unable to update the review.')
            : 'Unable to update the review.',
        );
        this.updating.set(false);
      },
    });
  }

  protected deleteReview(review: WeatherReview): void {
    if (!this.weatherId || !confirm('Are you sure you want to delete this review?')) {
      return;
    }

    this.deletingReviewId.set(review._id);
    this.api.deleteWeatherReview(this.weatherId, review._id).subscribe({
      next: () => {
        this.reviews.update((reviews) => reviews.filter((item) => item._id !== review._id));
        this.deletingReviewId.set(null);
        this.feedback.set('Review deleted successfully.');
      },
      error: (error: unknown) => {
        this.deletingReviewId.set(null);
        this.feedback.set(
          error instanceof HttpErrorResponse
            ? (error.error?.message ?? 'Unable to delete the review.')
            : 'Unable to delete the review.',
        );
      },
    });
  }
}
