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
 * @property {number} startStudyYear - 2000 to 2400
 * @property {number} endStudyYear - 2000 to 2400
 * left out: school (found from the email domain, which must belong to a registered school) and program (not read yet)
 */

/**
 * what the account service returns on register (201), same shape as login. the user starts with emailVerified false
 * @typedef {Object} RegisterResponse
 * @property {string} message
 * @property {string} id - User id
 * @property {string} token - jwt, expires in 1h
 */

/**
 * POST /api/v1/account/auth/forgot-password body. not on the account service yet, the frontend expects
 * it to email a reset token and answer 200 whether or not the email has an account
 * @typedef {Object} ForgotPasswordRequest
 * @property {string} email
 */

/**
 * POST /api/v1/account/auth/reset-password body. not on the account service yet, 200 on success, 400 for a bad / expired token
 * @typedef {Object} ResetPasswordRequest
 * @property {string} token - from the reset email, the /reset-password?token=... link fills it in
 * @property {string} password - the new password
 */

/**
 * error body returned by every backend service (common/error.ts)
 * @typedef {Object} ServiceErrorResponse
 * @property {string} error
 * @property {string} service - ex: "account"
 * @property {string} serverTime - ISO date
 */

export {};
