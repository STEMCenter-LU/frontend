// request / response bodies for the account service, see service/account/ACCOUNT.md in the backend

/**
 * @typedef {Object} LoginRequest
 * @property {string} email
 * @property {string} password
 */

/**
 * what the account service returns on login. the token is kept server side in the authToken cookie
 * @typedef {Object} LoginResponse
 * @property {string} message
 * @property {string} id - User id
 * @property {string} token - jwt, expires in 1h
 */

/**
 * @typedef {Object} RegisterRequest
 * @property {string} email
 * @property {string} password
 * @property {string} firstName
 * @property {string} lastName
 * @property {string} school - School id
 * @property {string} program - Program id
 * @property {number} startStudyYear
 * @property {number} endStudyYear
 */

/**
 * error body returned by every backend service (common/error.ts)
 * @typedef {Object} ServiceErrorResponse
 * @property {string} error
 * @property {string} service - ex: "account"
 * @property {string} serverTime - ISO date
 */

export {};
