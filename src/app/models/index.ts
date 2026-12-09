// Shared API models for the Global Weather API.

// Common Models

/** Standard API error body. */
export interface ApiError {
  /** message used by this API model; */
  message: string;
}

/** Message-only API response. */
export interface MessageResponse extends ApiError {}

/** Shared pagination metadata returned by paginated endpoints. */
export interface Pagination {
  /** page used by this API model; */
  page: number;
  /** per page used by this API model; */
  per_page: number;
  /** total pages used by this API model; */
  total_pages: number;
  /** total count used by this API model; */
  total_count: number;
}

/** Supported sort directions. */
export type SortOrder = 'asc' | 'desc';

/** Geographic location in GeoJSON Point format; coordinates are [longitude, latitude]. */
export interface GeoJsonPoint {
  /** type used by this API model; */
  type: 'Point';
  /** coordinates used by this API model; */
  coordinates: [number, number];
}

// Authentication Models

/** Request body for registering a user. */
export interface RegisterRequest {
  /** username used by this API model; */
  username: string;
  /** email used by this API model; */
  email: string;
  /** password used by this API model; */
  password: string;
}

/** Response returned after successful registration. */
export interface RegisterResponse {
  /** message used by this API model; */
  message: string;
  /** user id used by this API model; */
  user_id: string;
  /** role used by this API model; */
  role: UserRole;
}

/** Request body for logging in. */
export interface LoginRequest {
  /** username used by this API model; */
  username: string;
  /** password used by this API model; */
  password: string;
}

/** Request body for exchanging a verified Auth0 ID token for an API JWT. */
export interface Auth0LoginRequest {
  /** id token used by this API model; */
  id_token: string;
}

/** Response returned after successful login. */
export interface LoginResponse {
  /** token used by this API model; */
  token: string;
  /** username used by this API model; */
  username: string;
  /** user id used by this API model; */
  user_id: string;
  /** role used by this API model; */
  role: UserRole;
  /** email used by this API model; */
  email?: string;
}

/** Roles supported by the API. */
export type UserRole = 'user' | 'admin';

// User Models

/** A saved user location, either a favourite or comparison area. */
export interface SavedLocation {
  /** id used by this API model; */
  _id: string;
  /** country used by this API model; */
  country: string;
  /** location name used by this API model; */
  location_name: string;
}

/** A user's favourite location. */
export interface FavouriteLocation extends SavedLocation {
  /** preferred used by this API model; */
  preferred: boolean;
}

/** A user's saved comparison area. */
export interface ComparisonArea extends SavedLocation {
  /** label used by this API model; */
  label: string;
}

/** User representation returned by user endpoints. */
export interface User {
  /** id used by this API model; */
  _id: string;
  /** username used by this API model; */
  username: string;
  /** email used by this API model; */
  email: string;
  /** role used by this API model; */
  role: UserRole;
  /** favourites used by this API model; */
  favourites?: FavouriteLocation[];
  /** comparison areas used by this API model; */
  comparison_areas?: ComparisonArea[];
}

/** Response returned when retrieving one user. */
export interface UserResponse {
  /** user used by this API model; */
  user: User;
}

/** Response returned when retrieving all users as an administrator. */
export interface UsersResponse {
  /** users used by this API model; */
  users: User[];
}

/** Request body for updating a user's profile. */
export interface UpdateUserRequest {
  /** username used by this API model; */
  username?: string;
  /** email used by this API model; */
  email?: string;
  /** password used by this API model; */
  password?: string;
}

/** Request body for changing a user's role. */
export interface UpdateUserRoleRequest {
  /** role used by this API model; */
  role: UserRole;
}

/** Request body for adding a favourite location. */
export interface CreateFavouriteRequest {
  /** country used by this API model; */
  country: string;
  /** location name used by this API model; */
  location_name: string;
  /** preferred used by this API model; */
  preferred: boolean;
}

/** Request body for partially updating a favourite location. */
export interface UpdateFavouriteRequest {
  /** country used by this API model; */
  country?: string;
  /** location name used by this API model; */
  location_name?: string;
  /** preferred used by this API model; */
  preferred?: boolean;
}

/** Response containing one favourite location. */
export interface FavouriteResponse {
  /** location used by this API model; */
  location: FavouriteLocation;
}

/** Response containing a user's favourite locations. */
export interface FavouritesResponse {
  /** favourites used by this API model; */
  favourites: FavouriteLocation[];
}

