import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

/** Number of milliseconds before expiration when the warning is shown. */
const WARNING_WINDOW_MS = 5 * 60_000;

/** Angular class that implements token Expiration Service behavior. */
@Injectable({ providedIn: 'root' })
export class TokenExpirationService {
  /** expires At used by this component or service; */
  private expiresAt: number | null = null;

  /** warning Subject used by this component or service; */
  private warningSubject = new BehaviorSubject(false);
  /** expiration Warning$ used by this component or service; */
  readonly expirationWarning$ = this.warningSubject.asObservable();

  /**
   * Runs is token expired data or state.
   * @param token The token value.
   * @returns The result of the operation.
   */
  isTokenExpired(token?: string | null): boolean {
    /** Defines expiration for application use. */
const expiration = token ? this.getExpiration(token) : this.expiresAt;

    return expiration === null || expiration <= Date.now();
  }

  /**
   * Retrieves get time until expiration data or state.
   * @param token The token value.
   * @returns The result of the operation.
   */
  getTimeUntilExpiration(token?: string | null): number {
    /** Defines expiration for application use. */
const expiration = token ? this.getExpiration(token) : this.expiresAt;

    if (expiration === null) return 0;

    return Math.max(0, (expiration - Date.now()) / 60_000);
  }

  /**
   * Retrieves get minutes remaining data or state.
   * @returns The result of the operation.
   */
  getMinutesRemaining(): number {
    if (this.expiresAt === null) return 999;

    return Math.max(0, Math.ceil((this.expiresAt - Date.now()) / 60_000));
  }

  /**
   * Updates set token data or state.
   * @param token The token value.
   */
  setToken(token: string | null): void {
    this.expiresAt = token ? this.getExpiration(token) : null;

    /** Defines remaining for application use. */
const remaining = this.expiresAt ? this.expiresAt - Date.now() : 0;

    this.warningSubject.next(
      remaining > 0 && remaining <= WARNING_WINDOW_MS,
    );
  }

  /**
   * Runs dismiss warning data or state.
   */
  dismissWarning(): void {
    this.warningSubject.next(false);
  }

  /**
   * Retrieves get expiration data or state.
   * @param token The token value.
   * @returns The result of the operation.
   */
  private getExpiration(token: string): number | null {
    try {
      /** Encodes the JWT payload segment used for expiration parsing. */
      const payload = token.split('.')[1];
      if (!payload) return null;

      /** Decoded JWT payload containing an optional expiration timestamp. */
      const decoded = JSON.parse(atob(payload)) as { exp?: number };

      return typeof decoded.exp === 'number' ? decoded.exp * 1000 : null;
    } catch {
      return null;
    }
  }
}