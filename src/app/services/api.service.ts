import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AirQualityRankingParams,
  AirQualityRankingResponse,
  AirQualityReadingResponse,
  AirQualityReadingsResponse,
  Auth0LoginRequest,
  AstronomicalEventResponse,
  AstronomicalEventsResponse,
  ComparisonAreaResponse,
  ComparisonAreasResponse,
  CountryComparisonResponse,
  CountrySummary,
  CreateAirQualityReadingRequest,
  CreateAstronomicalEventRequest,
  CreateComparisonAreaRequest,
  CreateFavouriteRequest,
  CreateWeatherReviewRequest,
  DaylightAnomaliesParams,
  DaylightAnomaliesResponse,
  DaylightHoursParams,
  DaylightHoursResponse,
  ExtremeWeatherParams,
  ExtremeWeatherResponse,
  FavouriteResponse,
  FavouritesResponse,
  FavouritesWeatherResponse,
  GetWeatherRecordsParams,
  GetWeatherReviewsParams,
  LoginRequest,
  LoginResponse,
  MessageResponse,
  MonthlyWeatherTrendResponse,
  MoonPhaseDistributionResponse,
  NearbyWeatherParams,
  NearbyWeatherResponse,
  PollutantAveragesResponse,
  RegisterRequest,
  RegisterResponse,
  ReviewStatsResponse,
  SearchWeatherParams,
  UpdateAirQualityReadingRequest,
  UpdateAstronomicalEventRequest,
  UpdateComparisonAreaRequest,
  UpdateFavouriteRequest,
  UpdateUserRequest,
  UpdateUserRoleRequest,
  UpdateWeatherReviewRequest,
  UserResponse,
  UsersResponse,
  WeatherRecord,
  WeatherRecordsResponse,
  WeatherResponse,
  WeatherReviewResponse,
  WeatherReviewsResponse,
} from '../models';

/** Base path for Historical Weather API v1 endpoints. */
const API_BASE_URL = '/api/v1.0';

/** Contract for weather Records Request Options values. */
export interface WeatherRecordsRequestOptions {
  /** params used by this API model; */
  params?: Record<string, string | number | boolean | null | undefined>;
  /** headers used by this API model; */
  headers?: Record<string, string>;
}