/** Request body for adding a comparison area. */
export interface CreateComparisonAreaRequest {
  /** country used by this API model; */
  country: string;
  /** location name used by this API model; */
  location_name: string;
  /** label used by this API model; */
  label: string;
}

/** Request body for partially updating a comparison area. */
export interface UpdateComparisonAreaRequest {
  /** country used by this API model; */
  country?: string;
  /** location name used by this API model; */
  location_name?: string;
  /** label used by this API model; */
  label?: string;
}

/** Response containing a saved comparison area. */
export interface ComparisonAreaResponse {
  /** location used by this API model; */
  location: ComparisonArea;
}

/** Response containing a user's comparison areas. */
export interface ComparisonAreasResponse {
  /** comparison areas used by this API model; */
  comparison_areas: ComparisonArea[];
}

// Weather Models

/** Reading associated with a weather record. */
export interface AirQualityReading {
  /** id used by this API model; */
  _id: string;
  /** type used by this API model; */
  type: 'pollutant' | 'index';
  /** name used by this API model; */
  name: string;
  /** value used by this API model; */
  value: number;
}

/** Astronomical event associated with a weather record. */
export interface AstronomicalEvent {
  /** id used by this API model; */
  _id: string;
  /** event used by this API model; */
  event: string;
  /** time used by this API model; */
  time: string | null;
  /** occurs used by this API model; */
  occurs: boolean | null;
}

/** Review associated with a weather record. */
export interface WeatherReview {
  /** id used by this API model; */
  _id: string;
  /** username used by this API model; */
  username: string;
  /** comment used by this API model; */
  comment: string;
  /** rating used by this API model; */
  rating: number;
  /** favourite location used by this API model; */
  favourite_location: boolean;
}

/** Full weather record returned by list and detail endpoints. */
export interface WeatherRecord {
  /** id used by this API model; */
  _id: string;
  /** country used by this API model; */
  country: string;
  /** location name used by this API model; */
  location_name: string;
  /** latitude used by this API model; */
  latitude: number;
  /** longitude used by this API model; */
  longitude: number;
  /** timezone used by this API model; */
  timezone: string;
  /** The API examples return an ISO 8601 timestamp for this field. */
  last_updated_epoch: string;
  /** last updated used by this API model; */
  last_updated: string;
  /** temperature celsius used by this API model; */
  temperature_celsius: number;
  /** temperature fahrenheit used by this API model; */
  temperature_fahrenheit: number;
  /** condition text used by this API model; */
  condition_text: string;
  /** wind mph used by this API model; */
  wind_mph: number;
  /** wind kph used by this API model; */
  wind_kph: number;
  /** wind degree used by this API model; */
  wind_degree: number;
  /** wind direction used by this API model; */
  wind_direction: string;
  /** pressure mb used by this API model; */
  pressure_mb: number;
  /** pressure in used by this API model; */
  pressure_in: number;
  /** precip mm used by this API model; */
  precip_mm: number;
  /** precip in used by this API model; */
  precip_in: number;
  /** humidity used by this API model; */
  humidity: number;
  /** cloud used by this API model; */
  cloud: number;
  /** feels like celsius used by this API model; */
  feels_like_celsius: number;
  /** feels like fahrenheit used by this API model; */
  feels_like_fahrenheit: number;
  /** visibility km used by this API model; */
  visibility_km: number;
  /** visibility miles used by this API model; */
  visibility_miles: number;
  /** uv index used by this API model; */
  uv_index: number;
  /** gust mph used by this API model; */
  gust_mph: number;
  /** gust kph used by this API model; */
  gust_kph: number;
  /** moon phase used by this API model; */
  moon_phase: string;
  /** moon illumination used by this API model; */
  moon_illumination: number;
  /** location used by this API model; */
  location: GeoJsonPoint;
  /** distance km used by this API model; */
  distance_km?: number;
  /** air quality readings used by this API model; */
  air_quality_readings?: AirQualityReading[];
  /** astronomical events used by this API model; */
  astronomical_events?: AstronomicalEvent[];
  /** weather reviews used by this API model; */
  weather_reviews?: WeatherReview[];
}

