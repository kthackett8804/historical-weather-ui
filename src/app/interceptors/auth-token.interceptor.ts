import { Injectable, inject } from '@angular/core';
import {
  HttpInterceptor,
  HttpRequest,
  HttpHandler,
  HttpEvent,
} from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiTokenStore } from '../services/api-token.store';

/** Angular class that implements auth Token Interceptor behavior. */
@Injectable()
export class AuthTokenInterceptor implements HttpInterceptor {
  /** token Store used by this component or service; */
  private readonly tokenStore = inject(ApiTokenStore);

  //  const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
  /**
   * Runs intercept data or state.
   * @param req The req value.
   * @param next The next value.
   * @returns The result of the operation.
   */
  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    if (req.headers.has('Authorization')) {
      return next.handle(req);
    }

    /** Defines token for application use. */
const token = this.tokenStore.currentToken;
    return next.handle(
      token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req,
    );
  }

}