/** Angular class that implements api Service behavior. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  /** http used by this component or service; */
  private readonly http = inject(HttpClient);

  /**
   * Creates register data or state.
   * @param request The request payload.
   * @returns The result of the operation.
   */
  register(request: RegisterRequest): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>(`${API_BASE_URL}/registration`, request);
  }

  /**
   * Handles login data or state.
   * @param request The request payload.
   * @returns The result of the operation.
   */
  login(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${API_BASE_URL}/login`, request);
  }

  /**
   * Handles login with auth0 data or state.
   * @param idToken The id token value.
   * @returns The result of the operation.
   */
  loginWithAuth0(idToken: string): Observable<LoginResponse> {
    /** Defines request for application use. */
const request: Auth0LoginRequest = { id_token: idToken };
    return this.http.post<LoginResponse>(`${API_BASE_URL}/auth0-login`, request);
  }

  /**
   * Handles logout data or state.
   * @returns The result of the operation.
   */
  logout(): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${API_BASE_URL}/logout`, {});
  }

  /**
   * Retrieves get users data or state.
   * @returns The result of the operation.
   */
  getUsers(): Observable<UsersResponse> {
    return this.http.get<UsersResponse>(`${API_BASE_URL}/admin/users`);
  }

  /**
   * Deletes delete user data or state.
   * @param userId The user identifier.
   * @returns The result of the operation.
   */
  deleteUser(userId: string): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(`${API_BASE_URL}/admin/users/${this.segment(userId)}`);
  }

  /**
   * Updates update user role data or state.
   * @param userId The user identifier.
   * @param request The request payload.
   * @returns The result of the operation.
   */
  updateUserRole(userId: string, request: UpdateUserRoleRequest): Observable<MessageResponse> {
    return this.http.patch<MessageResponse>(
      `${API_BASE_URL}/admin/users/${this.segment(userId)}`,
      request,
    );
  }

  /**
   * Retrieves get user data or state.
   * @param userId The user identifier.
   * @returns The result of the operation.
   */
  getUser(userId: string): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${API_BASE_URL}/users/${this.segment(userId)}`);
  }

  /**
   * Updates update user data or state.
   * @param userId The user identifier.
   * @param request The request payload.
   * @returns The result of the operation.
   */
  updateUser(userId: string, request: UpdateUserRequest): Observable<MessageResponse> {
    return this.http.patch<MessageResponse>(
      `${API_BASE_URL}/users/${this.segment(userId)}`,
      request,
    );
  }

   /**
    * Creates create favourite data or state.
    * @param userId The user identifier.
    * @param request The request payload.
    * @returns The result of the operation.
    */
   createFavourite(userId: string, request: CreateFavouriteRequest): Observable<FavouriteResponse> {
    return this.http.post<FavouriteResponse>(`${this.userPath(userId)}/favourites`, request);
  }

   /**
    * Retrieves get favourites data or state.
    * @param userId The user identifier.
    * @returns The result of the operation.
    */
   getFavourites(userId: string): Observable<FavouritesResponse> {
    return this.http.get<FavouritesResponse>(`${this.userPath(userId)}/favourites`);
  }

    /**
     * Retrieves get favourite data or state.
     * @param userId The user identifier.
     * @param favouriteId The favourite identifier.
     * @returns The result of the operation.
     */
    getFavourite(userId: string, favouriteId: string): Observable<FavouriteResponse> {
    return this.http.get<FavouriteResponse>(
      `${this.userPath(userId)}/favourites/${this.segment(favouriteId)}`,
    );
  }

  /**
   * Updates update favourite data or state.
   * @param userId The user identifier.
   * @param favouriteId The favourite identifier.
   * @param request The request payload.
   * @returns The result of the operation.
   */
  updateFavourite(
    userId: string,
    favouriteId: string,
    request: UpdateFavouriteRequest,
  ): Observable<MessageResponse> {
    return this.http.patch<MessageResponse>(
      `${this.userPath(userId)}/favourites/${this.segment(favouriteId)}`,
      request,
    );
  }

  /**
   * Deletes delete favourite data or state.
   * @param userId The user identifier.
   * @param favouriteId The favourite identifier.
   * @returns The result of the operation.
   */
  deleteFavourite(userId: string, favouriteId: string): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(
      `${this.userPath(userId)}/favourites/${this.segment(favouriteId)}`,
    );
  }

   /**
    * Creates create comparison area data or state.
    * @param userId The user identifier.
    * @param request The request payload.
    * @returns The result of the operation.
    */
   createComparisonArea(
    userId: string,
    request: CreateComparisonAreaRequest,
  ): Observable<ComparisonAreaResponse> {
    return this.http.post<ComparisonAreaResponse>(
      `${this.userPath(userId)}/comparison-areas`,
      request,
    );
  }

  /**
   * Retrieves get comparison areas data or state.
   * @param userId The user identifier.
   * @returns The result of the operation.
   */
  getComparisonAreas(userId: string): Observable<ComparisonAreasResponse> {
    return this.http.get<ComparisonAreasResponse>(`${this.userPath(userId)}/comparison-areas`);
  }

  /**
   * Retrieves get comparison area data or state.
   * @param userId The user identifier.
   * @param locationId The comparison-area identifier.
   * @returns The result of the operation.
   */
  getComparisonArea(userId: string, locationId: string): Observable<ComparisonAreaResponse> {
    return this.http.get<ComparisonAreaResponse>(
      `${this.userPath(userId)}/comparison-areas/${this.segment(locationId)}`,
    );
  }

  /**
   * Updates update comparison area data or state.
   * @param userId The user identifier.
   * @param locationId The comparison-area identifier.
   * @param request The request payload.
   * @returns The result of the operation.
   */
  updateComparisonArea(
    userId: string,
    locationId: string,
    request: UpdateComparisonAreaRequest,
  ): Observable<MessageResponse> {
    return this.http.patch<MessageResponse>(
      `${this.userPath(userId)}/comparison-areas/${this.segment(locationId)}`,
      request,
    );
  }

  /**
   * Deletes delete comparison area data or state.
   * @param userId The user identifier.
   * @param locationId The comparison-area identifier.
   * @returns The result of the operation.
   */
  deleteComparisonArea(userId: string, locationId: string): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(
      `${this.userPath(userId)}/comparison-areas/${this.segment(locationId)}`,
    );
  }

  /**
   * Retrieves get weather records data or state.
   * @param params The params value.
   * @param options The options value.
   * @returns The result of the operation.
   */
  getWeatherRecords(
    params: GetWeatherRecordsParams = {},
    options: WeatherRecordsRequestOptions = {},
  ): Observable<WeatherRecordsResponse> {
    return this.http.get<WeatherRecordsResponse>(`${API_BASE_URL}/global-weather-data`, {
      params: this.toHttpParams({ ...params, ...options.params }),
      headers: options.headers,
    });
  }

  /**
   * Retrieves search weather records data or state.
   * @param params The params value.
   * @returns The result of the operation.
   */
  searchWeatherRecords(params: SearchWeatherParams = {}): Observable<WeatherRecordsResponse> {
    return this.http.get<WeatherRecordsResponse>(`${API_BASE_URL}/global-weather-data/search`, {
      params: this.toHttpParams(params),
    });
  }

  /**
   * Retrieves get nearby weather data or state.
   * @param params The params value.
   * @returns The result of the operation.
   */
  getNearbyWeather(params: NearbyWeatherParams): Observable<NearbyWeatherResponse> {
    return this.http.get<NearbyWeatherResponse>(
      `${API_BASE_URL}/global-weather-data/nearby-locations`,
      { params: this.toHttpParams(params) },
    );
  }

  /**
   * Retrieves get weather record data or state.
   * @param weatherId The weather-record identifier.
   * @returns The result of the operation.
   */
  getWeatherRecord(weatherId: string): Observable<WeatherResponse> {
    return this.http.get<WeatherResponse>(
      `${API_BASE_URL}/global-weather-data/${this.segment(weatherId)}`,
    );
  }

  /**
   * Retrieves get country summary data or state.
   * @param country The country name.
   * @returns The result of the operation.
   */
  getCountrySummary(country: string): Observable<CountrySummary[]> {
    return this.http.get<CountrySummary[]>(`${API_BASE_URL}/global-weather-data/country-summary`, {
      params: this.toHttpParams({ country }),
    });
  }

  /**
   * Retrieves compare countries data or state.
   * @returns The result of the operation.
   */
  compareCountries(): Observable<CountryComparisonResponse> {
    return this.http.get<CountryComparisonResponse>(`${API_BASE_URL}/global-weather-data/compare`);
  }

  /**
   * Retrieves get monthly trend data or state.
   * @param country The country name.
   * @returns The result of the operation.
   */
  getMonthlyTrend(country: string): Observable<MonthlyWeatherTrendResponse> {
    return this.http.get<MonthlyWeatherTrendResponse>(
      `${API_BASE_URL}/global-weather-data/monthly-trend`,
      { params: this.toHttpParams({ country }) },
    );
  }

  /**
   * Retrieves get extreme weather data or state.
   * @param params The params value.
   * @returns The result of the operation.
   */
  getExtremeWeather(params: ExtremeWeatherParams = {}): Observable<ExtremeWeatherResponse> {
    return this.http.get<ExtremeWeatherResponse>(
      `${API_BASE_URL}/global-weather-data/extreme-weather`,
      { params: this.toHttpParams(params) },
    );
  }

  /**
   * Retrieves get air quality ranking data or state.
   * @param params The params value.
   * @returns The result of the operation.
   */
  getAirQualityRanking(
    params: AirQualityRankingParams = {},
  ): Observable<AirQualityRankingResponse> {
    return this.http.get<AirQualityRankingResponse>(
      `${API_BASE_URL}/global-weather-data/air-quality-ranking`,
      { params: this.toHttpParams(params) },
    );
  }

  /**
   * Retrieves get pollutant averages data or state.
   * @param country The country name.
   * @returns The result of the operation.
   */
  getPollutantAverages(country: string): Observable<PollutantAveragesResponse> {
    return this.http.get<PollutantAveragesResponse>(
      `${API_BASE_URL}/global-weather-data/pollutant-averages`,
      { params: this.toHttpParams({ country }) },
    );
  }

  /**
   * Retrieves get review stats data or state.
   * @param minReviews The min reviews value.
   * @returns The result of the operation.
   */
  getReviewStats(minReviews?: number): Observable<ReviewStatsResponse> {
    return this.http.get<ReviewStatsResponse>(
      `${API_BASE_URL}/global-weather-data/review-stats`,
      { params: this.toHttpParams({ min_reviews: minReviews }) },
    );
  }

  /**
   * Retrieves get moon phase distribution data or state.
   * @param country The country name.
   * @returns The result of the operation.
   */
  getMoonPhaseDistribution(country: string): Observable<MoonPhaseDistributionResponse> {
    return this.http.get<MoonPhaseDistributionResponse>(
      `${API_BASE_URL}/global-weather-data/moon-phase-distribution`,
      { params: this.toHttpParams({ country }) },
    );
  }

  /**
   * Retrieves get daylight hours data or state.
   * @param params The params value.
   * @returns The result of the operation.
   */
  getDaylightHours(params: DaylightHoursParams = {}): Observable<DaylightHoursResponse> {
    return this.http.get<DaylightHoursResponse>(
      `${API_BASE_URL}/global-weather-data/daylight-hours`,
      { params: this.toHttpParams(params) },
    );
  }

  /**
   * Retrieves get daylight anomalies data or state.
   * @param params The params value.
   * @returns The result of the operation.
   */
  getDaylightAnomalies(
    params: DaylightAnomaliesParams = {},
  ): Observable<DaylightAnomaliesResponse> {
    return this.http.get<DaylightAnomaliesResponse>(
      `${API_BASE_URL}/global-weather-data/daylight-hours/anomalies`,
      { params: this.toHttpParams(params) },
    );
  }

  /**
   * Retrieves get favourites weather data or state.
   * @returns The result of the operation.
   */
  getFavouritesWeather(): Observable<FavouritesWeatherResponse> {
    return this.http.get<FavouritesWeatherResponse>(
      `${API_BASE_URL}/global-weather-data/favourites-weather`,
    );
  }

  /**
   * Retrieves get weather reviews data or state.
   * @param params The params value.
   * @returns The result of the operation.
   */
  getWeatherReviews(params: GetWeatherReviewsParams = {}): Observable<WeatherReviewsResponse> {
    return this.http.get<WeatherReviewsResponse>(
      `${API_BASE_URL}/global-weather-data/weather-reviews`,
      { params: this.toHttpParams(params) },
    );
  }

  /**
   * Retrieves get weather record reviews data or state.
   * @param weatherId The weather-record identifier.
   * @returns The result of the operation.
   */
  getWeatherRecordReviews(weatherId: string): Observable<WeatherReviewsResponse> {
    return this.http.get<WeatherReviewsResponse>(
      `${API_BASE_URL}/global-weather-data/${this.segment(weatherId)}/weather-reviews`,
    );
  }

  /**
   * Creates create weather review data or state.
   * @param weatherId The weather-record identifier.
   * @param request The request payload.
   * @returns The result of the operation.
   */
  createWeatherReview(
    weatherId: string,
    request: CreateWeatherReviewRequest,
  ): Observable<WeatherReviewResponse> {
    return this.http.post<WeatherReviewResponse>(
      `${API_BASE_URL}/global-weather-data/${this.segment(weatherId)}/weather-reviews`,
      request,
    );
  }

  /**
   * Updates update weather review data or state.
   * @param weatherId The weather-record identifier.
   * @param reviewId The weather-review identifier.
   * @param request The request payload.
   * @returns The result of the operation.
   */
  updateWeatherReview(
    weatherId: string,
    reviewId: string,
    request: UpdateWeatherReviewRequest,
  ): Observable<MessageResponse> {
    return this.http.patch<MessageResponse>(
      `${API_BASE_URL}/global-weather-data/${this.segment(weatherId)}/weather-reviews/${this.segment(reviewId)}`,
      request,
    );
  }

  /**
   * Deletes delete weather review data or state.
   * @param weatherId The weather-record identifier.
   * @param reviewId The weather-review identifier.
   * @returns The result of the operation.
   */
  deleteWeatherReview(weatherId: string, reviewId: string): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(
      `${API_BASE_URL}/global-weather-data/${this.segment(weatherId)}/weather-reviews/${this.segment(reviewId)}`,
    );
  }

  /**
   * Retrieves get air quality readings data or state.
   * @param weatherId The weather-record identifier.
   * @returns The result of the operation.
   */
  getAirQualityReadings(weatherId: string): Observable<AirQualityReadingsResponse> {
    return this.http.get<AirQualityReadingsResponse>(
      `${this.weatherPath(weatherId)}/air-quality-readings`,
    );
  }

  /**
   * Retrieves get air quality reading data or state.
   * @param weatherId The weather-record identifier.
   * @param readingId The air-quality reading identifier.
   * @returns The result of the operation.
   */
  getAirQualityReading(weatherId: string, readingId: string): Observable<AirQualityReadingResponse> {
    return this.http.get<AirQualityReadingResponse>(
      `${this.weatherPath(weatherId)}/air-quality-readings/${this.segment(readingId)}`,
    );
  }

  /**
   * Creates create air quality reading data or state.
   * @param weatherId The weather-record identifier.
   * @param request The request payload.
   * @returns The result of the operation.
   */
  createAirQualityReading(
    weatherId: string,
    request: CreateAirQualityReadingRequest,
  ): Observable<AirQualityReadingResponse> {
    return this.http.post<AirQualityReadingResponse>(
      `${this.weatherPath(weatherId)}/air-quality-readings`,
      request,
    );
  }

  /**
   * Updates update air quality reading data or state.
   * @param weatherId The weather-record identifier.
   * @param readingId The air-quality reading identifier.
   * @param request The request payload.
   * @returns The result of the operation.
   */
  updateAirQualityReading(
    weatherId: string,
    readingId: string,
    request: UpdateAirQualityReadingRequest,
  ): Observable<MessageResponse> {
    return this.http.patch<MessageResponse>(
      `${this.weatherPath(weatherId)}/air-quality-readings/${this.segment(readingId)}`,
      request,
    );
  }

  /**
   * Deletes delete air quality reading data or state.
   * @param weatherId The weather-record identifier.
   * @param readingId The air-quality reading identifier.
   * @returns The result of the operation.
   */
  deleteAirQualityReading(weatherId: string, readingId: string): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(
      `${this.weatherPath(weatherId)}/air-quality-readings/${this.segment(readingId)}`,
    );
  }

  /**
   * Retrieves get astronomical events data or state.
   * @param weatherId The weather-record identifier.
   * @returns The result of the operation.
   */
  getAstronomicalEvents(weatherId: string): Observable<AstronomicalEventsResponse> {
    return this.http.get<AstronomicalEventsResponse>(
      `${this.weatherPath(weatherId)}/astronomical-events`,
    );
  }

  /**
   * Retrieves get astronomical event data or state.
   * @param weatherId The weather-record identifier.
   * @param eventId The astronomical-event identifier.
   * @returns The result of the operation.
   */
  getAstronomicalEvent(weatherId: string, eventId: string): Observable<AstronomicalEventResponse> {
    return this.http.get<AstronomicalEventResponse>(
      `${this.weatherPath(weatherId)}/astronomical-events/${this.segment(eventId)}`,
    );
  }

  /**
   * Creates create astronomical event data or state.
   * @param weatherId The weather-record identifier.
   * @param request The request payload.
   * @returns The result of the operation.
   */
  createAstronomicalEvent(
    weatherId: string,
    request: CreateAstronomicalEventRequest,
  ): Observable<AstronomicalEventResponse> {
    return this.http.post<AstronomicalEventResponse>(
      `${this.weatherPath(weatherId)}/astronomical-events`,
      request,
    );
  }

  /**
   * Updates update astronomical event data or state.
   * @param weatherId The weather-record identifier.
   * @param eventId The astronomical-event identifier.
   * @param request The request payload.
   * @returns The result of the operation.
   */
  updateAstronomicalEvent(
    weatherId: string,
    eventId: string,
    request: UpdateAstronomicalEventRequest,
  ): Observable<MessageResponse> {
    return this.http.patch<MessageResponse>(
      `${this.weatherPath(weatherId)}/astronomical-events/${this.segment(eventId)}`,
      request,
    );
  }

  /**
   * Deletes delete astronomical event data or state.
   * @param weatherId The weather-record identifier.
   * @param eventId The astronomical-event identifier.
   * @returns The result of the operation.
   */
  deleteAstronomicalEvent(weatherId: string, eventId: string): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(
      `${this.weatherPath(weatherId)}/astronomical-events/${this.segment(eventId)}`,
    );
  }

  /**
   * Runs user path data or state.
   * @param userId The user identifier.
   * @returns The result of the operation.
   */
  private userPath(userId: string): string {
    return `${API_BASE_URL}/users/${this.segment(userId)}`;
  }

  /**
   * Runs weather path data or state.
   * @param weatherId The weather-record identifier.
   * @returns The result of the operation.
   */
  private weatherPath(weatherId: string): string {
    return `${API_BASE_URL}/global-weather-data/${this.segment(weatherId)}`;
  }

  /**
   * Runs segment data or state.
   * @param value The value value.
   * @returns The result of the operation.
   */
  private segment(value: string): string {
    return encodeURIComponent(value);
  }

  /**
   * Runs to http params data or state.
   * @param values The values value.
   * @returns The result of the operation.
   */
  private toHttpParams(values: object): HttpParams {
        /** Defines params for application use. */
let params = new HttpParams();
    for (const [key, value] of Object.entries(values)) {
      if (value !== undefined && value !== null) {
        params = params.set(key, String(value));
      }
    }
    return params;
  }
}