/** Query parameters for listing weather records. */
export interface GetWeatherRecordsParams {
  /** page used by this API model; */
  page?: number;
  /** per page used by this API model; */
  per_page?: number;
  /** country used by this API model; */
  country?: string;
  /** location name used by this API model; */
  location_name?: string;
  /** date from used by this API model; */
  date_from?: string;
  /** date to used by this API model; */
  date_to?: string;
  /** min temp celsius used by this API model; */
  min_temp_celsius?: number;
  /** max temp celsius used by this API model; */
  max_temp_celsius?: number;
  /** min temp fahrenheit used by this API model; */
  min_temp_fahrenheit?: number;
  /** max temp fahrenheit used by this API model; */
  max_temp_fahrenheit?: number;
  /** sort by used by this API model; */
  sort_by?: string;
  /** order used by this API model; */
  order?: SortOrder;
}

/** Paginated weather records response. */
export interface WeatherRecordsResponse extends Pagination {
  /** data used by this API model; */
  data: WeatherRecord[];
}

/** Query parameters for searching weather records. */
export interface SearchWeatherParams {
  /** page used by this API model; */
  page?: number;
  /** per page used by this API model; */
  per_page?: number;
  /** countries used by this API model; */
  countries?: string;
  /** condition text used by this API model; */
  condition_text?: string;
  /** sort by used by this API model; */
  sort_by?: WeatherSortField;
  /** order used by this API model; */
  order?: SortOrder;
}

/** Fields accepted by the weather search sort_by query parameter. */
export type WeatherSortField =
  | 'date'
  | 'last_updated'
  | 'country'
  | 'location_name'
  | 'temperature_celsius'
  | 'temperature_fahrenheit';

/** Query parameters for finding weather records near a coordinate. */
export interface NearbyWeatherParams {
  /** latitude used by this API model; */
  latitude: number;
  /** longitude used by this API model; */
  longitude: number;
  /** max distance km used by this API model; */
  max_distance_km: number;
}

/** Response returned by the nearby weather endpoint. */
export interface NearbyWeatherResponse {
  /** weather records used by this API model; */
  weather_records: Array<WeatherRecord &   /** distance km used by this API model; */
{ distance_km: number }>;
}

/** Response returned when retrieving one weather record. */
export interface WeatherResponse {
  /** weather used by this API model; */
  weather: WeatherRecord;
}

/** Response containing all air-quality readings for a weather record. */
export interface AirQualityReadingsResponse {
  /** air quality readings used by this API model; */
  air_quality_readings: AirQualityReading[];
}

/** Response containing one air-quality reading. */
export interface AirQualityReadingResponse {
  /** air quality reading used by this API model; */
  air_quality_reading: AirQualityReading;
}

/** Request body for creating an air-quality reading. */
export interface CreateAirQualityReadingRequest {
  /** type used by this API model; */
  type: 'pollutant' | 'index';
  /** name used by this API model; */
  name: string;
  /** value used by this API model; */
  value: number;
}

/** Request body for partially updating an air-quality reading. */
export interface UpdateAirQualityReadingRequest {
  /** type used by this API model; */
  type?: 'pollutant' | 'index';
  /** name used by this API model; */
  name?: string;
  /** value used by this API model; */
  value?: number;
}

/** Response containing all astronomical events for a weather record. */
export interface AstronomicalEventsResponse {
  /** astronomical events used by this API model; */
  astronomical_events: AstronomicalEvent[];
}

/** Response containing one astronomical event. */
export interface AstronomicalEventResponse {
  /** astronomical event used by this API model; */
  astronomical_event: AstronomicalEvent;
}

/** Request body for creating an astronomical event. */
export interface CreateAstronomicalEventRequest {
  /** event used by this API model; */
  event: string;
  /** time used by this API model; */
  time: string | null;
}

/** Request body for partially updating an astronomical event. */
export interface UpdateAstronomicalEventRequest {
  /** event used by this API model; */
  event?: string;
  /** time used by this API model; */
  time?: string | null;
}

// Review Models

/** Query parameters for filtering weather reviews. */
export interface GetWeatherReviewsParams {
  /** min rating used by this API model; */
  min_rating?: number;
  /** max rating used by this API model; */
  max_rating?: number;
  /** username used by this API model; */
  username?: string;
  /** favourite location used by this API model; */
  favourite_location?: boolean;
}

/** Response containing weather reviews. */
export interface WeatherReviewsResponse {
  /** weather reviews used by this API model; */
  weather_reviews: WeatherReview[];
}

/** Request body for adding a review to a weather record. */
export interface CreateWeatherReviewRequest {
  /** comment used by this API model; */
  comment: string;
  /** rating used by this API model; */
  rating: number;
  /** favourite location used by this API model; */
  favourite_location?: boolean;
}

