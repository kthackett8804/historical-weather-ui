import { Injectable } from '@angular/core';

/** Contract for validation Result values. */
export interface ValidationResult {
  /** valid used by this API model; */
  valid: boolean;
  /** error used by this API model; */
  error?: string;
}

/** Angular class that implements validation Service behavior. */
@Injectable({ providedIn: 'root' })
export class ValidationService {
  /**
   * Runs validate email data or state.
   * @param email The email value.
   * @returns The result of the operation.
   */
  validateEmail(email: string): ValidationResult {
    /** Defines valid for application use. */
const valid = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email.trim());
    return { valid, error: valid ? undefined : 'Enter a valid email address.' };
  }

  /**
   * Runs is email valid data or state.
   * @param email The email value.
   * @returns The result of the operation.
   */
  isEmailValid(email: string): boolean {
    return this.validateEmail(email).valid;
  }

  /**
   * Runs validate username data or state.
   * @param username The username value.
   * @returns The result of the operation.
   */
  validateUsername(username: string): ValidationResult {
    /** Defines valid for application use. */
const valid = /^[A-Za-z0-9_-]{3,20}$/.test(username);
    return {
      valid,
      error: valid ? undefined : 'Username must be 3–20 characters using letters, numbers, hyphens, or underscores.',
    };
  }

  /**
   * Runs is username valid data or state.
   * @param username The username value.
   * @returns The result of the operation.
   */
  isUsernameValid(username: string): boolean {
    return this.validateUsername(username).valid;
  }

  /**
   * Runs validate password data or state.
   * @param password The password value.
   * @returns The result of the operation.
   */
  validatePassword(password: string): ValidationResult {
    /** Defines valid for application use. */
const valid =
      password.length >= 8 &&
      /[a-z]/.test(password) &&
      /[A-Z]/.test(password) &&
      /\d/.test(password) &&
      /[^A-Za-z0-9]/.test(password);
    return {
      valid,
      error: valid
        ? undefined
        : 'Password must be at least 8 characters and include uppercase, lowercase, number, and special characters.',
    };
  }

  /**
   * Runs is password valid data or state.
   * @param password The password value.
   * @returns The result of the operation.
   */
  isPasswordValid(password: string): boolean {
    return this.validatePassword(password).valid;
  }
}
