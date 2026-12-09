import { Injectable } from '@angular/core';

/** Angular class that implements api Token Store behavior. */
@Injectable({ providedIn: 'root' })
export class ApiTokenStore {
  /** token used by this component or service; */
  private token: string | null = null;

    //add token  localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
  /**
   * Runs current token data or state.
   * @returns The result of the operation.
   */
  get currentToken(): string | null {
    return this.token;
  }

  /**
   * Updates set token data or state.
   * @param token The token value.
   */
  setToken(token: string): void {
    this.token = token;
  }

  /**
   * Deletes clear data or state.
   */
  clear(): void {
    this.token = null;
  }
}