/** Request body for partially updating a review. */
export interface UpdateWeatherReviewRequest {
  /** comment used by this API model; */
  comment?: string;
  /** rating used by this API model; */
  rating?: number;
  /** favourite location used by this API model; */
  favourite_location?: boolean;
}

/** Response containing a newly created weather review. */
export interface WeatherReviewResponse {
  /** weather review used by this API model; */
  weather_review: WeatherReview;
}

// Analytics Models

/** Summary statistics for one country. */
export interface CountrySummary {
  /** country used by this API model; */
  country: string;
  /** avg temperature used by this API model; */
  avg_temperature: number;
  /** min temperature used by this API model; */
  min_temperature: number;
  /** max temperature used by this API model; */
  max_temperature: number;
  /** avg humidity used by this API model; */
  avg_humidity: number;
  /** avg wind speed used by this API model; */
  avg_wind_speed: number;
  /** distinct locations used by this API model; */
  distinct_locations: number;
}

/** Query parameters for country-specific analytics. */
export interface CountryQueryParams {
  /** country used by this API model; */
  country: string;
}

/** One country in the weather comparison response. */
export interface CountryComparison {
  /** country used by this API model; */
  country: string;
  /** avg temperature used by this API model; */
  avg_temperature: number;
  /** min temperature used by this API model; */
  min_temperature: number;
  /** max temperature used by this API model; */
  max_temperature: number;
  /** avg humidity used by this API model; */
  avg_humidity: number;
  /** avg wind speed used by this API model; */
  avg_wind_speed: number;
  /** total precipitation mm used by this API model; */
  total_precipitation_mm: number;
  /** avg uv index used by this API model; */
  avg_uv_index: number;
  /** records used by this API model; */
  records: number;
}

/** Response comparing saved countries for the authenticated user. */
export interface CountryComparisonResponse {
  /** requested used by this API model; */
  requested: string[];
  /** countries used by this API model; */
  countries: CountryComparison[];
}

/** One month's weather summary. */
export interface MonthlyWeatherTrend {
  /** year used by this API model; */
  year: number;
  /** month used by this API model; */
  month: number;
  /** avg temperature used by this API model; */
  avg_temperature: number;
  /** total precipitation mm used by this API model; */
  total_precipitation_mm: number;
  /** avg humidity used by this API model; */
  avg_humidity: number;
}

/** Response containing a country's monthly weather trend. */
export interface MonthlyWeatherTrendResponse {
  /** monthly trend used by this API model; */
  monthly_trend: MonthlyWeatherTrend[];
}

/** Compact record used in extreme-weather rankings. */
export interface ExtremeWeatherRecord {
  /** country used by this API model; */
  country: string;
  /** location name used by this API model; */
  location_name: string;
  /** last updated used by this API model; */
  last_updated: string;
  /** temperature celsius used by this API model; */
  temperature_celsius: number;
  /** wind kph used by this API model; */
  wind_kph: number;
  /** uv index used by this API model; */
  uv_index: number;
  /** condition text used by this API model; */
  condition_text: string;
}

/** Response containing top records by extreme weather category. */
export interface ExtremeWeatherResponse {
  /** hottest used by this API model; */
  hottest: ExtremeWeatherRecord[];
  /** coldest used by this API model; */
  coldest: ExtremeWeatherRecord[];
  /** windiest used by this API model; */
  windiest: ExtremeWeatherRecord[];
  /** highest uv used by this API model; */
  highest_uv: ExtremeWeatherRecord[];
  /** limit used by this API model; */
  limit: number;
}

/** Query parameters for extreme-weather rankings. */
export interface ExtremeWeatherParams {
  /** limit used by this API model; */
  limit?: number;
}

/** Country's air-quality index ranking entry. */
export interface AirQualityRankingEntry {
  /** rank used by this API model; */
  rank: number;
  /** country used by this API model; */
  country: string;
  /** avg aqi used by this API model; */
  avg_aqi: number;
  /** readings used by this API model; */
  readings: number;
}

/** Response containing countries ranked by average air-quality index. */
export interface AirQualityRankingResponse {
  /** index used by this API model; */
  index: string;
  /** order used by this API model; */
  order: SortOrder;
  /** ranking used by this API model; */
  ranking: AirQualityRankingEntry[];
}

/** Air-quality ranking query parameters. */
export interface AirQualityRankingParams {
  /** index used by this API model; */
  index?: string;
  /** order used by this API model; */
  order?: SortOrder;
}

