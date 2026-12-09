import { Injectable, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService as Auth0Service } from '@auth0/auth0-angular';
import {
  BehaviorSubject,
  combineLatest,
  Observable,
  catchError,
  distinctUntilChanged,
  filter,
  finalize,
  map,
  switchMap,
  take,
  tap,
  throwError,
} from 'rxjs';

import {
  LoginRequest,
  LoginResponse,
  MessageResponse,
  RegisterRequest,
  RegisterResponse,
} from '../models';

import { ApiService } from './api.service';
import { ApiTokenStore } from './api-token.store';
import { TokenExpirationService } from './token-expiration.service';

/** Contract for app User values. */
export interface AppUser {
  /** sub used by this API model; */
  sub: string;
  /** user id used by this API model; */
  user_id: string;
  /** username used by this API model; */
  username: string;
  /** email used by this API model; */
  email?: string;
  /** role used by this API model; */
  role: 'user' | 'admin';
}

/** Angular class that implements api Auth Service behavior. */
@Injectable({ providedIn: 'root' })
export class ApiAuthService {
  /** api used by this component or service; */
  private readonly api = inject(ApiService);
  /** auth0 used by this component or service; */
  private readonly auth0 = inject(Auth0Service);
  /** token Store used by this component or service; */
  private readonly tokenStore = inject(ApiTokenStore);
  /** expiration used by this component or service; */
  private readonly expiration = inject(TokenExpirationService);

  /** session used by this component or service; */
  private session = new BehaviorSubject<LoginResponse | null>(null);
  /** loading used by this component or service; */
  private loading = new BehaviorSubject(false);
  /** error used by this component or service; */
  private error = new BehaviorSubject<string | null>(null);

  /** session$ used by this component or service; */
  readonly session$ = this.session.asObservable();

  /** is Loading$ used by this component or service; */
  readonly isLoading$ = combineLatest([
    this.auth0.isLoading$,
    this.loading.asObservable(),
  ]).pipe(map(([auth0Loading, apiLoading]) => auth0Loading || apiLoading));

  /** loading$ used by this component or service; */
  readonly loading$ = this.isLoading$;

  /** is Authenticated$ used by this component or service; */
  readonly isAuthenticated$ = this.session$.pipe(
    map((session) => session !== null),
    distinctUntilChanged(),
  );

  /** is Admin$ used by this component or service; */
  readonly isAdmin$ = this.session$.pipe(
    map((session) => session?.role === 'admin'),
    distinctUntilChanged(),
  );

  /** user$ used by this component or service; */
  readonly user$ = this.session$.pipe(
    map((session) => {
      if (!session) return null;

      return {
        sub: session.user_id,
        user_id: session.user_id,
        username: session.username,
        email: session.email,
        role: session.role,
      };
    }),
  );

  /** error$ used by this component or service; */
  readonly error$ = this.error.asObservable();

  /**
   * Runs is authenticated data or state.
   * @returns The result of the operation.
   */
  get isAuthenticated(): boolean {
    return this.session.value !== null;
  }

  /**
   * Runs is admin data or state.
   * @returns The result of the operation.
   */
  get isAdmin(): boolean {
    return this.session.value?.role === 'admin';
  }

  /**
   * Runs user data or state.
   * @returns The result of the operation.
   */
  get user(): AppUser | null {
    /** Defines session for application use. */
const session = this.session.value;

    if (!session) return null;

    return {
      sub: session.user_id,
      user_id: session.user_id,
      username: session.username,
      email: session.email,
      role: session.role,
    };
  }

  /**
   * Runs current session data or state.
   * @returns The result of the operation.
   */
  get currentSession(): LoginResponse | null {
    return this.session.value;
  }

  /**
   * Runs has role data or state.
   * @param role The role value.
   * @returns The result of the operation.
   */
  hasRole(role: 'user' | 'admin'): boolean {
    return this.session.value?.role === role;
  }

  /**
   * Initializes the component or service.
   */
  constructor() {
    combineLatest([
      this.auth0.isAuthenticated$,
      this.auth0.idTokenClaims$,
    ])
      .pipe(
        filter(([authenticated, claims]) => authenticated && !!claims?.__raw),
        take(1),
        switchMap(([, claims]) => this.loginWithAuth0(claims!.__raw)),
        catchError(() => throwError(() => new Error('Auth0 login failed'))),
      )
      .subscribe({
        error: () => this.error.next('Auth0 login failed'),
      });
  }

  /**
   * Creates register data or state.
   * @param request The request payload.
   * @returns The result of the operation.
   */
  register(request: RegisterRequest): Observable<RegisterResponse> {
    return this.track(this.api.register(request));
  }

  /**
   * Handles login data or state.
   * @param request The request payload.
   * @returns The result of the operation.
   */
  login(request: LoginRequest): Observable<LoginResponse> {
    return this.track(
      this.api.login(request).pipe(
        tap((session) => this.setSession(session)),
      ),
    );
  }

  /**
   * Handles login with auth0 data or state.
   * @param token The token value.
   * @returns The result of the operation.
   */
  loginWithAuth0(token: string): Observable<LoginResponse> {
    return this.track(
      this.api.loginWithAuth0(token).pipe(
        tap((session) => this.setSession(session)),
      ),
    );
  }

/**
 * Handles start auth0 login data or state.
 */
startAuth0Login(): void {
  console.log('Starting Auth0 login');
  this.error.next(null);

  this.auth0.loginWithRedirect({
    authorizationParams: {
      prompt: 'login',
    },
  }).subscribe({
    error: (error) => {
      console.error('Auth0 redirect error:', error);
    },
  });
}

  /**
   * Handles logout data or state.
   * @returns The result of the operation.
   */
  logout(): Observable<MessageResponse> {
    return this.track(
      this.api.logout().pipe(
        finalize(() => {
          this.clearSession();

          this.auth0.isAuthenticated$.pipe(take(1)).subscribe((authenticated) => {
            if (authenticated) {
              this.auth0.logout({
                logoutParams: { returnTo: window.location.origin },
              });
            }
          });
        }),
      ),
    );
  }

  /**
   * Handles renew auth0 session data or state.
   * @returns The result of the operation.
   */
  renewAuth0Session(): Observable<LoginResponse> {
    return this.auth0.idTokenClaims$.pipe(
      take(1),
      switchMap((claims) => {
        if (!claims?.__raw) {
          return throwError(() => new Error('No Auth0 token available'));
        }

        return this.loginWithAuth0(claims.__raw);
      }),
    );
  }

  /**
   * Deletes clear session data or state.
   */
  clearSession(): void {
    this.session.next(null);
    this.tokenStore.clear();
    this.expiration.setToken(null);
  }

  /**
   * Updates set session data or state.
   * @param session The session value.
   */
  private setSession(session: LoginResponse): void {
    this.session.next(session);
    this.tokenStore.setToken(session.token);
    this.expiration.setToken(session.token);
  }

  /**
   * Runs track data or state.
   * @param request The request payload.
   * @returns The result of the operation.
   */
  private track<T>(request: Observable<T>): Observable<T> {
    this.loading.next(true);
    this.error.next(null);

    return request.pipe(
      catchError((error: unknown) => {
              /** Defines message for application use. */
  const message =
          error instanceof HttpErrorResponse
            ? error.error?.message
            : undefined;

        this.error.next(message ?? 'The authentication request failed.');

        return throwError(() => error);
      }),
      finalize(() => this.loading.next(false)),
    );
  }
}