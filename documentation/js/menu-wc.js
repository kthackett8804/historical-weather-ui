'use strict';

customElements.define('compodoc-menu', class extends HTMLElement {
    constructor() {
        super();
        this.isNormalMode = this.getAttribute('mode') === 'normal';
    }

    connectedCallback() {
        this.render(this.isNormalMode);
    }

    render(isNormalMode) {
        let tp = lithtml.html(`
        <nav>
            <ul class="list">
                <li class="title">
                    <a href="index.html" data-type="index-link">historical-weather-ui documentation</a>
                </li>

                <li class="divider"></li>
                ${ isNormalMode ? `<div id="book-search-input" role="search">
    <input type="text" placeholder="Type to search">
    <button type="button"
        class="search-input-clear"
        aria-label="Clear search"
        data-search-input-clear>&times;</button>
</div>
` : '' }
                <li class="chapter">
                    <a data-type="chapter-link" href="index.html"><span class="icon ion-ios-home"></span>Getting started</a>
                    <ul class="links">
                                <li class="link">
                                    <a href="overview.html" data-type="chapter-link">
                                        <span class="icon ion-ios-keypad"></span>Overview
                                    </a>
                                </li>

                            <li class="link">
                                <a href="index.html" data-type="chapter-link">
                                    <span class="icon ion-ios-paper"></span>
                                        README
                                </a>
                            </li>
                                <li class="link">
                                    <a href="architecture.html" data-type="chapter-link">
                                        <span class="icon ion-ios-git-branch"></span>Architecture
                                    </a>
                                </li>
                                <li class="link">
                                    <a href="dependencies.html" data-type="chapter-link">
                                        <span class="icon ion-ios-list"></span>Dependencies
                                    </a>
                                </li>
                                <li class="link">
                                    <a href="properties.html" data-type="chapter-link">
                                        <span class="icon ion-ios-apps"></span>Properties
                                    </a>
                                </li>

                    </ul>
                </li>
                    <li class="chapter">
                        <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ? 'data-bs-target="#components-links"' :
                            'data-bs-target="#xs-components-links"' }>
                            <span class="icon ion-md-cog"></span>
                            <span>Components</span>
                            <span class="icon ion-ios-arrow-down"></span>
                        </div>
                        <ul class="links collapse " ${ isNormalMode ? 'id="components-links"' : 'id="xs-components-links"' }>
                            <li class="link">
                                <a href="components/Account.html" data-type="entity-link" >Account</a>
                            </li>
                            <li class="link">
                                <a href="components/AdminUsers.html" data-type="entity-link" >AdminUsers</a>
                            </li>
                            <li class="link">
                                <a href="components/AirQuality.html" data-type="entity-link" >AirQuality</a>
                            </li>
                            <li class="link">
                                <a href="components/Analytics.html" data-type="entity-link" >Analytics</a>
                            </li>
                            <li class="link">
                                <a href="components/App.html" data-type="entity-link" >App</a>
                            </li>
                            <li class="link">
                                <a href="components/AppShell.html" data-type="entity-link" >AppShell</a>
                            </li>
                            <li class="link">
                                <a href="components/AstronomicalEvents.html" data-type="entity-link" >AstronomicalEvents</a>
                            </li>
                            <li class="link">
                                <a href="components/Comparison.html" data-type="entity-link" >Comparison</a>
                            </li>
                            <li class="link">
                                <a href="components/Favourites.html" data-type="entity-link" >Favourites</a>
                            </li>
                            <li class="link">
                                <a href="components/Home.html" data-type="entity-link" >Home</a>
                            </li>
                            <li class="link">
                                <a href="components/LocationSuggestions.html" data-type="entity-link" >LocationSuggestions</a>
                            </li>
                            <li class="link">
                                <a href="components/Login.html" data-type="entity-link" >Login</a>
                            </li>
                            <li class="link">
                                <a href="components/MonthlyTrendChart.html" data-type="entity-link" >MonthlyTrendChart</a>
                            </li>
                            <li class="link">
                                <a href="components/NearbyWeather.html" data-type="entity-link" >NearbyWeather</a>
                            </li>
                            <li class="link">
                                <a href="components/NotFound.html" data-type="entity-link" >NotFound</a>
                            </li>
                            <li class="link">
                                <a href="components/PasswordStrength.html" data-type="entity-link" >PasswordStrength</a>
                            </li>
                            <li class="link">
                                <a href="components/Profile.html" data-type="entity-link" >Profile</a>
                            </li>
                            <li class="link">
                                <a href="components/TemperatureColor.html" data-type="entity-link" >TemperatureColor</a>
                            </li>
                            <li class="link">
                                <a href="components/TokenExpiration.html" data-type="entity-link" >TokenExpiration</a>
                            </li>
                            <li class="link">
                                <a href="components/Weather.html" data-type="entity-link" >Weather</a>
                            </li>
                            <li class="link">
                                <a href="components/WeatherDetails.html" data-type="entity-link" >WeatherDetails</a>
                            </li>
                            <li class="link">
                                <a href="components/WeatherSearch.html" data-type="entity-link" >WeatherSearch</a>
                            </li>
                        </ul>
                    </li>
                        <li class="chapter">
                            <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ? 'data-bs-target="#directives-links"' :
                                'data-bs-target="#xs-directives-links"' }>
                                <span class="icon ion-md-code-working"></span>
                                <span>Directives</span>
                                <span class="icon ion-ios-arrow-down"></span>
                            </div>
                            <ul class="links collapse " ${ isNormalMode ? 'id="directives-links"' : 'id="xs-directives-links"' }>
                                <li class="link">
                                    <a href="directives/AdminOnlyDirective.html" data-type="entity-link" >AdminOnlyDirective</a>
                                </li>
                            </ul>
                        </li>
                        <li class="chapter">
                            <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ? 'data-bs-target="#injectables-links"' :
                                'data-bs-target="#xs-injectables-links"' }>
                                <span class="icon ion-md-arrow-round-down"></span>
                                <span>Injectables</span>
                                <span class="icon ion-ios-arrow-down"></span>
                            </div>
                            <ul class="links collapse " ${ isNormalMode ? 'id="injectables-links"' : 'id="xs-injectables-links"' }>
                                <li class="link">
                                    <a href="injectables/ApiAuthService.html" data-type="entity-link" >ApiAuthService</a>
                                </li>
                                <li class="link">
                                    <a href="injectables/ApiService.html" data-type="entity-link" >ApiService</a>
                                </li>
                                <li class="link">
                                    <a href="injectables/ApiTokenStore.html" data-type="entity-link" >ApiTokenStore</a>
                                </li>
                                <li class="link">
                                    <a href="injectables/LocationOptionsService.html" data-type="entity-link" >LocationOptionsService</a>
                                </li>
                                <li class="link">
                                    <a href="injectables/TokenExpirationService.html" data-type="entity-link" >TokenExpirationService</a>
                                </li>
                                <li class="link">
                                    <a href="injectables/ValidationService.html" data-type="entity-link" >ValidationService</a>
                                </li>
                            </ul>
                        </li>
                    <li class="chapter">
                        <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ? 'data-bs-target="#interceptors-links"' :
                            'data-bs-target="#xs-interceptors-links"' }>
                            <span class="icon ion-ios-swap"></span>
                            <span>Interceptors</span>
                            <span class="icon ion-ios-arrow-down"></span>
                        </div>
                        <ul class="links collapse " ${ isNormalMode ? 'id="interceptors-links"' : 'id="xs-interceptors-links"' }>
                            <li class="link">
                                <a href="interceptors/AuthTokenInterceptor.html" data-type="entity-link" >AuthTokenInterceptor</a>
                            </li>
                        </ul>
                    </li>
                    <li class="chapter">
                        <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ? 'data-bs-target="#guards-links"' :
                            'data-bs-target="#xs-guards-links"' }>
                            <span class="icon ion-ios-lock"></span>
                            <span>Guards</span>
                            <span class="icon ion-ios-arrow-down"></span>
                        </div>
                        <ul class="links collapse " ${ isNormalMode ? 'id="guards-links"' : 'id="xs-guards-links"' }>
                            <li class="link">
                                <a href="guards/adminGuard.html" data-type="entity-link" >adminGuard</a>
                            </li>
                            <li class="link">
                                <a href="guards/authGuard.html" data-type="entity-link" >authGuard</a>
                            </li>
                        </ul>
                    </li>
                    <li class="chapter">
                        <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ? 'data-bs-target="#interfaces-links"' :
                            'data-bs-target="#xs-interfaces-links"' }>
                            <span class="icon ion-md-information-circle-outline"></span>
                            <span>Interfaces</span>
                            <span class="icon ion-ios-arrow-down"></span>
                        </div>
                        <ul class="links collapse " ${ isNormalMode ? ' id="interfaces-links"' : 'id="xs-interfaces-links"' }>
                            <li class="link">
                                <a href="interfaces/AirQualityRankingEntry.html" data-type="entity-link" >AirQualityRankingEntry</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/AirQualityRankingParams.html" data-type="entity-link" >AirQualityRankingParams</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/AirQualityRankingResponse.html" data-type="entity-link" >AirQualityRankingResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/AirQualityReading.html" data-type="entity-link" >AirQualityReading</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/AirQualityReadingResponse.html" data-type="entity-link" >AirQualityReadingResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/AirQualityReadingsResponse.html" data-type="entity-link" >AirQualityReadingsResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/ApiError.html" data-type="entity-link" >ApiError</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/AppUser.html" data-type="entity-link" >AppUser</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/AstronomicalEvent.html" data-type="entity-link" >AstronomicalEvent</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/AstronomicalEventOccurrenceCounts.html" data-type="entity-link" >AstronomicalEventOccurrenceCounts</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/AstronomicalEventResponse.html" data-type="entity-link" >AstronomicalEventResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/AstronomicalEventsResponse.html" data-type="entity-link" >AstronomicalEventsResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/Auth0LoginRequest.html" data-type="entity-link" >Auth0LoginRequest</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/ComparisonArea.html" data-type="entity-link" >ComparisonArea</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/ComparisonAreaResponse.html" data-type="entity-link" >ComparisonAreaResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/ComparisonAreasResponse.html" data-type="entity-link" >ComparisonAreasResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/CountryComparison.html" data-type="entity-link" >CountryComparison</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/CountryComparisonResponse.html" data-type="entity-link" >CountryComparisonResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/CountryQueryParams.html" data-type="entity-link" >CountryQueryParams</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/CountrySummary.html" data-type="entity-link" >CountrySummary</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/CreateAirQualityReadingRequest.html" data-type="entity-link" >CreateAirQualityReadingRequest</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/CreateAstronomicalEventRequest.html" data-type="entity-link" >CreateAstronomicalEventRequest</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/CreateComparisonAreaRequest.html" data-type="entity-link" >CreateComparisonAreaRequest</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/CreateFavouriteRequest.html" data-type="entity-link" >CreateFavouriteRequest</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/CreateWeatherReviewRequest.html" data-type="entity-link" >CreateWeatherReviewRequest</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/DaylightAnomaliesParams.html" data-type="entity-link" >DaylightAnomaliesParams</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/DaylightAnomaliesResponse.html" data-type="entity-link" >DaylightAnomaliesResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/DaylightHoursEntry.html" data-type="entity-link" >DaylightHoursEntry</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/DaylightHoursParams.html" data-type="entity-link" >DaylightHoursParams</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/DaylightHoursResponse.html" data-type="entity-link" >DaylightHoursResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/ExtremeWeatherParams.html" data-type="entity-link" >ExtremeWeatherParams</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/ExtremeWeatherRecord.html" data-type="entity-link" >ExtremeWeatherRecord</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/ExtremeWeatherResponse.html" data-type="entity-link" >ExtremeWeatherResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/FavouriteLocation.html" data-type="entity-link" >FavouriteLocation</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/FavouriteResponse.html" data-type="entity-link" >FavouriteResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/FavouritesResponse.html" data-type="entity-link" >FavouritesResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/FavouritesWeatherResponse.html" data-type="entity-link" >FavouritesWeatherResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/FavouriteWeatherRecord.html" data-type="entity-link" >FavouriteWeatherRecord</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/GeoJsonPoint.html" data-type="entity-link" >GeoJsonPoint</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/GetWeatherRecordsParams.html" data-type="entity-link" >GetWeatherRecordsParams</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/GetWeatherReviewsParams.html" data-type="entity-link" >GetWeatherReviewsParams</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/LocationOption.html" data-type="entity-link" >LocationOption</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/LocationOptions.html" data-type="entity-link" >LocationOptions</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/LocationReviewStats.html" data-type="entity-link" >LocationReviewStats</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/LoginRequest.html" data-type="entity-link" >LoginRequest</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/LoginResponse.html" data-type="entity-link" >LoginResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/MessageResponse.html" data-type="entity-link" >MessageResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/MonthlyWeatherTrend.html" data-type="entity-link" >MonthlyWeatherTrend</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/MonthlyWeatherTrendResponse.html" data-type="entity-link" >MonthlyWeatherTrendResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/MoonPhaseCount.html" data-type="entity-link" >MoonPhaseCount</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/MoonPhaseDistributionResponse.html" data-type="entity-link" >MoonPhaseDistributionResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/NearbyWeatherParams.html" data-type="entity-link" >NearbyWeatherParams</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/NearbyWeatherResponse.html" data-type="entity-link" >NearbyWeatherResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/Pagination.html" data-type="entity-link" >Pagination</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/PollutantAverage.html" data-type="entity-link" >PollutantAverage</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/PollutantAveragesResponse.html" data-type="entity-link" >PollutantAveragesResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/RegisterRequest.html" data-type="entity-link" >RegisterRequest</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/RegisterResponse.html" data-type="entity-link" >RegisterResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/ReviewStatsParams.html" data-type="entity-link" >ReviewStatsParams</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/ReviewStatsResponse.html" data-type="entity-link" >ReviewStatsResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/SavedLocation.html" data-type="entity-link" >SavedLocation</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/SearchWeatherParams.html" data-type="entity-link" >SearchWeatherParams</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/UpdateAirQualityReadingRequest.html" data-type="entity-link" >UpdateAirQualityReadingRequest</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/UpdateAstronomicalEventRequest.html" data-type="entity-link" >UpdateAstronomicalEventRequest</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/UpdateComparisonAreaRequest.html" data-type="entity-link" >UpdateComparisonAreaRequest</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/UpdateFavouriteRequest.html" data-type="entity-link" >UpdateFavouriteRequest</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/UpdateUserRequest.html" data-type="entity-link" >UpdateUserRequest</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/UpdateUserRoleRequest.html" data-type="entity-link" >UpdateUserRoleRequest</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/UpdateWeatherReviewRequest.html" data-type="entity-link" >UpdateWeatherReviewRequest</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/User.html" data-type="entity-link" >User</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/UserResponse.html" data-type="entity-link" >UserResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/UsersResponse.html" data-type="entity-link" >UsersResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/ValidationResult.html" data-type="entity-link" >ValidationResult</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/WeatherRecord.html" data-type="entity-link" >WeatherRecord</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/WeatherRecordsRequestOptions.html" data-type="entity-link" >WeatherRecordsRequestOptions</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/WeatherRecordsResponse.html" data-type="entity-link" >WeatherRecordsResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/WeatherResponse.html" data-type="entity-link" >WeatherResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/WeatherReview.html" data-type="entity-link" >WeatherReview</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/WeatherReviewResponse.html" data-type="entity-link" >WeatherReviewResponse</a>
                            </li>
                            <li class="link">
                                <a href="interfaces/WeatherReviewsResponse.html" data-type="entity-link" >WeatherReviewsResponse</a>
                            </li>
                        </ul>
                    </li>
                    <li class="chapter">
                        <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ? 'data-bs-target="#miscellaneous-links"'
                            : 'data-bs-target="#xs-miscellaneous-links"' }>
                            <span class="icon ion-ios-cube"></span>
                            <span>Miscellaneous</span>
                            <span class="icon ion-ios-arrow-down"></span>
                        </div>
                        <ul class="links collapse " ${ isNormalMode ? 'id="miscellaneous-links"' : 'id="xs-miscellaneous-links"' }>
                            <li class="link">
                                <a href="miscellaneous/typealiases.html" data-type="entity-link">Type aliases</a>
                            </li>
                            <li class="link">
                                <a href="miscellaneous/variables.html" data-type="entity-link">Variables</a>
                            </li>
                        </ul>
                    </li>
                        <li class="chapter">
                            <a data-type="chapter-link" href="routes.html"><span class="icon ion-ios-git-branch"></span>Routes</a>
                        </li>
                    <li class="chapter">
                        <a data-type="chapter-link" href="coverage.html"><span class="icon ion-ios-stats"></span>Documentation coverage</a>
                    </li>
                    <li class="divider"></li>
                    <li class="copyright">
                        Documentation generated using <a href="https://compodoc.app/" target="_blank" rel="noopener noreferrer">
                            <img data-src="images/compodoc-vectorise.png" class="img-responsive" data-type="compodoc-logo">
                        </a>
                    </li>
            </ul>
        </nav>
        `);
        this.innerHTML = tp.strings;
    }
});