/** Average pollutant measurement for a country. */
export interface PollutantAverage {
  /** pollutant used by this API model; */
  pollutant: string;
  /** avg value used by this API model; */
  avg_value: number;
  /** readings used by this API model; */
  readings: number;
}

/** Response containing pollutant averages. */
export interface PollutantAveragesResponse {
  /** pollutants used by this API model; */
  pollutants: PollutantAverage[];
}

/** Location-level weather review statistics. */
export interface LocationReviewStats {
  /** location name used by this API model; */
  location_name: string;
  /** country used by this API model; */
  country: string;
  /** avg rating used by this API model; */
  avg_rating: number;
  /** total reviews used by this API model; */
  total_reviews: number;
  /** favourite percentage used by this API model; */
  favourite_percentage: number;
}

/** Response containing review statistics by location. */
export interface ReviewStatsResponse {
  /** min reviews used by this API model; */
  min_reviews: number;
  /** count used by this API model; */
  count: number;
  /** locations used by this API model; */
  locations: LocationReviewStats[];
}

/** Query parameters for weather review statistics. */
export interface ReviewStatsParams {
  /** min reviews used by this API model; */
  min_reviews?: number;
}

/** Distribution count for a moon phase. */
export interface MoonPhaseCount {
  /** moon phase used by this API model; */
  moon_phase: string;
  /** count used by this API model; */
  count: number;
  /** avg illumination used by this API model; */
  avg_illumination: number;
}

/** Counts of astronomical events grouped by whether they occur. */
export interface AstronomicalEventOccurrenceCounts {
  /** true used by this API model; */
  true: number;
  /** false used by this API model; */
  false: number;
  /** null used by this API model; */
  null: number;
}

/** Response containing moon phase distribution data. */
export interface MoonPhaseDistributionResponse {
  /** phase distribution used by this API model; */
  phase_distribution: MoonPhaseCount[];
  /** avg moon illumination used by this API model; */
  avg_moon_illumination: number;
  /** astronomical event occurs used by this API model; */
  astronomical_event_occurs: AstronomicalEventOccurrenceCounts;
}

/** One period's daylight statistics. */
export interface DaylightHoursEntry {
  /** year used by this API model; */
  year: number;
  /** month used by this API model; */
  month?: number;
  /** country used by this API model; */
  country?: string;
  /** avg daylight hours used by this API model; */
  avg_daylight_hours: number;
  /** min daylight hours used by this API model; */
  min_daylight_hours: number;
  /** max daylight hours used by this API model; */
  max_daylight_hours: number;
  /** records used by this API model; */
  records: number;
  /** wrapped records used by this API model; */
  wrapped_records: number;
}

/** Response containing daylight-hour statistics. */
export interface DaylightHoursResponse {
  /** group by used by this API model; */
  group_by: 'country' | 'month';
  /** exclude anomalies used by this API model; */
  exclude_anomalies: boolean;
  /** daylight hours used by this API model; */
  daylight_hours: DaylightHoursEntry[];
}

/** Query parameters for daylight-hour statistics. */
export interface DaylightHoursParams {
  /** group by used by this API model; */
  group_by?: 'country' | 'month';
}

/** Response containing paginated daylight-anomaly weather records. */
export interface DaylightAnomaliesResponse extends Pagination {
  /** data used by this API model; */
  data: WeatherRecord[];
}

/** Query parameters for paginated daylight anomalies. */
export interface DaylightAnomaliesParams {
  /** page used by this API model; */
  page?: number;
  /** per page used by this API model; */
  per_page?: number;
}

/** Latest weather summary for a saved favourite. */
export interface FavouriteWeatherRecord {
  /** country used by this API model; */
  country: string;
  /** location name used by this API model; */
  location_name: string;
  /** last updated used by this API model; */
  last_updated: string;
  /** temperature celsius used by this API model; */
  temperature_celsius: number;
  /** condition text used by this API model; */
  condition_text: string;
  /** humidity used by this API model; */
  humidity: number;
  /** wind kph used by this API model; */
  wind_kph: number;
  /** precip mm used by this API model; */
  precip_mm: number;
  /** uv index used by this API model; */
  uv_index: number;
}

/** Response containing latest weather for the user's favourites. */
export interface FavouritesWeatherResponse {
  /** count used by this API model; */
  count: number;
  /** weather records used by this API model; */
  weather_records: FavouriteWeatherRecord[];
}